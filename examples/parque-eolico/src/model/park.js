import { ALARMS } from './alarms.js';
import { FIXED_TRIPS } from './access.js';
import { TURBINES, TURBINE_BY_ID } from './layout.js';
import { LAST_STEP, NOW, STEP_HOURS } from './time.js';
import { solvePark, totalPower } from './wakes.js';
import { FORECAST, WEATHER } from './weather.js';

const FORECAST_POWER = FORECAST.map((wind) => totalPower(solvePark(wind)));

/**
 * El parque a lo largo del turno. Todas las cifras de la pantalla salen de aquí, así que cuadran entre sí.
 * Cambia solo cuando se reserva o se anula una salida: desde que termina la reparación, la máquina vuelve.
 */
export function createPark(trips = FIXED_TRIPS) {
    const active = (alarm, step) => {
        const trip = trips.find((item) => item.alarm === alarm.id);
        return step >= alarm.since && !(trip && step >= trip.done);
    };
    const alarmOf = (turbineIndex, step) => ALARMS.find((alarm) => TURBINE_BY_ID.get(alarm.turbine).index === turbineIndex && active(alarm, step)) ?? null;

    const steps = Array.from({ length: LAST_STEP + 1 }, (_, step) => {
        const alarms = TURBINES.map((turbine) => alarmOf(turbine.index, step));
        const wind = WEATHER[step];
        const turbines = solvePark(wind, (index) => alarms[index]?.share ?? 1);
        turbines.forEach((turbine, index) => {
            turbine.alarm = alarms[index];
        });
        return { wind, turbines, power: totalPower(turbines), healthy: totalPower(solvePark(wind)), forecast: FORECAST_POWER[step] };
    });

    return {
        steps,
        /** Alarmas abiertas en un momento, la más urgente primero. */
        alarmsAt: (step) => ALARMS.filter((alarm) => active(alarm, step)),
        /** Energía que ha dejado de dar desde que empezó, en MWh. */
        energyLost(alarm, step) {
            const { index } = TURBINE_BY_ID.get(alarm.turbine);
            let sum = 0;
            for (let i = alarm.since; i < step; i++) {
                const turbine = steps[i].turbines[index];
                if (turbine.alarm) sum += (turbine.possible - turbine.power) * STEP_HOURS;
            }
            return sum;
        },
        /** Lo que ganan las de detrás porque esta no gira: sin rotor no hay estela. */
        gainBehind(turbineIndex, step) {
            const current = steps[step];
            const running = solvePark(current.wind, (index) => (index === turbineIndex ? 1 : current.turbines[index].alarm?.share ?? 1));
            const others = current.turbines
                .map((turbine, index) => ({ index, gain: index === turbineIndex ? 0 : turbine.power - running[index].power }))
                .filter((item) => item.gain > 0.05)
                .sort((a, b) => b.gain - a.gain);
            return { total: others.reduce((sum, item) => sum + item.gain, 0), turbines: others.slice(0, 3) };
        },
    };
}

/** Por qué la potencia no es la prevista: lo que pone el viento (con sus estelas) y lo que ponen las averías. Suma exacta. */
export function explainGap(moment) {
    return {
        total: moment.power - moment.forecast,
        wind: moment.healthy - moment.forecast,
        faults: moment.power - moment.healthy,
    };
}

export const isForecast = (step) => step > NOW;
