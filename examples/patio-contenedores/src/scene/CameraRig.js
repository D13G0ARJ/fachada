import { PerspectiveCamera, Spherical, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ease } from './Tweens.js';

const FOV = 24;
const degrees = (value) => (value * Math.PI) / 180;
const FLIGHT_SECONDS = 1.1;

/** La cámara: vuelos a cada vista, giro con el dedo y el encuadre descontando lo que tapa el panel. */
export class CameraRig {
    camera = new PerspectiveCamera(FOV, 1, 12, 700);
    #size = { width: 1, height: 1 };
    #insets = { top: 0, right: 0, bottom: 0 };
    #rest = new Vector3();
    #shift = new Vector3();

    constructor(element, tweens, reduced, onChange) {
        this.tweens = tweens;
        this.reduced = reduced;
        this.controls = new OrbitControls(this.camera, element);
        Object.assign(this.controls, {
            enableDamping: !reduced,
            dampingFactor: 0.09,
            minDistance: 32,
            maxDistance: 260,
            minPolarAngle: degrees(12),
            maxPolarAngle: degrees(72),
            zoomToCursor: true,
        });
        this.controls.addEventListener('start', () => tweens.stop('camera'));
        this.controls.addEventListener('change', onChange);
    }

    resize(width, height, insets) {
        this.#size = { width, height };
        this.#insets = insets;
        this.camera.aspect = width / height;
        this.#setOffset(0, 0);
    }

    /** Cuánto alejarse para que una vista pensada para un hueco cuadrado quepa en el que hay. */
    #fit() {
        const width = this.#size.width - this.#insets.right;
        const height = this.#size.height - this.#insets.bottom - this.#insets.top;
        return Math.max(1, (0.98 * height) / width) * (this.#size.height / height);
    }

    fly({ target, distance, azimuth, polar }, instant = false) {
        const { camera, controls } = this;
        const from = { target: controls.target.clone(), ...sphericalOf(camera, controls.target) };
        const goal = new Vector3(...target);
        const radius = distance * this.#fit();
        const spherical = new Spherical();
        const turn = shortest(degrees(azimuth) - from.theta);
        this.tweens.stop('camera');
        return this.tweens.run(
            instant || this.reduced ? 0 : FLIGHT_SECONDS,
            (t) => {
                controls.target.lerpVectors(from.target, goal, t);
                spherical.set(from.radius * (radius / from.radius) ** t, from.phi + (degrees(polar) - from.phi) * t, from.theta + turn * t);
                camera.position.setFromSpherical(spherical).add(controls.target);
                camera.lookAt(controls.target);
                controls.update();
            },
            { curve: ease.inOut, group: 'camera' },
        );
    }

    /** Mueve la lente sin que se note: décimas de píxel para los bordes y centímetros para el enfoque. */
    applyLens(pixelX, pixelY, right, up, lift) {
        const { camera, controls } = this;
        if (this.moved) camera.position.copy(this.#rest);
        this.#rest.copy(camera.position);
        this.moved = right !== 0 || up !== 0;
        const focus = this.#shift.copy(controls.target).setY(controls.target.y + lift);
        if (this.moved) {
            camera.updateMatrixWorld();
            const { elements } = camera.matrixWorld;
            camera.position.x += elements[0] * right + elements[4] * up;
            camera.position.y += elements[1] * right + elements[5] * up;
            camera.position.z += elements[2] * right + elements[6] * up;
        }
        focus.y -= lift;
        camera.lookAt(focus);
        this.#setOffset(pixelX, pixelY);
        camera.updateMatrixWorld();
    }

    #setOffset(pixelX, pixelY) {
        const { width, height } = this.#size;
        this.camera.setViewOffset(width, height, this.#insets.right / 2 + pixelX, (this.#insets.bottom - this.#insets.top) / 2 + pixelY, width, height);
    }
}

function sphericalOf(camera, target) {
    const { radius, phi, theta } = new Spherical().setFromVector3(camera.position.clone().sub(target));
    return { radius: radius || 1, phi, theta };
}

const shortest = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
