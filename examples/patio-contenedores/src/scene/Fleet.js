import { Group, Mesh } from 'three';
import { BLOCKS, QUEUE_LANES } from '../domain/layout.js';
import { pickupGeometry, truckGeometry } from './vehicles.js';

const CAB_PAINTS = ['#dcddd7', '#5f7178', '#84544a', '#c3c5bd'];
const POOL_SIZE = 7;
const QUEUE_START_X = 23.5;
const QUEUE_PITCH = 18.4;
const ADVANCE_SECONDS = 1.6;

/** Los camiones: los que esperan en fila y el que carga bajo cada grúa. */
export class Fleet {
    #waiting = new Map();

    constructor(material, tweens, reduced) {
        Object.assign(this, { tweens, reduced });
        const geometries = CAB_PAINTS.map(truckGeometry);
        this.pool = Array.from({ length: POOL_SIZE }, (_, i) => prop(geometries[i % geometries.length], material));
        this.service = new Map(
            BLOCKS.map((block, i) => {
                const truck = prop(geometries[i], material);
                truck.rotation.y = Math.PI;
                return [block.id, truck];
            }),
        );
        const trucks = [...this.pool, ...this.service.values()];
        for (const truck of trucks) truck.visible = false;
        const pickup = prop(pickupGeometry(), material);
        pickup.position.set(18, 0, 9.4);
        pickup.rotation.y = 0.06;
        this.group = new Group();
        this.group.add(...trucks, pickup);
    }

    /** Quien ya estaba avanza hasta su nuevo sitio; quien llega aparece en él. */
    setQueue(trucks) {
        const present = new Set(trucks.map((t) => t.plate));
        for (const [plate, mesh] of this.#waiting) if (!present.has(plate)) mesh.visible = false;
        trucks.forEach((truck, i) => {
            const goal = { x: QUEUE_START_X + Math.floor(i / 2) * QUEUE_PITCH + (i % 2) * 1.6, z: QUEUE_LANES[i % 2] };
            const known = this.#waiting.get(truck.plate);
            const mesh = known ?? this.pool[this.#waiting.size];
            if (!mesh) return;
            const from = known ? mesh.position.clone() : goal;
            mesh.visible = true;
            this.#waiting.set(truck.plate, mesh);
            const place = (t) => mesh.position.set(from.x + (goal.x - from.x) * t, 0, from.z + (goal.z - from.z) * t);
            if (known && !this.reduced) this.tweens.run(ADVANCE_SECONDS, place);
            else place(1);
        });
    }

    /** El carril de fuera lleva el rótulo en la cabina y el otro en el remolque: así no se pisan. */
    anchor(plate) {
        const mesh = this.#waiting.get(plate);
        if (!mesh?.visible) return { x: 0, y: 0, z: 0, hidden: true };
        const { x, z } = mesh.position;
        return z > QUEUE_LANES[0] + 1 ? { x: x - 7.4, y: 4.3, z } : { x: x + 0.6, y: 1.5, z };
    }
}

export function prop(geometry, material) {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
}
