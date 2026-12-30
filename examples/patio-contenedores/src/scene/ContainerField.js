import { Color, Group, InstancedBufferAttribute, InstancedMesh, Matrix4 } from 'three';
import { TYPES } from '../domain/catalog.js';
import { WIDTH, centerX, rowZ } from '../domain/layout.js';
import { containerGeometry, decalGeometry } from './containerGeometry.js';
import { brandCell, codeCell, createDecalAtlas, createDecalMaterial } from './decals.js';
import { createContainerMaterial } from './paintMaterial.js';

const matrix = new Matrix4();

/** Todos los contenedores: una malla por tipo y un registro con el sitio de cada uno. */
export class ContainerField {
    group = new Group();
    #items = new Map();
    #meshes = [];

    constructor(yard) {
        const atlas = createDecalAtlas(yard.map((c) => c.code));
        const paint = createContainerMaterial();
        this.#meshes = Object.keys(TYPES).map((iso) => this.#createType(iso, yard, atlas, paint));
        this.disposables = [atlas, paint];
        this.place(yard);
    }

    #createType(iso, yard, atlas, paint) {
        const spec = { ...TYPES[iso], reefer: iso === '45R1' };
        const list = yard.filter((c) => c.iso === iso);
        const body = new InstancedMesh(containerGeometry(spec), paint, list.length);
        const marks = new InstancedMesh(decalGeometry(spec), createDecalMaterial(atlas, iso, spec.reefer), list.length);
        const state = new InstancedBufferAttribute(new Float32Array(list.length * 3), 3);
        const cells = new InstancedBufferAttribute(new Float32Array(list.length * 4), 4);
        const color = new Color();

        list.forEach((c, i) => {
            state.setXYZ(i, 0, c.wear, 0);
            cells.setXYZW(i, ...codeCell(yard.indexOf(c)), ...brandCell(c.line));
            body.setColorAt(i, color.set(c.paint).multiplyScalar(0.92 + c.wear * 0.16));
            marks.setColorAt(i, color.set(c.ink));
            this.#items.set(c.code, { body, state, index: i, height: spec.height, length: spec.length, x: 0, y: 0, z: 0, home: null, dim: 0, visible: true });
        });
        marks.instanceMatrix = body.instanceMatrix;
        for (const mesh of [body, marks]) {
            mesh.geometry.setAttribute('aState', state);
            mesh.frustumCulled = false;
            this.group.add(mesh);
        }
        marks.geometry.setAttribute('aCells', cells);
        body.castShadow = body.receiveShadow = marks.receiveShadow = true;
        marks.renderOrder = 1;
        return { body, state };
    }

    /** Coloca cada contenedor donde dice el patio. Los que ya no están, desaparecen. */
    place(yard) {
        const present = new Set(yard.map((c) => c.code));
        for (const [code, item] of this.#items) if (!present.has(code)) this.setVisible(code, false);
        const ordered = [...yard].sort((a, b) => a.tier - b.tier);
        const tops = new Map();
        for (const c of ordered) {
            const key = `${c.block}${c.slot}${c.half}${c.row}`;
            const y = tops.get(key) ?? 0;
            const item = this.#items.get(c.code);
            tops.set(key, y + item.height);
            // Nadie apila al milímetro
            const nudge = (c.wear - 0.5) * 0.09;
            item.home = { x: centerX(c) + nudge, y, z: rowZ(c.block, c.row) + nudge * 0.6 };
            item.visible = true;
            this.move(c.code, item.home);
        }
        this.commit();
    }

    get(code) {
        return this.#items.get(code);
    }

    codes() {
        return this.#items.keys();
    }

    move(code, { x, y, z }) {
        const item = this.#items.get(code);
        Object.assign(item, { x, y, z });
        item.body.setMatrixAt(item.index, matrix.makeScale(item.visible ? 1 : 0, item.visible ? 1 : 0, item.visible ? 1 : 0).setPosition(x, item.visible ? y : -50, z));
    }

    setVisible(code, visible) {
        const item = this.#items.get(code);
        item.visible = visible;
        this.move(code, item);
    }

    setDim(code, dim) {
        const item = this.#items.get(code);
        item.dim = dim;
        item.state.setX(item.index, dim);
    }

    /** Tiñe de alarma un refrigerado con problema: es blanco y, sin esto, se pierde entre los atenuados. */
    setAlarm(code, on) {
        const item = this.#items.get(code);
        item.state.setZ(item.index, on ? 1 : 0);
    }

    commit() {
        for (const { body, state } of this.#meshes) {
            body.instanceMatrix.needsUpdate = true;
            state.needsUpdate = true;
        }
    }

    /** Qué contenedor toca un rayo. Son cajas alineadas: basta con la cuenta de entrada y salida. */
    pick(ray) {
        let best = null;
        let nearest = Infinity;
        for (const [code, item] of this.#items) {
            if (!item.visible) continue;
            const distance = hitBox(ray, item);
            if (distance < nearest) [best, nearest] = [code, distance];
        }
        return best;
    }
}

function hitBox({ origin, direction }, { x, y, z, length, height }) {
    let [enter, exit] = [0, Infinity];
    const slabs = [
        [origin.x, direction.x, x - length / 2, x + length / 2],
        [origin.y, direction.y, y, y + height],
        [origin.z, direction.z, z - WIDTH / 2, z + WIDTH / 2],
    ];
    for (const [from, step, low, high] of slabs) {
        const [a, b] = [(low - from) / step, (high - from) / step];
        enter = Math.max(enter, Math.min(a, b));
        exit = Math.min(exit, Math.max(a, b));
    }
    return enter <= exit ? enter : Infinity;
}
