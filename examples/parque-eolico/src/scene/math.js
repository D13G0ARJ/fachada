/** Lo justo de álgebra para una cámara. Matrices 4x4 por columnas, como las quiere WebGL. */

export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
export const RADIANS = Math.PI / 180;

/** Diferencia de ángulos en radianes por el camino corto. */
export const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** Suaviza sin depender de los fotogramas por segundo. */
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

export function multiply(a, b) {
    const out = new Float32Array(16);
    for (let column = 0; column < 4; column++) {
        for (let row = 0; row < 4; row++) {
            let sum = 0;
            for (let i = 0; i < 4; i++) sum += a[i * 4 + row] * b[column * 4 + i];
            out[column * 4 + row] = sum;
        }
    }
    return out;
}
