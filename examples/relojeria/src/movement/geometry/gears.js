import { arm, box, circle, cut, trace, union } from './outline.js';

const TAU = Math.PI * 2;

/* Perfil de un diente en fracciones de paso (ángulo) y de módulo (altura): flanco recto y punta en ojiva. */
const WHEEL_TOOTH = [[-0.27, -1.35], [-0.235, 0], [-0.175, 0.6], [-0.09, 1], [0, 1.12], [0.09, 1], [0.175, 0.6], [0.235, 0], [0.27, -1.35]];
const PINION_LEAF = [[-0.2, -1.55], [-0.19, 0], [-0.15, 0.45], [-0.08, 0.72], [0, 0.8], [0.08, 0.72], [0.15, 0.45], [0.19, 0], [0.2, -1.55]];
/* Diente de rochete: un lado cae a plomo y el otro sube en rampa. */
const RATCHET_TOOTH = [[-0.42, -1.1], [-0.2, -0.3], [0.05, 0.5], [0.24, 0.9], [0.36, 0.8], [0.38, -1.1]];

function toothed(teeth, module, tooth) {
    const pitchRadius = (teeth * module) / 2;
    return Array.from({ length: teeth }, (_, i) =>
        tooth.map(([turn, height]) => {
            const angle = ((i + turn) / teeth) * TAU;
            const radius = pitchRadius + height * module;
            return [radius * Math.cos(angle), radius * Math.sin(angle)];
        }),
    ).flat();
}

export const wheelRing = (teeth, module) => toothed(teeth, module, WHEEL_TOOTH);
export const pinionRing = (teeth, module) => toothed(teeth, module, PINION_LEAF);
export const ratchetRing = (teeth, module) => toothed(teeth, module, RATCHET_TOOTH);

/** Rueda de escape: dientes largos, inclinados hacia el giro, con talón. */
export function escapeRing(teeth, radius) {
    const tooth = [[-0.44, 0.735], [-0.24, 0.75], [-0.1, 0.82], [-0.03, 0.93], [0, 1], [0.085, 0.975], [0.075, 0.92], [0.06, 0.83], [0.1, 0.76], [0.2, 0.735]];
    return Array.from({ length: teeth }, (_, i) =>
        tooth.map(([turn, r]) => {
            const angle = ((i + turn) / teeth) * TAU;
            return [radius * r * Math.cos(angle), radius * r * Math.sin(angle)];
        }),
    ).flat();
}

/** Ventanas entre los radios de una rueda, con los rincones redondeados. */
export function spokeWindows({ inner, outer, spokes, width, phase = 0 }) {
    const arms = Array.from({ length: spokes }, (_, i) => {
        const angle = phase + (i / spokes) * TAU;
        const tip = { x: outer * 1.1 * Math.cos(angle), y: outer * 1.1 * Math.sin(angle) };
        return arm({ x: 0, y: 0 }, tip, width * 0.62, width * 0.44);
    });
    const window = cut(0.35, circle(0, 0, outer), union(0.35, circle(0, 0, inner), ...arms));
    const solidField = (x, y) => -window(x, y);
    const framed = (x, y) => Math.max(solidField(x, y), Math.hypot(x, y) - outer * 1.2);
    return trace(framed, box(outer * 1.25), outer / 42)[0].holes;
}
