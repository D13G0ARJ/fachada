import { heading, RATED_MW, ROTOR_KM, TURBINES } from './layout.js';

/**
 * Estelas con el modelo gaussiano de Bastankhah y Porté-Agel: detrás de cada rotor el viento llega frenado,
 * más cuanto más cerca y más en línea. Las estelas que se juntan suman sus cuadrados.
 */
export const WAKE_GROWTH = 0.045; // cuánto se abre la estela por cada metro recorrido; en el mar, poco
export const WAKE_ORIGIN = 0.25; // anchura al salir, en diámetros
const NEAR_LIMIT = 2; // el modelo no vale a menos de 2 diámetros

const CUT_IN = 3.5;
const RATED_SPEED = 12.5;
const CUT_OUT = 25;

export function powerAt(speed) {
    if (speed < CUT_IN || speed > CUT_OUT) return 0;
    if (speed >= RATED_SPEED) return RATED_MW;
    return (RATED_MW * (speed ** 3 - CUT_IN ** 3)) / (RATED_SPEED ** 3 - CUT_IN ** 3);
}

/** Empuje: a plena carga la pala deja pasar más viento y la estela se debilita. */
export function thrustAt(speed) {
    if (speed < CUT_IN || speed > CUT_OUT) return 0;
    return speed < 11 ? 0.8 : Math.max(0.18, 0.8 * (11 / speed) ** 3);
}

/** Parte del viento que se pierde a `behind` diámetros por detrás y `aside` de lado. */
function deficit(thrust, behind, aside) {
    if (behind <= 0 || thrust <= 0) return 0;
    const width = WAKE_GROWTH * Math.max(behind, NEAR_LIMIT) + WAKE_ORIGIN;
    const root = 1 - thrust / (8 * width * width);
    return (1 - Math.sqrt(Math.max(0, root))) * Math.exp(-(aside * aside) / (2 * width * width));
}

/**
 * Resuelve el parque entero con un viento. `share(index)` da cuánto de su potencia puede dar cada máquina:
 * 1 normal, 0 parada, en medio si está limitada.
 */
export function solvePark({ speed, direction }, share = () => 1) {
    const down = heading(direction + 180);
    const order = TURBINES.map((turbine) => ({ turbine, along: turbine.x * down.x + turbine.z * down.z })).sort((a, b) => a.along - b.along);
    const result = TURBINES.map(() => null);
    order.forEach(({ turbine }, position) => {
        const sources = [];
        let squares = 0;
        for (let i = 0; i < position; i++) {
            const other = order[i].turbine;
            const dx = (turbine.x - other.x) / ROTOR_KM;
            const dz = (turbine.z - other.z) / ROTOR_KM;
            const lost = deficit(result[other.index].thrust, dx * down.x + dz * down.z, dx * down.z - dz * down.x);
            if (lost < 0.004) continue;
            sources.push({ index: other.index, lost });
            squares += lost * lost;
        }
        const arriving = speed * (1 - Math.sqrt(squares));
        const part = share(turbine.index);
        result[turbine.index] = {
            speed: arriving,
            loss: Math.sqrt(squares),
            power: powerAt(arriving) * part,
            possible: powerAt(arriving),
            thrust: part > 0 ? thrustAt(arriving) * (0.4 + 0.6 * part) : 0,
            sources,
        };
    });
    return result;
}

export const totalPower = (solved) => solved.reduce((sum, turbine) => sum + turbine.power, 0);
