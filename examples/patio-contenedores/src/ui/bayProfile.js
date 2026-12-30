import { spacedCode } from '../domain/iso6346.js';
import { MAX_TIER, ROWS } from '../domain/layout.js';
import { bayLabel, bayOf } from '../domain/yard.js';
import { paths } from '../state/router.js';
import { html } from './html.js';

/**
 * La bahía vista de frente, como la dibuja un encargado: carril a la izquierda, filas 1 a 6 y cuatro alturas.
 * Los números son el orden en que se mueve cada uno; a trazos, dónde queda.
 */
export function bayProfile(yard, container, steps, done = 0) {
    const bay = bayOf(yard, container);
    const order = new Map(steps.map((step, i) => [step.code, i + 1]).slice(done));
    const destinations = new Map(steps.flatMap((step, i) => (step.to && i >= done ? [[`${step.to.row}-${step.to.tier}`, i + 1]] : [])));
    const cells = [];
    for (let tier = MAX_TIER; tier >= 1; tier--) {
        cells.push(html`<span class="bay-tier">${tier}</span>`);
        for (let row = 1; row <= ROWS; row++) {
            const box = bay.find((c) => c.row === row && c.tier === tier);
            const landing = destinations.get(`${row}-${tier}`);
            cells.push(box ? boxCell(box, container, order.get(box.code)) : html`<span class="bay-space" data-landing="${landing ?? ''}">${landing}</span>`);
        }
    }
    return html`
        <figure class="bay">
            <figcaption>Bahía ${bayLabel(container)}, vista desde el carril hacia dentro</figcaption>
            <div class="bay-grid">
                ${cells}
                <span class="bay-lane">Carril</span>
                ${Array.from({ length: ROWS }, (_, i) => html`<span class="bay-row">${i + 1}</span>`)}
            </div>
        </figure>`;
}

function boxCell(box, target, number) {
    const isTarget = box.code === target.code;
    const role = isTarget ? 'target' : number ? 'blocker' : 'other';
    const label = `${spacedCode(box.code)}, fila ${box.row}, altura ${box.tier}${number && !isTarget ? `, se mueve el ${number}` : ''}`;
    return html`<a class="bay-box" href="${paths.container(box.code)}" data-role="${role}" style="--paint:${box.paint};--mark:${box.ink}" aria-label="${label}" ${isTarget ? html`aria-current="true"` : ''}>${number}</a>`;
}
