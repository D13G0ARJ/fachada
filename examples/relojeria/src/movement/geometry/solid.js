import { BufferAttribute, BufferGeometry, ShapeUtils, Vector2 } from 'three';

/*
 * Extrusión con bisel. ExtrudeGeometry sombrea cada cara plana y un bisel pulido se ve a escalones;
 * aquí las normales siguen la curva y solo se parten en las esquinas de verdad.
 * Grupo 0: caras, con su acabado. Grupo 1: bisel y cantos, pulidos.
 */
const CREASE = Math.cos((32 * Math.PI) / 180);
const BEVEL_STEPS = 3;

class Mesher {
    position = [];
    normal = [];
    uv = [];
    faces = [];
    edges = [];

    vertex(x, y, z, nx, ny, nz, u, v) {
        this.position.push(x, y, z);
        this.normal.push(nx, ny, nz);
        this.uv.push(u, v);
        return this.position.length / 3 - 1;
    }

    build() {
        const geometry = new BufferGeometry();
        geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3));
        geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.normal), 3));
        geometry.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2));
        geometry.setIndex([...this.faces, ...this.edges]);
        geometry.addGroup(0, this.faces.length, 0);
        geometry.addGroup(this.faces.length, this.edges.length, 1);
        return geometry;
    }
}

function measure(ring) {
    const count = ring.length;
    const normals = ring.map(([x, y], i) => {
        const [nx, ny] = ring[(i + 1) % count];
        const length = Math.hypot(nx - x, ny - y) || 1;
        return [(ny - y) / length, -(nx - x) / length];
    });
    return ring.map((point, i) => {
        const before = normals[(i + count - 1) % count];
        const after = normals[i];
        const dot = before[0] * after[0] + before[1] * after[1];
        const sum = [before[0] + after[0], before[1] + after[1]];
        const length = Math.hypot(...sum) || 1;
        const mean = [sum[0] / length, sum[1] / length];
        const smooth = dot > CREASE;
        return {
            point,
            miter: mean.map((m) => m / Math.max(0.45, Math.sqrt((1 + dot) / 2))),
            before: smooth ? mean : before,
            after: smooth ? mean : after,
        };
    });
}

/** Perfil del canto, de arriba abajo: cuánto entra, a qué altura y hacia dónde mira. */
function profile(depth, bevel, bottomBevel) {
    const rows = [];
    for (let i = 0; i <= BEVEL_STEPS; i++) {
        const t = i / BEVEL_STEPS;
        const tilt = ((22 + 46 * t) * Math.PI) / 180;
        const bulge = Math.sin(t * Math.PI) * bevel * 0.07;
        rows.push({ inset: bevel * (1 - t) - bulge, z: depth - bevel * t + bulge, out: Math.sin(tilt), up: Math.cos(tilt) });
    }
    rows.push({ inset: 0, z: depth - bevel, out: 1, up: 0, split: true });
    rows.push({ inset: 0, z: bottomBevel, out: 1, up: 0 });
    if (bottomBevel) {
        rows.push({ inset: 0, z: bottomBevel, out: 0.7, up: -0.7, split: true });
        rows.push({ inset: bottomBevel, z: 0, out: 0.7, up: -0.7 });
    }
    return rows;
}

const inset = (measured, amount) => measured.map(({ point, miter }) => [point[0] - miter[0] * amount, point[1] - miter[1] * amount]);

function addWall(mesher, measured, rows) {
    const count = measured.length;
    for (let r = 0; r < rows.length - 1; r++) {
        if (rows[r + 1].split) continue;
        const [top, bottom] = [rows[r], rows[r + 1]];
        for (let i = 0; i < count; i++) {
            const a = measured[i];
            const b = measured[(i + 1) % count];
            const put = (row, m, n, u) =>
                mesher.vertex(m.point[0] - m.miter[0] * row.inset, m.point[1] - m.miter[1] * row.inset, row.z, n[0] * row.out, n[1] * row.out, row.up, u, row.z);
            const ta = put(top, a, a.after, i);
            const tb = put(top, b, b.before, i + 1);
            const ba = put(bottom, a, a.after, i);
            const bb = put(bottom, b, b.before, i + 1);
            mesher.edges.push(ta, ba, bb, ta, bb, tb);
        }
    }
}

function addCap(mesher, outer, holes, z, up) {
    const toVectors = (ring) => ring.map(([x, y]) => new Vector2(x, y));
    const triangles = ShapeUtils.triangulateShape(toVectors(outer), holes.map(toVectors));
    const first = mesher.position.length / 3;
    [outer, ...holes].flat().forEach(([x, y]) => mesher.vertex(x, y, z, 0, 0, up, x, y));
    triangles.forEach(([a, b, c]) => mesher.faces.push(first + a, first + (up > 0 ? b : c), first + (up > 0 ? c : b)));
}

/** @param {{ outer: number[][], holes?: number[][][] }[]} shapes */
export function solid(shapes, { depth, bevel = 0.1, bottomBevel = 0, z = 0 }) {
    const mesher = new Mesher();
    const rows = profile(depth, bevel, bottomBevel);
    shapes.forEach(({ outer, holes = [] }) => {
        const rings = [outer, ...holes].map(measure);
        rings.forEach((ring) => addWall(mesher, ring, rows));
        const top = rings.map((ring) => inset(ring, bevel));
        const bottom = rings.map((ring) => inset(ring, bottomBevel));
        addCap(mesher, top[0], top.slice(1), depth, 1);
        addCap(mesher, bottom[0], bottom.slice(1), 0, -1);
    });
    const geometry = mesher.build();
    if (z) geometry.translate(0, 0, z);
    return geometry;
}
