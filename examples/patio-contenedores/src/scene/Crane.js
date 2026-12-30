import { CanvasTexture, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { ROWS, ROW_PITCH } from '../domain/layout.js';
import { KIND, PartBuilder } from './PartBuilder.js';

const PAINT = '#c4933f';
const PAINT_DARK = '#9c7430';
const STEEL = '#6d7476';
const RUBBER = '#2b2d2d';
const PALE = '#dfe1dc';

const FRONT = 7;
const BACK = -ROWS * ROW_PITCH - 1.6;
const LEG_X = 5.6;
const BEAM_Y = 18.6;
export const TRAVEL_Y = 15.6; // altura del bastidor con la carga pasando sobre cuatro alturas
const TROLLEY_Y = BEAM_Y + 0.9;

/** Grúa pórtico sobre neumáticos: corre por x, el carro cruza en z y el bastidor sube y baja. */
export class Crane {
    group = new Group();
    #trolley = new Group();
    #spreader = new Group();
    #cables = [];

    constructor(block, material) {
        this.block = block;
        this.group.position.z = block.z;
        this.group.add(shadowed(createPortal(), material), this.#trolley, ...createNumbers(block.crane));
        this.#trolley.add(shadowed(createTrolley(), material), this.#spreader);
        this.#spreader.add(shadowed(createSpreader(), material));

        const cable = new PartBuilder().paint('#3c4142').rod([0, 0, 0], [0, 1, 0], 0.035, 5).build();
        for (const x of [-1.5, 1.5]) {
            for (const z of [-0.7, 0.7]) {
                const mesh = shadowed(cable, material);
                mesh.position.set(x, 0, z);
                this.#cables.push(mesh);
                this.#trolley.add(mesh);
            }
        }
        this.set({ x: 0, z: 0, y: TRAVEL_Y });
    }

    /** z en metros del patio; y es la cara inferior del bastidor, o sea, el techo de lo que coge. */
    set(pose) {
        this.pose = { ...this.pose, ...pose };
        const { x, y, z } = this.pose;
        this.group.position.x = x;
        this.#trolley.position.z = z - this.block.z;
        this.#spreader.position.y = y;
        for (const cable of this.#cables) {
            cable.position.y = y + 0.9;
            cable.scale.y = TROLLEY_Y - y - 0.9;
        }
    }
}

function shadowed(geometry, material) {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
}

function createPortal() {
    const part = new PartBuilder();
    for (const z of [FRONT, BACK]) {
        part.paint(PAINT);
        part.box(0, 1.75, z, LEG_X * 2 + 2.4, 0.8, 0.85, 0.06);
        for (const x of [-LEG_X, LEG_X]) {
            part.box(x, 10.1, z, 0.78, 16, 0.92, 0.06);
            // Cartelas en la unión con la viga
            part.box(x, 17.2, z, 1.15, 1.3, 1.05, 0.12);
            part.box(x, 2.6, z, 1.15, 1, 1.05, 0.12);
        }
        part.box(0, BEAM_Y - 0.9, z, LEG_X * 2, 0.6, 0.5, 0.04);
        addWheels(part, z);
    }
    for (const x of [-LEG_X, LEG_X]) {
        part.paint(PAINT).box(x, BEAM_Y, (FRONT + BACK) / 2, 0.85, 1.25, FRONT - BACK + 2.2, 0.06);
        part.paint(PAINT_DARK).box(x, BEAM_Y + 0.68, (FRONT + BACK) / 2, 0.28, 0.12, FRONT - BACK + 1.8);
        const outside = x + Math.sign(x) * 0.95;
        part.paint(STEEL).box(outside, BEAM_Y - 0.35, (FRONT + BACK) / 2, 0.95, 0.06, FRONT - BACK + 1.8);
        addRail(part, outside + Math.sign(x) * 0.45, BEAM_Y - 0.32, BACK - 0.8, FRONT + 0.8);
    }
    addStairs(part);
    // Grupo electrógeno y armario eléctrico
    part.paint(PALE).box(-1.6, 3.05, BACK - 0.1, 4.2, 1.8, 1.5, 0.07);
    part.paint('#aab0ae');
    for (let i = 0; i < 9; i++) part.box(-3.2 + i * 0.2, 3.1, BACK + 0.67, 0.08, 1.1, 0.05);
    part.paint(PALE).box(2.4, 2.95, FRONT + 0.05, 2, 1.55, 0.95, 0.05);
    part.paint(STEEL).rod([-3.1, 3.9, BACK - 0.3], [-3.1, 5.1, BACK - 0.3], 0.11, 8, true);
    return part.build();
}

function addWheels(part, z) {
    for (const x of [-LEG_X - 0.55, LEG_X + 0.55]) {
        part.paint(PAINT_DARK).box(x, 1.32, z, 2.9, 0.34, 0.5, 0.04);
        for (const offset of [-0.85, 0.85]) {
            part.paint(RUBBER, KIND.rubber).rod([x + offset, 0.76, z - 0.32], [x + offset, 0.76, z + 0.32], 0.76, 20, true);
            part.paint('#c9ccc7').rod([x + offset, 0.76, z - 0.35], [x + offset, 0.76, z + 0.35], 0.36, 14, true);
            part.paint(STEEL).rod([x + offset, 0.76, z - 0.4], [x + offset, 0.76, z + 0.4], 0.13, 8, true);
        }
    }
}

function addRail(part, x, y, z0, z1) {
    part.paint('#e6cf97');
    for (const height of [0.55, 1.08]) part.rod([x, y + height, z0], [x, y + height, z1], 0.028, 5);
    for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 16) part.rod([x, y, z], [x, y + 1.08, z], 0.028, 5);
}

/** Escalera en zigzag por la pata delantera izquierda. */
function addStairs(part) {
    const flights = 5;
    const rise = (BEAM_Y - 2.6) / flights;
    const [x, z] = [-LEG_X - 0.95, FRONT];
    for (let i = 0; i < flights; i++) {
        const y = 2.2 + i * rise;
        const direction = i % 2 ? -1 : 1;
        const steps = 11;
        part.paint(STEEL);
        for (let s = 0; s < steps; s++) part.box(x, y + (s / steps) * rise, z + direction * (s / steps - 0.5) * 2.4, 0.72, 0.04, 0.25);
        part.box(x, y + rise, z + direction * 1.5, 0.8, 0.05, 0.75);
        part.paint('#e6cf97');
        for (const side of [-0.38, 0.38]) {
            part.rod([x + side, y + 0.9, z - direction * 1.2], [x + side, y + rise + 0.9, z + direction * 1.2], 0.026, 5);
            part.rod([x + side, y, z - direction * 1.2], [x + side, y + rise, z + direction * 1.2], 0.045, 5);
        }
    }
}

function createTrolley() {
    const part = new PartBuilder();
    const y = TROLLEY_Y;
    part.paint('#7e8687').box(0, y + 0.05, 0, LEG_X * 2 + 0.5, 0.4, 0.42, 0.04);
    for (const z of [-1.5, 1.5]) part.paint(STEEL).box(0, y + 0.02, z, LEG_X * 2 + 0.7, 0.5, 0.36, 0.04);
    part.paint(PALE).box(-1.8, y + 1.05, 0, 3.6, 1.55, 2.4, 0.08);
    part.paint('#b7bcb9').box(2.3, y + 0.62, 0, 2.2, 0.75, 2.2, 0.06);
    part.paint('#4b5355').rod([1.6, y + 1.2, 0], [3.2, y + 1.2, 0], 0.46, 16, true);
    for (const z of [-1.7, 1.7]) {
        part.paint('#e6cf97').rod([-4.6, y + 1.3, z], [4.6, y + 1.3, z], 0.028, 5);
        for (let x = -4.6; x <= 4.61; x += 1.15) part.rod([x, y + 0.2, z], [x, y + 1.3, z], 0.028, 5);
    }
    // Cabina colgada, con el suelo de cristal del gruista
    const [cx, cy, cz] = [-3.9, y - 1.75, 2.1];
    part.paint(PALE).box(cx, cy + 0.98, cz, 1.7, 0.28, 2, 0.06);
    part.box(cx, cy - 0.88, cz - 0.1, 1.55, 0.16, 1.7, 0.04);
    part.paint('#26343a', KIND.glass).box(cx, cy + 0.02, cz, 1.56, 1.66, 1.84, 0.05);
    part.paint(PALE);
    for (const x of [-0.8, 0.8]) for (const z of [-0.94, 0.94]) part.box(cx + x, cy, cz + z, 0.09, 1.8, 0.09);
    part.paint(STEEL).box(cx, y - 0.35, cz - 0.5, 0.5, 0.75, 0.3);
    return part.build();
}

function createSpreader() {
    const part = new PartBuilder();
    part.paint(PAINT);
    for (const z of [-0.42, 0.42]) part.box(0, 0.32, z, 11.6, 0.3, 0.24, 0.03);
    part.paint(PAINT_DARK).box(0, 0.42, 0, 3.8, 0.5, 1.5, 0.05);
    for (const x of [-5.95, 5.95]) {
        part.paint(PAINT).box(x, 0.24, 0, 0.32, 0.34, 2.42, 0.03);
        for (const z of [-1.13, 1.13]) {
            part.paint(STEEL).box(x, 0.06, z, 0.22, 0.14, 0.2, 0.02);
            part.paint(PAINT_DARK).box(x + Math.sign(x) * 0.16, -0.08, z, 0.05, 0.42, 0.24);
        }
    }
    part.paint(STEEL).box(0, 0.84, 0, 3.4, 0.26, 1.7, 0.04);
    return part.build();
}

function createNumbers(name) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.font = '800 56px "Sofia Sans Semi Condensed", "Arial Narrow", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#23292a';
    ctx.fillText(name, 128, 36);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 8;
    const material = new MeshStandardMaterial({ map, transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 });
    const front = new Mesh(new PlaneGeometry(2.8, 0.7), material);
    front.position.set(-1.6, 1.76, FRONT + 0.44);
    const side = new Mesh(new PlaneGeometry(4, 1), material);
    side.rotation.y = -Math.PI / 2;
    side.position.set(-LEG_X - 0.44, BEAM_Y, FRONT - 5);
    return [front, side];
}
