import { LAST_STEP, stepAt } from './time.js';

/**
 * El tiempo de esta noche inventada: pasa un frente, el viento rola de SSO a NO y la mar baja con retraso.
 * Lo previsto es el parte de la víspera: daba algo más de viento y el giro dos horas antes.
 */
const SPEED = [['18:00', 9.2], ['20:00', 11.4], ['22:00', 13.6], ['23:30', 13.1], ['01:00', 11.7], ['02:40', 10.9], ['05:00', 9.4], ['07:30', 7.9], ['10:00', 7.7], ['12:30', 9.3], ['15:00', 11.8]];
const SPEED_END = 13.4;
const SPEED_FORECAST = [['18:00', 9.6], ['20:00', 11.2], ['22:00', 13.2], ['23:30', 13.6], ['01:00', 12.4], ['02:40', 11.5], ['05:00', 9.9], ['07:30', 8.4], ['10:00', 7.6], ['12:30', 8.8], ['15:00', 11.5]];
const DIRECTION = [['18:00', 204], ['21:00', 212], ['23:00', 224], ['01:00', 238], ['02:40', 247], ['04:30', 259], ['06:30', 278], ['09:00', 294], ['13:00', 306]];
const DIRECTION_END = 318;
const DIRECTION_FORECAST = [['18:00', 206], ['21:00', 222], ['23:00', 238], ['01:00', 254], ['02:40', 266], ['04:30', 278], ['06:30', 288], ['09:00', 296], ['13:00', 306]];
const WAVES = [['18:00', 1.45], ['20:30', 1.85], ['23:30', 2.35], ['02:40', 1.92], ['05:30', 1.49], ['07:30', 1.18], ['10:00', 1.02], ['12:00', 1.22], ['13:30', 1.52]];
const WAVES_END = 2.05;

/** Interpola entre puntos sin pasarse (Hermite monótona), un valor por paso. */
function curve(points, end) {
    const x = [...points.map(([clock]) => stepAt(clock)), LAST_STEP];
    const y = [...points.map(([, value]) => value), end];
    const slope = x.map((_, i) => {
        if (i === 0 || i === x.length - 1) return 0;
        const before = (y[i] - y[i - 1]) / (x[i] - x[i - 1]);
        const after = (y[i + 1] - y[i]) / (x[i + 1] - x[i]);
        return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
    });
    let i = 0;
    return Array.from({ length: LAST_STEP + 1 }, (_, step) => {
        while (i < x.length - 2 && step > x[i + 1]) i++;
        const width = x[i + 1] - x[i];
        const t = (step - x[i]) / width;
        const [t2, t3] = [t * t, t * t * t];
        return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * width * slope[i] + (3 * t2 - 2 * t3) * y[i + 1] + (t3 - t2) * width * slope[i + 1];
    });
}

/** Racheo de lo medido: repetible, para que las cifras no bailen al recargar. */
const gust = (step, size) => size * (Math.sin(step * 1.7) * 0.5 + Math.sin(step * 0.61 + 2) * 0.35 + Math.sin(step * 3.1 + 1) * 0.15);

const speed = curve(SPEED, SPEED_END).map((value, step) => value + gust(step, 0.22));
const waves = curve(WAVES, WAVES_END).map((value, step) => value + gust(step + 40, 0.035));
const direction = curve(DIRECTION, DIRECTION_END).map((value, step) => value + gust(step + 9, 1.4));

export const WEATHER = speed.map((value, step) => ({ speed: value, direction: direction[step], waves: waves[step] }));

const speedForecast = curve(SPEED_FORECAST, 13.2);
const directionForecast = curve(DIRECTION_FORECAST, 316);
export const FORECAST = speedForecast.map((value, step) => ({ speed: value, direction: directionForecast[step] }));
