import { spacedCode } from '../domain/iso6346.js';
import { BLOCKS } from '../domain/layout.js';
import { bayLabel } from '../domain/yard.js';
import { place, plural } from './format.js';
import { waitOf } from './gateView.js';
import { html } from './html.js';
import { icon } from './icons.js';
import { codeMark } from './parts.js';

/** Lo que ve el gruista: un movimiento cada vez y un botón para el pulgar. */
export function ordersView(store, crane) {
    const orders = store.state.orders.filter((o) => o.crane === crane);
    const finished = store.state.finished.filter((o) => o.crane === crane);
    return html`
        <h1 class="visually-hidden">Órdenes de ${crane}</h1>
        <div class="segmented" role="group" aria-label="Grúa">
            ${BLOCKS.map((block) => {
                const count = store.state.orders.filter((o) => o.crane === block.crane).length;
                return html`<button type="button" data-action="crane" data-crane="${block.crane}" aria-pressed="${block.crane === crane}">${block.crane}<small>${count ? plural(count, 'orden', 'órdenes') : 'libre'}</small></button>`;
            })}
        </div>
        ${orders.length ? currentOrder(store, orders[0]) : html`<p class="empty">Nada pendiente en ${crane}. Las órdenes se envían desde la ficha de un contenedor.</p>${undoButton(store)}`}
        ${orders.length > 1 ? html`<h2>Después</h2><ul class="next">${orders.slice(1).map((order) => nextOrder(store, order))}</ul>` : ''}
        ${finished.length ? html`<h2>Cargados en esta sesión</h2><ul class="next">${finished.map((o) => html`<li>${codeMark(o.code)}<span translate="no">${o.plate}</span></li>`)}</ul>` : ''}`;
}

/** Un toque de más se arregla con otro toque, también después de cargar el último. */
const undoButton = (store) => (store.canUndo ? html`<button class="button button-tall" type="button" data-action="undo" aria-label="Deshacer lo último">${icon('undo')}</button>` : '');

function currentOrder(store, order) {
    const { steps, blocked } = store.plan(order.code);
    const target = store.container(order.code);
    const truck = store.truckFor(order.code);
    if (blocked) return html`<p class="empty">${spacedCode(order.code)} está tapado y la bahía ${bayLabel(target)} no tiene hueco. Saca antes otro contenedor.</p>`;
    const [step, ...rest] = steps;
    const loading = step.kind === 'load';
    return html`
        <section class="move" aria-live="polite">
            <p class="move-count"><b>Bloque ${target.block}, bahía ${bayLabel(target)}</b><span>Movimiento ${order.done + 1} de ${order.done + steps.length}</span></p>
            <p class="move-code">${codeMark(step.code)}</p>
            <div class="move-route">
                ${cell('De', step.from)}
                ${icon('arrow')}
                ${loading ? html`<div class="move-truck"><span>Al camión</span><b translate="no">${order.plate}</b></div>` : cell('A', step.to)}
            </div>
            <div class="actions">
                <button class="button button-primary button-tall" type="button" data-action="step" data-code="${order.code}">${icon('check')}${loading ? 'Cargado' : 'Hecho'}</button>
                ${undoButton(store)}
            </div>
            <p class="move-rest">${rest.length > 1 ? `${rest.length === 2 ? 'Queda 1' : `Quedan ${rest.length - 1}`} por apartar y ` : loading ? '' : 'Queda '}${loading ? `${truck.driver} espera desde hace ${waitOf(truck)} min.` : html`cargar <span translate="no">${spacedCode(order.code)}</span> en <span translate="no">${order.plate}</span>.`}</p>
        </section>`;
}

const cell = (name, { row, tier }) => html`
    <div class="move-cell" aria-label="${name} ${place({ row, tier })}">
        <span>${name}</span>
        <b>${row}<small>fila</small></b><b>${tier}<small>altura</small></b>
    </div>`;

const nextOrder = (store, order) => {
    const { steps } = store.plan(order.code);
    return html`<li>${codeMark(order.code)}<span>${plural(steps.length, 'movimiento', 'movimientos')}, <span translate="no">${order.plate}</span></span></li>`;
};
