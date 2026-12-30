import { planTrip, VESSELS, WINDOWS } from '../model/access.js';
import { KIND } from '../model/alarms.js';
import { TURBINES, TURBINE_BY_ID } from '../model/layout.js';
import { NOW } from '../model/time.js';
import { WEATHER } from '../model/weather.js';
import { drawCurve } from './curve.js';
import { find, icon, onAction, setHtml } from './dom.js';
import { clock, one, percent, span, unit } from './format.js';

const vesselName = (id) => VESSELS.find((vessel) => vessel.id === id).name;
const jump = (index, note) => `<button class="chip" data-action="select" data-value="${TURBINES[index].id}" data-key="chip-${TURBINES[index].id}">${TURBINES[index].id}<span>${note}</span></button>`;

function alarmBlock(alarm, { step, park, acknowledged }) {
    const known = acknowledged.has(alarm.id);
    const lost = park.energyLost(alarm, step);
    return `<section class="block block--alarm" data-kind="${alarm.kind}">
        <h3>${alarm.title}</h3>
        <p>${alarm.cause}</p>
        <p class="facts"><span>Desde las ${clock(alarm.since)}, hace ${span(step - alarm.since)}</span>${lost > 0.05 ? `<span>${unit(one(lost), 'MWh')} sin producir</span>` : ''}</p>
        ${known ? `<p class="known">${icon('check')}Reconocida</p>` : '<button class="button" data-action="acknowledge" data-key="acknowledge">Reconocer alarma</button>'}
    </section>`;
}

/** La salida dentro de su ventana, para ver de un golpe si va justa. */
function windowStrip(slot, trip) {
    const at = (step) => (((step - slot.start) / (slot.end - slot.start)) * 100).toFixed(2);
    return `<div class="strip" style="--start:${at(trip.start)}%;--arrive:${at(trip.arrive)}%;--done:${at(trip.done)}%;--end:${at(trip.end)}%">
        <span class="strip__trip"></span><span class="strip__work"></span>
        <span class="strip__from">${clock(slot.start)}</span><span class="strip__to">${clock(slot.end)}</span>
    </div>`;
}

function repairBlock(alarm, { trips }) {
    if (!alarm.repairHours) {
        const calm = WEATHER.findIndex((moment, step) => step > NOW && moment.speed < alarm.calmBelow);
        return `<section class="block"><h3>Arreglo a distancia</h3><p>Hace falta viento flojo. Baja de ${unit(alarm.calmBelow, 'm/s')} hacia las ${clock(calm)}, dentro de ${span(calm - NOW)}.</p></section>`;
    }
    const booked = trips.find((trip) => trip.alarm === alarm.id);
    const plan = booked ? { trip: booked } : planTrip(alarm, trips);
    const { trip } = plan;
    const work = `<p>${alarm.job}. ${alarm.crew} técnicos, ${span(alarm.repairHours * 6)} de trabajo y ${span(9)} de mar.</p>`;
    if (!trip) return `<section class="block"><h3>Ninguna lancha llega a tiempo</h3>${work}<p class="warning">Hacen falta ${span(plan.total)} seguidas y el hueco mayor es de ${span(plan.longest)}. Anula otra salida o espera a mañana.</p></section>`;
    const slot = WINDOWS.find((item) => trip.start >= item.start && trip.end <= item.end);
    const slack = slot.end - trip.end;
    const spare = slack ? `Vuelve ${span(slack)} antes de que suba la mar.` : 'Vuelve justo cuando sube la mar.';
    return `<section class="block">
        <h3>${booked ? `Sale ${vesselName(trip.vessel)} a las ${clock(trip.start)}` : `Cabe a las ${clock(trip.start)} con ${vesselName(trip.vessel)}`}</h3>
        ${work}${windowStrip(slot, trip)}
        <p class="${slack < 6 ? 'warning' : ''}">${spare}</p>
        ${booked ? `<button class="button" data-action="cancel" data-value="${trip.id}" data-key="cancel">Anular salida</button>` : `<button class="button button--main" data-action="book" data-key="book">Reservar, de ${clock(trip.start)} a ${clock(trip.end)}</button>`}
    </section>`;
}

function windBlock(turbine, { step, park }) {
    const moment = park.steps[step];
    const now = moment.turbines[turbine.index];
    const sources = [...now.sources].sort((a, b) => b.lost - a.lost).slice(0, 3).filter((source) => source.lost > 0.02);
    const gain = now.power < 0.01 && now.possible > 0 ? park.gainBehind(turbine.index, step) : null;
    const story = sources.length ? `<div class="chips"><span>Le quitan viento</span>${sources.map((source) => jump(source.index, percent(source.lost))).join('')}</div>` : '<p>No tiene a nadie delante: le llega el viento entero.</p>';
    const help = gain?.turbines.length ? `<div class="chips"><span>Con ella parada ganan</span>${gain.turbines.map((item) => jump(item.index, `+${one(item.gain)}`)).join('')}</div>` : '';
    return `<section class="block">
        <h3>Le llegan ${unit(one(now.speed), 'm/s')} de ${one(moment.wind.speed)}</h3>
        ${drawCurve({ free: moment.wind.speed, arriving: now.speed, power: now.power, possible: now.possible })}
        ${story}${help}
    </section>`;
}

export function mountDetail(store) {
    const root = find('[data-part="detail"]');
    const body = find('[data-place="detail-body"]', root);
    const alarmNow = () => {
        const { park, step, selected } = store.state;
        return selected ? park.steps[step].turbines[TURBINE_BY_ID.get(selected).index].alarm : null;
    };
    let last = null;

    onAction(root, {
        close: () => store.select(null),
        select: (id) => store.select(id),
        acknowledge: () => store.acknowledge(alarmNow()),
        book: () => store.book(alarmNow()),
        cancel: (id) => store.cancelTrip(id),
    });

    store.subscribe((state) => {
        root.inert = !state.selected;
        root.dataset.open = Boolean(state.selected);
        if (!state.selected) {
            last = null;
            return;
        }
        const turbine = TURBINE_BY_ID.get(state.selected);
        const now = state.park.steps[state.step].turbines[turbine.index];
        const status = now.alarm ? KIND[now.alarm.kind].label : 'En marcha';
        setHtml(find('[data-place="detail-head"]', root), `<h2>${turbine.id}</h2><p data-kind="${now.alarm?.kind ?? ''}">${status}</p><p class="detail__power">${now.alarm?.kind === 'silent' ? '≈ ' : ''}${one(now.power)}<span> de 8 MW</span></p>`);
        setHtml(body, `${now.alarm ? alarmBlock(now.alarm, state) + repairBlock(now.alarm, state) : ''}${windBlock(turbine, state)}`);
        if (last !== state.selected) body.scrollTop = 0;
        last = state.selected;
    });
}
