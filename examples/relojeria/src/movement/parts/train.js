import { AXES, MESH } from '../calibre.js';
import { pinionRing, spokeWindows, wheelRing } from '../geometry/gears.js';
import { ringOf } from '../geometry/outline.js';
import { solid } from '../geometry/solid.js';
import { bake, place, rod, rotor, turned } from './kit.js';

/** Alturas de cada rueda y de su piñón: ninguna choca con la de al lado. */
const LEVELS = {
    center: { wheelZ: 2, pinionZ: 0.35, pinionLength: 1.2, spokes: 5, top: 3.9 },
    third: { wheelZ: 2.62, pinionZ: 1.75, pinionLength: 0.8, spokes: 5, top: 3.9 },
    fourth: { wheelZ: 1.3, pinionZ: 2.35, pinionLength: 0.75, spokes: 4, top: 3.9 },
};
const WHEEL_THICKNESS = 0.24;

function buildWheel(parent, finishes, name, drives) {
    const { wheel, module } = MESH[name];
    const { pinion, module: drivenModule } = MESH[drives];
    const { wheelZ, pinionZ, pinionLength, spokes, top } = LEVELS[name];
    const pitch = (wheel * module) / 2;
    const group = rotor(parent, AXES[name]);

    const windows = spokeWindows({ inner: pitch * 0.27, outer: pitch - module * 1.35 - 0.55, spokes, width: pitch * 0.13 });
    place(group, solid([{ outer: wheelRing(wheel, module), holes: windows }], { depth: WHEEL_THICKNESS, bevel: 0.045 }), finishes.gilt, finishes.giltEdge, { z: wheelZ });
    // Asiento de latón remachado al eje
    place(group, turned([[pitch * 0.2, 0], [pitch * 0.2, 0.1], [pitch * 0.19, 0.14], [0.2, 0.15]]), finishes.gold, undefined, { z: wheelZ + WHEEL_THICKNESS });
    place(group, solid([{ outer: pinionRing(pinion, drivenModule) }], { depth: pinionLength, bevel: 0.05 }), finishes.steelBrushed, finishes.steel, { z: pinionZ });
    place(group, rod(0.24, top), finishes.steel);
    place(group, rod(0.11, top + 0.55), finishes.steel, undefined, { z: -0.25 });
    return bake(group);
}

function buildBarrel(parent, finishes) {
    const { wheel, module } = MESH.barrel;
    const group = rotor(parent, AXES.barrel);
    const drum = 5.75;
    place(group, solid([{ outer: wheelRing(wheel, module) }], { depth: 0.4, bevel: 0.05 }), finishes.gilt, finishes.giltEdge, { z: 0.6 });
    place(group, solid([{ outer: ringOf(drum, 160) }], { depth: 1.75, bevel: 0.14 }), finishes.gilt, finishes.giltEdge, { z: 0.7 });
    // Tapa encajada, con sus tres muescas para abrirla
    place(group, solid([{ outer: ringOf(drum - 0.5, 140), holes: [ringOf(1.15, 48, { hole: true })] }], { depth: 0.16, bevel: 0.07 }), finishes.gilt, finishes.giltEdge, { z: 2.42 });
    for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2 + 0.4;
        place(group, rod(0.26, 0.05, 24), finishes.steelDark, undefined, { x: 4.55 * Math.cos(angle), y: 4.55 * Math.sin(angle), z: 2.56 });
    }
    place(group, solid([{ outer: ringOf(1, 48) }], { depth: 0.5, bevel: 0.08 }), finishes.steelBrushed, finishes.steel, { z: 2.3 });
    const square = [[0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [-0.5, -0.5]];
    place(group, solid([{ outer: square }], { depth: 0.75, bevel: 0.06 }), finishes.steelBrushed, finishes.steel, { z: 2.7 });
    return bake(group);
}

export function buildTrain(layer, finishes) {
    return {
        barrel: buildBarrel(layer, finishes),
        center: buildWheel(layer, finishes, 'center', 'barrel'),
        third: buildWheel(layer, finishes, 'third', 'center'),
        fourth: buildWheel(layer, finishes, 'fourth', 'third'),
    };
}
