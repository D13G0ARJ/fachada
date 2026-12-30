/**
 * Geometría generada: aerogenerador, subestación y barco. En metros; la escena la escala.
 * Cada vértice lleva posición, normal, pieza (cómo se mueve) y material (de qué es).
 */

export const PART = { fixed: 0, yaw: 1, blade: 2, hub: 5 }; // 2, 3 y 4 son las tres palas
export const MATERIAL = { paint: 0, yellow: 1, dark: 2, red: 3, lamp: 4, steel: 5, orange: 6 };
export const HUB_HEIGHT = 108;
export const BLADE_LENGTH = 82;
export const HUB_REACH = 7.5; // del eje de la torre al centro del buje
export const FLOATS_PER_VERTEX = 8;

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const minus = (a, b) => a.map((value, i) => value - b[i]);
const unit = (a) => {
    const length = Math.hypot(...a) || 1;
    return a.map((value) => value / length);
};

function createBuilder() {
    const data = [];
    const vertex = (point, normal, part, material) => data.push(...point, ...normal, part, material);
    const triangle = (points, normals, part, material) => points.forEach((point, i) => vertex(point, normals[i], part, material));

    return {
        data,
        /** Une anillos de puntos con normales suaves. */
        loft(rings, part, material) {
            const count = rings[0].length;
            const normals = rings.map((ring, r) =>
                ring.map((_, i) => {
                    const around = minus(ring[(i + 1) % count], ring[(i + count - 1) % count]);
                    const along = minus(rings[Math.min(r + 1, rings.length - 1)][i], rings[Math.max(r - 1, 0)][i]);
                    return unit(cross(along, around));
                }),
            );
            for (let r = 0; r < rings.length - 1; r++) {
                for (let i = 0; i < count; i++) {
                    const j = (i + 1) % count;
                    const [a, b, c, d] = [rings[r][i], rings[r][j], rings[r + 1][j], rings[r + 1][i]];
                    const [na, nb, nc, nd] = [normals[r][i], normals[r][j], normals[r + 1][j], normals[r + 1][i]];
                    triangle([a, b, c], [na, nb, nc], part, material);
                    triangle([a, c, d], [na, nc, nd], part, material);
                }
            }
        },
        /** Sólido de revolución de pie: [altura, radio] de abajo arriba. */
        lathe(profile, part, material, { sides = 14, x = 0, z = 0 } = {}) {
            const rings = profile.map(([y, radius]) => Array.from({ length: sides }, (_, i) => {
                const angle = (i / sides) * Math.PI * 2;
                return [x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius];
            }));
            this.loft(rings, part, material);
        },
        box([x, y, z], [w, h, d], part, material) {
            const corner = (sx, sy, sz) => [x + (sx * w) / 2, y + (sy * h) / 2, z + (sz * d) / 2];
            const faces = [
                [[1, 0, 0], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]],
                [[-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]],
                [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]],
                [[0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]],
                [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]],
                [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]],
            ];
            for (const [normal, corners] of faces) {
                const [a, b, c, e] = corners.map((sign) => corner(...sign));
                triangle([a, b, c], [normal, normal, normal], part, material);
                triangle([a, c, e], [normal, normal, normal], part, material);
            }
        },
        /** Barra entre dos puntos. */
        strut(from, to, radius, part, material, sides = 5) {
            const axis = unit(minus(to, from));
            const side = unit(cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
            const other = cross(axis, side);
            const ring = (center) => Array.from({ length: sides }, (_, i) => {
                const angle = (i / sides) * Math.PI * 2;
                return center.map((value, k) => value + (side[k] * Math.cos(angle) + other[k] * Math.sin(angle)) * radius);
            });
            this.loft([ring(to), ring(from)], part, material);
        },
        build: () => new Float32Array(data),
    };
}

/** Pala: raíz redonda que se va aplanando hasta un perfil fino y torcido. Apunta a +y desde el buje. */
function addBlade(builder, part) {
    const SECTIONS = 18;
    const AROUND = 10;
    const rings = Array.from({ length: SECTIONS }, (_, s) => {
        const t = s / (SECTIONS - 1);
        const root = Math.max(0, 1 - t / 0.16);
        const chord = root > 0 ? 3.6 + (1 - root) * 3.4 : 7 * (1 - (t - 0.16) / 0.84) ** 0.8 + 0.9;
        const thickness = chord * (root > 0 ? 0.35 + root * 0.65 : 0.35 - 0.2 * t);
        const twist = (1 - t) ** 2 * 0.3;
        const y = 1.6 + t * (BLADE_LENGTH - 1.6);
        const bend = t * t * 4; // de fábrica vienen curvadas hacia el viento
        return Array.from({ length: AROUND }, (_, i) => {
            const angle = (i / AROUND) * Math.PI * 2;
            const px = Math.cos(angle) * chord * 0.5 - (1 - root) * chord * 0.16;
            const pz = Math.sin(angle) * thickness * 0.5 * (1 - (1 - root) * 0.35 * Math.cos(angle));
            return [px * Math.cos(twist) - pz * Math.sin(twist), y, px * Math.sin(twist) + pz * Math.cos(twist) + bend];
        });
    });
    const TIP_START = SECTIONS - 4;
    builder.loft(rings.slice(0, TIP_START + 1).reverse(), part, MATERIAL.paint);
    builder.loft(rings.slice(TIP_START).reverse(), part, MATERIAL.red);
}

export function turbineMesh() {
    const builder = createBuilder();
    const { fixed, yaw, blade, hub } = PART;
    builder.lathe([[24, 3.7], [0, 3.7]], fixed, MATERIAL.yellow, { sides: 16 });
    builder.lathe([[25, 7.2], [24, 7.2]], fixed, MATERIAL.yellow, { sides: 16 });
    builder.lathe([[25.02, 0.1], [25, 7.2]], fixed, MATERIAL.dark, { sides: 16 });
    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const [x, z] = [Math.cos(angle) * 7, Math.sin(angle) * 7];
        const [nx, nz] = [Math.cos(angle + Math.PI / 6) * 7, Math.sin(angle + Math.PI / 6) * 7];
        builder.strut([x, 25, z], [x, 27.6, z], 0.18, fixed, MATERIAL.yellow, 4);
        builder.strut([x, 27.6, z], [nx, 27.6, nz], 0.18, fixed, MATERIAL.yellow, 4);
    }
    for (const side of [-1, 1]) builder.strut([4.6, 0, side * 1.1], [4.6, 25, side * 1.1], 0.32, fixed, MATERIAL.yellow);
    builder.lathe([[HUB_HEIGHT - 3, 2.1], [70, 2.65], [25, 3.3]], fixed, MATERIAL.paint, { sides: 18 });
    // Góndola con las esquinas matadas, cubierta de helicóptero y baranda
    const slice = (z, w, h, lift = 0) => [[-w, -h * 0.7], [-w * 0.8, -h], [w * 0.8, -h], [w, -h * 0.7], [w, h * 0.7], [w * 0.8, h], [-w * 0.8, h], [-w, h * 0.7]].map(([x, y]) => [x, HUB_HEIGHT + y + lift, z]);
    builder.loft([slice(5.2, 2.6, 2.6), slice(3.5, 3.5, 3.6, 0.2), slice(-9, 3.5, 3.7, 0.3), slice(-12.5, 2.9, 3, 0.5), slice(-12.6, 0.1, 0.1, 0.5)], yaw, MATERIAL.paint);
    builder.box([0, HUB_HEIGHT + 4.3, -9.2], [7.6, 0.4, 7], yaw, MATERIAL.red);
    for (const x of [-3.7, 3.7]) builder.strut([x, HUB_HEIGHT + 5.8, -12.6], [x, HUB_HEIGHT + 5.8, -5.8], 0.16, yaw, MATERIAL.steel, 4);
    builder.box([0, HUB_HEIGHT + 4.6, -2], [3, 1.4, 2.4], yaw, MATERIAL.dark);
    // Buje: se tornea de pie y se tumba hacia el viento
    const nose = [[-2.6, 2.4], [-0.5, 2.9], [1.4, 2.5], [2.9, 1.4], [3.5, 0.1]].map(([z, radius]) => Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2;
        return [Math.cos(angle) * radius, Math.sin(angle) * radius, z];
    }));
    builder.loft(nose.reverse(), hub, MATERIAL.paint);
    for (let i = 0; i < 3; i++) addBlade(builder, blade + i);
    return builder.build();
}

export function substationMesh() {
    const builder = createBuilder();
    const { fixed } = PART;
    const LEG = 14;
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const top = [sx * LEG, 24, sz * LEG];
        const foot = [sx * (LEG + 3), 0, sz * (LEG + 3)];
        builder.strut(foot, top, 1.2, fixed, MATERIAL.yellow, 8);
        builder.strut([sx * (LEG + 3), 0, sz * (LEG + 3)], [-sz * LEG, 24, sx * LEG], 0.6, fixed, MATERIAL.yellow);
    }
    builder.box([0, 25, 0], [44, 2, 38], fixed, MATERIAL.steel);
    builder.box([0, 32, 0], [40, 12, 32], fixed, MATERIAL.paint);
    builder.box([0, 39, 0], [44, 1.4, 36], fixed, MATERIAL.steel);
    builder.box([-6, 45, 2], [26, 11, 28], fixed, MATERIAL.paint);
    builder.box([12, 43, -6], [9, 7, 12], fixed, MATERIAL.dark);
    for (let i = 0; i < 7; i++) {
        builder.box([-18 + i * 6, 33, 16.2], [2.6, 1.8, 0.4], fixed, MATERIAL.lamp);
        builder.box([20.2, 33, -12 + i * 4], [0.4, 1.8, 1.8], fixed, MATERIAL.lamp);
    }
    for (let i = 0; i < 4; i++) builder.box([7.2, 46, -8 + i * 6], [0.4, 1.8, 2.6], fixed, MATERIAL.lamp);
    builder.lathe([[54, 11], [52.6, 11]], fixed, MATERIAL.dark, { sides: 8, x: -8, z: 0 });
    builder.lathe([[54.02, 0.1], [54, 11]], fixed, MATERIAL.steel, { sides: 8, x: -8, z: 0 });
    builder.strut([17, 40, 13], [17, 60, 13], 0.9, fixed, MATERIAL.orange);
    builder.strut([17, 59, 13], [-6, 68, 24], 0.6, fixed, MATERIAL.orange);
    return builder.build();
}

/** Lancha de traslado de dos cascos, con la proa hacia +z. */
export function vesselMesh() {
    const builder = createBuilder();
    const { yaw } = PART;
    for (const side of [-1, 1]) {
        const hull = (z, half, keel) => [[-half, 4], [half, 4], [half * 0.7, keel], [-half * 0.7, keel]].map(([x, y]) => [x + side * 3.2, y, z]);
        builder.loft([hull(13, 0.2, 3), hull(9, 1.3, 0.6), hull(-12, 1.6, 0.2), hull(-12.1, 0.1, 2)], yaw, MATERIAL.orange);
    }
    builder.box([0, 4.2, -0.5], [9.6, 1, 23], yaw, MATERIAL.steel);
    builder.box([0, 7, -2], [7.4, 4.8, 9], yaw, MATERIAL.paint);
    builder.box([0, 10.6, -1], [6, 2.6, 5], yaw, MATERIAL.paint);
    builder.box([0, 10.9, 1.6], [5.4, 1.3, 0.3], yaw, MATERIAL.lamp);
    builder.box([0, 7.6, 2.6], [6, 1.2, 0.3], yaw, MATERIAL.lamp);
    builder.strut([0, 12, -2], [0, 17, -3], 0.25, yaw, MATERIAL.steel, 4);
    return builder.build();
}
