import { AXES, ESCAPE_RADIUS, ESCAPE_TEETH, LEVER_DIRECTION, MESH } from '../calibre.js';
import { escapeRing, pinionRing, spokeWindows } from '../geometry/gears.js';
import { arm, box, circle, cut, trace, union } from '../geometry/outline.js';
import { solid } from '../geometry/solid.js';
import { addJewel, addScrew, bake, place, rod, rotor } from './kit.js';

const WHEEL_Z = 2.1;
const LEVER_Z = 2.05;
/** La cara de impulso va cortada al bies. */
const PALLET_STONE = [[0.48, -0.13], [0.48, 0.13], [-0.4, 0.13], [-0.5, -0.13]];
const DEG = Math.PI / 180;

function buildEscapeWheel(layer, finishes) {
    const pinionGroup = rotor(layer, AXES.escape);
    const { pinion, module } = MESH.fourth;
    place(pinionGroup, solid([{ outer: pinionRing(pinion, module) }], { depth: 0.9, bevel: 0.04 }), finishes.steelBrushed, finishes.steel, { z: 1 });
    place(pinionGroup, rod(0.16, 3.7), finishes.steel);
    place(pinionGroup, rod(0.09, 4.4, 12), finishes.steel, undefined, { z: -0.25 });
    bake(pinionGroup);

    const wheel = rotor(layer, AXES.escape);
    const windows = spokeWindows({ inner: 0.52, outer: ESCAPE_RADIUS * 0.62, spokes: 4, width: 0.3 });
    place(wheel, solid([{ outer: escapeRing(ESCAPE_TEETH, ESCAPE_RADIUS), holes: windows }], { depth: 0.26, bevel: 0.035, z: WHEEL_Z }), finishes.steelBrushed, finishes.steel);
    place(wheel, rod(0.42, 0.16, 32), finishes.gold, undefined, { z: WHEEL_Z + 0.26 });
    bake(wheel);
    return { pinionGroup, wheel };
}

/** Áncora: cuerpo de acero pulido, dos paletas de rubí y la horquilla que recibe el golpe del volante. */
function buildLever(layer, finishes) {
    const lever = rotor(layer, AXES.pallet);
    const inner = rotor(lever, { x: 0, y: 0 });
    inner.userData.moves = false;
    inner.rotation.z = LEVER_DIRECTION;

    const length = Math.hypot(AXES.balance.x - AXES.pallet.x, AXES.balance.y - AXES.pallet.y) - 0.62;
    const body = union(
        0.45,
        circle(0, 0, 0.5),
        arm({ x: 0, y: 0 }, { x: -0.42, y: 1.22 }, 0.34, 0.27),
        arm({ x: 0, y: 0 }, { x: -0.42, y: -1.22 }, 0.34, 0.27),
        arm({ x: 0, y: 0 }, { x: length - 0.4, y: 0 }, 0.3, 0.15),
        circle(length - 0.25, 0, 0.4),
    );
    const shape = trace(cut(0.05, body, arm({ x: length - 0.2, y: 0 }, { x: length + 1, y: 0 }, 0.16, 0.24)), box(length + 1), 0.05);
    place(inner, solid(shape, { depth: 0.3, bevel: 0.07, z: LEVER_Z }), finishes.steelBrushed, finishes.steel);

    [1, -1].forEach((side) => {
        const stone = solid([{ outer: PALLET_STONE }], { depth: 0.36, bevel: 0.05 });
        place(inner, stone, finishes.ruby, undefined, { x: -0.7, y: side * 1.27, z: LEVER_Z - 0.03, turn: side * 14 * DEG });
    });
    place(inner, rod(0.13, 3), finishes.steel);
    bake(lever);
    return lever;
}

/** Puente de áncora: una barra corta, atravesada, con sus dos tornillos. */
function buildPalletBridge(layer, finishes) {
    const { x, y } = AXES.pallet;
    const reach = 2.55;
    const ends = [1, -1].map((side) => ({ x: x - Math.sin(LEVER_DIRECTION) * reach * side, y: y + Math.cos(LEVER_DIRECTION) * reach * side }));
    const field = union(0.9, circle(x, y, 0.82), ...ends.map((end) => circle(end.x, end.y, 0.72)), ...ends.map((end) => arm({ x, y }, end, 0.4, 0.5)));
    const shape = trace(cut(0, field, circle(x, y, 0.55)), box(16), 0.09);
    place(layer, solid(shape, { depth: 0.4, bevel: 0.12, z: 2.6 }), finishes.steelBrushed, finishes.steel);
    ends.forEach((end) => {
        place(layer, rod(0.62, 2.6 + 0.6, 36), finishes.steel, undefined, { ...end, z: -0.6 });
        addScrew(layer, finishes, { ...end, z: 3.12, radius: 0.42 });
    });
    addJewel(layer, finishes, { x, y, z: 3, radius: 0.42, chaton: 0.13, pivot: 0.08 });
}

export function buildEscapement(layer, finishes) {
    const { pinionGroup, wheel } = buildEscapeWheel(layer, finishes);
    buildPalletBridge(layer, finishes);
    return { escapePinion: pinionGroup, escapeWheel: wheel, lever: buildLever(layer, finishes) };
}
