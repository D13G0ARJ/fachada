/*
 * El calibre en números. Milímetros y radianes, con el eje Z saliendo de la platina hacia los puentes.
 * Todo lo demás (geometría, engrane, rótulos) se deduce de aquí.
 */
const DEG = Math.PI / 180;

const polar = (radius, degrees, from = { x: 0, y: 0 }) => ({
    x: from.x + radius * Math.cos(degrees * DEG),
    y: from.y + radius * Math.sin(degrees * DEG),
});

export const PLATE_RADIUS = 16.5;
export const BRIDGE_RADIUS = 15.4;
export const BRIDGE_Z = 3.2;
export const BRIDGE_THICKNESS = 1.35;
export const BRIDGE_TOP = BRIDGE_Z + BRIDGE_THICKNESS;

/** Oscilación: 2,5 Hz son 18 000 alternancias por hora. */
export const FREQUENCY = 2.5;
export const AMPLITUDE = 270 * DEG;
export const ESCAPE_TEETH = 15;

/*
 * Engranes: rueda que manda, piñón que obedece.
 * 80/10 · 75/10 · 80/8 = 600: el escape da 600 vueltas por cada una del centro.
 */
export const MESH = {
    barrel: { wheel: 80, pinion: 10, module: 0.16 },
    center: { wheel: 80, pinion: 10, module: 0.135 },
    third: { wheel: 75, pinion: 10, module: 0.12 },
    fourth: { wheel: 80, pinion: 8, module: 0.105 },
};

const reach = ({ wheel, pinion, module }) => ((wheel + pinion) * module) / 2;

const center = { x: 0, y: 0 };
const barrel = polar(reach(MESH.barrel), 125);
const third = polar(reach(MESH.center), 45);
const fourth = polar(reach(MESH.third), -60, third);
const escape = polar(reach(MESH.fourth), -88, fourth);
const balance = { x: 1.6, y: -9.3 };

export const ESCAPE_RADIUS = 2.4;
const toBalance = Math.atan2(balance.y - escape.y, balance.x - escape.x);
/** Las paletas abrazan dos dientes y medio: ±30° vistos desde la rueda. */
const palletReach = ESCAPE_RADIUS / Math.cos(30 * DEG);
const pallet = {
    x: escape.x + Math.cos(toBalance) * palletReach,
    y: escape.y + Math.sin(toBalance) * palletReach,
};

export const AXES = { center, barrel, third, fourth, escape, pallet, balance };
export const LEVER_DIRECTION = toBalance;

/** Ruedas de corona y rochete, encima del puente de barrilete. */
export const WINDING = {
    module: 0.12,
    ratchet: 60,
    crown: 36,
    crownAxis: polar((96 * 0.12) / 2, 22, barrel),
};

export const BALANCE_RADIUS = 5.1;

export const SCREWS = {
    barrelBridge: [polar(13.3, 151), polar(13.3, 106), { x: -8.9, y: 0.9 }, { x: 3.7, y: 11.3 }],
    trainBridge: [polar(13.4, 33), polar(13.4, 2), polar(13.4, -29)],
    balanceBridge: [
        { x: -5.75, y: -10.7 },
        { x: 9.15, y: -9.75 },
    ],
};
