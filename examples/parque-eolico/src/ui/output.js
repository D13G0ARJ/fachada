import { TURBINES } from '../model/layout.js';
import { explainGap, isForecast } from '../model/park.js';
import { powerAt } from '../model/wakes.js';
import { find, setText } from './dom.js';
import { clock, round, signed, unit } from './format.js';

/** Lo que falta por dar en las averiadas. Las de detrás reciben más viento y devuelven una parte. */
const lostToFaults = ({ turbines }) => turbines.reduce((sum, turbine) => sum + (turbine.alarm ? turbine.possible - turbine.power : 0), 0);

const HEAVY_WAKES = 0.22;

function windReason(gap, wakes) {
    if (Math.abs(gap) < 1) return 'Viento como el previsto';
    if (gap > 0) return 'Sopla más de lo previsto';
    return wakes > HEAVY_WAKES ? 'El viento va en línea con las filas' : 'Sopla menos de lo previsto';
}

/** Potencia frente a lo previsto, y a qué se debe la diferencia. */
export function mountOutput(store) {
    const root = find('[data-part="output"]');
    const place = (name) => find(`[data-place="${name}"]`, root);

    store.subscribe(({ step, park }) => {
        const moment = park.steps[step];
        const gap = explainGap(moment);
        const free = TURBINES.length * powerAt(moment.wind.speed);
        const wakes = free ? 1 - moment.healthy / free : 0;
        const lost = Math.round(lostToFaults(moment));
        const scale = Math.max(moment.power, moment.forecast, 1);

        setText(place('label'), isForecast(step) ? `Potencia esperada a las ${clock(step)}` : `Potencia a las ${clock(step)}`);
        setText(place('power'), round(moment.power));
        setText(place('forecast'), unit(round(moment.forecast), 'MW'));
        setText(place('wind-gap'), unit(signed(gap.wind), 'MW'));
        setText(place('wind-reason'), windReason(gap.wind, wakes));
        setText(place('fault-gap'), unit(signed(-lost), 'MW'));
        setText(place('spare-gap'), unit(signed(Math.round(gap.faults) + lost), 'MW'));
        root.dataset.forecast = isForecast(step);
        root.style.setProperty('--power', moment.power / scale);
        root.style.setProperty('--faults', Math.max(0, -gap.faults) / scale);
        root.style.setProperty('--forecast', moment.forecast / scale);
    });
}
