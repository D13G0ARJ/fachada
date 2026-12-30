import { NOW } from '../model/time.js';
import { TURBINE_BY_ID } from '../model/layout.js';
import { find } from './dom.js';
import { togglePlay } from './timeline.js';
import { visibleTurbines } from './watch.js';

/** Atajos de una mano. No actúan mientras se escribe ni con teclas del sistema. */
export function mountKeyboard(store, sea) {
    const help = find('[data-part="help"]');
    const search = find('[data-place="search"]');
    const alarmOf = (id) => store.state.park.steps[store.state.step].turbines[TURBINE_BY_ID.get(id).index].alarm;

    const walk = (direction) => {
        const ids = visibleTurbines(store.state).map((row) => row.id);
        if (!ids.length) return;
        const at = ids.indexOf(store.state.selected);
        store.select(ids[at < 0 ? (direction > 0 ? 0 : ids.length - 1) : (at + direction + ids.length) % ids.length]);
    };
    const move = (steps) => {
        store.setPlaying(false);
        store.goTo(store.state.step + steps);
    };
    const keys = {
        ArrowDown: () => walk(1),
        ArrowUp: () => walk(-1),
        ArrowRight: ({ shiftKey }) => move(shiftKey ? 6 : 1),
        ArrowLeft: ({ shiftKey }) => move(shiftKey ? -6 : -1),
        ' ': () => togglePlay(store),
        a: () => move(NOW - store.state.step),
        r: () => {
            const { selected, acknowledged } = store.state;
            const alarm = selected ? alarmOf(selected) : visibleTurbines({ ...store.state, filter: 'attention', query: '' }).map((row) => row.now.alarm).find((item) => !acknowledged.has(item.id));
            if (alarm) store.acknowledge(alarm);
        },
        z: () => store.undo(),
        v: () => sea.toggleView(),
        '/': () => search.focus(),
        '?': () => help.showModal(),
    };

    document.addEventListener('keydown', (event) => {
        if (event.ctrlKey || event.metaKey || event.altKey || help.open) return;
        const { target, key } = event;
        if (key === 'Escape') {
            if (target === search && search.value) return; // el propio campo se vacía
            if (target === search) search.blur();
            else store.select(null);
            return;
        }
        if (target.matches('input[type="search"]')) return;
        if (key === ' ' && target.matches('button')) return;
        if (target.matches('input[type="range"]') && key.startsWith('Arrow') && !event.shiftKey) return;
        const run = keys[key.length === 1 ? key.toLowerCase() : key];
        if (!run) return;
        event.preventDefault();
        run(event);
    });
    find('[data-action="help"]').addEventListener('click', () => help.showModal());
    help.addEventListener('click', (event) => event.target === help && help.close());
}
