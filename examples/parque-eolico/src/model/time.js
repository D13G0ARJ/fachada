/** El turno dura 24 h, de 18:00 a 18:00, en pasos de 10 minutos: los mismos que guarda el SCADA. */

export const START_HOUR = 18;
export const STEPS_PER_HOUR = 6;
export const LAST_STEP = 24 * STEPS_PER_HOUR;
export const STEP_HOURS = 1 / STEPS_PER_HOUR;

/** '02:40' a paso. Las horas anteriores a las 18:00 son del día siguiente. */
export function stepAt(clock) {
    const [hours, minutes] = clock.split(':').map(Number);
    return Math.round((((hours - START_HOUR + 24) % 24) + minutes / 60) * STEPS_PER_HOUR);
}

export const NOW = stepAt('02:40');
export const hoursToSteps = (hours) => Math.round(hours * STEPS_PER_HOUR);
