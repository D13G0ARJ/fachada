import { TURN_LIMIT_MIN } from '../domain/gate.js';
import { blockersOf } from '../domain/plan.js';
import { elapsedMinutes } from '../state/clock.js';
import { paths } from '../state/router.js';
import { minutes, plural } from './format.js';
import { html } from './html.js';
import { codeMark, positionMark, stackGlyph } from './parts.js';

export const waitOf = (truck) => truck.waited + elapsedMinutes();

/** Camiones por antigüedad: el que más lleva, primero. */
export function gateView(store) {
    const trucks = [...store.state.trucks].sort((a, b) => b.waited - a.waited);
    if (trucks.length === 0) return html`<h1>Nadie espera en puerta</h1><p class="lead">Todos los retiros de esta mañana han salido.</p>${resetButton(store)}`;
    const late = trucks.filter((t) => waitOf(t) >= TURN_LIMIT_MIN).length;
    return html`
        <h1>${plural(trucks.length, 'camión espera', 'camiones esperan')}</h1>
        <p class="lead">${late ? html`${late === 1 ? 'Uno pasa' : `${late} pasan`} de los ${TURN_LIMIT_MIN} minutos de turno.` : 'Todos dentro de su turno.'}</p>
        <ul class="rows">
            ${trucks.map((truck) => truckRow(store, truck))}
        </ul>
        ${resetButton(store)}`;
}

const resetButton = (store) => (store.canUndo ? html`<button class="button button-quiet reset" type="button" data-action="reset">Volver al estado inicial del ejemplo</button>` : '');

function truckRow(store, truck) {
    const container = store.container(truck.code);
    const over = blockersOf(store.state.yard, container).length;
    const order = store.orderFor(truck.code);
    const wait = waitOf(truck);
    return html`
        <li>
            <a class="row" href="${paths.container(truck.code)}">
                ${stackGlyph(store.state.yard, container)}
                <span class="row-main">
                    <strong translate="no">${truck.plate}</strong>
                    ${positionMark(container)}
                    ${codeMark(truck.code)}
                </span>
                <span class="row-side">
                    <span class="wait" data-late="${wait >= TURN_LIMIT_MIN}">${minutes(wait)}</span>
                    <span class="row-note">${order ? `En ${order.crane}` : over ? `Quitar ${over}` : 'Libre arriba'}</span>
                </span>
            </a>
        </li>`;
}
