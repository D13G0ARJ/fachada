import { blockOf } from '../domain/layout.js';
import { applyStep, planRetrieval } from '../domain/plan.js';

const KEY = 'marisma-yard-1';
const CRANE_KEY = 'marisma-crane-1';

/** Órdenes con las que arranca el ejemplo, por posición en la cola de puerta. */
const SEEDED_ORDERS = [1, 4];

export function initialState(yard, trucks) {
    const orders = SEEDED_ORDERS.map((i) => newOrder(yard, trucks[i].code, trucks));
    return { yard, trucks, orders, finished: [], notified: new Set() };
}

function newOrder(yard, code, trucks) {
    const container = yard.find((c) => c.code === code);
    return { code, block: container.block, crane: blockOf(container.block).crane, plate: trucks.find((t) => t.code === code)?.plate ?? null, done: 0 };
}

export const wantedCodes = (state) => new Set(state.trucks.map((t) => t.code));
export const planFor = (state, code) => {
    const target = state.yard.find((c) => c.code === code);
    return planRetrieval(state.yard, target, wantedCodes(state));
};

/** Cada cosa que hace una persona es una línea; el estado sale de repetirlas. Deshacer es borrar la última. */
export function reduce(state, action) {
    switch (action.type) {
        case 'send':
            return { ...state, orders: [...state.orders, newOrder(state.yard, action.code, state.trucks)] };
        case 'cancel':
            return { ...state, orders: state.orders.filter((o) => o.code !== action.code) };
        case 'notify':
            return { ...state, notified: new Set([...state.notified, action.code]) };
        case 'step':
            return completeStep(state, action.code);
        default:
            return state;
    }
}

function completeStep(state, code) {
    const order = state.orders.find((o) => o.code === code);
    const step = planFor(state, code).steps[0];
    const yard = applyStep(state.yard, step);
    if (step.kind === 'move') {
        return { ...state, yard, orders: state.orders.map((o) => (o === order ? { ...o, done: o.done + 1 } : o)) };
    }
    return {
        ...state,
        yard,
        orders: state.orders.filter((o) => o !== order),
        trucks: state.trucks.filter((t) => t.code !== code),
        finished: [...state.finished, order],
    };
}

/** Lo hecho sobrevive a cerrar la pestaña. Si el navegador no deja guardar, se sigue en memoria. */
export function loadLog() {
    const saved = read(KEY);
    return Array.isArray(saved) ? saved : [];
}
export const saveLog = (log) => write(KEY, log);

/** Cada teléfono recuerda la grúa de quien lo lleva. */
export const loadCrane = () => read(CRANE_KEY);
export const saveCrane = (crane) => write(CRANE_KEY, crane);

function read(key) {
    try {
        return JSON.parse(localStorage.getItem(key));
    } catch {
        return null;
    }
}

function write(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Sin espacio o en modo privado: no hay nada que la persona pueda hacer
    }
}
