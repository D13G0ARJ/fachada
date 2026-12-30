import { MAX_TIER, ROWS } from './layout.js';
import { bayOf, stackOf } from './yard.js';

/**
 * Qué hay que mover para sacar un contenedor, en orden.
 * La grúa no cambia de bahía con carga colgada, así que cada estorbo va a otra fila de la misma bahía.
 * Entre las filas con hueco gana la que no tapa nada que salga antes; después, la más baja y la más cercana.
 */
export function planRetrieval(yard, target, wanted = new Set()) {
    const bay = bayOf(yard, target).map((c) => ({ ...c }));
    const above = bay.filter((c) => c.row === target.row && c.tier > target.tier).sort((a, b) => b.tier - a.tier);
    const steps = [];

    for (const blocker of above) {
        const options = [];
        for (let row = 1; row <= ROWS; row++) {
            const stack = bay.filter((c) => c.row === row);
            if (row === target.row || stack.length >= MAX_TIER) continue;
            const coversWanted = stack.some((c) => wanted.has(c.code));
            const coversEarlier = stack.some((c) => c.leavesInDays < blocker.leavesInDays);
            const cost = (coversWanted ? 100 : 0) + (coversEarlier ? 10 : 0) + stack.length + Math.abs(row - blocker.row) * 0.4;
            options.push({ row, tier: stack.length + 1, cost, coversLater: coversWanted || coversEarlier });
        }
        if (options.length === 0) return { steps: [], removals: above.length, blocked: true };
        const best = options.sort((a, b) => a.cost - b.cost)[0];
        steps.push({
            kind: 'move',
            code: blocker.code,
            from: { row: blocker.row, tier: blocker.tier },
            to: { row: best.row, tier: best.tier },
            coversLater: best.coversLater,
        });
        blocker.row = best.row;
        blocker.tier = best.tier;
    }
    steps.push({ kind: 'load', code: target.code, from: { row: target.row, tier: target.tier }, to: null });
    return { steps, removals: above.length, blocked: false };
}

export const blockersOf = (yard, target) => stackOf(yard, target).filter((c) => c.tier > target.tier).reverse();

/** Aplica un movimiento y devuelve un patio nuevo. */
export function applyStep(yard, step) {
    if (step.kind === 'load') return yard.filter((c) => c.code !== step.code);
    return yard.map((c) => (c.code === step.code ? { ...c, ...step.to } : c));
}
