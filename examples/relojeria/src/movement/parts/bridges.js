import { AXES, BALANCE_RADIUS, BRIDGE_RADIUS, BRIDGE_THICKNESS, BRIDGE_TOP, BRIDGE_Z, SCREWS, WINDING } from '../calibre.js';
import { ratchetRing, wheelRing } from '../geometry/gears.js';
import { arm, box, circle, clip, cut, ringOf, trace, union } from '../geometry/outline.js';
import { solid } from '../geometry/solid.js';
import { crownPhase } from '../kinematics.js';
import { engrave } from './engraving.js';
import { addJewel, addScrew, place } from './kit.js';

const CELL = 0.13;
const BEVEL = 0.27;
const SCREW_HOLE = 1;
const CHATON = 0.24;
/** El apoyo se retira del canto; si no, termina en una lámina. */
const FOOT_SETBACK = 0.3;
const { center, barrel, third, fourth, escape, balance } = AXES;

const balanceClearance = circle(balance.x, balance.y, BALANCE_RADIUS + 0.4);
const caseClearance = circle(0, 0, BRIDGE_RADIUS);

function addBridge(layer, finishes, { field, holes, feetFrom }) {
    const outline = clip(0.5, field, caseClearance);
    const shape = trace(cut(0, outline, ...holes), box(BRIDGE_RADIUS + 0.5), CELL);
    place(layer, solid(shape, { depth: BRIDGE_THICKNESS, bevel: BEVEL, bottomBevel: 0.08, z: BRIDGE_Z }), finishes.bridge, finishes.bridgeEdge);
    // Apoyos: el puente se sostiene en el borde, fuera del paso de las ruedas
    const feet = trace(cut(0.3, (x, y) => outline(x, y) + FOOT_SETBACK, circle(0, 0, feetFrom)), box(BRIDGE_RADIUS + 0.5), CELL * 1.6);
    place(layer, solid(feet, { depth: BRIDGE_Z, bevel: 0.02 }), finishes.bridgeEdge);
}

function buildBarrelBridge(layer, finishes) {
    const { crownAxis } = WINDING;
    addBridge(layer, finishes, {
        field: cut(
            0.9,
            union(1.8, circle(-6.1, 7.3, 9), circle(1.6, 9.2, 5.2), arm({ x: -4, y: 3 }, center, 3.4, 1.95)),
            circle(third.x + 1.5, third.y - 0.6, 4.7),
        ),
        holes: [circle(center.x, center.y, 1.02), circle(barrel.x, barrel.y, 0.8), ...SCREWS.barrelBridge.map((s) => circle(s.x, s.y, SCREW_HOLE))],
        feetFrom: 13.85,
    });
    addJewel(layer, finishes, { ...center, z: BRIDGE_TOP, radius: 0.74, chaton: 0.27 });

    // Rochete y rueda de corona, soleados, a la vista
    const lift = BRIDGE_TOP + 0.06;
    const ratchet = [{ outer: ratchetRing(WINDING.ratchet, WINDING.module), holes: [ringOf(0.62, 4, { hole: true })] }];
    place(layer, solid(ratchet, { depth: 0.42, bevel: 0.06 }), finishes.ratchet, finishes.steel, { ...barrel, z: lift });
    addScrew(layer, finishes, { ...barrel, z: lift + 0.8, radius: 1.35, turn: 0.7 });
    place(layer, solid([{ outer: wheelRing(WINDING.crown, WINDING.module) }], { depth: 0.42, bevel: 0.05 }), finishes.steelBrushed, finishes.steel, { ...crownAxis, z: lift, turn: crownPhase });
    place(layer, solid([{ outer: ringOf(1.12, 60) }], { depth: 0.2, bevel: 0.07 }), finishes.steelBrushed, finishes.steel, { ...crownAxis, z: lift + 0.4 });
    addScrew(layer, finishes, { ...crownAxis, z: lift + 0.86, radius: 0.68, turn: 2.1 });

    // Trinquete, con su muelle
    const click = { x: -8.6, y: 3.2 };
    const tip = { x: barrel.x + 3.75 * Math.cos(3.5), y: barrel.y + 3.75 * Math.sin(3.5) };
    const clickShape = trace(union(0.5, circle(click.x, click.y, 0.72), arm(click, tip, 0.4, 0.14)), { x0: -11, y0: 1, x1: -5, y1: 6 }, 0.06);
    place(layer, solid(clickShape, { depth: 0.4, bevel: 0.08 }), finishes.steelBrushed, finishes.steel, { z: lift });
    addScrew(layer, finishes, { ...click, z: lift + 0.72, radius: 0.5 });

    SCREWS.barrelBridge.forEach((screw) => addScrew(layer, finishes, { ...screw, z: BRIDGE_TOP }));
    engrave(layer, {
        ...barrel,
        z: BRIDGE_TOP + 0.012,
        reach: 7,
        resolution: 1536,
        lines: [
            { text: 'CALIBRE NIEVA', radius: 5.5, middle: 143, size: 1.0, track: 0.2 },
            { text: 'Nº 07 DE 40', radius: 5.5, middle: -112, size: 0.74, track: 0.16, inward: true },
        ],
    });
}

function buildTrainBridge(layer, finishes) {
    const pivots = [
        { ...third, radius: 0.64 },
        { ...fourth, radius: 0.58 },
        { ...escape, radius: 0.5 },
    ];
    addBridge(layer, finishes, {
        field: cut(
            0.8,
            union(
                1.5,
                arm({ x: 9.9, y: 9.2 }, { x: 13.3, y: 3.5 }, 1.9, 1.9),
                arm({ x: 13.3, y: 3.5 }, { x: 13.6, y: -2.4 }, 1.9, 1.8),
                arm({ x: 13.6, y: -2.4 }, { x: 11.6, y: -7.2 }, 1.8, 1.6),
                arm({ x: 12.4, y: 6 }, third, 1.35, 0.85),
                circle(third.x, third.y, 1.72),
                arm({ x: 13.4, y: 0.4 }, fourth, 1.35, 0.8),
                circle(fourth.x, fourth.y, 1.62),
                arm({ x: 12.4, y: -5.4 }, escape, 1.2, 0.75),
                circle(escape.x, escape.y, 1.5),
            ),
            balanceClearance,
        ),
        holes: [...pivots.map((p) => circle(p.x, p.y, p.radius + CHATON)), ...SCREWS.trainBridge.map((s) => circle(s.x, s.y, SCREW_HOLE))],
        feetFrom: 11.7,
    });
    pivots.forEach((pivot) => addJewel(layer, finishes, { ...pivot, z: BRIDGE_TOP, chaton: CHATON }));
    SCREWS.trainBridge.forEach((screw) => addScrew(layer, finishes, { ...screw, z: BRIDGE_TOP }));
}

export function buildBridges(layer, finishes) {
    buildBarrelBridge(layer, finishes);
    buildTrainBridge(layer, finishes);
}
