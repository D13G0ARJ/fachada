import { Group } from 'three';
import { AXES, BALANCE_RADIUS, ESCAPE_RADIUS, PLATE_RADIUS, SCREWS, WINDING } from '../calibre.js';
import { wheelRing } from '../geometry/gears.js';
import { box, circle, cut, ringOf, trace, union } from '../geometry/outline.js';
import { solid } from '../geometry/solid.js';
import { engrave } from './engraving.js';
import { addJewel, place, rod, turned } from './kit.js';

const DECK = 0.75;
const FLOOR = 1.1;
/** Los rubíes del fondo sobresalen un poco, para que se vea su aceitera. */
const SUNK_SEAT = 0.34;
const RING_INNER = 15.6;
const { center, barrel, third, fourth, escape, pallet, balance } = AXES;

/** Tija y corona de cuerda, tumbadas en el plano de la platina. */
function addCrown(layer, finishes) {
    const stem = new Group();
    stem.rotation.set(0, Math.PI / 2, 0);
    const turn = new Group();
    turn.rotation.z = Math.atan2(WINDING.crownAxis.y, WINDING.crownAxis.x);
    turn.position.z = -0.35;
    turn.add(stem);
    layer.add(turn);
    place(stem, rod(0.42, 6, 28), finishes.steel, undefined, { z: 12.6 });
    place(stem, rod(1.05, 0.9, 40), finishes.steel, undefined, { z: 17.2 });
    place(stem, solid([{ outer: wheelRing(38, 0.105) }], { depth: 2.2, bevel: 0.22, bottomBevel: 0.2 }), finishes.goldSatin, undefined, { z: 18 });
    place(stem, turned([[1.55, 0], [1.55, 0.05], [1.45, 0.14], [1, 0.26], [0.5, 0.32], [0.001, 0.34]]), finishes.goldSatin, undefined, { z: 20.2 });
}

export function buildPlate(layer, finishes) {
    const seats = [center, third, fourth, escape, pallet];
    const wells = [
        circle(barrel.x, barrel.y, 6.95),
        union(0.8, circle(balance.x, balance.y, BALANCE_RADIUS + 0.75), circle(pallet.x, pallet.y, 3.4), circle(escape.x, escape.y, ESCAPE_RADIUS + 0.45)),
    ];
    const clearOfWells = ({ x, y }) => wells.every((well) => well(x, y) > 0.9);
    const screwHoles = [...SCREWS.barrelBridge, ...SCREWS.trainBridge, ...SCREWS.balanceBridge].filter(clearOfWells).map((s) => circle(s.x, s.y, 0.5));
    const holes = [center, third, fourth].map((p) => circle(p.x, p.y, 0.98));
    const deck = trace(cut(0, circle(0, 0, RING_INNER + 0.1), ...wells, ...holes, ...screwHoles), box(17), 0.13);
    place(layer, solid(deck, { depth: DECK, bevel: 0.16, z: -DECK }), finishes.plate, finishes.steel);
    place(layer, solid([{ outer: ringOf(PLATE_RADIUS - 0.05, 260) }], { depth: FLOOR, bevel: 0.05, bottomBevel: 0.2, z: -DECK - FLOOR }), finishes.plate, finishes.plateEdge);
    [finishes.barrelWell, finishes.balanceWell].forEach((finish, i) => {
        const floor = trace((px, py) => wells[i](px, py) - 0.05, box(17), 0.2);
        place(layer, solid(floor, { depth: 0.03, bevel: 0.01, z: -DECK }), finish);
    });
    place(
        layer,
        solid([{ outer: ringOf(PLATE_RADIUS, 300), holes: [ringOf(RING_INNER, 280, { hole: true })] }], { depth: DECK + 0.45, bevel: 0.13, bottomBevel: 0.05, z: -DECK }),
        finishes.steelBrushed,
        finishes.steel,
    );
    seats.forEach((seat) => {
        const sunk = seat === escape || seat === pallet;
        addJewel(layer, finishes, { ...seat, z: sunk ? -DECK + SUNK_SEAT : 0, radius: 0.66, chaton: 0.28 });
    });
    addJewel(layer, finishes, { ...balance, z: -DECK + SUNK_SEAT, radius: 0.8, chaton: 0.36 });
    place(layer, turned([[1.5, 0], [1.5, 0.12], [1.42, 0.18], [0.7, 0.18], [0.62, 0.1], [0.6, 0]]), finishes.steelBrushed, undefined, { ...barrel, z: -DECK });
    addCrown(layer, finishes);
    engrave(layer, {
        z: 0.462,
        reach: PLATE_RADIUS,
        resolution: 2048,
        lines: [
            { text: 'QUINCE RUBÍES', radius: 16.05, middle: 196, size: 0.62, track: 0.3 },
            { text: '18 000 ALTERNANCIAS POR HORA', radius: 16.05, middle: -58, size: 0.62, track: 0.3, inward: true },
        ],
    });
}
