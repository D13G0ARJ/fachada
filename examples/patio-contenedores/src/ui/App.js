import { blockOf } from '../domain/layout.js';
import { clockLabel } from '../state/clock.js';
import { loadCrane, saveCrane } from '../state/history.js';
import { currentRoute, paths } from '../state/router.js';
import { containerView } from './containerView.js';
import { gateView } from './gateView.js';
import { loadScene } from './loadScene.js';
import { ordersView } from './ordersView.js';
import { planView } from './planView.js';
import { reefersView } from './reefersView.js';
import { SceneBridge } from './SceneBridge.js';
import { searchView } from './searchView.js';

const find = (selector) => document.querySelector(selector);
const phone = matchMedia('(max-width: 719px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const PANEL_GAP = 12;
const TICK_MS = 20000;

/** Une la ruta, el estado y las vistas. Las vistas solo devuelven texto; aquí se escucha y se decide. */
export class App {
    #route = { name: 'gate' };
    #query = '';
    #page = 0;
    #crane = loadCrane() ?? 'RTG 2';
    #mode = 'scene';
    #simulation = null;
    #origin = paths.gate;

    constructor(store) {
        this.store = store;
        this.bridge = new SceneBridge(store);
        this.view = find('#view');
        this.plan = find('#plan');
        this.input = find('#search');
    }

    start() {
        // El gruista abre en el teléfono lo suyo; el encargado, la puerta
        if (!currentRoute()) history.replaceState(null, '', phone.matches ? paths.orders : paths.gate);
        this.#listen();
        this.#navigate();
        setInterval(() => this.#tick(), TICK_MS);
        this.#mountScene();
    }

    async #mountScene() {
        const canvas = find('#scene');
        const scene = await loadScene({
            canvas,
            labels: find('#labels'),
            yard: this.store.allContainers,
            trucks: this.store.allTrucks,
            insets: this.#insets(),
            reduced: reducedMotion.matches,
            onPick: (code) => code && (location.hash = paths.container(code)),
        });
        if (!scene) {
            find('#mode-scene').disabled = true;
            this.#setMode('plan');
            return;
        }
        document.body.dataset.scene = 'ready';
        scene.setYard(this.store.state.yard);
        scene.setTrucks(this.store.state.trucks);
        this.bridge.attach(scene, this.#focus());
        new ResizeObserver(() => scene.setInsets(this.#insets())).observe(find('.panel'));
        this.#render();
    }

    #insets() {
        if (phone.matches) return { top: find('.masthead').offsetHeight + PANEL_GAP, right: 0, bottom: PANEL_GAP };
        return { top: 0, right: find('.panel').offsetWidth + PANEL_GAP * 2, bottom: 0 };
    }

    /** Qué enseña el 3D para lo que hay en la lista. */
    #focus() {
        if (this.#route.name === 'container') return { kind: 'container', code: this.#route.code };
        if (this.#route.name === 'reefers') return { kind: 'reefers' };
        if (this.#route.name === 'orders') {
            const order = this.store.state.orders.find((o) => o.crane === this.#crane);
            if (order) return { kind: 'container', code: order.code };
        }
        return { kind: 'home' };
    }

    #navigate() {
        const next = currentRoute() ?? { name: 'gate' };
        if (this.#simulation) this.#endSimulation();
        if (next.name === 'container' && this.#route.name !== 'container') this.#origin = paths[this.#route.name];
        this.#route = next;
        this.#query = '';
        this.input.value = '';
        this.#render();
        this.view.scrollTop = 0;
        this.bridge.focus(this.#focus());
    }

    #render() {
        const { name, code } = this.#route;
        const focused = document.activeElement?.closest?.('[data-action]')?.dataset.action;
        const views = {
            gate: () => gateView(this.store),
            reefers: () => reefersView(this.store, this.#page),
            orders: () => ordersView(this.store, this.#crane),
            container: () => containerView(this.store, code, this.#simulation),
        };
        this.view.innerHTML = this.#query ? searchView(this.store, this.#query) : views[name]();
        if (focused) this.view.querySelector(`[data-action="${focused}"]`)?.focus({ preventScroll: true });
        const back = this.view.querySelector('[data-back]');
        if (back) back.href = this.#origin;
        for (const button of this.view.querySelectorAll('[data-needs-scene]')) button.hidden = !this.bridge.scene || this.#mode !== 'scene';

        const section = name === 'container' ? Object.keys(paths).find((key) => paths[key] === this.#origin) : name;
        for (const link of document.querySelectorAll('[data-tab]')) {
            if (link.dataset.tab === section) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        }
        const { yard, trucks, orders } = this.store.state;
        find('[data-count="gate"]').textContent = trucks.length;
        find('[data-count="orders"]').textContent = orders.length;
        find('[data-count="reefers"]').textContent = yard.filter((c) => this.store.reefers.get(c.code)?.fault).length || '';
        document.body.dataset.section = name;
        find('#clear-search').hidden = this.input.value === '';
        if (this.#mode === 'plan') this.plan.innerHTML = planView(this.store, this.#focus().code);
        this.#showTime();
    }

    #showTime() {
        find('#clock').textContent = clockLabel();
    }

    /** El reloj avanza sin robar el foco ni mover la lista mientras alguien la toca. */
    #tick() {
        const label = clockLabel();
        if (label === find('#clock').textContent) return;
        this.#showTime();
        if (!this.#simulation && !this.view.contains(document.activeElement)) this.#render();
    }

    #setMode(mode) {
        this.#mode = mode;
        document.body.dataset.mode = mode;
        find('#mode-scene').setAttribute('aria-pressed', mode === 'scene');
        find('#mode-plan').setAttribute('aria-pressed', mode === 'plan');
        this.plan.hidden = mode !== 'plan';
        this.#render();
    }

    #listen() {
        addEventListener('hashchange', () => this.#navigate());
        this.store.subscribe((_, event) => {
            this.#render();
            const block = event.step ? (this.store.orderFor(event.code) ?? this.store.state.finished.at(-1)).block : null;
            this.bridge.sync({ ...event, block }, this.#focus());
        });
        this.input.addEventListener('input', () => {
            this.#query = this.input.value.trim();
            this.#render();
        });
        find('#search-form').addEventListener('submit', (event) => {
            event.preventDefault();
            const first = this.#query && this.view.querySelector('.row');
            if (!first) return;
            this.input.blur();
            if (first.hash === location.hash) this.#navigate();
            else location.hash = first.hash;
        });
        document.addEventListener('click', (event) => {
            const control = event.target.closest('[data-action]');
            if (control) this.#act(control.dataset);
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === '/' && document.activeElement !== this.input) {
                event.preventDefault();
                this.input.focus();
            }
            if (event.key !== 'Escape') return;
            if (this.#query || document.activeElement === this.input) this.#clearSearch();
            else if (this.#simulation) this.#endSimulation(true);
            else if (this.#route.name === 'container') location.hash = this.#origin;
        });
    }

    #act({ action, code, crane, page, mode }) {
        const actions = {
            mode: () => this.#setMode(mode),
            'clear-search': () => this.#clearSearch(true),
            simulate: () => this.#simulate(code),
            pause: () => this.#togglePause(),
            stop: () => this.#endSimulation(true),
            send: () => this.#send(code),
            cancel: () => this.store.dispatch({ type: 'cancel', code }),
            notify: () => this.store.dispatch({ type: 'notify', code }),
            step: () => this.store.dispatch({ type: 'step', code }),
            undo: () => this.store.undo(),
            reset: () => this.store.reset(),
            crane: () => this.#chooseCrane(crane),
            'open-order': () => (this.#crane = crane),
            page: () => {
                this.#page = Number(page);
                this.#render();
            },
        };
        actions[action]?.();
    }

    #send(code) {
        this.#crane = blockOf(this.store.container(code).block).crane;
        this.store.dispatch({ type: 'send', code });
    }

    #chooseCrane(crane) {
        saveCrane(crane);
        this.#crane = crane;
        this.#render();
        this.bridge.focus(this.#focus());
    }

    #clearSearch(keepFocus = false) {
        this.input.value = '';
        this.#query = '';
        if (keepFocus) this.input.focus();
        else this.input.blur();
        this.#render();
    }

    async #simulate(code) {
        this.#simulation = { step: 0, paused: false };
        this.#render();
        await this.bridge.simulate(code, (step) => {
            if (!this.#simulation) return;
            this.#simulation.step = step;
            this.#render();
        });
        if (this.#route.code !== code) return;
        this.#simulation = null;
        this.#render();
    }

    #togglePause() {
        this.#simulation.paused = !this.#simulation.paused;
        this.bridge.scene.paused = this.#simulation.paused;
        this.#render();
    }

    #endSimulation(render = false) {
        this.#simulation = null;
        this.bridge.stopSimulation(this.#route.code);
        if (render) this.#render();
    }
}
