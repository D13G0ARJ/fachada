import { powerAt } from '../model/wakes.js';
import { one, unit } from './format.js';

const [WIDTH, HEIGHT] = [308, 116];
const [LEFT, BOTTOM, TOP] = [4, 18, 12];
const TOP_SPEED = 16;

const x = (speed) => LEFT + (speed / TOP_SPEED) * (WIDTH - LEFT * 2);
const y = (power) => HEIGHT - BOTTOM - (power / 8) * (HEIGHT - BOTTOM - TOP);

/** La curva de potencia de la máquina: dónde estaría sin nadie delante y dónde la deja la estela. */
export function drawCurve({ free, arriving, power, possible }) {
    const curve = Array.from({ length: 65 }, (_, i) => (i / 64) * TOP_SPEED).map((speed, i) => `${i ? 'L' : 'M'}${x(speed).toFixed(1)} ${y(powerAt(speed)).toFixed(1)}`).join('');
    const between = Array.from({ length: 13 }, (_, i) => arriving + ((free - arriving) * i) / 12).map((speed, i) => `${i ? 'L' : 'M'}${x(speed).toFixed(1)} ${y(powerAt(speed)).toFixed(1)}`).join('');
    const marks = [4, 8, 12, 16].map((speed) => `<text class="curve__axis" x="${Math.min(x(speed), WIDTH - 12)}" y="${HEIGHT - 4}">${speed}</text>`).join('');
    const drop = possible - power > 0.05 ? `<line class="curve__drop" x1="${x(arriving)}" x2="${x(arriving)}" y1="${y(possible)}" y2="${y(power)}"/>` : '';
    return `<svg class="curve" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="Le llegan ${one(arriving)} metros por segundo de ${one(free)}. Da ${one(power)} megavatios.">
        <line class="curve__base" x1="${LEFT}" x2="${WIDTH - LEFT}" y1="${y(0)}" y2="${y(0)}"/>
        ${marks}<text class="curve__axis curve__axis--unit" x="${LEFT}" y="${HEIGHT - 4}">m/s</text>
        <path class="curve__line" d="${curve}"/>
        <path class="curve__lost" d="${between}"/>${drop}
        <circle class="curve__free" cx="${x(free)}" cy="${y(powerAt(free))}" r="3.5"/>
        <circle class="curve__now" cx="${x(arriving)}" cy="${y(power)}" r="4.5"/>
        <text class="curve__note" x="${x(free) + (free > 11.5 ? -8 : 8)}" y="${y(powerAt(free)) + (free > 11.5 ? -6 : 4)}" text-anchor="${free > 11.5 ? 'end' : 'start'}">${unit(one(powerAt(free)), 'MW')} sin estelas</text>
    </svg>`;
}
