import { START_HOUR, STEPS_PER_HOUR } from '../model/time.js';

const HARD_SPACE = '\u00a0';
const decimal = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];

export const one = (value) => decimal.format(value).replace('-', '−');
export const round = (value) => whole.format(Math.abs(value) < 0.5 ? 0 : value).replace('-', '−');
export const signed = (value, format = round) => (format(value) === '0' ? '0' : `${value > 0 ? '+' : ''}${format(value)}`);
export const unit = (value, name) => `${value}${HARD_SPACE}${name}`;
export const percent = (part) => unit(round(part * 100), '%');
export const compass = (degrees) => POINTS[Math.round((((degrees % 360) + 360) % 360) / 22.5) % 16];

/** Paso del turno a hora de reloj. */
export function clock(step) {
    const minutes = Math.round((START_HOUR + step / STEPS_PER_HOUR) * 60) % 1440;
    return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/** Pasos a duración: "2 h 50 min". */
export function span(steps) {
    const minutes = Math.round((steps * 60) / STEPS_PER_HOUR);
    const [h, m] = [Math.floor(minutes / 60), minutes % 60];
    return [h && unit(h, 'h'), (m || !h) && unit(m, 'min')].filter(Boolean).join(' ');
}
