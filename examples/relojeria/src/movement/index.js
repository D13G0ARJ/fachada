import { ACESFilmicToneMapping, Group, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { AXES, LEVER_DIRECTION } from './calibre.js';
import { LAYERS, POSES, poseAt } from './choreography.js';
import { createFinishes, shared } from './finishes.js';
import { pose } from './kinematics.js';
import { buildBridges } from './parts/bridges.js';
import { buildEscapement } from './parts/escapement.js';
import { bake } from './parts/kit.js';
import { buildPlate } from './parts/plate.js';
import { buildRegulator } from './parts/regulator.js';
import { buildTrain } from './parts/train.js';
import { createEnvironment, createLights } from './studio.js';

const FOV = 17;
const DEG = Math.PI / 180;
/** Cinco veces más lento: a velocidad real el volante es un borrón. */
export const SLOW_MOTION = 0.2;
/** Muelle crítico del desplazamiento y del puntero, en 1/s. */
const FOLLOW = 7;
const POINTER_SWING = { azimuth: 5, elevation: 3 };
/** El mismo corte que usa la hoja de estilos: más alto que ancho, texto debajo. */
const TALL_ASPECT = 1;

/** En pantallas menos anchas la pieza se aparta para dejar sitio al texto; la imagen fija hace la misma cuenta en CSS. */
const REFERENCE_ASPECT = 1.6;
const ASIDE = 0.25;

const QUALITY = {
    full: { floor: 1.5, ratio: 2, shadow: 2048, environment: 512, taps: 14 },
    light: { floor: 1, ratio: 1.75, shadow: 1024, environment: 256, taps: 8 },
};

const pause = () => new Promise((resolve) => setTimeout(resolve));

/**
 * Monta el movimiento en un lienzo. Devuelve null si no hay WebGL: debajo queda la imagen fija.
 * @returns {Promise<null | { seek, setRate, project, onFrame, resize, setActive, destroy }>}
 */
export async function mountMovement(canvas, { compact = false, still = false } = {}) {
    let renderer;
    try {
        renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
        return null;
    }
    const quality = compact ? QUALITY.light : QUALITY.full;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;

    const scene = new Scene();
    const environment = createEnvironment(renderer, quality.environment);
    scene.environment = environment.texture;
    scene.add(...createLights(quality.shadow));
    const movement = new Group();
    movement.rotation.x = -Math.PI / 2;
    scene.add(movement);

    // La geometría se genera por tandas, soltando el hilo entre una y otra para no congelar la página
    const finishes = createFinishes({ wells: { barrel: AXES.barrel, balance: AXES.balance }, taps: quality.taps });
    const layers = Object.fromEntries(LAYERS.map((name) => [name, new Group()]));
    const moving = {};
    const builders = { plate: buildPlate, bridges: buildBridges, train: buildTrain, escapement: buildEscapement, regulator: buildRegulator };
    for (const [name, build] of Object.entries(builders)) {
        Object.assign(moving, build(layers[name], finishes));
        bake(layers[name]);
        movement.add(layers[name]);
        await pause();
    }
    movement.traverse((node) => {
        if (!node.isMesh) return;
        node.castShadow = !node.userData.noShadow;
        node.receiveShadow = true;
    });

    const camera = new PerspectiveCamera(FOV, 1, 10, 900);
    const target = new Vector3();
    const view = { width: 1, height: 1 };
    const state = { goal: 0, progress: 0, rate: SLOW_MOTION, clock: 0.37, pointer: { x: 0, y: 0 }, lean: { x: 0, y: 0 } };
    const listeners = new Set();
    let poses = POSES.wide;
    let ratio = 1;
    let aside = 0;

    function resize() {
        const { clientWidth, clientHeight } = canvas;
        if (!clientWidth || !clientHeight) return;
        Object.assign(view, { width: clientWidth, height: clientHeight });
        poses = clientWidth / clientHeight <= TALL_ASPECT ? POSES.tall : POSES.wide;
        renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio, quality.floor), quality.ratio) * governor.scale);
        renderer.setSize(clientWidth, clientHeight, false);
        ratio = clientWidth / clientHeight;
        aside = poses === POSES.wide ? Math.max(0, REFERENCE_ASPECT - ratio) * ASIDE : 0;
        dirty = true;
    }

    function turnParts() {
        const angles = pose(state.clock);
        moving.barrel.rotation.z = angles.barrel;
        moving.center.rotation.z = angles.center;
        moving.third.rotation.z = angles.third;
        moving.fourth.rotation.z = angles.fourth;
        moving.escapePinion.rotation.z = angles.escape;
        moving.escapeWheel.rotation.z = angles.escapeWheel + LEVER_DIRECTION + 30 * DEG;
        moving.lever.rotation.z = angles.lever;
        moving.balance.rotation.z = angles.balance;
        moving.twist.value = angles.balance;
    }

    function frame(current) {
        LAYERS.forEach((name, i) => {
            layers[name].position.z = current.lift[i];
        });
        shared.occlusion.value = current.occlusion;

        const azimuth = (current.azimuth + state.lean.x * POINTER_SWING.azimuth) * DEG;
        const elevation = (current.elevation - state.lean.y * POINTER_SWING.elevation) * DEG;
        // El estudio gira con la cámara: cada capa se ve con la misma luz que la portada
        scene.environmentRotation.y = (current.azimuth - POSES.wide[0].azimuth) * DEG;
        const distance = current.height / (2 * Math.tan((FOV / 2) * DEG));
        const [x, y, z] = current.aim;
        target.set(x, z, -y);
        camera.position.set(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.cos(azimuth) * Math.cos(elevation)).multiplyScalar(distance).add(target);
        camera.lookAt(target);
        camera.aspect = ratio;
        camera.updateProjectionMatrix();
        camera.projectionMatrix.elements[8] = (-2 * (current.shift[0] + aside)) / ratio;
        camera.projectionMatrix.elements[9] = -2 * current.shift[1];
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }

    function render() {
        turnParts();
        frame(poseAt(poses, state.progress));
        renderer.render(scene, camera);
        listeners.forEach((listener) => listener(state.progress));
    }

    // Si el equipo no llega a unos 38 fotogramas por segundo, baja la definición por pasos
    const governor = { scale: 1, slow: 0, samples: 0 };
    function watch(delta) {
        if (delta > 0.2) return;
        governor.samples++;
        if (delta > 1 / 38) governor.slow++;
        if (governor.samples < 45) return;
        if (governor.slow > 25 && governor.scale > 0.55) {
            governor.scale *= 0.78;
            resize();
        }
        governor.slow = governor.samples = 0;
    }

    let handle = 0;
    let last = 0;
    let active = false;
    let dirty = true;

    function tick(now) {
        handle = requestAnimationFrame(tick);
        const delta = Math.min(0.25, (now - last) / 1000);
        last = now;
        const ease = still ? 1 : 1 - Math.exp(-FOLLOW * delta);
        const gap = state.goal - state.progress;
        const settled = Math.abs(gap) < 1e-4;
        state.progress = settled ? state.goal : state.progress + gap * ease;
        if (still) {
            if (!settled || dirty) render();
            dirty = false;
            return;
        }
        state.lean.x += (state.pointer.x - state.lean.x) * ease * 0.5;
        state.lean.y += (state.pointer.y - state.lean.y) * ease * 0.5;
        state.clock += delta * state.rate;
        render();
        watch(delta);
    }

    function setActive(value) {
        if (value === active) return;
        active = value;
        cancelAnimationFrame(handle);
        if (!value) return;
        last = performance.now();
        dirty = true;
        handle = requestAnimationFrame(tick);
    }

    const onPointer = ({ clientX, clientY }) => {
        state.pointer.x = (clientX / view.width) * 2 - 1;
        state.pointer.y = (clientY / view.height) * 2 - 1;
    };
    const hover = matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (hover && !still) addEventListener('pointermove', onPointer, { passive: true });
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    resize();
    turnParts();
    frame(poseAt(poses, 0));
    await renderer.compileAsync(scene, camera);

    const point = new Vector3();
    return {
        /** Posición en el desmontaje: 0 montado, 1 a 5 cada capa, 6 todo a la vista. */
        seek(progress) {
            state.goal = progress;
        },
        setRate(rate) {
            state.rate = rate;
        },
        /** Congela un instante concreto. Con ello se sacan las imágenes fijas. */
        setClock(time) {
            state.clock = time;
            dirty = true;
        },
        /** Lleva un punto de una capa, en milímetros, a píxeles del lienzo. */
        project(layer, [x, y, z]) {
            point.set(x, y, z).applyMatrix4(layers[layer].matrixWorld).project(camera);
            return { x: ((point.x + 1) / 2) * view.width, y: ((1 - point.y) / 2) * view.height };
        },
        onFrame(listener) {
            listeners.add(listener);
        },
        setActive,
        destroy() {
            setActive(false);
            observer.disconnect();
            removeEventListener('pointermove', onPointer);
            scene.traverse((node) => {
                node.geometry?.dispose();
                [node.material].flat().forEach((material) => material?.dispose?.());
            });
            environment.dispose();
            renderer.dispose();
        },
    };
}
