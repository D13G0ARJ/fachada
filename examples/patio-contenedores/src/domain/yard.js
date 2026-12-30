import { LINES, REEFER_PAINTS, TYPES } from './catalog.js';
import { makeCode } from './iso6346.js';
import { BLOCKS, MAX_TIER, ROWS, SLOTS, bayNumber, twoDigits } from './layout.js';
import { createRandom } from './random.js';

const SEED = 20417;
const TWENTY_FOOT_SLOTS = { A: [3], B: [0, 4], R: [] };
/** Huecos que se dejan en cada bahía para poder remover sin sacar nada fuera. */
const FREE_CELLS = MAX_TIER + 1;

/** Genera los contenedores del ejemplo. Un contenedor sabe su sitio; la pila se deduce. */
export function createYard() {
    const random = createRandom(SEED);
    const departures = createRandom(SEED + 1);
    const used = new Set();
    const containers = [];

    for (const block of BLOCKS) {
        for (let slot = 0; slot < SLOTS; slot++) {
            const halves = TWENTY_FOOT_SLOTS[block.id].includes(slot) ? [0, 1] : [null];
            const heights = stackHeights(random, block);
            for (const half of halves) {
                heights.forEach((height, i) => {
                    // Bien apilado, lo de abajo sale más tarde
                    let leavesInDays = departures.int(4, 9);
                    for (let tier = 1; tier <= height; tier++) {
                        containers.push({ ...createContainer(random, used, { block, slot, half, row: i + 1, tier }), leavesInDays });
                        leavesInDays = Math.max(1, leavesInDays - departures.int(0, 2));
                    }
                });
            }
        }
    }
    return containers;
}

function stackHeights(random, block) {
    const top = block.kind === 'reefer' ? 3 : MAX_TIER;
    const heights = Array.from({ length: ROWS }, () => Math.min(top, Math.max(1, Math.round(random.range(1.6, top + 0.7)))));
    const limit = ROWS * MAX_TIER - FREE_CELLS;
    while (heights.reduce((a, b) => a + b) > limit) heights[random.int(0, ROWS - 1)] = 2;
    return heights;
}

function createContainer(random, used, { block, slot, half, row, tier }) {
    const reefer = block.kind === 'reefer';
    const line = random.pick(LINES);
    const iso = reefer ? '45R1' : half !== null ? '22G1' : random.next() < 0.45 ? '45G1' : '42G1';
    let code;
    do code = makeCode(line.owner, random.int(204000, 987000));
    while (used.has(code));
    used.add(code);

    random.next(); // reservado: cambiar el número de tiradas cambiaría el patio entero
    return {
        code,
        iso,
        line: line.name,
        paint: reefer ? random.pick(REEFER_PAINTS) : random.pick(line.paints),
        ink: reefer ? '#3a4a50' : line.ink,
        weight: Math.round(random.range(iso === '22G1' ? 8 : 12, TYPES[iso].maxGross - 1) * 10) / 10,
        block: block.id,
        slot,
        half,
        row,
        tier,
        wear: random.next(),
    };
}

export const sameBay = (a, b) => a.block === b.block && a.slot === b.slot && a.half === b.half;
export const bayOf = (yard, ref) => yard.filter((c) => sameBay(c, ref));
export const stackOf = (yard, ref, row = ref.row) => bayOf(yard, ref).filter((c) => c.row === row).sort((a, b) => a.tier - b.tier);
export const bayLabel = (c) => twoDigits(bayNumber(c.slot, c.half));
/** A 14 03 2: bloque, bahía, fila, altura. */
export const positionLabel = (c) => `${c.block} ${bayLabel(c)} ${twoDigits(c.row)} ${c.tier}`;
