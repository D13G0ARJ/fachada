import { FIXED_TRIPS, planTrip, proposeTrips } from './model/access.js';
import { ALARMS } from './model/alarms.js';
import { createPark } from './model/park.js';
import { LAST_STEP, NOW } from './model/time.js';

export const FILTERS = ['attention', 'stopped', 'wake', 'all'];

/** Todo lo que puede cambiar en la pantalla y las únicas formas de cambiarlo. */
export function createState() {
    const listeners = new Set();
    const history = [];
    const state = {
        step: NOW,
        selected: null,
        filter: 'attention',
        query: '',
        playing: false,
        trips: FIXED_TRIPS,
        acknowledged: new Set(ALARMS.filter((alarm) => alarm.acknowledged).map((alarm) => alarm.id)),
        park: createPark(FIXED_TRIPS),
        notice: null,
    };

    const change = (values, reason) => {
        Object.assign(state, values);
        listeners.forEach((listener) => listener(state, reason));
    };
    const setTrips = (trips, extra, reason) => change({ trips, park: createPark(trips), ...extra }, reason);
    /** Hace algo reversible: guarda cómo volver y lo ofrece en un aviso. */
    const remember = (text, undo) => {
        const entry = { text, undo };
        history.push(entry);
        return entry;
    };

    return {
        state,
        subscribe(listener) {
            listeners.add(listener);
            listener(state, 'start');
        },
        goTo: (step) => change({ step: Math.min(LAST_STEP, Math.max(0, Math.round(step))) }, 'time'),
        select: (id) => change({ selected: id }, 'selection'),
        setFilter: (filter) => change({ filter }, 'filter'),
        search: (query) => change({ query }, 'filter'),
        setPlaying: (playing) => change({ playing }, 'time'),
        acknowledge(alarm) {
            if (state.acknowledged.has(alarm.id)) return;
            const before = state.acknowledged;
            const notice = remember(`Alarma de ${alarm.turbine} reconocida`, () => change({ acknowledged: before, notice: null }, 'alarm'));
            change({ acknowledged: new Set([...before, alarm.id]), notice }, 'alarm');
        },
        book(alarm) {
            const { trip } = planTrip(alarm, state.trips);
            if (!trip) return;
            const before = state.trips;
            const notice = remember(`Salida a ${alarm.turbine} reservada`, () => setTrips(before, { notice: null }, 'trip'));
            setTrips([...before, trip], { notice }, 'trip');
        },
        /** Reserva de una vez todo lo que cabe. */
        bookProposal() {
            const before = state.trips;
            const { fits } = proposeTrips(state.park.alarmsAt(NOW), before);
            if (!fits.length) return;
            const notice = remember(fits.length === 1 ? `Salida a ${fits[0].turbine} reservada` : `${fits.length} salidas reservadas`, () => setTrips(before, { notice: null }, 'trip'));
            setTrips([...before, ...fits], { notice }, 'trip');
        },
        cancelTrip(id) {
            const before = state.trips;
            const trip = before.find((item) => item.id === id);
            const notice = remember(`Salida a ${trip.turbine} anulada`, () => setTrips(before, { notice: null }, 'trip'));
            setTrips(before.filter((item) => item.id !== id), { notice }, 'trip');
        },
        undo() {
            history.pop()?.undo();
        },
        dismiss: () => change({ notice: null }, 'notice'),
    };
}
