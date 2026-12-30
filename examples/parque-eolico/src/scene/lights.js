import { SUBSTATION, TURBINES } from '../model/layout.js';
import { HUB_HEIGHT } from './meshes.js';

const RED = [1, 0.13, 0.07];
const AMBER = [1, 0.62, 0.16];
const WARM = [1, 0.74, 0.42];
const GREEN = [0.2, 1, 0.5];
const BEACON_PERIOD = 3; // segundos; todas destellan a la vez, como manda la señalización aérea
const LANTERN_PERIOD = 5; // las esquinas llevan luz amarilla de cinco segundos para los barcos
const CORNERS = new Set(['A01', 'A08', 'F01', 'F08']);
const LIGHTS_PER_VESSEL = 2;

export const lightCount = (vessels) => (TURBINES.length + CORNERS.size + 2 + vessels * LIGHTS_PER_VESSEL) * 2;

const pulse = (time, period, on) => {
    const t = (time % period) / period;
    return Math.min(1, Math.max(0, Math.min(t * 14, (on - t) * 9)));
};

/** Rellena las luces de este instante. Cada una se escribe dos veces: ella y su reflejo. */
export function writeLights(instances, { time, night, scale, pixels, vessels, still, dims }) {
    const { data, stride } = instances;
    const beacon = still ? 0.8 : 0.16 + 0.84 * pulse(time, BEACON_PERIOD, 0.45);
    const lantern = still ? 0.8 : pulse(time, LANTERN_PERIOD, 0.22);
    let at = 0;
    const add = (x, y, z, size, color, level) => {
        const dimmed = level * (0.25 + 0.75 * night);
        for (const mirror of [0, 1]) {
            data.set([x, mirror ? -y * 0.55 : y, z, size, ...color.map((value) => value * dimmed), mirror], at * stride);
            at++;
        }
    };
    const unit = scale * 0.001;
    TURBINES.forEach((turbine, i) => {
        const dim = 1 - dims[i] * 0.75;
        add(turbine.x, (HUB_HEIGHT + 7) * unit, turbine.z, 11 * pixels, RED, beacon * dim);
        if (CORNERS.has(turbine.id)) add(turbine.x, 27 * unit, turbine.z, 13 * pixels, AMBER, lantern);
    });
    add(SUBSTATION.x, 34 * unit, SUBSTATION.z, 34 * pixels, WARM, 0.5);
    add(SUBSTATION.x - 0.02, 56 * unit, SUBSTATION.z, 9 * pixels, GREEN, 0.7);
    for (const vessel of vessels) {
        const shown = vessel.shown ? 1 : 0;
        add(vessel.x, 34 * unit, vessel.z, 17 * pixels, WARM, shown * 0.95);
        add(vessel.x, 16 * unit, vessel.z, 24 * pixels, WARM, shown * 0.4);
    }
}
