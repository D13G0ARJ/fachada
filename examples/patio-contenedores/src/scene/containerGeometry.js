import { BufferAttribute, BufferGeometry } from 'three';
import { WIDTH } from '../domain/layout.js';
import { KIND, PartBuilder } from './PartBuilder.js';

const HALF = WIDTH / 2;
const PANEL_INSET = 0.045;
const WHITE = '#ffffff'; // el color de verdad llega por instancia

/** Cuerpo de un contenedor centrado en x y z, apoyado en y = 0, con las puertas hacia -x. */
export function containerGeometry({ length, height, reefer }) {
    const part = new PartBuilder();
    const end = length / 2;
    const wall = reefer ? KIND.ribbed : KIND.corrugated;

    part.paint(WHITE);
    for (const x of [-1, 1]) for (const z of [-1, 1]) part.box(x * (end - 0.08), height / 2, z * (HALF - 0.075), 0.16, height, 0.15, 0.018);
    for (const z of [-1, 1]) {
        part.box(0, height - 0.05, z * (HALF - 0.04), length - 0.3, 0.09, 0.08, 0.012);
        part.box(0, 0.085, z * (HALF - 0.05), length - 0.3, 0.16, 0.1, 0.015);
    }
    for (const x of [-1, 1]) {
        part.box(x * (end - 0.06), height - 0.07, 0, 0.12, 0.13, WIDTH - 0.28);
        part.box(x * (end - 0.06), 0.09, 0, 0.12, 0.17, WIDTH - 0.28);
    }

    part.paint('#8d8b87', KIND.casting);
    for (const x of [-1, 1]) for (const y of [0.06, height - 0.055]) for (const z of [-1, 1]) part.box(x * (end - 0.085), y, z * (HALF - 0.08), 0.185, 0.122, 0.172, 0.01);

    part.paint(WHITE, wall);
    const [z, y0, y1] = [HALF - PANEL_INSET, 0.15, height - 0.08];
    part.quad([-end + 0.15, y0, z], [end - 0.15, y0, z], [end - 0.15, y1, z], [-end + 0.15, y1, z]);
    part.quad([end - 0.15, y0, -z], [-end + 0.15, y0, -z], [-end + 0.15, y1, -z], [end - 0.15, y1, -z]);
    const roof = height - 0.025;
    part.quad([-end + 0.1, roof, z], [end - 0.1, roof, z], [end - 0.1, roof, -z], [-end + 0.1, roof, -z]);
    part.quad([end - 0.05, y0, z], [end - 0.05, y0, -z], [end - 0.05, y1, -z], [end - 0.05, y1, z]);

    part.paint('#4b4a46', KIND.rubber).quad([-end, 0.02, -HALF], [end, 0.02, -HALF], [end, 0.02, HALF], [-end, 0.02, HALF]);
    if (length < 7) {
        for (const x of [-1, 1]) for (const s of [-1, 1]) part.box(x * 1.02, 0.085, s * (HALF - 0.004), 0.36, 0.115, 0.012);
    }

    if (reefer) addMachinery(part, -end, height);
    else addDoors(part, -end, height);
    return part.build();
}

function addDoors(part, x, height) {
    const face = x + 0.045;
    const [y0, y1] = [0.17, height - 0.13];
    part.paint(WHITE, KIND.door).quad([face, y0, -HALF + 0.14], [face, y0, HALF - 0.14], [face, y1, HALF - 0.14], [face, y1, -HALF + 0.14]);

    part.paint('#c9c7c1', KIND.casting);
    for (const z of [-0.86, -0.36, 0.36, 0.86]) {
        part.rod([x - 0.005, 0.1, z], [x - 0.005, height - 0.07, z], 0.021, 7);
        for (const y of [0.115, height - 0.085]) part.box(x - 0.004, y, z, 0.05, 0.085, 0.11);
        for (const y of [height * 0.36, height * 0.66]) part.box(x + 0.012, y, z, 0.045, 0.05, 0.1);
    }
    for (const [z, direction] of [[-0.86, 1], [-0.36, -1], [0.36, 1], [0.86, -1]]) {
        part.box(x - 0.03, 1.14 + Math.abs(z) * 0.08, z + direction * 0.17, 0.022, 0.035, 0.36);
        part.box(x - 0.012, 1.14 + Math.abs(z) * 0.08, z + direction * 0.3, 0.04, 0.12, 0.07);
    }
    part.paint(WHITE);
    for (const side of [-1, 1]) for (const y of [0.42, 1.0, 1.6, height - 0.38]) part.box(x + 0.012, y, side * (HALF - 0.15), 0.06, 0.13, 0.12);
}

function addMachinery(part, x, height) {
    const face = x + 0.03;
    const panel = (y, z, h, w, depth = 0.04, bevel = 0.012) => part.box(face - depth / 2 + 0.02, y, z, depth, h, w, bevel);
    part.paint('#c4c8c5');
    panel(height - 0.52, 0, 0.66, 1.98);
    part.paint('#aeb4b1');
    panel(height - 0.52, -0.55, 0.42, 0.62, 0.07);
    panel(height - 0.52, 0.55, 0.42, 0.62, 0.07);
    part.paint('#3a4143');
    panel(1.38, -0.32, 0.86, 1.24, 0.03);
    panel(0.52, 0.08, 0.6, 1.75, 0.02);
    part.paint('#d5d8d4');
    for (let i = 0; i < 9; i++) panel(1.02 + i * 0.09, -0.32, 0.03, 1.14, 0.06, 0);
    part.paint('#80898a');
    part.rod([face - 0.02, 0.5, -0.4], [face - 0.08, 0.5, -0.4], 0.21, 12, true);
    part.rod([face - 0.03, 0.42, 0.34], [face - 0.03, 0.42, 0.86], 0.12, 10, true);
    part.paint('#eceeea');
    panel(1.36, 0.66, 0.84, 0.56, 0.1, 0.02);
    part.paint('#26302f', KIND.screen);
    part.box(face - 0.09, 1.5, 0.66, 0.02, 0.17, 0.34);
}

/** Rótulos: qué recuadro del atlas lleva cada uno. */
export const DECAL = { code: 0, brand: 1, type: 2 };
const LIFT = 0.012;

/** Planos con el código, el tipo y la línea, pegados a la chapa. Comparten matriz con el cuerpo. */
export function decalGeometry({ length, height, reefer }) {
    const data = { position: [], normal: [], uv: [], aTan: [], aDecal: [], aAlong: [] };
    const add = (corners, normal, tangent, kind, along) => {
        const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]];
        for (const i of [0, 1, 2, 0, 2, 3]) {
            data.position.push(...corners[i]);
            data.normal.push(...normal);
            data.aTan.push(...tangent);
            data.uv.push(...uvs[i]);
            data.aDecal.push(kind);
            data.aAlong.push(along[uvs[i][0]]);
        }
    };
    const end = length / 2;
    const z = HALF - PANEL_INSET + LIFT;
    const side = (s, x0, x1, y0, y1, kind) =>
        add([[s * x0, y0, s * z], [s * x1, y0, s * z], [s * x1, y1, s * z], [s * x0, y1, s * z]], [0, 0, s], [s, 0, 0], kind, [x0 + end - 0.15, x1 + end - 0.15]);

    const brandWidth = length > 7 ? 6.6 : 3.9;
    const brandHeight = brandWidth * (150 / 1024);
    const middle = height * 0.54;
    for (const s of [-1, 1]) {
        side(s, end - 2.35, end - 0.35, height - 0.52, height - 0.24, DECAL.code);
        side(s, end - 2.35, end - 0.35, height - 0.82, height - 0.54, DECAL.type);
        side(s, -brandWidth / 2, brandWidth / 2, middle - brandHeight / 2, middle + brandHeight / 2, DECAL.brand);
    }
    const top = height - 0.025 + LIFT;
    add([[-end + 0.4, top, 0.98], [-end + 0.4, top, -0.98], [-end + 0.7, top, -0.98], [-end + 0.7, top, 0.98]].map((p) => p), [0, 1, 0], [0, 0, -1], DECAL.code, [0, 0]);
    if (!reefer) {
        const door = -end + 0.045 - LIFT;
        const label = (y, kind) => add([[door, y, 0.05], [door, y, 1.03], [door, y + 0.14, 1.03], [door, y + 0.14, 0.05]], [-1, 0, 0], [0, 0, 1], kind, [0, 0]);
        label(height - 0.44, DECAL.code);
        label(height - 0.62, DECAL.type);
    }

    const geometry = new BufferGeometry();
    const sizes = { position: 3, normal: 3, uv: 2, aTan: 3, aDecal: 1, aAlong: 1 };
    for (const [name, size] of Object.entries(sizes)) geometry.setAttribute(name, new BufferAttribute(new Float32Array(data[name]), size));
    return geometry;
}
