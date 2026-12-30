import { KIND, PartBuilder } from './PartBuilder.js';

const RUBBER = '#2a2c2c';
const GLASS = '#24333a';
export const CHASSIS_Y = 1.32;

/** Cabeza tractora con plataforma portacontenedores, mirando a -x. El origen es el centro de la carga. */
export function truckGeometry(cabPaint) {
    const part = new PartBuilder();
    addTrailer(part);
    addCab(part, cabPaint);
    return part.build();
}

function wheel(part, x, z, width = 0.3, radius = 0.5) {
    part.paint(RUBBER, KIND.rubber).rod([x, radius, z - width / 2], [x, radius, z + width / 2], radius, 18, true);
    part.paint('#b9bdb9').rod([x, radius, z - width / 2 - 0.015], [x, radius, z + width / 2 + 0.015], radius * 0.52, 12, true);
}

function addTrailer(part) {
    const steel = '#56605f';
    part.paint(steel);
    for (const z of [-0.45, 0.45]) {
        part.box(0.6, 1.08, z, 11.2, 0.32, 0.14, 0.02);
        part.box(-5.4, 1.18, z, 2, 0.16, 0.14, 0.02);
    }
    for (const x of [-5.9, -3, 0, 2.9, 5.95]) part.box(x, 1.16, 0, 0.22, 0.24, 2.4, 0.02);
    part.paint('#c08a2a');
    for (const x of [-5.95, 5.98]) for (const z of [-1.12, 1.12]) part.box(x, 1.3, z, 0.18, 0.1, 0.18);
    for (const x of [2.3, 3.6, 4.9]) {
        for (const z of [-0.98, 0.98]) wheel(part, x, z, 0.4);
        part.paint(steel).rod([x, 0.5, -0.9], [x, 0.5, 0.9], 0.08, 6);
        part.paint('#3b4242');
        for (const z of [-1, 1]) part.box(x, 1.05, z, 0.85, 0.04, 0.42);
    }
    part.paint(steel);
    for (const z of [-0.62, 0.62]) part.box(-2.7, 0.62, z, 0.14, 0.85, 0.14);
    part.box(6.15, 0.62, 0, 0.12, 0.16, 2.3, 0.02);
    part.paint('#9c3a2c');
    for (const z of [-0.95, 0.95]) part.box(6.2, 0.86, z, 0.06, 0.14, 0.36);
}

function addCab(part, paint) {
    const nose = -9.05;
    part.paint('#4a5252').box(-6.9, 0.92, 0, 4.6, 0.26, 0.95, 0.03);
    // Cuerpo de la cabina: caja achaflanada, luna casi vertical, visera y deflector
    part.paint(paint).box(-8, 1.62, 0, 2.1, 1.3, 2.44, 0.1);
    part.box(-7.98, 2.72, 0, 1.98, 1.5, 2.4, 0.16);
    part.box(-7.62, 3.62, 0, 1.2, 0.5, 2.1, 0.2);
    part.box(-6.95, 3.2, 0, 0.1, 1.3, 2.2, 0.03);
    part.paint(GLASS, KIND.glass).box(-8.96, 2.78, 0, 0.06, 0.92, 2.06, 0.02);
    for (const z of [-1, 1]) part.box(-8.3, 2.76, z * 1.2, 0.92, 0.74, 0.03);
    part.paint('#39423f').box(-9.08, 3.34, 0, 0.26, 0.1, 2.1, 0.03);
    part.paint('#bfc4bf');
    for (const z of [-1, 1]) {
        part.box(-7.72, 2.26, z * 1.23, 0.16, 0.05, 0.03);
        part.rod([-7.3, 1.2, z * 1.24], [-7.3, 2.9, z * 1.24], 0.02, 5);
    }
    // Frontal
    part.paint('#2f3737').box(nose - 0.02, 1.45, 0, 0.06, 0.62, 1.7, 0.02);
    part.paint('#8a9290');
    for (let i = 0; i < 4; i++) part.box(nose - 0.05, 1.24 + i * 0.14, 0, 0.03, 0.035, 1.6);
    part.paint('#454d4d').box(-8.9, 0.7, 0, 0.45, 0.4, 2.42, 0.06);
    part.paint('#f1f0e6');
    for (const z of [-0.9, 0.9]) part.box(-9.12, 0.84, z, 0.05, 0.17, 0.36);
    part.paint('#2c3434');
    for (const z of [-1.42, 1.42]) part.box(-8.98, 2.8, z, 0.12, 0.62, 0.22, 0.02);
    part.paint('#a7adab');
    for (const z of [-1.05, 1.05]) part.rod([-6.6, 0.82, z], [-5.6, 0.82, z], 0.3, 14, true);
    wheel(part, -8.05, -1.02);
    wheel(part, -8.05, 1.02);
    for (const z of [-0.95, 0.95]) wheel(part, -5.05, z, 0.5);
    part.paint('#3b4242');
    for (const z of [-0.98, 0.98]) part.box(-5.05, 1.07, z, 1.2, 0.05, 0.56);
}

/** La camioneta del encargado. */
export function pickupGeometry() {
    const part = new PartBuilder();
    part.paint('#e3e4df').box(0, 0.86, 0, 5.1, 0.62, 1.86, 0.14);
    part.box(-0.35, 1.45, 0, 1.9, 0.75, 1.66, 0.2);
    part.paint(GLASS, KIND.glass).box(-0.35, 1.46, 0, 1.94, 0.44, 1.5, 0.02);
    part.box(-0.35, 1.46, 0, 1.4, 0.44, 1.69, 0.02);
    part.paint('#3a4141').box(1.6, 1.16, 0, 1.6, 0.05, 1.5);
    part.paint('#c4933f').box(-0.3, 1.9, 0, 0.3, 0.14, 0.9, 0.04);
    part.box(-2.56, 0.8, 0, 0.04, 0.12, 1.7);
    for (const x of [-1.65, 1.6]) for (const z of [-0.84, 0.84]) wheel(part, x, z, 0.24, 0.4);
    return part.build();
}
