import { createGate, withRequested } from '../domain/gate.js';
import { createReefers } from '../domain/reefers.js';
import { createYard } from '../domain/yard.js';
import { initialState, loadLog, planFor, reduce, saveLog } from './history.js';

/** Estado del patio. La pantalla y el 3D se suscriben; nadie más lo toca. */
export function createStore() {
    const stacked = createYard();
    const trucks = createGate(stacked);
    const yard = withRequested(stacked, trucks);
    const start = initialState(yard, trucks);
    const listeners = new Set();
    let log = loadLog();
    let state = replay();

    function replay() {
        try {
            return log.reduce(reduce, start);
        } catch {
            // Registro de otra versión del ejemplo
            log = [];
            return start;
        }
    }

    const commit = (event) => {
        saveLog(log);
        for (const listener of listeners) listener(state, event);
    };

    return {
        allContainers: yard,
        allTrucks: start.trucks,
        reefers: createReefers(yard),
        get state() {
            return state;
        },
        get canUndo() {
            return log.length > 0;
        },
        container: (code) => state.yard.find((c) => c.code === code),
        truckFor: (code) => state.trucks.find((t) => t.code === code),
        orderFor: (code) => state.orders.find((o) => o.code === code),
        plan: (code) => planFor(state, code),
        subscribe: (listener) => listeners.add(listener),
        dispatch(action) {
            const step = action.type === 'step' ? planFor(state, action.code).steps[0] : null;
            state = reduce(state, action);
            log = [...log, action];
            commit({ ...action, step });
        },
        undo() {
            log = log.slice(0, -1);
            state = replay();
            commit({ type: 'undo' });
        },
        reset() {
            log = [];
            state = start;
            commit({ type: 'undo' });
        },
    };
}
