import { blockersOf } from '../domain/plan.js';
import { isAlert } from '../domain/reefers.js';
import { TURN_LIMIT_MIN } from '../domain/gate.js';
import { celsius, minutes } from './format.js';
import { waitOf } from './gateView.js';

/** Mantiene el 3D igual que la lista: misma selección, mismos números, mismo patio. */
export class SceneBridge {
    #shown = null;
    #task = 0;

    constructor(store) {
        this.store = store;
        this.scene = null;
    }

    attach(scene, focus) {
        this.scene = scene;
        this.focus(focus);
    }

    /** focus: { kind: 'home' | 'reefers' | 'container', code } */
    focus(focus, force = false) {
        const key = JSON.stringify(focus);
        if (!this.scene || (key === this.#shown && !force)) return;
        const first = this.#shown === null;
        this.#shown = key;
        this.#task++;
        const container = focus.kind === 'container' ? this.store.container(focus.code) : null;
        if (container) this.#showContainer(container);
        else if (focus.kind === 'reefers') this.#showReefers();
        else {
            if (!first) this.scene.showHome();
            this.scene.setLabels(this.#gateLabels());
        }
    }

    /** El patio cambió. Si fue un movimiento de grúa, se ve; si no, se recoloca. */
    async sync(event, focus) {
        if (!this.scene) return;
        const { yard, trucks } = this.store.state;
        const task = ++this.#task;
        if (event.type === 'step') {
            this.scene.setLabels([]);
            await this.scene.simulate([event.step], event.block);
            if (task !== this.#task) return;
        }
        this.scene.setYard(yard);
        this.scene.setTrucks(trucks);
        this.focus(focus, true);
    }

    async simulate(code, onStep) {
        const container = this.store.container(code);
        const { steps } = this.store.plan(code);
        const task = ++this.#task;
        const finished = await this.scene.simulate(steps, container.block, (i) => {
            const tone = steps[i].kind === 'load' ? 'target' : 'order';
            this.scene.setLabels([{ text: String(i + 1), tone, at: { code: steps[i].code, end: 'left' } }]);
            onStep(i);
        });
        if (task !== this.#task) return false;
        this.scene.setYard(this.store.state.yard);
        this.focus({ kind: 'container', code }, true);
        return finished;
    }

    stopSimulation(code) {
        this.scene.setYard(this.store.state.yard);
        this.focus({ kind: 'container', code }, true);
    }

    #showContainer(container) {
        const blockers = blockersOf(this.store.state.yard, container).map((c) => c.code);
        this.scene.showContainer({ code: container.code, block: container.block, blockers });
        this.scene.setLabels([
            ...blockers.map((code, i) => ({ text: String(i + 1), tone: 'order', at: { code, end: 'left' } })),
            { text: blockers.length ? String(blockers.length + 1) : 'Libre arriba', tone: 'target', at: { code: container.code, end: 'left' } },
        ]);
    }

    #showReefers() {
        const alerts = this.store.state.yard.map((c) => this.store.reefers.get(c.code)).filter((r) => r && isAlert(r));
        this.scene.showReefers(alerts.map((r) => r.code));
        this.scene.setLabels(alerts.map((r) => ({ text: celsius(r.now), tone: 'alert', at: { code: r.code } })));
    }

    #gateLabels() {
        return this.store.state.trucks.map((truck) => {
            const wait = waitOf(truck);
            return { text: minutes(wait), tone: wait >= TURN_LIMIT_MIN ? 'late' : 'plain', at: { plate: truck.plate } };
        });
    }
}
