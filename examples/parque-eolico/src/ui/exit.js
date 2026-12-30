import { nextWindow, proposeTrips, VESSELS } from '../model/access.js';
import { TURBINE_BY_ID } from '../model/layout.js';
import { NOW } from '../model/time.js';
import { find, onAction, setHtml } from './dom.js';
import { clock, one, span, unit } from './format.js';

const vesselName = (id) => VESSELS.find((vessel) => vessel.id === id).name;
/** Lo que daría ahora mismo si no estuviera averiada; la que solo perdió la señal ya lo está dando. */
function gain(trip, park) {
    const { index } = TURBINE_BY_ID.get(trip.turbine);
    const { possible, power, alarm } = park.steps[NOW].turbines[index];
    return alarm.kind === 'silent' ? 'vuelve la señal' : unit(`+${one(possible - power)}`, 'MW');
}
const tripRow = (trip, park) => `<li><button data-action="select" data-value="${trip.turbine}" data-key="trip-${trip.turbine}"><b>${trip.turbine}</b><span>${clock(trip.start)} a ${clock(trip.end)}, ${vesselName(trip.vessel)}</span><span>${gain(trip, park)}</span></button></li>`;
const leftRow = ({ turbine, instead }) => `<li><button class="chip" data-action="select" data-value="${turbine}" data-key="left-${turbine}">${turbine}<span>${instead ? `en vez de ${instead}` : 'no cabe'}</span></button></li>`;

function heading(slot, step) {
    if (!slot) return ['Sin más salidas hasta las 18:00', 'Mar o viento por encima del límite'];
    if (step >= slot.start) return [`Se puede salir hasta las ${clock(slot.end)}`, `Quedan ${span(slot.end - step)} de mar en calma`];
    return [`Se puede salir de ${clock(slot.start)} a ${clock(slot.end)}`, `Desde ahora, ${span(slot.start - step)} para que baje la ola`];
}

/** Cuándo se puede salir y qué reparaciones caben: la decisión de la noche. Cuenta siempre desde ahora, no desde la hora que se mira. */
export function mountExit(store) {
    const root = find('[data-part="exit"]');
    onAction(root, { select: (id) => store.select(id), book: () => store.bookProposal() });

    store.subscribe(({ park, trips }) => {
        const slot = nextWindow(NOW);
        const [title, note] = heading(slot, NOW);
        const booked = trips.filter((trip) => trip.alarm);
        const { fits, left } = proposeTrips(park.alarmsAt(NOW), trips);
        const rest = left.length ? `<ul class="exit__left" aria-label="No queda lancha para todas. Las que esperan:">${left.map(leftRow).join('')}</ul>` : '';
        const action = fits.length ? `<button class="button button--main" data-action="book" data-key="book-all">Reservar ${fits.length === 1 ? 'esta salida' : `las ${fits.length} salidas`}</button>` : '';
        root.dataset.open = Boolean(slot && NOW >= slot.start);
        setHtml(root, `<h2>${title}</h2><p class="exit__rule">${note}</p><ul class="trips">${[...booked, ...fits].map((trip) => tripRow(trip, park)).join('')}</ul>${rest}${action}`);
    });
}
