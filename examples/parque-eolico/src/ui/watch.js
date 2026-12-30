import { KIND } from '../model/alarms.js';
import { TURBINES, TURBINE_BY_ID } from '../model/layout.js';
import { isForecast } from '../model/park.js';
import { powerAt } from '../model/wakes.js';
import { find, icon, onAction, setHtml, setText } from './dom.js';
import { clock, one, percent, span, unit } from './format.js';

const WAKE_SHARE = 0.4; // desde aquí, la estela le quita tanto que merece verse

const powerLoss = (turbine) => turbine.possible - turbine.power;

/** Las máquinas que pasan el filtro, con lo urgente arriba. */
export function visibleTurbines({ step, park, filter, query }) {
    const { turbines, wind } = park.steps[step];
    const wanted = query.trim().toUpperCase();
    const free = powerAt(wind.speed); // lo que daría sin nadie delante
    const rows = TURBINES.map((turbine) => {
        const now = turbines[turbine.index];
        return { ...turbine, now, wakeShare: free ? 1 - now.possible / free : 0 };
    });
    const passes = {
        attention: (row) => row.now.alarm,
        stopped: (row) => row.now.alarm?.kind === 'stopped',
        wake: (row) => row.wakeShare > WAKE_SHARE,
        all: () => true,
    };
    const order = {
        wake: (a, b) => b.wakeShare - a.wakeShare,
        all: (a, b) => a.index - b.index,
    };
    const urgent = (a, b) => KIND[a.now.alarm.kind].rank - KIND[b.now.alarm.kind].rank || powerLoss(b.now) - powerLoss(a.now) || a.now.alarm.since - b.now.alarm.since;
    if (wanted) return rows.filter((row) => row.id.includes(wanted));
    return rows.filter(passes[filter]).sort(order[filter] ?? urgent);
}

function alarmRow({ id, now }, { step, selected, acknowledged, trips }) {
    const { alarm } = now;
    const known = acknowledged.has(alarm.id);
    const trip = trips.find((item) => item.alarm === alarm.id);
    const lost = powerLoss(now);
    const figure = alarm.kind === 'silent' ? `<span class="row__figure row__figure--guess">≈ ${one(now.power)}</span>` : `<span class="row__figure">−${one(lost)}</span>`;
    const need = trip ? `${icon('boat')}<span class="hidden">Salida reservada a las</span>${clock(trip.start)}` : alarm.repairHours ? `${icon('boat')}<span class="hidden">Hay que ir en barco</span>` : '';
    const state = isForecast(step) ? `${span(step - alarm.since)} ${KIND[alarm.kind].label.toLowerCase()}` : `${KIND[alarm.kind].label} hace ${span(step - alarm.since)}`;
    const pending = !known && !isForecast(step); // lo que aún no ha pasado no se reconoce
    return `<li class="row row--alarm" data-kind="${alarm.kind}" data-known="${known}" ${selected === id ? 'aria-current="true"' : ''}>
        <button class="row__main" data-action="select" data-value="${id}" data-key="row-${id}">
            <span class="row__mark" aria-hidden="true"></span>
            <span class="row__id">${id}</span>
            <span class="row__title">${alarm.title}</span>
            ${figure}
            <span class="row__detail"><span>${state}</span><span class="row__need" data-booked="${Boolean(trip)}">${need}</span></span>
        </button>
        ${pending ? `<button class="row__acknowledge" data-action="acknowledge" data-value="${id}" data-key="ack-${id}" aria-label="Reconocer la alarma de ${id}" title="Reconocer (R)">Reconocer</button>` : ''}
    </li>`;
}

function plainRow({ id, now, wakeShare }, { selected }) {
    return `<li class="row row--plain" ${selected === id ? 'aria-current="true"' : ''}>
        <button class="row__main" data-action="select" data-value="${id}" data-key="row-${id}">
            <span class="row__id">${id}</span>
            <span class="row__meter" style="--level:${(now.power / 8).toFixed(3)};--possible:${(now.possible / 8).toFixed(3)}"></span>
            <span class="row__wake">${wakeShare > 0.02 ? `−${percent(wakeShare)}` : 'viento libre'}</span>
            <span class="row__figure">${one(now.power)}</span>
        </button>
    </li>`;
}

const EMPTY = {
    attention: 'Nada pide atención a esta hora.',
    stopped: 'Ninguna máquina parada a esta hora.',
    wake: 'Ninguna pierde más del 40 % por estar detrás de otra.',
    search: 'No hay ninguna máquina con ese número. Van de A01 a F08.',
};

export function mountWatch(store) {
    const root = find('[data-part="watch"]');
    const list = find('[data-place="list"]', root);
    const heading = find('[data-place="list-heading"]', root);
    const search = find('[data-place="search"]', root);

    onAction(root, {
        select: (id) => store.select(store.state.selected === id ? null : id),
        filter: (filter) => {
            search.value = '';
            store.search('');
            store.setFilter(filter);
        },
        acknowledge: (id) => store.acknowledge(store.state.park.steps[store.state.step].turbines[TURBINE_BY_ID.get(id).index].alarm),
    });
    search.addEventListener('input', () => store.search(search.value));

    store.subscribe((state, reason) => {
        const rows = visibleTurbines(state);
        const searching = Boolean(state.query.trim());
        const alarmed = searching || state.filter === 'attention' || state.filter === 'stopped';
        for (const tab of root.querySelectorAll('[data-action="filter"]')) {
            const filter = tab.dataset.value;
            tab.setAttribute('aria-pressed', String(!searching && filter === state.filter));
            setText(find('b', tab), String(visibleTurbines({ ...state, filter, query: '' }).length));
        }
        setText(heading, alarmed ? unit('Falta por dar,', 'MW') : unit('Da ahora,', 'MW'));
        setHtml(list, rows.map((row) => (row.now.alarm && alarmed ? alarmRow(row, state) : plainRow(row, state))).join('') || `<li class="empty">${EMPTY[searching ? 'search' : state.filter]}</li>`);
        if (reason === 'selection' && state.selected) list.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
    });
}
