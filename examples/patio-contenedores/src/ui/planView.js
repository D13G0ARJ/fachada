import { BLOCKS, ROWS, SLOTS, bayNumber, twoDigits } from '../domain/layout.js';
import { bayLabel } from '../domain/yard.js';
import { paths } from '../state/router.js';
import { html } from './html.js';

/** El patio en planta, sin 3D: cada casilla es una pila y su número, la altura. */
export function planView(store, selectedCode) {
    const { yard, trucks } = store.state;
    const wanted = new Set(trucks.map((t) => t.code));
    const selected = store.container(selectedCode);
    const stacks = new Map();
    for (const c of yard) {
        const key = [c.block, c.slot, c.half, c.row].join();
        const stack = stacks.get(key) ?? stacks.set(key, []).get(key);
        stack.push(c);
    }
    const slotHalves = (block, slot) => (yard.some((c) => c.block === block && c.slot === slot && c.half !== null) ? [0, 1] : [null]);

    return html`
        <p class="plan-key"><span>El número es la altura de la pila; el color, el del contenedor de arriba</span><span><i data-mark="wanted"></i>lo pide un camión</span><span><i data-mark="alert"></i>fuera de temperatura</span></p>
        ${BLOCKS.map(
            (block) => html`
                <section class="plan-block" aria-label="Bloque ${block.id}">
                    <h2>${block.id}<small>${block.crane}</small></h2>
                    <div class="plan-grid">
                        ${Array.from({ length: ROWS }, (_, i) => ROWS - i).map(
                            (row) => html`<span class="plan-row">${row}</span>
                                ${Array.from({ length: SLOTS }, (_, slot) => html`<div class="plan-slot">${slotHalves(block.id, slot).map((half) => stackCell({ stack: stacks.get([block.id, slot, half, row].join()) ?? [], wanted, selected, store }))}</div>`)}`,
                        )}
                        <span></span>
                        ${Array.from({ length: SLOTS }, (_, slot) => html`<div class="plan-slot plan-bays">${slotHalves(block.id, slot).map((half) => html`<span>${twoDigits(bayNumber(slot, half))}</span>`)}</div>`)}
                    </div>
                </section>`,
        )}`;
}

function stackCell({ stack, wanted, selected, store }) {
    if (stack.length === 0) return html`<span class="plan-cell plan-empty"></span>`;
    const pick = stack.find((c) => wanted.has(c.code)) ?? stack.find((c) => store.reefers.get(c.code)?.fault) ?? stack.at(-1);
    const mark = wanted.has(pick.code) ? 'wanted' : store.reefers.get(pick.code)?.fault ? 'alert' : '';
    const current = selected && stack.includes(selected);
    const label = `Bloque ${pick.block}, bahía ${bayLabel(pick)}, fila ${pick.row}: ${stack.length} de alto${mark === 'wanted' ? ', lo pide un camión' : mark === 'alert' ? ', temperatura fuera de rango' : ''}`;
    return html`<a class="plan-cell" href="${paths.container(pick.code)}" data-mark="${mark}" style="--paint:${stack.at(-1).paint}" aria-label="${label}" ${current ? html`aria-current="true"` : ''}>${stack.length}</a>`;
}
