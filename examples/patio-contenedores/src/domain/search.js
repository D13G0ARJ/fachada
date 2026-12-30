import { positionLabel } from './yard.js';

const compact = (text) => text.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Busca por código, placa o posición, con o sin espacios. */
export function searchYard(yard, trucks, query, limit = 8) {
    const needle = compact(query);
    if (needle.length < 2) return { total: 0, items: [] };
    const truckByCode = new Map(trucks.map((t) => [t.code, t]));
    const rank = (c) => {
        const truck = truckByCode.get(c.code);
        if (c.code.startsWith(needle)) return 0;
        if (truck && compact(truck.plate).includes(needle)) return 1;
        if (compact(positionLabel(c)).startsWith(needle)) return 2;
        if (c.code.includes(needle)) return 3;
        return -1;
    };
    const found = yard
        .map((container) => ({ container, truck: truckByCode.get(container.code), rank: rank(container) }))
        .filter((item) => item.rank >= 0)
        .sort((a, b) => a.rank - b.rank || a.container.code.localeCompare(b.container.code));
    return { total: found.length, items: found.slice(0, limit) };
}
