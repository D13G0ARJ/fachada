import { blockersOf } from './plan.js';

/** A partir de aquí el camión cuesta dinero: es el turno comprometido en puerta. */
export const TURN_LIMIT_MIN = 45;

const ARRIVALS = [
    { plate: '4817 KRV', driver: 'Nerea Abascal', waited: 58, block: 'A', slot: 2, removals: 3 },
    { plate: '0932 LMT', driver: 'Joel Quintana', waited: 47, block: 'B', slot: 3, removals: 2 },
    { plate: '7260 JXD', driver: 'Amparo Lled\u00f3', waited: 36, block: 'R', slot: 1, removals: 1 },
    { plate: '5548 MBN', driver: 'Iker Zaldua', waited: 29, block: 'A', slot: 4, removals: 0 },
    { plate: '1173 HTP', driver: 'Rosa Cabrales', waited: 18, block: 'B', slot: 1, removals: 3 },
    { plate: '3690 LGC', driver: 'Dami\u00e1n Orce', waited: 11, block: 'A', slot: 5, removals: 1 },
    { plate: '8405 KDF', driver: 'Vera Montalvo', waited: 4, block: 'B', slot: 5, removals: 2 },
];

/** Lo que pide un camión en puerta sale hoy, dijera lo que dijera la previsión. */
export const withRequested = (yard, trucks) => {
    const codes = new Set(trucks.map((t) => t.code));
    return yard.map((c) => (codes.has(c.code) ? { ...c, leavesInDays: 0 } : c));
};

/** Une cada camión con un contenedor real del patio, con los estorbos pedidos o los más parecidos. */
export function createGate(yard) {
    const taken = new Set();
    return ARRIVALS.map(({ block, slot, removals, ...truck }) => {
        const score = (c) => Math.abs(blockersOf(yard, c).length - removals) * 10 + Math.abs(c.slot - slot) * 3 + Math.abs(c.row - 2);
        const target = yard.filter((c) => c.block === block && !taken.has(c.code)).sort((a, b) => score(a) - score(b))[0];
        taken.add(target.code);
        return { ...truck, code: target.code };
    });
}
