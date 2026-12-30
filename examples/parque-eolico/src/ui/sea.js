import { fleetAt } from '../model/fleet.js';
import { KIND } from '../model/alarms.js';
import { TURBINES, TURBINE_BY_ID } from '../model/layout.js';
import { isForecast } from '../model/park.js';
import { NOW } from '../model/time.js';
import { find, onAction, setHtml, setText } from './dom.js';
import { clock, compass, one, percent, round, span, unit } from './format.js';
import { visibleTurbines } from './watch.js';

const REACH = { mouse: 22, touch: 34 }; // a cuántos píxeles de una máquina cuenta como tocarla
const DRAG_START = 5;
const MARGIN = { top: 58, right: 30, bottom: 34, left: 30 };
/** Lo que tapan los controles del mapa cuando va encima de lo demás: abajo a la derecha, o arriba si es bajo. */
const STACKED_MARGIN = { top: 74, right: 10, bottom: 70, left: 10 };
const LOW_MARGIN = { ...STACKED_MARGIN, top: 84, bottom: 16 };
const stacked = matchMedia('(max-width: 1079px), (max-height: 599px)');
const low = matchMedia('(max-width: 700px), (max-height: 599px)'); // el mismo corte que .views en sea.css

/** Une el mar con la pantalla: le pasa el instante y recoge lo que se señala, se arrastra y se elige en él. */
export function mountSea(store) {
    const root = find('[data-part="sea"]');
    const canvas = find('canvas', root);
    const labels = find('[data-place="labels"]', root);
    const tip = find('[data-place="tip"]', root);
    const detail = find('[data-part="detail"]');
    const back = find('[data-action="now"]', root);
    let scene = null;
    let hovered = null;
    let drag = null;
    let mode = 'sea';

    const insets = () => {
        if (low.matches) return LOW_MARGIN;
        if (stacked.matches) return STACKED_MARGIN;
        return { ...MARGIN, right: store.state.selected ? detail.offsetWidth + 12 : MARGIN.right };
    };

    function moment({ step, park, selected, trips, filter, query }) {
        const { wind, turbines } = park.steps[step];
        const searching = Boolean(query.trim());
        const shown = searching || filter === 'stopped' || filter === 'wake' ? new Set(visibleTurbines(store.state).map((row) => row.index)) : null;
        const chosen = selected ? TURBINE_BY_ID.get(selected).index : -1;
        return {
            step,
            wind,
            vessels: fleetAt(step, trips),
            turbines: turbines.map((turbine, index) => ({
                speed: turbine.speed,
                power: turbine.power,
                possible: turbine.possible,
                thrust: turbine.thrust,
                state: turbine.alarm?.kind,
                facing: turbine.alarm?.kind === 'stopped' ? park.steps[turbine.alarm.since].wind.direction : undefined,
                dim: shown ? !shown.has(index) : false,
                mark: index === chosen || index === hovered,
            })),
        };
    }

    function drawLabels({ step, park, selected, acknowledged }) {
        const items = park.alarmsAt(step).filter((alarm) => !selected || alarm.turbine === selected).map((alarm) => ({ id: alarm.turbine, kind: alarm.kind, text: KIND[alarm.kind].label.toLowerCase(), known: acknowledged.has(alarm.id) }));
        if (selected && !items.some((item) => item.id === selected)) items.push({ id: selected, kind: '', text: '', known: true });
        setHtml(labels, items.map((item) => `<button class="label" tabindex="-1" data-action="select" data-value="${item.id}" data-kind="${item.kind}" data-known="${item.known}" data-chosen="${item.id === selected}"><b>${item.id}</b>${item.text && `<span>${item.text}</span>`}</button>`).join(''));
        placeLabels();
    }

    function placeLabels() {
        if (!scene) return;
        for (const label of labels.children) {
            const { top } = scene.locate(TURBINE_BY_ID.get(label.dataset.value).index);
            label.style.transform = `translate(${top.x.toFixed(1)}px, ${top.y.toFixed(1)}px) translate(-50%, -100%)`;
        }
        placeTip();
        root.style.setProperty('--camera', `${-scene.azimuth}deg`);
    }

    function placeTip() {
        tip.hidden = hovered === null || Boolean(drag?.moved);
        if (tip.hidden) return;
        const { park, step } = store.state;
        const now = park.steps[step].turbines[hovered];
        const { base } = scene.locate(hovered);
        setHtml(tip, `<b>${TURBINES[hovered].id}</b><span>${unit(one(now.power), 'MW')}</span><span>${unit(one(now.speed), 'm/s')}</span><span>${now.loss > 0.02 ? `−${percent(now.loss)} de viento` : 'viento libre'}</span>`);
        tip.style.transform = `translate(${base.x.toFixed(1)}px, ${(base.y + 16).toFixed(1)}px) translate(-50%, 0)`;
    }

    const point = (event) => {
        const box = canvas.getBoundingClientRect();
        return [event.clientX - box.left, event.clientY - box.top];
    };
    const hover = (index) => {
        if (index === hovered) return;
        hovered = index;
        canvas.style.cursor = index === null ? '' : 'pointer';
        scene.setMoment(moment(store.state));
        placeTip();
    };

    canvas.addEventListener('pointerdown', (event) => {
        if (!scene || event.button !== 0) return;
        drag = { x: event.clientX, y: event.clientY, moved: false };
        canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', (event) => {
        if (!scene) return;
        if (!drag) {
            hover(scene.pick(...point(event), REACH.mouse));
            return;
        }
        const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y];
        if (!drag.moved && Math.hypot(dx, dy) < DRAG_START) return;
        drag = { x: event.clientX, y: event.clientY, moved: true };
        scene.orbit(dx, dy);
    });
    canvas.addEventListener('pointerup', (event) => {
        if (scene && drag && !drag.moved) {
            const index = scene.pick(...point(event), REACH[event.pointerType] ?? REACH.touch);
            store.select(index === null || TURBINES[index].id === store.state.selected ? null : TURBINES[index].id);
        }
        drag = null;
    });
    canvas.addEventListener('pointercancel', () => { drag = null; });
    canvas.addEventListener('pointerleave', () => scene && !drag && hover(null));
    canvas.addEventListener('wheel', (event) => {
        if (!scene) return;
        event.preventDefault();
        scene.zoom(Math.exp(event.deltaY * 0.0012));
    }, { passive: false });

    const setMode = (next) => {
        mode = next;
        for (const button of root.querySelectorAll('[data-action="view"]')) button.setAttribute('aria-pressed', String(button.dataset.value === mode));
        store.select(null);
        scene?.setView(mode);
    };
    onAction(root, {
        select: (id) => store.select(id === store.state.selected ? null : id),
        view: setMode,
        zoom: (factor) => scene?.zoom(Number(factor)),
        center: () => scene?.reset(),
        now: () => {
            store.setPlaying(false);
            store.goTo(NOW);
        },
    });

    store.subscribe((state, reason) => {
        const { step, park, selected } = state;
        const { wind } = park.steps[step];
        const away = step - NOW;
        setText(find('[data-place="moment"]', root), away === 0 ? 'Ahora' : isForecast(step) ? 'Previsión' : 'Medido');
        setText(find('[data-place="moment-far"]', root), away === 0 ? '' : isForecast(step) ? `, dentro de ${span(away)}` : `, hace ${span(-away)}`);
        setText(find('[data-place="moment-time"]', root), clock(step));
        root.dataset.forecast = isForecast(step);
        back.hidden = away === 0;
        setText(find('[data-place="blow"]', root), `${unit(one(wind.speed), 'm/s')} del ${compass(wind.direction)}`);
        setText(find('[data-place="blow-angle"]', root), `${round(wind.direction)}°`);
        root.style.setProperty('--wind', `${wind.direction}deg`);
        drawLabels(state);
        if (!scene) return;
        scene.setMoment(moment(state));
        if (reason === 'selection') {
            scene.setInsets(insets());
            scene.focus(selected ? TURBINE_BY_ID.get(selected).index : null);
        }
    });

    return {
        toggleView: () => setMode(mode === 'sea' ? 'top' : 'sea'),
        /** Llega cuando la página ya se puede usar. */
        attach(createScene) {
            scene = createScene(canvas, { onMove: placeLabels, onReady: () => { root.dataset.live = 'true'; } });
            if (!scene) {
                root.dataset.live = 'never';
                return;
            }
            scene.setMoment(moment(store.state));
            scene.setInsets(insets());
            if (store.state.selected) scene.focus(TURBINE_BY_ID.get(store.state.selected).index);
            placeLabels();
            for (const query of [stacked, low]) query.addEventListener('change', () => scene.setInsets(insets()));
        },
    };
}
