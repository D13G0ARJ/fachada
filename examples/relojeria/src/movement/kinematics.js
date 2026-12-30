import { AMPLITUDE, AXES, ESCAPE_TEETH, FREQUENCY, MESH, WINDING } from './calibre.js';

const TAU = Math.PI * 2;
/** Un golpe suelta medio diente de la rueda de escape. */
const BEAT_ANGLE = TAU / ESCAPE_TEETH / 2;
/** Parte de la semioscilación en la que el áncora está suelta. */
const IMPULSE = 0.1;
export const LEVER_ANGLE = (7.5 * Math.PI) / 180;

/**
 * Fase del piñón para que un hueco suyo reciba al diente de la rueda en la línea que une los centros.
 * En ese punto las dos fracciones de paso tienen que sumar medio diente.
 */
export function meshPhase(from, to, wheelTeeth, pinionTeeth, wheelPhase) {
    const line = Math.atan2(to.y - from.y, to.x - from.x);
    const wheelTurn = ((line - wheelPhase) / TAU) * wheelTeeth;
    return line + Math.PI - ((0.5 - wheelTurn) / pinionTeeth) * TAU;
}

const smooth = (t) => t * t * (3 - 2 * t);

/** Golpes dados hasta el instante `time`: avanza de uno en uno, cuando el volante pasa por el centro. */
function beats(time) {
    const half = time * 2 * FREQUENCY;
    const nearest = Math.round(half);
    const progress = (half - nearest) / IMPULSE + 0.5;
    return nearest - 1 + smooth(Math.min(1, Math.max(0, progress)));
}

/** Ángulo de cada pieza en el instante `time`, en segundos de reloj. */
export function pose(time) {
    const count = beats(time);
    const escape = -count * BEAT_ANGLE;
    const step = (driven, { wheel, pinion }) => (-driven * pinion) / wheel;
    const fourth = step(escape, MESH.fourth);
    const third = step(fourth, MESH.third);
    const center = step(third, MESH.center);
    const barrel = step(center, MESH.barrel);

    const phase = {};
    phase.center = barrelMesh(barrel);
    phase.third = meshPhase(AXES.center, AXES.third, MESH.center.wheel, MESH.center.pinion, phase.center);
    phase.fourth = meshPhase(AXES.third, AXES.fourth, MESH.third.wheel, MESH.third.pinion, phase.third);
    phase.escape = meshPhase(AXES.fourth, AXES.escape, MESH.fourth.wheel, MESH.fourth.pinion, phase.fourth);

    const parity = Math.floor(count + 1e-6);
    const swing = smooth(count - parity);
    const side = parity % 2 === 0 ? 1 : -1;

    return {
        barrel,
        ...phase,
        lever: LEVER_ANGLE * side * (1 - 2 * swing),
        balance: -AMPLITUDE * Math.sin(TAU * FREQUENCY * time),
        escapeWheel: escape,
    };
}

const barrelMesh = (barrel) => meshPhase(AXES.barrel, AXES.center, MESH.barrel.wheel, MESH.barrel.pinion, barrel);

export const crownPhase = meshPhase(AXES.barrel, WINDING.crownAxis, WINDING.ratchet, WINDING.crown, 0);
