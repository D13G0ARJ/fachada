/*
 * Contornos por campo de distancias: un puente es la unión suave de círculos y brazos, menos sus taladros.
 * `trace` convierte ese campo en anillos de puntos, con el sólido siempre a la izquierda del recorrido.
 */
export const circle = (x, y, r) => (px, py) => Math.hypot(px - x, py - y) - r;

/** Brazo que va de `a` a `b` y cambia de ancho por el camino. */
export const arm = (a, b, ra, rb = ra) => (px, py) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.min(1, Math.max(0, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(px - a.x - dx * t, py - a.y - dy * t) - (ra + (rb - ra) * t);
};

export const union = (softness, ...fields) => (x, y) =>
    fields.reduce((d, field) => {
        const e = field(x, y);
        if (!softness) return Math.min(d, e);
        const h = Math.max(softness - Math.abs(d - e), 0) / softness;
        return Math.min(d, e) - (h * h * softness) / 4;
    }, 1e3);

export const cut = (softness, field, ...tools) => {
    const tool = union(0, ...tools);
    return (x, y) => {
        const d = field(x, y);
        const e = -tool(x, y);
        const h = softness ? Math.max(softness - Math.abs(d - e), 0) / softness : 0;
        return Math.max(d, e) + (h * h * softness) / 4;
    };
};

export const clip = (softness, a, b) => cut(softness, a, (x, y) => -b(x, y));

const REFINE_STEPS = 3;
const EPSILON = 1e-3;
/** Las uniones suaves deforman un poco la distancia; se salta algo menos de lo que promete. */
const SAFETY = 0.7;

function settle(field, point) {
    for (let i = 0; i < REFINE_STEPS; i++) {
        const [x, y] = point;
        const d = field(x, y);
        const gx = (field(x + EPSILON, y) - field(x - EPSILON, y)) / (2 * EPSILON);
        const gy = (field(x, y + EPSILON) - field(x, y - EPSILON)) / (2 * EPSILON);
        const g = Math.max(gx * gx + gy * gy, 0.25);
        point[0] -= (d * gx) / g;
        point[1] -= (d * gy) / g;
    }
    return point;
}

const area = (ring) =>
    ring.reduce((sum, [x, y], i) => {
        const [nx, ny] = ring[(i + 1) % ring.length];
        return sum + x * ny - nx * y;
    }, 0) / 2;

/** @returns {{ outer: number[][], holes: number[][][] }[]} */
export function trace(field, { x0, y0, x1, y1 }, cell) {
    const cols = Math.ceil((x1 - x0) / cell);
    const rows = Math.ceil((y1 - y0) / cell);
    const values = new Float32Array((cols + 1) * (rows + 1));
    // Lejos del borde basta el signo: la propia distancia dice cuántas celdas se pueden saltar sin mirar
    for (let j = 0; j <= rows; j++) {
        for (let i = 0; i <= cols; ) {
            const distance = field(x0 + i * cell, y0 + j * cell) || 1e-6;
            const safe = Math.max(1, Math.floor((Math.abs(distance) * SAFETY) / cell));
            const end = Math.min(cols + 1, i + safe);
            for (; i < end; i++) values[j * (cols + 1) + i] = distance;
        }
    }

    const points = new Map();
    const next = new Map();
    const at = (i, j) => values[j * (cols + 1) + i];

    // Cada arista de la rejilla que cruza el borde da un punto, compartido por las dos celdas que la tocan
    const crossing = (i, j, vertical) => {
        const key = (j * (cols + 1) + i) * 2 + (vertical ? 1 : 0);
        if (!points.has(key)) {
            const a = at(i, j);
            const b = vertical ? at(i, j + 1) : at(i + 1, j);
            const t = a / (a - b);
            points.set(key, [x0 + (i + (vertical ? 0 : t)) * cell, y0 + (j + (vertical ? t : 0)) * cell]);
        }
        return key;
    };

    for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
            const corners = [at(i, j) < 0, at(i + 1, j) < 0, at(i + 1, j + 1) < 0, at(i, j + 1) < 0];
            const edges = [() => crossing(i, j, false), () => crossing(i + 1, j, true), () => crossing(i, j + 1, false), () => crossing(i, j, true)];
            const leaving = [];
            const entering = [];
            for (let k = 0; k < 4; k++) {
                const here = corners[k];
                const there = corners[(k + 1) % 4];
                if (here && !there) leaving.push(k);
                if (!here && there) entering.push(k);
            }
            leaving.forEach((k) => {
                // Con dos cruces se une con la entrada anterior más cercana, y las diagonales no se tocan
                const from = entering.reduce((best, e) => ((k - e + 4) % 4 < (k - best + 4) % 4 ? e : best), entering[0]);
                next.set(edges[k](), edges[from]());
            });
        }
    }

    const rings = [];
    while (next.size) {
        const [start] = next.keys();
        const ring = [];
        for (let key = start; next.has(key); ) {
            ring.push(settle(field, points.get(key)));
            const following = next.get(key);
            next.delete(key);
            key = following;
        }
        const clean = withoutTwins(ring, cell * 0.2);
        if (clean.length > 5) rings.push(clean);
    }

    const shapes = rings.filter((r) => area(r) > 0).map((outer) => ({ outer, holes: [] }));
    rings.filter((r) => area(r) < 0).forEach((hole) => {
        const owner = shapes.length === 1 ? shapes[0] : shapes.find(({ outer }) => contains(outer, hole[0]));
        owner?.holes.push(hole);
    });
    return shapes;
}

/** Dos puntos casi iguales no tienen dirección entre sí y el bisel saldría disparado. */
const withoutTwins = (ring, gap) =>
    ring.filter(([x, y], i) => {
        const [px, py] = ring[(i + ring.length - 1) % ring.length];
        return Math.hypot(x - px, y - py) > gap;
    });

function contains(ring, [x, y]) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
}

export const box = (radius) => ({ x0: -radius, y0: -radius, x1: radius, y1: radius });

export function ringOf(radius, count, { x = 0, y = 0, hole = false } = {}) {
    const step = ((hole ? -1 : 1) * 2 * Math.PI) / count;
    return Array.from({ length: count }, (_, i) => [x + radius * Math.cos(i * step), y + radius * Math.sin(i * step)]);
}
