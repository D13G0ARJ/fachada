import { VESSELS, WAVE_LIMIT, WINDOWS } from '../model/access.js';
import { LAST_STEP, NOW, STEPS_PER_HOUR } from '../model/time.js';
import { clock } from './format.js';

/** Las franjas del turno. Todas comparten el eje de horas, así que una línea vertical las corta a la vez. */

const line = (values, x, y, from = 0) => values.map((value, i) => `${i ? 'L' : 'M'}${x(from + i).toFixed(1)} ${y(value).toFixed(1)}`).join('');
const scaleY = (top, height, max, min = 0) => (value) => top + height - ((value - min) / (max - min)) * height;

function ruler(x, { top, bottom, every }) {
    let out = '';
    for (let step = 0; step <= LAST_STEP; step += STEPS_PER_HOUR) {
        const major = (step / STEPS_PER_HOUR) % every === 0;
        out += `<line class="tick${major ? ' tick--major' : ''}" x1="${x(step)}" x2="${x(step)}" y1="${major ? top : top + 4}" y2="${major ? bottom : top + 8}"/>`;
        if (major && step > 0 && step < LAST_STEP) out += `<text class="hour" x="${x(step)}" y="${top - 6}">${clock(step).slice(0, 2)}</text>`;
    }
    return out;
}

/** Barba de viento, como en los partes: el astil sale hacia donde viene el viento; pluma entera, 10 nudos; media, 5. */
function barb({ speed, direction }, cx, cy) {
    let knots = Math.round((speed * 1.94384) / 5) * 5;
    let at = -11;
    let feathers = '';
    for (; knots >= 10; knots -= 10, at += 3) feathers += `M0 ${at}l5.5 -2.2`;
    if (knots >= 5) feathers += `M0 ${at}l3 -1.2`;
    return `<path class="barb" transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${direction.toFixed(0)}) scale(1.5)" d="M0 0V-11${feathers}"/><circle class="barb__foot" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="1.3"/>`;
}

function windLane(park, x, { top, height, barbEvery }) {
    let barbs = '';
    for (let step = barbEvery; step < LAST_STEP; step += barbEvery) barbs += barb(park.steps[step].wind, x(step), top + height * 0.52);
    return barbs;
}

function powerLane(park, x, { top, height }) {
    const y = scaleY(top, height, 384);
    const power = park.steps.map((moment) => moment.power);
    const forecast = park.steps.map((moment) => moment.forecast);
    const gap = `${line(forecast, x, y)}${power.map((_, i) => LAST_STEP - i).map((step) => `L${x(step).toFixed(1)} ${y(power[step]).toFixed(1)}`).join('')}Z`;
    return `<path class="power-area" d="${line(power, x, y)}V${top + height}H${x(0)}Z"/>
        <path class="power-gap" d="${gap}"/>
        <path class="power-forecast" d="${line(forecast, x, y)}"/>
        <path class="power-line" d="${line(power.slice(0, NOW + 1), x, y)}"/>
        <path class="power-line power-line--ahead" d="${line(power.slice(NOW), x, y, NOW)}"/>`;
}

function waveLane(park, x, { top, height, narrow }) {
    const y = scaleY(top, height, 2.6, 0.4);
    const waves = park.steps.map((moment) => moment.wind.waves);
    const open = WINDOWS.map((slot) => {
        const inside = waves.slice(slot.start, slot.end + 1);
        return `<path class="window" d="${line(inside, x, y, slot.start)}V${y(WAVE_LIMIT)}H${x(slot.start)}Z"/><rect class="window__floor" x="${x(slot.start)}" y="${top + height - 2}" width="${x(slot.end) - x(slot.start)}" height="2"/>`;
    }).join('');
    return `${open}<line class="limit" x1="${x(0)}" x2="${x(LAST_STEP)}" y1="${y(WAVE_LIMIT)}" y2="${y(WAVE_LIMIT)}"/><path class="wave-line" d="${line(waves, x, y)}"/>
        ${WINDOWS.length ? `<text class="limit__label" x="${(x(WINDOWS[0].start) + x(WINDOWS[0].end)) / 2}" y="${y(WAVE_LIMIT) - 5}">se puede salir${narrow ? '' : ', menos de 1,5 m'}</text>` : ''}`;
}

function vesselLanes(trips, x, { top, rowHeight, selected, narrow }) {
    return VESSELS.filter((vessel) => !vessel.guard).map((vessel, row) => {
        const y = top + row * rowHeight;
        const bars = trips.filter((trip) => trip.vessel === vessel.id).map((trip) => {
            const width = x(trip.end) - x(trip.start);
            return `<g class="trip" data-fixed="${Boolean(trip.fixed)}" data-selected="${trip.turbine === selected}"><rect x="${x(trip.start)}" y="${y + 2}" width="${width}" height="${rowHeight - 4}" rx="3"/>${width > 34 ? `<text x="${x(trip.start) + 7}" y="${y + rowHeight / 2 + 4}">${trip.turbine}${width > 110 && trip.fixed ? ` ${trip.label.toLowerCase()}` : ''}</text>` : ''}</g>`;
        }).join('');
        const name = narrow ? `<text x="${x(0)}" y="${y + rowHeight / 2 + 4}">${vessel.name}</text>` : '';
        return `${name}<line class="berth" x1="${x(0) + (narrow ? 62 : 0)}" x2="${x(LAST_STEP)}" y1="${y + rowHeight / 2}" y2="${y + rowHeight / 2}"/>${bars}`;
    }).join('');
}

/** Alturas de cada franja, en píxeles. El CSS de los rótulos usa las mismas. */
export const LANES = { ruler: 24, wind: 44, power: 58, waves: 44, vessels: 21, gap: 9 };

export function drawLanes({ park, trips, selected }, width) {
    const inset = 10;
    const x = (step) => inset + (step / LAST_STEP) * (width - inset * 2);
    const narrow = width < 620;
    const wind = LANES.ruler;
    const power = wind + LANES.wind + LANES.gap;
    const waves = power + LANES.power + LANES.gap;
    const vessels = waves + LANES.waves + LANES.gap;
    const height = vessels + LANES.vessels * 2 + 4;
    const past = x(NOW);
    return {
        height,
        x,
        svg: `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true">
            <rect class="ahead" x="${past}" y="${LANES.ruler}" width="${x(LAST_STEP) - past}" height="${height - LANES.ruler}"/>
            ${ruler(x, { top: LANES.ruler, bottom: height, every: narrow ? 4 : 2 })}
            ${windLane(park, x, { top: wind + 4, height: LANES.wind - 8, barbEvery: narrow ? 12 : 6 })}
            ${powerLane(park, x, { top: power, height: LANES.power })}
            ${waveLane(park, x, { top: waves, height: LANES.waves, narrow })}
            ${vesselLanes(trips, x, { top: vessels, rowHeight: LANES.vessels, selected, narrow })}
            <line class="now" x1="${past}" x2="${past}" y1="${LANES.ruler - 4}" y2="${height}"/>
        </svg>`,
    };
}
