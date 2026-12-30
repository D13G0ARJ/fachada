import { spacedCode } from '../domain/iso6346.js';
import { TYPES } from '../domain/catalog.js';
import { applyStep } from '../domain/plan.js';
import { blockOf } from '../domain/layout.js';
import { bayLabel } from '../domain/yard.js';
import { paths } from '../state/router.js';
import { bayProfile } from './bayProfile.js';
import { leaving, minutes, place, plural, tons } from './format.js';
import { waitOf } from './gateView.js';
import { html } from './html.js';
import { icon } from './icons.js';
import { codeMark } from './parts.js';
import { reeferBlock } from './reefersView.js';

/** Un contenedor: dónde está, qué lo tapa y qué hacer. simulation: { step, paused } o null. */
export function containerView(store, code, simulation) {
    const container = store.container(code);
    if (!container) return missing(code);
    const { steps, removals, blocked } = store.plan(code);
    const truck = store.truckFor(code);
    const order = store.orderFor(code);
    const crane = blockOf(container.block).crane;
    const type = TYPES[container.iso];
    const step = simulation?.step ?? 0;
    // Durante la simulación el corte avanza con la grúa
    const yardNow = steps.slice(0, step).reduce(applyStep, store.state.yard);
    return html`
        <div class="detail-head">
            <a class="back" href="${paths.gate}" data-back aria-label="Volver a la lista">${icon('back')}</a>
            <h1>${codeMark(code)}</h1>
        </div>
        <p class="lead">${container.line}, ${type.label}, ${tons(container.weight)}, ${leaving(container.leavesInDays)}.</p>
        <dl class="address">
            ${[['Bloque', container.block], ['Bahía', bayLabel(container)], ['Fila', container.row], ['Altura', container.tier]].map(([name, value]) => html`<div><dt>${name}</dt><dd>${value}</dd></div>`)}
        </dl>
        ${store.reefers.has(code) ? reeferBlock(store, store.reefers.get(code)) : ''}
        ${bayProfile(yardNow, container, removals ? steps : [], step)}
        <h2>${blocked ? 'No hay hueco en la bahía para apartar los de encima' : removals ? `${plural(removals, 'contenedor estorba', 'contenedores estorban')}` : 'No tiene nada encima'}</h2>
        ${blocked ? html`<p class="lead">Saca antes otro contenedor de esta bahía.</p>` : stepList(steps, simulation?.step, truck)}
        <div class="actions">
            ${simulation ? simulationControls(simulation, steps.length) : planActions({ code, truck, order, crane, blocked })}
        </div>`;
}

function stepList(steps, current, truck) {
    return html`<ol class="steps">
        ${steps.map(
            (step, i) => html`<li ${i === current ? html`aria-current="step"` : ''}>
                ${step.kind === 'move'
                    ? html`<span translate="no">${spacedCode(step.code)}</span><span>a ${place(step.to)}${step.coversLater ? html`<em>Tapa uno que sale antes</em>` : ''}</span>`
                    : html`<span translate="no">${spacedCode(step.code)}</span><span>${truck ? html`al camión <b translate="no">${truck.plate}</b>` : 'al camión'}</span>`}
            </li>`,
        )}
    </ol>`;
}

function planActions({ code, truck, order, crane, blocked }) {
    if (blocked) return '';
    const simulate = html`<button class="button" type="button" data-action="simulate" data-code="${code}" data-needs-scene>${icon('play')}Simular</button>`;
    if (order) {
        return html`
            <p class="note">${icon('check')}En la lista de ${order.crane}.</p>
            <a class="button button-primary" href="${paths.orders}" data-action="open-order" data-crane="${order.crane}">Ver la orden</a>
            ${simulate}
            ${order.done === 0 ? html`<button class="button button-quiet" type="button" data-action="cancel" data-code="${code}">Quitar de la lista</button>` : ''}`;
    }
    if (!truck) return html`<p class="note">Ningún camión lo ha pedido todavía.</p>${simulate}`;
    return html`
        <p class="note"><b translate="no">${truck.plate}</b> espera desde hace ${minutes(waitOf(truck))}.</p>
        <button class="button button-primary" type="button" data-action="send" data-code="${code}">Enviar a ${crane}</button>
        ${simulate}`;
}

const simulationControls = ({ step, paused }, total) => html`
    <p class="note" role="status">Simulación, movimiento ${step + 1} de ${total}</p>
    <button class="button" type="button" data-action="pause">${icon(paused ? 'play' : 'pause')}${paused ? 'Seguir' : 'Pausar'}</button>
    <button class="button" type="button" data-action="stop">${icon('stop')}Terminar</button>`;

const missing = (code) => html`
    <a class="back" href="${paths.gate}" data-back aria-label="Volver a la lista">${icon('back')}</a>
    <h1>${spacedCode(code)} no está en el patio</h1>
    <p class="lead">Puede haber salido ya, o el código tiene una cifra cambiada.</p>`;
