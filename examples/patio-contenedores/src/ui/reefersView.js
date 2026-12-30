import { deviation, isAlert } from '../domain/reefers.js';
import { clockLabel } from '../state/clock.js';
import { paths } from '../state/router.js';
import { celsius, degrees, plural } from './format.js';
import { html } from './html.js';
import { icon } from './icons.js';
import { codeMark, positionMark } from './parts.js';

const PAGE = 8;

/** Refrigerados: primero los que se alejan de su consigna; el resto, por páginas. */
export function reefersView(store, page) {
    const present = store.state.yard.filter((c) => store.reefers.has(c.code)).map((c) => ({ container: c, reefer: store.reefers.get(c.code) }));
    const alerts = present.filter(({ reefer }) => isAlert(reefer)).sort((a, b) => deviation(b.reefer) - deviation(a.reefer));
    const fine = present.filter(({ reefer }) => !isAlert(reefer));
    const pages = Math.ceil(fine.length / PAGE);
    const current = Math.min(page, pages - 1);
    return html`
        <h1>${alerts.length ? `${alerts.length} fuera de temperatura` : 'Todos en su temperatura'}</h1>
        <p class="lead">${plural(present.length, 'refrigerado', 'refrigerados')} en el bloque R. Lectura de las ${clockLabel(4)}.</p>
        <ul class="rows">${alerts.map((item) => reeferRow(store, item))}</ul>
        <h2>En su temperatura</h2>
        <ul class="rows rows-compact">${fine.slice(current * PAGE, (current + 1) * PAGE).map((item) => reeferRow(store, item))}</ul>
        <nav class="pager" aria-label="Páginas de refrigerados">
            <button class="button" type="button" data-action="page" data-page="${current - 1}" ${current === 0 ? 'disabled' : ''}>Anteriores</button>
            <span>${current * PAGE + 1} a ${Math.min(fine.length, (current + 1) * PAGE)} de ${fine.length}</span>
            <button class="button" type="button" data-action="page" data-page="${current + 1}" ${current >= pages - 1 ? 'disabled' : ''}>Siguientes</button>
        </nav>`;
}

const faultText = (reefer) => (reefer.fault.kind === 'power' ? 'Sin corriente' : `Sube ${degrees(reefer.now - reefer.set)}`);

function reeferRow(store, { container, reefer }) {
    const alert = isAlert(reefer);
    return html`
        <li>
            <a class="row" href="${paths.container(reefer.code)}">
                <span class="row-main">
                    ${codeMark(reefer.code)}
                    ${positionMark(container)}
                    ${alert ? html`<span class="fault">${icon('alert')}${faultText(reefer)}${store.state.notified.has(reefer.code) ? ', técnico avisado' : ''}</span>` : ''}
                </span>
                <span class="row-side">
                    <span class="wait" data-late="${alert}">${celsius(reefer.now)}</span>
                    <span class="row-note">Consigna ${celsius(reefer.set)}</span>
                </span>
            </a>
        </li>`;
}

/** Temperatura de las últimas doce horas dentro de la ficha del contenedor. */
export function reeferBlock(store, reefer) {
    const notified = store.state.notified.has(reefer.code);
    return html`
        <section class="reefer" aria-label="Temperatura">
            <p class="reefer-now"><strong data-late="${isAlert(reefer)}">${celsius(reefer.now)}</strong> <span>consigna ${celsius(reefer.set)}</span></p>
            ${temperatureChart(reefer)}
            <p class="reefer-meta">${reefer.cargo}. Toma <span translate="no">${reefer.plug}</span>.${isAlert(reefer) ? html` <b>${faultText(reefer)} desde las ${clockLabel(reefer.fault.since)}.</b>` : ''}</p>
            ${isAlert(reefer) && !notified ? html`<button class="button" type="button" data-action="notify" data-code="${reefer.code}">Anotar aviso al técnico</button>` : ''}
            ${notified ? html`<p class="note">${icon('check')}Aviso al técnico anotado.</p>` : ''}
        </section>`;
}

function temperatureChart({ history, set, now }) {
    const [width, height, pad] = [320, 76, 8];
    const low = Math.min(set - 1.5, ...history);
    const high = Math.max(set + 1.5, ...history);
    const y = (value) => pad + (1 - (value - low) / (high - low)) * (height - pad * 2);
    const x = (i) => (i / (history.length - 1)) * (width - 6);
    const line = history.map((value, i) => `${x(i).toFixed(1)},${y(value).toFixed(1)}`).join(' ');
    return html`
        <svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Doce horas: de ${celsius(history[0])} a ${celsius(now)}">
            <rect class="chart-band" x="0" y="${y(set + 1)}" width="${width}" height="${y(set - 1) - y(set + 1)}" />
            <line class="chart-set" x1="0" x2="${width}" y1="${y(set)}" y2="${y(set)}" />
            <polyline class="chart-line" points="${line}" />
            <circle class="chart-dot" cx="${x(history.length - 1)}" cy="${y(now)}" r="3.5" />
        </svg>
        <p class="chart-axis"><span>${clockLabel(724)}</span><span>banda de ±1 °C</span><span>${clockLabel(4)}</span></p>`;
}
