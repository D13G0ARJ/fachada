import { LANE_Z, blockOf, rowZ } from '../domain/layout.js';
import { TRAVEL_Y } from './Crane.js';
import { CHASSIS_Y } from './vehicles.js';
import { ease } from './Tweens.js';

const GROUP = 'crane';
const SPEED = { gantry: 15, trolley: 13, hoist: 16 }; // metros por segundo: diez veces lo real, para entenderlo sin esperar
const GRAB_SECONDS = 0.22;
const EXIT_X = 125;
const ENTRY_X = -48;

/** Traduce un paso del plan a lo que hace la grúa: viajar, bajar, coger, cruzar y soltar. */
export class CraneDirector {
    #run = 0;

    constructor({ field, cranes, trucks, tweens, reduced }) {
        Object.assign(this, { field, cranes, trucks, tweens, reduced });
    }

    /** Ejecuta los pasos en orden. Devuelve false si alguien lo paró antes de acabar. */
    async play(steps, block, onStep) {
        const run = ++this.#run;
        for (const [i, step] of steps.entries()) {
            onStep?.(i);
            await this.#perform(step, block, () => run === this.#run);
            if (run !== this.#run) return false;
        }
        return true;
    }

    stop() {
        this.#run++;
        this.tweens.stop(GROUP);
        this.tweens.paused = false;
        for (const truck of this.trucks.values()) truck.visible = false;
    }

    async #perform(step, block, alive) {
        const crane = this.cranes.get(block);
        const item = this.field.get(step.code);
        const truck = this.trucks.get(block);
        const loading = step.kind === 'load';
        const lane = blockOf(block).z + LANE_Z;
        const goal = loading ? { z: lane, y: CHASSIS_Y } : { z: rowZ(block, step.to.row), y: this.#topOf(item, rowZ(block, step.to.row), step.code) };
        const top = item.y + item.height;
        const follow = () => this.#carry(step.code, crane, item);

        if (this.reduced) return this.#jump(step, crane, item, goal, loading);

        const arrival = loading ? this.#drive(truck, ENTRY_X, item.x, lane, 1.9, ease.out) : null;
        await this.#to(crane, { y: TRAVEL_Y });
        if (alive()) await this.#to(crane, { x: item.x, z: item.z });
        if (alive()) await this.#to(crane, { y: top });
        if (alive()) await this.#wait();
        if (alive()) await this.#to(crane, { y: TRAVEL_Y }, follow);
        if (alive()) await arrival;
        if (alive()) await this.#to(crane, { z: goal.z }, follow);
        if (alive()) await this.#to(crane, { y: goal.y + item.height }, follow);
        if (alive()) await this.#wait();
        if (alive()) await this.#to(crane, { y: TRAVEL_Y });
        if (alive() && loading) {
            await this.#drive(truck, item.x, EXIT_X, lane, 2, (t) => t ** 2.4, (x) => this.#put(step.code, { x, y: CHASSIS_Y, z: lane }));
            if (!alive()) return;
            truck.visible = false;
            this.field.setVisible(step.code, false);
            this.field.commit();
        }
    }

    /** Movimiento reducido: el resultado de cada paso, sin recorrido. */
    async #jump(step, crane, item, goal, loading) {
        crane.set({ x: item.x, z: goal.z, y: goal.y + item.height });
        if (loading) this.field.setVisible(step.code, false);
        this.#put(step.code, { x: item.x, ...goal });
        await this.tweens.run(1.1, () => {}, { group: GROUP });
    }

    #topOf(item, z, code) {
        let top = 0;
        for (const other of this.field.codes()) {
            const box = this.field.get(other);
            if (other === code || !box.visible || Math.abs(box.z - z) > 1 || Math.abs(box.x - item.x) > 1) continue;
            top = Math.max(top, box.y + box.height);
        }
        return top;
    }

    #to(crane, goal, onMove) {
        const from = { ...crane.pose };
        const target = { ...from, ...goal };
        const seconds = Math.max(
            Math.abs(target.x - from.x) / SPEED.gantry,
            Math.abs(target.z - from.z) / SPEED.trolley,
            Math.abs(target.y - from.y) / SPEED.hoist,
        );
        if (seconds < 0.01) return Promise.resolve();
        return this.tweens.run(
            0.25 + seconds,
            (t) => {
                crane.set({ x: mix(from.x, target.x, t), y: mix(from.y, target.y, t), z: mix(from.z, target.z, t) });
                onMove?.();
            },
            { group: GROUP },
        );
    }

    #wait() {
        return this.tweens.run(GRAB_SECONDS, () => {}, { group: GROUP });
    }

    #carry(code, crane, item) {
        this.#put(code, { x: crane.pose.x, y: crane.pose.y - item.height, z: crane.pose.z });
    }

    #put(code, position) {
        this.field.move(code, position);
        this.field.commit();
    }

    #drive(truck, from, to, z, seconds, curve, onMove) {
        truck.visible = true;
        return this.tweens.run(
            seconds,
            (t) => {
                truck.position.set(mix(from, to, t), 0, z);
                onMove?.(truck.position.x);
            },
            { group: GROUP, curve },
        );
    }
}

const mix = (a, b, t) => a + (b - a) * t;
