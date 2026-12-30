import { BLOCKS, QUEUE_LANES, ROWS, ROW_PITCH, SLOTS, SLOT_PITCH } from '../domain/layout.js';
import { KIND, PartBuilder } from './PartBuilder.js';

const STEEL = '#8f9896';
const RAIL = '#e0c68b';
const GATE_X = 6;

/** Garita, torres de luz y bastidores de refrigerados: lo que no se mueve, en una sola malla. */
export function structuresGeometry() {
    const part = new PartBuilder();
    addGate(part);
    const reefers = BLOCKS.find((b) => b.kind === 'reefer');
    for (let slot = 0; slot < SLOTS; slot++) addReeferRack(part, slot * SLOT_PITCH, reefers.z);
    for (const [x, z] of [[-10, -24], [97, -24], [-10, -54], [97, -54], [97, 11]]) addMast(part, x, z);
    addBarriers(part);
    return part.build();
}

function addGate(part) {
    const [z0, z1] = [QUEUE_LANES[0] - 3.6, QUEUE_LANES[1] + 3.6];
    const middle = (z0 + z1) / 2;
    part.paint('#e6e6df').box(GATE_X, 6.35, middle, 9, 0.42, z1 - z0 + 1.6, 0.06);
    part.paint('#c9cbc5').box(GATE_X, 6.62, middle, 8.3, 0.14, z1 - z0 + 0.9, 0.02);
    part.paint('#7f8886');
    for (let i = 0; i < 6; i++) part.box(GATE_X - 3.6 + i * 1.44, 6.76, middle, 0.12, 0.16, z1 - z0 + 0.5);
    part.paint('#5b6462');
    for (const z of [z0, middle, z1]) {
        for (const x of [-3.2, 3.2]) part.box(GATE_X + x, 3.1, z, 0.26, 6.1, 0.26, 0.03);
        part.paint('#c7c8c1').box(GATE_X, 0.12, z, 8.6, 0.24, 1.3, 0.05).paint('#5b6462');
    }
    for (const z of [z0, middle, z1]) {
        part.paint('#d9dad4').box(GATE_X, 0.75, z, 2.5, 1.05, 1.12, 0.04);
        part.paint('#26363c', KIND.glass).box(GATE_X, 1.8, z, 2.4, 1.1, 1.04, 0.02);
        part.paint('#d9dad4').box(GATE_X, 2.48, z, 2.8, 0.2, 1.4, 0.04);
    }
    for (const z of QUEUE_LANES) {
        const post = z + 1.75;
        part.paint('#c4933f').box(GATE_X + 4.6, 0.65, post, 0.36, 1.1, 0.36, 0.04);
        for (let i = 0; i < 8; i++) part.paint(i % 2 ? '#a2402f' : '#efece2').box(GATE_X + 4.6, 1.12, post - 0.25 - i * 0.44, 0.08, 0.12, 0.44);
        part.paint('#2b3232').box(GATE_X + 4.4, 5.6, z, 0.3, 0.7, 1.5, 0.04);
        part.paint('#58c08d', KIND.glass).box(GATE_X + 4.57, 5.6, z, 0.04, 0.4, 0.4);
    }
}

/** Pasarelas entre bahías con las tomas eléctricas, por donde pasa quien revisa temperaturas. */
function addReeferRack(part, x, z) {
    const [z0, z1] = [z - ROWS * ROW_PITCH - 0.2, z + 0.1];
    for (let level = 0; level < 3; level++) {
        const y = level * 2.9;
        if (level > 0) part.paint(STEEL).box(x, y, (z0 + z1) / 2, 0.66, 0.07, z1 - z0);
        part.paint(RAIL);
        for (const h of [0.55, 1.05]) part.rod([x + 0.3, y + h, z0], [x + 0.3, y + h, z1], 0.024, 5);
        for (let row = 0; row < ROWS; row++) {
            const rowZ = z - (row + 0.5) * ROW_PITCH;
            part.paint('#3f6272').box(x + 0.22, y + 1.35, rowZ, 0.16, 0.42, 0.34, 0.02);
            part.paint('#2b2f30').rod([x + 0.28, y + 1.2, rowZ], [x + 0.34, y + 0.5, rowZ + 0.35], 0.03, 5);
        }
    }
    part.paint(STEEL);
    for (let row = 0; row <= ROWS; row++) part.box(x, 4.3, z - row * ROW_PITCH - 0.02, 0.1, 8.6, 0.1);
    for (let i = 0; i < 20; i++) part.box(x, i * 0.3, z1 + 0.35 + (i % 10) * 0.22, 0.6, 0.04, 0.24);
}

function addMast(part, x, z) {
    part.paint('#a9b0ad').box(x, 0.35, z, 1.1, 0.7, 1.1, 0.06);
    part.rod([x, 0.6, z], [x, 24, z], 0.17, 10);
    part.paint('#6f7876').rod([x, 23.4, z], [x, 23.6, z], 1, 16, true);
    part.paint('#e9e8dd');
    for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        part.box(x + Math.cos(angle) * 1.05, 23.35, z + Math.sin(angle) * 1.05, 0.5, 0.24, 0.5, 0.03);
    }
}

/** Defensas de hormigón a pie de las torres y en las cabeceras. */
function addBarriers(part) {
    for (const block of BLOCKS) {
        for (const x of [-3.6, SLOTS * SLOT_PITCH + 3.6]) {
            for (const z of [block.z - 2, block.z - 15.4]) {
                part.paint('#d8d7ce').box(x, 0.45, z, 0.5, 0.9, 2.6, 0.12);
                part.paint('#c4933f').box(x, 0.62, z, 0.52, 0.18, 2.2);
            }
        }
    }
}
