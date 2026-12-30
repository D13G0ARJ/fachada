/*
 * Desmontaje: una pose por capa y la página las recorre con el desplazamiento.
 * Las capas van de arriba abajo, en el orden en que las suelta un relojero.
 */
export const LAYERS = ['regulator', 'bridges', 'train', 'escapement', 'plate'];

/** Separación suficiente para que la capa de arriba no tape a la que se explica. */
const CLEAR = 31;
const HOVER = 11;

/** Alturas cuando la capa `focus` está en el aire: las anteriores ya se han ido, las siguientes siguen montadas. */
const lifted = (focus) =>
    LAYERS.map((_, i) => {
        if (i > focus) return 0;
        const own = focus === LAYERS.length - 1 ? 0 : HOVER;
        return own + (focus - i) * CLEAR;
    });

/*
 * azimuth y elevation en grados; height es lo que abarca la vista en milímetros;
 * aim es el punto mirado (en el plano del movimiento); shift lo coloca en la pantalla,
 * medido en alturas de pantalla para que el encuadre no dependa del ancho.
 */
const WIDE = [
    { lift: [0, 0, 0, 0, 0], azimuth: 24, elevation: 47, height: 25.5, aim: [0.6, -1.6, 3], shift: [0.35, -0.035], occlusion: 1 },
    { lift: lifted(0), azimuth: 21, elevation: 41, height: 24, aim: [1.6, -7.5, 12.5], shift: [0.28, 0.03], occlusion: 0.9 },
    { lift: lifted(1), azimuth: 4, elevation: 45, height: 34, aim: [0, 0, 11], shift: [0.28, 0.04], occlusion: 0.9 },
    { lift: lifted(2), azimuth: -30, elevation: 42, height: 31, aim: [0, 1, 11], shift: [0.28, 0.03], occlusion: 0.9 },
    { lift: lifted(3), azimuth: 72, elevation: 47, height: 17, aim: [5, -6.4, 11.5], shift: [0.27, 0.03], occlusion: 0.9 },
    { lift: lifted(4), azimuth: 6, elevation: 50, height: 33, aim: [0, 0.4, 0], shift: [0.28, 0.0], occlusion: 1 },
    { lift: [46, 32, 21, 12, 0], azimuth: 26, elevation: 26, height: 63, aim: [0, 0, 24.5], shift: [0.26, 0], occlusion: 0.6 },
];

/** En el teléfono la pieza va arriba y el texto debajo. */
const TALL_ADJUST = [
    { height: 50, shift: [0.02, 0.16] },
    { height: 47, shift: [0, 0.17] },
    { height: 70, shift: [0, 0.17] },
    { height: 66, shift: [0, 0.17] },
    { height: 36, shift: [-0.07, 0.17] },
    { height: 72, shift: [0, 0.17] },
    { height: 98, shift: [-0.05, 0.16] },
];

export const POSES = { wide: WIDE, tall: WIDE.map((pose, i) => ({ ...pose, ...TALL_ADJUST[i] })) };

const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => mix(v, b[i], t)) : a + (b - a) * t);
/** Cada capa se queda quieta un rato antes de irse: solo se mueve en el tramo central. */
const HOLD = 0.24;
const travel = (t) => {
    const u = Math.min(1, Math.max(0, (t - HOLD) / (1 - 2 * HOLD)));
    return u * u * u * (u * (u * 6 - 15) + 10);
};

export function poseAt(poses, progress) {
    const at = Math.min(poses.length - 1, Math.max(0, progress));
    const from = Math.min(poses.length - 2, Math.floor(at));
    const t = travel(at - from);
    return Object.fromEntries(Object.keys(poses[from]).map((key) => [key, mix(poses[from][key], poses[from + 1][key], t)]));
}
