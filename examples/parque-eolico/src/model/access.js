import { hoursToSteps, LAST_STEP, NOW, stepAt } from './time.js';
import { WEATHER } from './weather.js';

/** Con más ola o más viento que esto no se pasa a nadie del barco a la escalera. */
export const WAVE_LIMIT = 1.5;
export const WIND_LIMIT = 12;
const SAILING_HOURS = 0.75; // de puerto al parque

export const canTransfer = (step) => WEATHER[step].waves < WAVE_LIMIT && WEATHER[step].speed < WIND_LIMIT;

function findWindows() {
    const windows = [];
    let start = null;
    for (let step = 0; step <= LAST_STEP + 1; step++) {
        const open = step <= LAST_STEP && canTransfer(step);
        if (open && start === null) start = step;
        if (!open && start !== null) {
            if (step - start >= 6) windows.push({ start, end: step - 1 });
            start = null;
        }
    }
    return windows;
}

export const WINDOWS = findWindows();
export const nextWindow = (step) => WINDOWS.find((slot) => slot.end > step) ?? null;

/** Las dos lanchas de traslado se reservan; la de guardia no sale del parque. Nombres inventados. */
export const VESSELS = [
    { id: 'pardela', name: 'Pardela', role: 'Traslado, 12 plazas' },
    { id: 'cormoran', name: 'Cormorán', role: 'Traslado, 12 plazas' },
    { id: 'fulmar', name: 'Fulmar', role: 'Guardia', guard: true },
];

export const FIXED_TRIPS = [
    { id: 'plan-1', vessel: 'cormoran', turbine: 'D08', label: 'Revisión anual', start: stepAt('06:10'), end: stepAt('09:30'), fixed: true },
];

/**
 * Qué reparaciones caben en lo que queda de turno, la más urgente primero y sin que dos usen la misma lancha a la vez.
 * De las que se quedan fuera dice cuál tendría que ceder su sitio (`instead`), empezando por la menos urgente.
 */
export function proposeTrips(alarms, trips) {
    const waiting = alarms.filter((alarm) => alarm.repairHours && !trips.some((trip) => trip.alarm === alarm.id));
    const fits = [];
    const left = [];
    for (const alarm of waiting) {
        const { trip } = planTrip(alarm, [...trips, ...fits]);
        if (trip) fits.push(trip);
        else left.push(alarm);
    }
    const plan = [...trips, ...fits];
    const rivals = plan.filter((trip) => trip.alarm).reverse();
    const instead = (alarm) => rivals.find((rival) => planTrip(alarm, plan.filter((trip) => trip !== rival)).trip)?.turbine;
    return { fits, left: left.map((alarm) => ({ turbine: alarm.turbine, instead: instead(alarm) })) };
}

/**
 * Primera salida en la que cabe el trabajo entero, ida y vuelta incluidas, dentro de una ventana y con una lancha libre.
 * Devuelve { trip, slack } o, si no cabe, { reason }.
 */
export function planTrip(alarm, trips, from = NOW) {
    const sailing = hoursToSteps(SAILING_HOURS);
    const work = hoursToSteps(alarm.repairHours);
    const total = work + sailing * 2;
    let best = null;
    let longest = 0;
    for (const slot of WINDOWS) {
        for (const vessel of VESSELS.filter((item) => !item.guard)) {
            let start = Math.max(slot.start, from + 1);
            const busy = trips.filter((trip) => trip.vessel === vessel.id).sort((a, b) => a.start - b.start);
            for (const trip of [...busy, { start: slot.end, end: slot.end }]) {
                const room = Math.min(trip.start, slot.end) - start;
                longest = Math.max(longest, room);
                if (room >= total && (!best || start < best.trip.start)) {
                    const trip_ = { id: `trip-${alarm.id}`, alarm: alarm.id, vessel: vessel.id, turbine: alarm.turbine, label: alarm.turbine, start, end: start + total, arrive: start + sailing, done: start + sailing + work };
                    best = { trip: trip_, slack: slot.end - (start + total) };
                }
                start = Math.max(start, trip.end);
            }
        }
    }
    return best ? { ...best, total } : { total, longest, reason: 'full' };
}
