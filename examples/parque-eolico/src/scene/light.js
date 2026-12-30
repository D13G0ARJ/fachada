import { stepAt } from '../model/time.js';
import { mix, RADIANS } from './math.js';

/**
 * De dónde viene la luz a cada hora: ocaso al oeste, luna que baja hacia el oeste y se pone antes del alba,
 * y amanecer a la espalda de la cámara. Colores en luz lineal.
 */
const KEYS = [
    { at: '18:00', azimuth: 270, height: 11, light: [2.6, 1.5, 0.8], sky: [0.3, 0.23, 0.2], deep: [0.03, 0.046, 0.054] },
    { at: '19:10', azimuth: 274, height: 3, light: [1.2, 0.42, 0.2], sky: [0.14, 0.088, 0.085], deep: [0.02, 0.03, 0.038] },
    { at: '19:50', azimuth: 240, height: 24, light: [0.12, 0.12, 0.14], sky: [0.05, 0.056, 0.068], deep: [0.014, 0.022, 0.028] },
    { at: '21:30', azimuth: 238, height: 36, light: [0.9, 0.96, 1], sky: [0.05, 0.064, 0.074], deep: [0.013, 0.022, 0.027] },
    { at: '02:40', azimuth: 272, height: 24, light: [0.98, 1.06, 1.08], sky: [0.06, 0.077, 0.087], deep: [0.0075, 0.0185, 0.025] },
    { at: '04:30', azimuth: 288, height: 7, light: [0.85, 0.6, 0.38], sky: [0.05, 0.058, 0.066], deep: [0.012, 0.02, 0.025] },
    { at: '05:20', azimuth: 290, height: 8, light: [0.1, 0.1, 0.11], sky: [0.042, 0.054, 0.066], deep: [0.012, 0.02, 0.026] },
    { at: '06:40', azimuth: 92, height: 10, light: [0.7, 0.4, 0.32], sky: [0.105, 0.1, 0.125], deep: [0.014, 0.032, 0.042] },
    { at: '07:50', azimuth: 98, height: 12, light: [2.3, 1.4, 0.86], sky: [0.27, 0.235, 0.235], deep: [0.018, 0.044, 0.055] },
    { at: '11:00', azimuth: 145, height: 38, light: [1.5, 1.4, 1.25], sky: [0.21, 0.245, 0.27], deep: [0.02, 0.054, 0.066] },
    { at: '16:00', azimuth: 245, height: 28, light: [1.7, 1.45, 1.15], sky: [0.28, 0.28, 0.28], deep: [0.03, 0.054, 0.062] },
];
const LAST = { ...KEYS[0], step: 144 };
const TIMED = [...KEYS.map((key) => ({ ...key, step: stepAt(key.at) })), LAST];

const mixColor = (a, b, t) => a.map((value, i) => mix(value, b[i], t));

export function lightAt(step) {
    const next = Math.max(1, TIMED.findIndex((key) => key.step >= step));
    const [a, b] = [TIMED[next - 1], TIMED[next]];
    const t = (step - a.step) / (b.step - a.step);
    const azimuth = mix(a.azimuth, b.azimuth, t) * RADIANS;
    const height = mix(a.height, b.height, t) * RADIANS;
    return {
        direction: [Math.sin(azimuth) * Math.cos(height), Math.sin(height), -Math.cos(azimuth) * Math.cos(height)],
        light: mixColor(a.light, b.light, t),
        sky: mixColor(a.sky, b.sky, t),
        deep: mixColor(a.deep, b.deep, t),
    };
}
