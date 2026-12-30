import { ease, mix, multiply, RADIANS, turn } from './math.js';

const FIELD_OF_VIEW = 24 * RADIANS;
const NEAR_KM = 0.05;
const FAR_KM = 80;
const TAN = Math.tan(FIELD_OF_VIEW / 2);
const MOVE_RATE = 4.2; // por segundo: llega en algo menos de un segundo

const frameOf = ({ azimuth, pitch }) => {
    const [sa, ca, sp, cp] = [Math.sin(azimuth), Math.cos(azimuth), Math.sin(pitch), Math.cos(pitch)];
    return {
        forward: [sa * cp, -sp, -ca * cp],
        right: [ca, 0, sa],
        up: [sa * sp, cp, -ca * sp],
    };
};

/**
 * Cámara que mira a un punto. `pose` es donde está; `goal`, adonde va. El centro óptico se desplaza (`shift`)
 * para que lo mirado quede en el centro de la zona libre, no detrás de un panel.
 */
export function createCamera(pose) {
    const current = { ...pose, shiftX: 0, shiftY: 0 };
    let goal = { ...current };
    let size = { width: 1, height: 1 };
    const view = {};

    function refresh() {
        const { forward, right, up } = frameOf(current);
        const eye = [current.x, current.y, current.z].map((value, i) => value - forward[i] * current.distance);
        const aspect = size.width / size.height;
        const dot = (axis) => -(axis[0] * eye[0] + axis[1] * eye[1] + axis[2] * eye[2]);
        const look = new Float32Array([right[0], up[0], -forward[0], 0, right[1], up[1], -forward[1], 0, right[2], up[2], -forward[2], 0, dot(right), dot(up), -dot(forward), 1]);
        const depth = NEAR_KM - FAR_KM;
        const lens = new Float32Array([1 / (TAN * aspect), 0, 0, 0, 0, 1 / TAN, 0, 0, -current.shiftX, -current.shiftY, (FAR_KM + NEAR_KM) / depth, -1, 0, 0, (2 * FAR_KM * NEAR_KM) / depth, 0]);
        Object.assign(view, { eye, forward, right, up, aspect, tan: TAN, matrix: multiply(lens, look), shift: [current.shiftX, current.shiftY] });
    }

    /** Punto del mundo a píxeles de la caja. */
    function project(x, y, z, matrix = view.matrix) {
        const w = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15];
        const px = (matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12]) / w;
        const py = (matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13]) / w;
        return { x: ((px + 1) / 2) * size.width, y: ((1 - py) / 2) * size.height, depth: w };
    }

    /** Distancia y centro para que todos los puntos quepan en la zona libre. */
    function fit(points, { azimuth, pitch }, insets) {
        const free = { width: size.width - insets.left - insets.right, height: size.height - insets.top - insets.bottom };
        const { forward, right, up } = frameOf({ azimuth, pitch });
        const limitX = TAN * (size.width / size.height) * (free.width / size.width);
        const limitY = TAN * (free.height / size.height);
        let [a, b, distance] = [0, 0, 20];
        const axis = (point, vector) => point[0] * vector[0] + point[1] * vector[1] + point[2] * vector[2];
        const local = points.map((point) => [axis(point, right), axis(point, up), axis(point, forward)]);
        for (let i = 0; i < 24; i++) {
            const seen = local.map(([u, v, w]) => [(u - a) / (w + distance), (v - b) / (w + distance)]);
            const xs = seen.map((item) => item[0]);
            const ys = seen.map((item) => item[1]);
            const [left, end, bottom, top] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
            a += ((left + end) / 2) * distance;
            b += ((bottom + top) / 2) * distance;
            distance *= Math.max((end - left) / 2 / limitX, (top - bottom) / 2 / limitY);
        }
        return { x: right[0] * a + up[0] * b, y: right[1] * a + up[1] * b, z: right[2] * a + up[2] * b, distance, azimuth, pitch };
    }

    const shiftFor = (insets) => ({ shiftX: (insets.left - insets.right) / size.width, shiftY: (insets.bottom - insets.top) / size.height });

    refresh();

    return {
        view,
        project,
        fit,
        resize(width, height) {
            size = { width, height };
            refresh();
        },
        /** Pide un encuadre. Con `jump` se coloca sin viaje. */
        go(pose, insets, jump = false) {
            goal = { ...goal, ...pose, ...shiftFor(insets) };
            if (!jump) return;
            Object.assign(current, goal);
            refresh();
        },
        nudge({ azimuth = 0, pitch = 0, zoom = 1 }, limits) {
            goal.azimuth += azimuth;
            goal.pitch = Math.min(limits.pitch[1], Math.max(limits.pitch[0], goal.pitch + pitch));
            goal.distance = Math.min(limits.distance[1], Math.max(limits.distance[0], goal.distance * zoom));
        },
        get azimuth() {
            return current.azimuth;
        },
        /** Avanza hacia el objetivo. Devuelve true mientras se mueve. */
        step(dt) {
            const t = ease(MOVE_RATE, dt);
            const swing = turn(current.azimuth, goal.azimuth);
            const rest = Math.abs(swing) + Math.abs(goal.pitch - current.pitch) + Math.abs(goal.distance / current.distance - 1) + Math.hypot(goal.x - current.x, goal.y - current.y, goal.z - current.z) / current.distance + Math.abs(goal.shiftX - current.shiftX) + Math.abs(goal.shiftY - current.shiftY);
            if (rest < 0.0004) return false;
            for (const key of ['x', 'y', 'z', 'pitch', 'shiftX', 'shiftY']) current[key] = mix(current[key], goal[key], t);
            current.azimuth += swing * t;
            current.distance *= (goal.distance / current.distance) ** t; // el acercamiento se ve parejo en escala logarítmica
            refresh();
            return true;
        },
    };
}
