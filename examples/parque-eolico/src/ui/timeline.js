import { canTransfer } from '../model/access.js';
import { isForecast } from '../model/park.js';
import { LAST_STEP, NOW } from '../model/time.js';
import { find, onAction, setText } from './dom.js';
import { clock, compass, one, round, unit } from './format.js';
import { drawLanes } from './lanes.js';

const HEAD_ROOM = 34; // las horas que quedarían a medias bajo la que se mira
const PLAY_INTERVAL = 260; // milisegundos por cada diez minutos del turno

export function mountTimeline(store) {
    const root = find('[data-part="timeline"]');
    const chart = find('[data-place="chart"]', root);
    const lanes = find('[data-place="lanes"]', root);
    const head = find('[data-place="playhead"]', root);
    const range = find('[data-place="range"]', root);
    const value = (name) => find(`[data-place="${name}"]`, root);
    let drawn = null;
    let timer = 0;

    range.max = LAST_STEP;

    function draw() {
        const width = Math.round(chart.clientWidth);
        if (!width) return;
        drawn = drawLanes(store.state, width);
        lanes.innerHTML = drawn.svg;
        placeHead(store.state.step);
    }
    function placeHead(step) {
        if (!drawn) return;
        head.style.transform = `translateX(${drawn.x(step)}px)`;
        for (const hour of lanes.querySelectorAll('.hour')) hour.style.opacity = Math.abs(hour.getAttribute('x') - drawn.x(step)) < HEAD_ROOM ? 0 : 1;
    }

    const stepUnder = (event) => {
        const start = drawn.x(0);
        const end = drawn.x(LAST_STEP);
        return ((event.clientX - chart.getBoundingClientRect().left - start) / (end - start)) * LAST_STEP;
    };
    chart.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        chart.setPointerCapture(event.pointerId);
        store.setPlaying(false);
        store.goTo(stepUnder(event));
        range.focus({ preventScroll: true });
        event.preventDefault();
    });
    chart.addEventListener('pointermove', (event) => {
        if (chart.hasPointerCapture(event.pointerId)) store.goTo(stepUnder(event));
    });
    range.addEventListener('input', () => {
        const step = Number(range.value); // antes de parar: cada cambio vuelve a escribir el valor
        store.setPlaying(false);
        store.goTo(step);
    });

    onAction(root, {
        play: () => togglePlay(store),
        now: () => {
            store.setPlaying(false);
            store.goTo(NOW);
        },
    });

    store.subscribe((state, reason) => {
        const { step, park, playing } = state;
        const { wind, power } = park.steps[step];
        if (['start', 'trip', 'selection'].includes(reason)) draw();
        placeHead(step);
        range.value = step;
        range.setAttribute('aria-valuetext', `${clock(step)}, ${isForecast(step) ? 'previsión' : 'medido'}`);
        setText(value('time'), clock(step));
        setText(value('wind'), unit(one(wind.speed), 'm/s'));
        setText(value('direction'), `${round(wind.direction)}° ${compass(wind.direction)}`);
        setText(value('power'), unit(round(power), 'MW'));
        setText(value('waves'), unit(one(wind.waves), 'm'));
        setText(value('transfer'), canTransfer(step) ? 'se puede salir' : 'no se puede salir');
        root.dataset.transfer = canTransfer(step);
        head.dataset.now = step === NOW;
        find('[data-action="now"]', root).disabled = step === NOW;
        const play = find('[data-action="play"]', root);
        play.setAttribute('aria-pressed', String(playing));
        play.setAttribute('aria-label', playing ? 'Parar' : 'Ver pasar el turno');

        clearInterval(timer);
        if (playing) timer = setInterval(() => (store.state.step >= LAST_STEP ? store.setPlaying(false) : store.goTo(store.state.step + 1)), PLAY_INTERVAL);
    });
    new ResizeObserver(draw).observe(chart);
}

/** Al final del turno, empieza otra vez desde el principio. */
export function togglePlay(store) {
    if (!store.state.playing && store.state.step >= LAST_STEP) store.goTo(0);
    store.setPlaying(!store.state.playing);
}
