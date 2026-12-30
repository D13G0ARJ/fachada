import { createRandom } from './random.js';
import { bayLabel } from './yard.js';

const CARGO = [
    { name: 'Merluza congelada', set: -20 },
    { name: 'Gamba cocida', set: -18 },
    { name: 'Pl\u00e1tano', set: 13.3 },
    { name: 'Fresa', set: 0.5 },
    { name: 'Aguacate', set: 5 },
    { name: 'Carne envasada', set: -1.2 },
    { name: 'C\u00edtricos', set: 4 },
];
export const TOLERANCE = 1.5;
const HISTORY_POINTS = 25; // media hora entre lecturas, doce horas

/** Un registro por refrigerado: consigna, lectura, toma e historial. Tres llegan con problema. */
export function createReefers(yard) {
    const random = createRandom(733);
    const reefers = yard.filter((c) => c.iso === '45R1');
    const faults = pickFaults(reefers);
    return new Map(
        reefers.map((c) => {
            const cargo = random.pick(CARGO);
            const fault = faults.get(c.code) ?? null;
            const history = createHistory(random, cargo.set, fault);
            return [
                c.code,
                { code: c.code, cargo: cargo.name, set: cargo.set, now: history.at(-1), history, fault, plug: `${bayLabel(c)}-${c.row}${c.tier}` },
            ];
        }),
    );
}

function pickFaults(reefers) {
    const at = (slot, row) => reefers.filter((c) => c.slot === slot && c.row === row).sort((a, b) => b.tier - a.tier)[0];
    return new Map([
        [at(1, 1).code, { kind: 'power', since: 95, rise: 4.6 }],
        [at(3, 2).code, { kind: 'drift', since: 210, rise: 2.7 }],
        [at(4, 1).code, { kind: 'drift', since: 130, rise: 1.9 }],
    ]);
}

function createHistory(random, set, fault) {
    return Array.from({ length: HISTORY_POINTS }, (_, i) => {
        const minutesAgo = (HISTORY_POINTS - 1 - i) * 30;
        const drift = fault && minutesAgo < fault.since ? fault.rise * (1 - minutesAgo / fault.since) ** 0.8 : 0;
        return Math.round((set + Math.sin(i * 1.9) * 0.22 + random.range(-0.12, 0.12) + drift) * 10) / 10;
    });
}

export const deviation = (reefer) => Math.abs(reefer.now - reefer.set);
export const isAlert = (reefer) => reefer.fault !== null;
