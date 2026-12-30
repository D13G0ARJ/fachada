import { blockersOf } from '../domain/plan.js';
import { searchYard } from '../domain/search.js';
import { paths } from '../state/router.js';
import { plural } from './format.js';
import { html } from './html.js';
import { codeMark, positionMark, stackGlyph } from './parts.js';

export function searchView(store, query) {
    if (query.replace(/\s/g, '').length < 2) return html`<h1>Buscar</h1><p class="lead">Escribe al menos dos caracteres del código, la matrícula o la posición, por ejemplo «A 10 2».</p>`;
    const { total, items } = searchYard(store.state.yard, store.state.trucks, query);
    if (total === 0) return html`<h1>Nada con «${query}»</h1><p class="lead">Prueba solo con las seis cifras del código, sin las letras ni el dígito de control.</p>`;
    return html`
        <h1>${plural(total, 'contenedor', 'contenedores')}</h1>
        <p class="lead">${total > items.length ? `Se ven los ${items.length} primeros. Añade otra cifra para afinar.` : 'Toca uno para verlo en el patio.'}</p>
        <ul class="rows">
            ${items.map(({ container, truck }) => {
                const over = blockersOf(store.state.yard, container).length;
                return html`<li><a class="row" href="${paths.container(container.code)}">
                    ${stackGlyph(store.state.yard, container)}
                    <span class="row-main">${codeMark(container.code)}${positionMark(container)}</span>
                    <span class="row-side"><span class="row-note">${over ? `${over} encima` : 'Libre arriba'}</span>${truck ? html`<span class="row-note" translate="no">${truck.plate}</span>` : ''}</span>
                </a></li>`;
            })}
        </ul>`;
}
