import { Vector3 } from 'three';

const point = new Vector3();

/** Rótulos HTML pegados a puntos de la escena: texto nítido y siempre legible. */
export class Labels {
    #items = [];

    constructor(host) {
        this.host = host;
    }

    /** items: [{ text, tone, anchor: () => ({x, y, z}) }] */
    set(items) {
        this.host.replaceChildren(
            ...items.map(({ text, tone }) => {
                const node = document.createElement('span');
                node.className = 'tag';
                node.dataset.tone = tone;
                node.textContent = text;
                return node;
            }),
        );
        this.#items = items.map((item, i) => ({ ...item, node: this.host.children[i] }));
    }

    update(camera, width, height) {
        for (const { node, anchor } of this.#items) {
            const { x, y, z, hidden } = anchor();
            point.set(x, y, z).project(camera);
            const visible = !hidden && point.z < 1 && Math.abs(point.x) < 1.05 && Math.abs(point.y) < 1.05;
            node.style.visibility = visible ? 'visible' : 'hidden';
            node.style.transform = `translate(${(((point.x + 1) / 2) * width).toFixed(1)}px, ${(((1 - point.y) / 2) * height).toFixed(1)}px) translate(-50%, -100%)`;
        }
    }
}
