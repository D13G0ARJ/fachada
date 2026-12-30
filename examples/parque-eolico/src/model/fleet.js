import { HARBOUR_GATE, TURBINE_BY_ID } from './layout.js';
import { VESSELS } from './access.js';

const PATROL = { x: 3.1, z: 3.6, across: 1.5, down: 1.1, laps: 5 }; // la ronda de guardia, en km
const BERTH_KM = 0.3; // distancia a la que se queda de la máquina

const courseTo = (dx, dz) => ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;

function onPatrol(step) {
    const angle = (step / 144) * Math.PI * 2 * PATROL.laps;
    return {
        x: PATROL.x + Math.cos(angle) * PATROL.across,
        z: PATROL.z + Math.sin(angle) * PATROL.down,
        course: courseTo(-Math.sin(angle) * PATROL.across, Math.cos(angle) * PATROL.down),
        shown: true,
    };
}

function onTrip(trip, step) {
    const turbine = TURBINE_BY_ID.get(trip.turbine);
    const berth = { x: turbine.x + BERTH_KM, z: turbine.z + BERTH_KM };
    const sailing = 4.5; // pasos de ida, y otros tantos de vuelta
    const out = Math.min(1, (step - trip.start) / sailing);
    const back = Math.min(1, (trip.end - step) / sailing);
    const reach = Math.max(0, Math.min(out, back));
    const [dx, dz] = [berth.x - HARBOUR_GATE.x, berth.z - HARBOUR_GATE.z];
    return { x: HARBOUR_GATE.x + dx * reach, z: HARBOUR_GATE.z + dz * reach, course: back < 1 ? courseTo(-dx, -dz) : courseTo(dx, dz), shown: true };
}

/** Dónde está cada barco. Las lanchas solo se ven mientras hacen una salida. */
export function fleetAt(step, trips) {
    return VESSELS.map((vessel) => {
        if (vessel.guard) return { ...vessel, ...onPatrol(step) };
        const trip = trips.find((item) => item.vessel === vessel.id && step >= item.start && step <= item.end);
        return trip ? { ...vessel, ...onTrip(trip, step), trip } : { ...vessel, ...HARBOUR_GATE, course: 0, shown: false };
    });
}
