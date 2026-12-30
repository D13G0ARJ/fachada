import { BufferAttribute, BufferGeometry, Color } from 'three';

/** Qué superficie es cada cara: el material decide la chapa, la puerta o la goma a partir de esto. */
export const KIND = { frame: 0, corrugated: 1, door: 2, casting: 3, ribbed: 4, rubber: 5, screen: 6, glass: 7 };

/** Junta muchas piezas pequeñas en una sola geometría, con uv en metros y la tangente de cada cara. */
export class PartBuilder {
    #data = { position: [], normal: [], uv: [], aTan: [], aKind: [], color: [] };
    #color = new Color('#ffffff');
    #kind = KIND.frame;

    paint(hex, kind = KIND.frame) {
        this.#color.set(hex);
        this.#kind = kind;
        return this;
    }

    /** Cuatro puntos en orden antihorario vistos desde fuera; el primer lado marca la tangente. */
    quad(a, b, c, d) {
        const u = sub(b, a);
        const v = sub(d, a);
        const normal = unit(cross(u, sub(c, a)));
        const tangent = unit(u);
        const width = length(u);
        const height = length(v);
        const uvs = [[0, 0], [width, 0], [width, height], [0, height]];
        const points = [a, b, c, d];
        for (const i of [0, 1, 2, 0, 2, 3]) this.#push(points[i], normal, tangent, uvs[i]);
        return this;
    }

    triangle(a, b, c) {
        const normal = unit(cross(sub(b, a), sub(c, a)));
        for (const p of [a, b, c]) this.#push(p, normal, unit(sub(b, a)), [0, 0]);
        return this;
    }

    /** Caja por su centro y su tamaño. bevel achaflana las aristas para que cojan luz. */
    box(cx, cy, cz, sx, sy, sz, bevel = 0) {
        const [hx, hy, hz] = [sx / 2, sy / 2, sz / 2];
        const at = (x, y, z) => [cx + x, cy + y, cz + z];
        const b = Math.min(bevel, hx, hy, hz);
        const [ix, iy, iz] = [hx - b, hy - b, hz - b];
        this.quad(at(-ix, -iy, hz), at(ix, -iy, hz), at(ix, iy, hz), at(-ix, iy, hz));
        this.quad(at(ix, -iy, -hz), at(-ix, -iy, -hz), at(-ix, iy, -hz), at(ix, iy, -hz));
        this.quad(at(hx, -iy, iz), at(hx, -iy, -iz), at(hx, iy, -iz), at(hx, iy, iz));
        this.quad(at(-hx, -iy, -iz), at(-hx, -iy, iz), at(-hx, iy, iz), at(-hx, iy, -iz));
        this.quad(at(-ix, hy, iz), at(ix, hy, iz), at(ix, hy, -iz), at(-ix, hy, -iz));
        this.quad(at(-ix, -hy, -iz), at(ix, -hy, -iz), at(ix, -hy, iz), at(-ix, -hy, iz));
        if (b > 0) this.#bevels(at, hx, hy, hz, ix, iy, iz);
        return this;
    }

    #bevels(at, hx, hy, hz, ix, iy, iz) {
        const outward = (points, direction) => {
            const normal = cross(sub(points[1], points[0]), sub(points[2], points[0]));
            const ordered = dot(normal, direction) >= 0 ? points : [...points].reverse();
            if (ordered.length === 4) this.quad(...ordered);
            else this.triangle(...ordered);
        };
        for (const s of [-1, 1]) {
            for (const t of [-1, 1]) {
                outward([at(-ix, s * hy, t * iz), at(ix, s * hy, t * iz), at(ix, s * iy, t * hz), at(-ix, s * iy, t * hz)], [0, s, t]);
                outward([at(s * hx, -iy, t * iz), at(s * hx, iy, t * iz), at(s * ix, iy, t * hz), at(s * ix, -iy, t * hz)], [s, 0, t]);
                outward([at(s * hx, t * iy, -iz), at(s * hx, t * iy, iz), at(s * ix, t * hy, iz), at(s * ix, t * hy, -iz)], [s, t, 0]);
                for (const r of [-1, 1]) outward([at(s * hx, t * iy, r * iz), at(s * ix, t * hy, r * iz), at(s * ix, t * iy, r * hz)], [s, t, r]);
            }
        }
    }

    /** Barra cilíndrica entre dos puntos. */
    rod(from, to, radius, sides = 8, capped = false) {
        const axis = unit(sub(to, from));
        const side = unit(cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
        const up = cross(side, axis);
        const ring = (center, i) => {
            const angle = (i / sides) * Math.PI * 2;
            const [c, s] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
            return center.map((value, k) => value + side[k] * c + up[k] * s);
        };
        for (let i = 0; i < sides; i++) {
            this.quad(ring(from, i + 1), ring(from, i), ring(to, i), ring(to, i + 1));
            if (!capped) continue;
            this.triangle(from, ring(from, i), ring(from, i + 1));
            this.triangle(to, ring(to, i + 1), ring(to, i));
        }
        return this;
    }

    build() {
        const geometry = new BufferGeometry();
        const sizes = { position: 3, normal: 3, uv: 2, aTan: 3, aKind: 1, color: 3 };
        for (const [name, size] of Object.entries(sizes)) {
            geometry.setAttribute(name, new BufferAttribute(new Float32Array(this.#data[name]), size));
        }
        return geometry;
    }

    #push(point, normal, tangent, uv) {
        this.#data.position.push(...point);
        this.#data.normal.push(...normal);
        this.#data.aTan.push(...tangent);
        this.#data.uv.push(...uv);
        this.#data.aKind.push(this.#kind);
        this.#data.color.push(this.#color.r, this.#color.g, this.#color.b);
    }
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const length = (a) => Math.hypot(...a);
const unit = (a) => {
    const l = length(a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
};
