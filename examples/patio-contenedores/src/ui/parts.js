import { splitCode } from '../domain/iso6346.js';
import { MAX_TIER } from '../domain/layout.js';
import { bayLabel, stackOf } from '../domain/yard.js';
import { html } from './html.js';

/** El dígito de control va recuadrado, como en la puerta del contenedor. */
export const codeMark = (code) => {
    const { owner, serial, check } = splitCode(code);
    return html`<span class="code" translate="no">${owner} ${serial.slice(0, 3)}<span class="code-gap"></span>${serial.slice(3)} <span class="code-check">${check}</span></span>`;
};

export const positionMark = (c) => html`<span class="position" translate="no">${c.block}<i></i>${bayLabel(c)}<i></i>${c.row}<i></i>${c.tier}</span>`;

/** La pila en pequeño: cuántos tiene encima se ve antes de leerlo. */
export function stackGlyph(yard, container) {
    const height = stackOf(yard, container).length;
    const boxes = Array.from({ length: MAX_TIER }, (_, i) => {
        const tier = MAX_TIER - i;
        const role = tier > height ? 'empty' : tier === container.tier ? 'target' : tier > container.tier ? 'over' : 'under';
        return html`<i data-role="${role}"></i>`;
    });
    return html`<span class="stack-glyph" aria-hidden="true">${boxes}</span>`;
}
