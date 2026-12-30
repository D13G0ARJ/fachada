import { SUBSTATION, TURBINES, heading } from '../model/layout.js';
import { createGovernor, createLoop, isReduced } from '../lib/rich.js';
import { createCamera } from './camera.js';
import { createInstances, createProgram } from './gl.js';
import { lightAt } from './light.js';
import { lightCount, writeLights } from './lights.js';
import { clamp, ease, mix, RADIANS, turn } from './math.js';
import { HUB_HEIGHT, substationMesh, turbineMesh, vesselMesh, FLOATS_PER_VERTEX } from './meshes.js';
import { fieldFragment, FULLSCREEN } from './shaders/field.js';
import { glowFragment, glowVertex, ringFragment, ringVertex, threadFragment, threadVertex, THREAD_JOINTS } from './shaders/marks.js';
import { seaFragment } from './shaders/sea.js';
import { solidFragment, solidVertex } from './shaders/solid.js';

const MACHINE_SCALE = 3.6; // las máquinas se dibujan 3,6 veces mayores que su distancia: a escala no se verían
const VESSEL_SCALE = 5;
const DRAWN_ROTOR_KM = 0.36; // ancho con el que nace la estela dibujada
const FIELD_PIXELS = 768;
const RING_KM = 0.36;
const MAX_VESSELS = 3;
const MAX_DENSITY = 2;
const AMBIENT_FRAME = 1 / 31; // sin nadie moviendo nada, 30 imágenes por segundo bastan
const STATE_CODE = { stopped: 1, silent: 2, limited: 3, drift: 3 };
const FEATHERED = 1.45; // palas en bandera, radianes

const VIEWS = {
    sea: { azimuth: 270 * RADIANS, pitch: 28 * RADIANS },
    top: { azimuth: 360 * RADIANS, pitch: 89.4 * RADIANS },
};
const NARROW_VIEW = { azimuth: 250 * RADIANS, pitch: 31 * RADIANS }; // de punta cabe más grande en un teléfono
const CLOSE = { pitch: 12 * RADIANS, distance: 2.9 };
const LIMITS = { pitch: [7 * RADIANS, 89.4 * RADIANS], distance: [1.2, 42] };
const HUB_KM = (HUB_HEIGHT * MACHINE_SCALE) / 1000;

const INK = [0.93, 0.92, 0.86];
const ALERT = [0.96, 0.36, 0.27];
const WARN = [0.93, 0.7, 0.32];

/**
 * Monta el mar en un lienzo. Devuelve null si no hay WebGL2 o si lo
 * dibujaría el procesador, que congelaría la página: queda la imagen fija y todo lo demás funciona.
 * `onMove` avisa cuando cambia el encuadre, para recolocar los rótulos.
 */
export function createScene(canvas, { onMove, onReady }) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
    if (!gl) return null;

    const camera = createCamera({ x: 0, y: 0, z: 0, distance: 22, ...VIEWS.sea });
    const governor = createGovernor(() => resize());
    const threads = matchMedia('(max-width: 760px)').matches ? 520 : 1250;
    let parts = null;
    let insets = { top: 0, right: 0, bottom: 0, left: 0 };
    let mode = 'sea';
    let focused = null;
    let placed = false;
    let density = 1;
    let pending = 0;
    let compiled = false;
    let shown = false;
    let stale = true; // el campo de estelas solo se rehace si cambia algo que lo mueva
    let sample = null; // lo último pedido por la interfaz
    const live = { speed: 0, direction: 0, waves: 0, step: 0 };
    const machines = TURBINES.map((turbine) => ({ x: turbine.x, z: turbine.z, yaw: 0, spin: turbine.index * 1.7, rate: 0, pitch: 0, power: 0, possible: 0, thrust: 0, state: 0, dim: 0, mark: 0 }));

    function build() {
        const turbine = turbineMesh();
        const substation = substationMesh();
        const vessel = vesselMesh();
        const corners = [4, 4];
        parts = {
            field: createProgram(gl, FULLSCREEN, fieldFragment(TURBINES.length)),
            sea: createProgram(gl, FULLSCREEN, seaFragment),
            solid: createProgram(gl, solidVertex, solidFragment),
            ring: createProgram(gl, ringVertex, ringFragment),
            thread: createProgram(gl, threadVertex, threadFragment),
            glow: createProgram(gl, glowVertex, glowFragment),
            turbines: createInstances(gl, TURBINES.length, corners, { mesh: turbine }),
            substation: createInstances(gl, 1, corners, { mesh: substation }),
            vessels: createInstances(gl, MAX_VESSELS, corners, { mesh: vessel }),
            rings: createInstances(gl, TURBINES.length, corners),
            seeds: createInstances(gl, threads, [4]),
            lights: createInstances(gl, lightCount(MAX_VESSELS), corners),
            vertices: { turbine: turbine.length / FLOATS_PER_VERTEX, substation: substation.length / FLOATS_PER_VERTEX, vessel: vessel.length / FLOATS_PER_VERTEX },
            empty: gl.createVertexArray(),
            texture: gl.createTexture(),
            target: gl.createFramebuffer(),
        };
        // Con decimales la estela no hace escalones; sin esa extensión, el grano los disimula
        const smooth = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
        gl.bindTexture(gl.TEXTURE_2D, parts.texture);
        gl.texStorage2D(gl.TEXTURE_2D, 1, smooth ? gl.RGBA16F : gl.RGBA8, FIELD_PIXELS, FIELD_PIXELS);
        for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
        gl.bindFramebuffer(gl.FRAMEBUFFER, parts.target);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, parts.texture, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);

        parts.substation.data.set([SUBSTATION.x, SUBSTATION.z, 0, 0, 0, 0, 0, MACHINE_SCALE * 1.35]);
        parts.substation.upload();
        // Reparto regular con un poco de desorden: sin grumos ni huecos
        const golden = 0.61803398875;
        for (let i = 0; i < threads; i++) parts.seeds.data.set([(i * golden) % 1, (i + 0.5) / threads, (i * 0.7548776662) % 1, (i * 0.5698402909) % 1], i * 4);
        parts.seeds.upload();
    }

    /** Los programas se compilan a la vez y sin bloquear; hasta entonces se ve la imagen fija. */
    function ready() {
        if (compiled) return true;
        const programs = [parts.field, parts.sea, parts.solid, parts.ring, parts.thread, parts.glow];
        if (gl.isContextLost() || !programs.every((item) => item.done())) return false;
        programs.forEach((item) => item.check());
        compiled = true;
        return true;
    }

    function resize() {
        const box = canvas.getBoundingClientRect();
        if (!box.width || !box.height) return;
        density = Math.min(devicePixelRatio || 1, MAX_DENSITY) * governor.quality;
        canvas.width = Math.round(box.width * density);
        canvas.height = Math.round(box.height * density);
        camera.resize(box.width, box.height);
        frame(true);
    }

    /** Rumbo desde el que nada se cruza por delante de la máquina elegida, sin alejarse mucho del habitual. */
    function clearAzimuth(index) {
        const target = machines[index];
        const others = [...machines.filter((_, i) => i !== index), { ...SUBSTATION, wide: 3 }];
        let best = { cost: Infinity, azimuth: VIEWS.sea.azimuth };
        for (let offset = -72; offset <= 72; offset += 4) {
            const azimuth = VIEWS.sea.azimuth + offset * RADIANS;
            const [sin, cos] = [Math.sin(azimuth), -Math.cos(azimuth)];
            const cost = others.reduce((sum, { x, z, wide = 1 }) => {
                const [dx, dz] = [x - target.x, z - target.z];
                const near = -(dx * sin + dz * cos); // hacia la cámara
                const aside = Math.abs(dx * cos - dz * sin);
                const depth = CLOSE.distance - near;
                return near > 0 && depth > 0.1 ? sum + wide * Math.exp(-((aside / depth / 0.24) ** 2)) : sum; // cuánto se mete en el cuadro
            }, Math.abs(offset) * 0.002);
            if (cost < best.cost) best = { cost, azimuth };
        }
        return best.azimuth;
    }

    /** Encuadre que toca según la vista, la máquina elegida y lo que tapan los paneles. */
    function frame(jump = isReduced()) {
        let pose;
        if (focused !== null) {
            const { x, z } = machines[focused];
            pose = { x, y: HUB_KM * 0.62, z, ...CLOSE, azimuth: clearAzimuth(focused) };
        } else {
            const tip = mode === 'top' ? 0 : HUB_KM * 1.6;
            const points = TURBINES.flatMap(({ x, z }) => [[x, 0, z], [x, tip, z]]);
            const narrow = canvas.clientWidth < canvas.clientHeight * 1.5;
            pose = camera.fit(points, narrow && mode === 'sea' ? NARROW_VIEW : VIEWS[mode], insets);
        }
        camera.go(pose, insets, jump || !placed);
        placed = true;
        if (shown) onMove();
        loop.wake();
    }

    /** Acerca lo que se ve a lo que dice el modelo. Devuelve true si algo sigue cambiando. */
    function follow(dt) {
        const jump = !shown || isReduced();
        const t = jump ? 1 : ease(5, dt);
        const slow = jump ? 1 : ease(2.4, dt);
        stale ||= jump;
        const swing = turn(live.direction, sample.wind.direction * RADIANS);
        let moving = Math.abs(swing) + Math.abs(sample.wind.speed - live.speed) * 0.1 + Math.abs(sample.step - live.step) * 0.1;
        stale ||= Math.abs(swing) > 1e-4;
        live.direction += swing * t;
        live.speed = mix(live.speed, sample.wind.speed, t);
        live.waves = mix(live.waves, sample.wind.waves, t);
        live.step = mix(live.step, sample.step, t);
        machines.forEach((machine, i) => {
            const goal = sample.turbines[i];
            const running = goal.power > 0.01;
            const rate = running ? clamp(0.47 + (goal.speed - 3.5) * 0.075, 0.47, 1.1) : 0;
            machine.rate = mix(machine.rate, rate, slow);
            machine.pitch = mix(machine.pitch, running ? 0 : FEATHERED, slow);
            machine.power = mix(machine.power, goal.power, t);
            machine.possible = mix(machine.possible, goal.possible, t);
            stale ||= Math.abs(machine.thrust - goal.thrust) > 1e-3;
            machine.thrust = mix(machine.thrust, goal.thrust, t);
            machine.dim = mix(machine.dim, goal.dim ? 1 : 0, t);
            machine.mark = mix(machine.mark, goal.mark ? 1 : 0, t);
            machine.state = STATE_CODE[goal.state] ?? 0;
            // La parada se queda mirando adonde soplaba al parar; las demás siguen al viento
            const facing = (goal.facing ?? sample.wind.direction) * RADIANS + Math.PI;
            machine.yaw += turn(machine.yaw, facing) * t;
            if (!isReduced()) machine.spin -= machine.rate * dt;
            moving += Math.abs(machine.power - goal.power) + Math.abs(machine.dim - (goal.dim ? 1 : 0)) + Math.abs(machine.mark - (goal.mark ? 1 : 0));
        });
        return moving > 0.002;
    }

    function drawField(wind) {
        const rotors = new Float32Array(TURBINES.length * 4);
        machines.forEach((machine, i) => rotors.set([machine.x, machine.z, machine.thrust, DRAWN_ROTOR_KM], i * 4));
        gl.bindFramebuffer(gl.FRAMEBUFFER, parts.target);
        gl.viewport(0, 0, FIELD_PIXELS, FIELD_PIXELS);
        gl.disable(gl.BLEND);
        gl.disable(gl.DEPTH_TEST);
        parts.field.use({ u_rotors: rotors, u_wind: wind });
        gl.bindVertexArray(parts.empty);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    function draw(time) {
        const { view } = camera;
        const { direction, light, sky, deep } = lightAt(live.step);
        const down = heading(live.direction / RADIANS + 180);
        const wind = [down.x, down.z];
        const night = clamp(1.25 - sky[0] * 6.5, 0, 1);
        const size = [canvas.width, canvas.height];
        const level = 0.72 + 0.28 * night;
        const atmosphere = { u_sky: sky, u_light: light, u_deep: deep, u_lightDir: direction };

        if (stale) drawField(wind);
        stale = false;
        gl.viewport(0, 0, ...size);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.bindTexture(gl.TEXTURE_2D, parts.texture);
        parts.sea.use({ ...atmosphere, u_eye: view.eye, u_forward: view.forward, u_right: view.right, u_up: view.up, u_shift: view.shift, u_res: size, u_aspect: view.aspect, u_tan: view.tan, u_speed: live.speed, u_waves: live.waves, u_wind: wind, u_time: time });
        gl.bindVertexArray(parts.empty);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        machines.forEach((machine, i) => {
            parts.turbines.data.set([machine.x, machine.z, machine.yaw, machine.spin, machine.pitch, machine.dim, machine.mark, MACHINE_SCALE], i * 8);
            parts.rings.data.set([machine.x, machine.z, machine.power / 8, machine.state, machine.possible / 8, machine.dim, machine.mark, RING_KM], i * 8);
        });
        parts.turbines.upload();
        parts.rings.upload();
        const vessels = Array.from({ length: MAX_VESSELS }, (_, i) => sample.vessels[i] ?? { x: 0, z: 0, course: 0, shown: false });
        vessels.forEach((vessel, i) => {
            const roll = isReduced() ? 0 : Math.sin(time * 1.1 + i * 2) * 0.04;
            parts.vessels.data.set([vessel.x, vessel.z, vessel.course * RADIANS + Math.PI + roll, 0, 0, 0, 0, vessel.shown ? VESSEL_SCALE : 0], i * 8);
        });
        parts.vessels.upload();
        writeLights(parts.lights, { time, night, scale: MACHINE_SCALE, pixels: density * clamp(15 / Math.max(view.eye[1] / Math.sin(0.44), 1), 0.75, 2.6), vessels, still: isReduced(), dims: machines.map((machine) => machine.dim) });
        parts.lights.upload();

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        parts.ring.use({ u_matrix: view.matrix, u_ink: INK, u_alert: ALERT, u_warn: WARN, u_level: level });
        parts.rings.draw(gl.TRIANGLE_STRIP, 4);

        gl.enable(gl.DEPTH_TEST);
        const solids = (mirror) => {
            parts.solid.use({ ...atmosphere, u_matrix: view.matrix, u_eye: view.eye, u_mirror: mirror, u_night: night, u_time: time });
            parts.turbines.draw(gl.TRIANGLES, parts.vertices.turbine);
            parts.substation.draw(gl.TRIANGLES, parts.vertices.substation);
            parts.vessels.draw(gl.TRIANGLES, parts.vertices.vessel);
        };
        solids(-1);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        solids(1);

        gl.depthMask(false);
        parts.thread.use({ u_matrix: view.matrix, u_res: size, u_speed: live.speed, u_width: density * 1.25, u_wind: wind, u_time: time, u_ink: INK, u_level: level });
        parts.seeds.draw(gl.TRIANGLE_STRIP, THREAD_JOINTS * 2);
        gl.disable(gl.DEPTH_TEST);
        parts.glow.use({ u_matrix: view.matrix, u_res: size });
        parts.lights.draw(gl.TRIANGLE_STRIP, 4);
        gl.depthMask(true);
    }

    const loop = createLoop(canvas, (dt, time, ms) => {
        if (!sample || !placed) return false;
        if (!ready()) return !gl.isContextLost();
        pending += dt;
        const travelling = camera.step(dt);
        if (travelling) onMove();
        if (!travelling && shown && !isReduced() && pending < AMBIENT_FRAME) return true;
        governor.frame(ms);
        const changing = follow(pending);
        pending = 0;
        draw(isReduced() ? 12 : 12 + time);
        if (!shown) {
            shown = true;
            onMove();
            onReady();
        }
        return travelling || changing || (!isReduced() && !governor.tired);
    });

    const onLost = (event) => event.preventDefault();
    const onRestored = () => {
        compiled = false;
        build();
        stale = true;
        loop.wake();
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    const observer = new ResizeObserver(resize);

    build();
    observer.observe(canvas);

    return {
        /** El instante que se mira: viento, máquinas y barcos. */
        setMoment(next) {
            sample = next;
            loop.wake();
        },
        setInsets(next) {
            insets = next;
            frame();
        },
        setView(next) {
            mode = next;
            focused = null;
            frame();
        },
        focus(index) {
            focused = index;
            frame();
        },
        orbit(dx, dy) {
            camera.nudge({ azimuth: -dx * 0.005, pitch: dy * 0.004 }, LIMITS);
            loop.wake();
        },
        zoom(factor) {
            camera.nudge({ zoom: factor }, LIMITS);
            loop.wake();
        },
        reset: () => frame(),
        /** Dónde cae una máquina en la caja del lienzo, en píxeles CSS. */
        locate(index) {
            const { x, z } = machines[index];
            return { base: camera.project(x, 0, z), hub: camera.project(x, HUB_KM, z), top: camera.project(x, HUB_KM * 1.76, z) };
        },
        /** Un punto cualquiera del agua. */
        locatePoint: (x, z) => camera.project(x, 0.06, z),
        /** La máquina más cercana al puntero, o null. */
        pick(px, py, reach) {
            let best = null;
            let nearest = reach;
            TURBINES.forEach((_, index) => {
                const { base, hub } = this.locate(index);
                const t = clamp(((px - base.x) * (hub.x - base.x) + (py - base.y) * (hub.y - base.y)) / ((hub.x - base.x) ** 2 + (hub.y - base.y) ** 2 + 1e-6), 0, 1);
                const gap = Math.hypot(px - mix(base.x, hub.x, t), py - mix(base.y, hub.y, t));
                if (gap < nearest) [best, nearest] = [index, gap];
            });
            return best;
        },
        get azimuth() {
            return camera.azimuth / RADIANS;
        },
        destroy() {
            loop.destroy();
            observer.disconnect();
            canvas.removeEventListener('webglcontextlost', onLost);
            canvas.removeEventListener('webglcontextrestored', onRestored);
            gl.getExtension('WEBGL_lose_context')?.loseContext();
        },
    };
}

// Se carga aparte, con la pantalla ya pintada, y sin servidor: por eso se cuelga de window en vez de importarse
window.BancoNorte = { createScene };
