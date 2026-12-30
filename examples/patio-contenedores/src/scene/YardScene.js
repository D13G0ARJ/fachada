import { PCFShadowMap, Scene, WebGLRenderer } from 'three';
import { BLOCKS, MAX_TIER, SLOTS, SLOT_PITCH } from '../domain/layout.js';
import { CameraRig } from './CameraRig.js';
import { ContainerField } from './ContainerField.js';
import { Crane } from './Crane.js';
import { CraneDirector } from './CraneDirector.js';
import { Fleet, prop } from './Fleet.js';
import { createGround } from './ground.js';
import { Labels } from './Labels.js';
import { createLights } from './lights.js';
import { createPropMaterial } from './paintMaterial.js';
import { Pipeline } from './Pipeline.js';
import { structuresGeometry } from './structures.js';
import { onTap } from './tapPicker.js';
import { Tweens, ease } from './Tweens.js';

const VIEWS = {
    home: { target: [32, 0, -13], distance: 146, azimuth: -33, polar: 57 },
    reefers: { target: [35, 4, -64], distance: 120, azimuth: -34, polar: 52 },
};
const CRANE_HOME = { A: 34, B: 71.5, R: 19.5 };
const CRANE_REEFER_VIEW = 84;
const CRANE_CLEARANCE = 24;
const COMPACT_CLOSENESS = 0.7;
const DIM_SECONDS = 0.45;
const GAP_BETWEEN_RAISED = 1.15;
const SLOW_FRAME_SECONDS = 0.034;

/**
 * El patio en 3D. No decide nada: recibe qué enseñar y avisa de lo que se toca.
 * Se puede quitar entero y la pantalla sigue funcionando con el plano.
 */
export class YardScene {
    #tweens = new Tweens(() => this.invalidate());
    #frame = 0;
    #last = 0;
    #idle = 0;
    #dirty = true;
    #batch = 2;
    #liveScale = 0.8;
    #slowness = 0;
    #dims = new Map();
    #selection = null;
    #ready = false;

    constructor({ canvas, context, labels, yard, trucks, insets, reduced, onPick }) {
        this.canvas = canvas;
        this.insets = insets;
        this.reduced = reduced;
        const compact = canvas.clientWidth < 700;
        this.closeness = compact ? COMPACT_CLOSENESS : 1;
        this.renderer = new WebGLRenderer({ canvas, context, antialias: false });
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = PCFShadowMap;
        this.scene = new Scene();
        this.rig = new CameraRig(canvas, this.#tweens, reduced, () => this.invalidate());
        this.labels = new Labels(labels);
        this.pipeline = new Pipeline(this.renderer, this.scene, this.rig, createLights(this.scene, compact ? 2048 : 3072));

        const material = createPropMaterial();
        this.field = new ContainerField(yard);
        this.cranes = new Map(BLOCKS.map((block) => [block.id, new Crane(block, material)]));
        for (const [id, crane] of this.cranes) crane.set({ x: CRANE_HOME[id], z: crane.block.z - 6 });
        this.fleet = new Fleet(material, this.#tweens, reduced);
        const structures = prop(structuresGeometry(), material);
        const detail = compact ? 16 : 26;
        this.scene.add(createGround(material, detail, 8), this.field.group, structures, this.fleet.group, ...[...this.cranes.values()].map((c) => c.group));
        this.director = new CraneDirector({ field: this.field, cranes: this.cranes, trucks: this.fleet.service, tweens: this.#tweens, reduced });

        this.setTrucks(trucks);
        this.resize();
        this.#flyTo(VIEWS.home, true);
        this.#listen(onPick);
    }

    /** Compila sin congelar la página y avisa cuando ya hay imagen. */
    async start() {
        await this.pipeline.compile();
        this.#ready = true;
        this.invalidate();
    }

    /* ---- Lo que pide la pantalla ---- */

    setYard(yard) {
        this.director.stop();
        this.field.place(yard);
        this.#selection = null;
        this.invalidate();
    }

    setTrucks(trucks) {
        this.fleet.setQueue(trucks);
        this.invalidate();
    }

    /** En un lienzo pequeño los rótulos secundarios se pisan: quedan los urgentes. */
    setLabels(all) {
        const labels = this.closeness < 1 ? all.filter((label) => label.tone !== 'plain') : all;
        this.labels.set(labels.map((label) => ({ ...label, anchor: () => this.#anchor(label.at) })));
        this.invalidate();
    }

    showHome() {
        this.#release();
        this.#dimAll(() => 0);
        this.#flyTo(VIEWS.home);
    }

    showReefers(codes) {
        this.#release();
        const alerts = new Set(codes);
        this.#dimAll((code) => (alerts.has(code) ? 0 : 1));
        for (const code of alerts) {
            const { home } = this.field.get(code);
            this.field.setAlarm(code, true);
            this.#raise([code], Math.max(0, this.#clearance(home) - home.y));
        }
        this.#moveCrane(this.cranes.get('R'), CRANE_REEFER_VIEW);
        this.#flyTo(VIEWS.reefers);
    }

    /** Levanta la columna por encima de sus vecinas y deja en escayola todo lo demás. */
    showContainer({ code, block, blockers }) {
        this.#release();
        const column = [code, ...[...blockers].reverse()];
        this.#selection = { code, column };
        const lit = new Set(column);
        this.#dimAll((other) => (lit.has(other) ? 0 : 1));

        const { home } = this.field.get(code);
        this.#clearCranes(block, home);
        const lift = this.#clearance(home) - home.y;
        this.#raise(column, lift);
        this.rig.fly({ target: [home.x + 1, home.y + lift * 0.62 + blockers.length * 1.4, home.z], distance: (66 + blockers.length * 5) * this.closeness, azimuth: -34, polar: 62 });
    }

    /** La grúa hace los pasos de verdad, a la vista. */
    async simulate(steps, block, onStep) {
        await this.#lower();
        const { home } = this.field.get(steps[0].code);
        this.rig.fly({ target: [home.x, 7.5, home.z + 2], distance: 88 * this.closeness, azimuth: -34, polar: 58 });
        return this.director.play(steps, block, onStep);
    }

    set paused(value) {
        this.#tweens.paused = value;
        this.invalidate();
    }

    setInsets(insets) {
        this.insets = insets;
        this.resize();
    }

    invalidate() {
        this.#dirty = true;
        if (this.#ready && !this.#frame) this.#frame = requestAnimationFrame((now) => this.#loop(now));
    }

    resize() {
        const { clientWidth: width, clientHeight: height } = this.canvas;
        if (!width || !height) return;
        const ratio = Math.min(devicePixelRatio || 1, 2);
        this.renderer.setPixelRatio(ratio);
        this.renderer.setSize(width, height, false);
        this.pipeline.resize(width, height, ratio, this.#liveScale);
        this.rig.resize(width, height, this.insets);
        this.invalidate();
    }

    destroy() {
        cancelAnimationFrame(this.#frame);
        this.#frame = -1;
        this.observer.disconnect();
        this.abort.abort();
        this.rig.controls.dispose();
        this.pipeline.dispose();
        this.scene.traverse((node) => node.geometry?.dispose());
        for (const item of this.field.disposables) item.dispose();
        this.renderer.dispose();
    }

    /* ---- Por dentro ---- */

    #loop(now) {
        const seconds = Math.min(0.05, (now - this.#last) / 1000);
        this.#last = now;
        this.#tweens.tick(seconds);
        const gliding = this.rig.controls.update();
        if (this.#dirty || gliding || this.#tweens.busy) {
            this.#dirty = false;
            this.#idle = 0;
            this.pipeline.renderLive();
            this.labels.update(this.rig.camera, this.canvas.clientWidth, this.canvas.clientHeight);
            this.#watchSpeed(seconds);
        } else {
            this.#idle += seconds;
            this.#batch = seconds > 0.03 ? 1 : Math.min(4, this.#batch + 1);
            if (this.#idle > 0.08) this.pipeline.refine(this.#batch, seconds);
        }
        const settled = this.pipeline.settled && !this.#tweens.busy;
        this.canvas.dataset.state = settled ? 'settled' : 'live';
        this.#frame = settled ? 0 : requestAnimationFrame((next) => this.#loop(next));
    }

    /** Si el equipo no llega, baja la definición en movimiento; en reposo vuelve a ser nítida. */
    #watchSpeed(seconds) {
        this.#slowness = this.#slowness * 0.9 + (seconds > SLOW_FRAME_SECONDS ? 0.1 : 0);
        if (this.#slowness < 0.7 || this.#liveScale <= 0.4) return;
        this.#liveScale *= 0.75;
        this.#slowness = 0;
        this.resize();
    }

    #flyTo(view, instant) {
        this.rig.fly({ ...view, distance: view.distance * this.closeness }, instant);
    }

    #release() {
        this.director.stop();
        this.#tweens.stop('stack');
        for (const code of this.field.codes()) {
            const item = this.field.get(code);
            this.field.setAlarm(code, false);
            if (item.visible && item.home) this.field.move(code, item.home);
        }
        this.field.commit();
        this.#selection = null;
        this.invalidate();
    }

    #raise(column, lift) {
        const start = column.map((code) => ({ code, ...this.field.get(code) }));
        return this.#tweens.run(
            this.reduced ? 0 : 0.95,
            (t) => {
                start.forEach(({ code, home }, i) => this.field.move(code, { ...home, y: home.y + (lift + i * GAP_BETWEEN_RAISED) * t }));
                this.field.commit();
            },
            { group: 'stack' },
        );
    }

    #lower() {
        const column = this.#selection?.column ?? [];
        const from = column.map((code) => ({ code, item: this.field.get(code), y: this.field.get(code).y }));
        this.#tweens.stop('stack');
        return this.#tweens.run(
            this.reduced ? 0 : 0.5,
            (t) => {
                for (const { code, item, y } of from) this.field.move(code, { ...item.home, y: y + (item.home.y - y) * t });
                this.field.commit();
            },
            { group: 'stack' },
        );
    }

    /** Altura a la que la columna asoma por encima de lo que tiene delante. */
    #clearance(home) {
        let top = 0;
        for (const code of this.field.codes()) {
            const item = this.field.get(code);
            if (item.visible && item.z > home.z - 3.5 && item.z < home.z + 18 && Math.abs(item.x - home.x) < 16) top = Math.max(top, item.y + item.height);
        }
        return Math.min(top, MAX_TIER * 2.9) + 0.9;
    }

    /** La grúa del bloque espera al lado; las de delante se apartan para no tapar. */
    #clearCranes(block, home) {
        for (const [id, crane] of this.cranes) {
            const own = id === block;
            if (!own && (crane.block.z < home.z || Math.abs(crane.pose.x - home.x) > CRANE_CLEARANCE * 1.5)) continue;
            const distance = own ? SLOT_PITCH * 1.45 : CRANE_CLEARANCE * 1.5;
            const right = home.x + distance;
            this.#moveCrane(crane, right < SLOTS * SLOT_PITCH ? right : home.x - distance);
        }
    }

    #moveCrane(crane, x) {
        const from = { ...crane.pose };
        const seconds = this.reduced ? 0 : Math.min(1.6, 0.3 + Math.abs(x - from.x) / 24);
        this.#tweens.run(seconds, (t) => crane.set({ x: from.x + (x - from.x) * t }), { group: 'crane' });
    }

    #dimAll(goalOf) {
        const changes = [...this.field.codes()].map((code) => ({ code, from: this.#dims.get(code) ?? 0, to: goalOf(code) }));
        this.#tweens.stop('dim');
        this.#tweens.run(
            this.reduced ? 0 : DIM_SECONDS,
            (t) => {
                for (const { code, from, to } of changes) {
                    const value = from + (to - from) * t;
                    this.#dims.set(code, value);
                    this.field.setDim(code, value);
                }
                this.field.commit();
            },
            { curve: ease.out, group: 'dim' },
        );
    }

    #anchor(at) {
        if (at.plate) return this.fleet.anchor(at.plate);
        if (at.crane) {
            const crane = this.cranes.get(at.crane);
            return { x: crane.pose.x, y: 21.6, z: crane.block.z - 6 };
        }
        const item = this.field.get(at.code);
        const x = item.x + (at.end === 'left' ? -item.length / 2 + 0.6 : 0);
        return { x, y: item.y + item.height * (at.end === 'left' ? 0.5 : 1) + 0.15, z: item.z + (at.end === 'left' ? 1.25 : 0), hidden: !item.visible };
    }

    #listen(onPick) {
        this.abort = new AbortController();
        const { signal } = this.abort;
        this.observer = new ResizeObserver(() => this.resize());
        this.observer.observe(this.canvas);
        this.canvas.addEventListener('webglcontextlost', (event) => event.preventDefault(), { signal });
        this.canvas.addEventListener('webglcontextrestored', () => this.invalidate(), { signal });
        onTap(this.canvas, this.rig.camera, signal, (ray) => onPick(this.field.pick(ray)));
    }
}
