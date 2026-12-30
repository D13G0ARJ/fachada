import { DirectionalLight, HemisphereLight, Vector3 } from 'three';

const CENTER = new Vector3(44, 0, -30);
const SUN = new Vector3(-0.76, 0.72, 0.2).normalize();
const SUN_RIGHT = new Vector3().crossVectors(SUN, new Vector3(0, 1, 0)).normalize();
const SUN_UP = new Vector3().crossVectors(SUN_RIGHT, SUN).normalize();
const DISTANCE = 170;
const REACH = 82;

/** Sol bajo de media mañana, por la izquierda: roza la chapa y marca cada onda. */
export function createLights(scene, shadowSize) {
    const sun = new DirectionalLight('#ffecd6', Math.PI * 1.22);
    const sky = new DirectionalLight('#cfe0ee', 1);
    for (const light of [sun, sky]) {
        light.castShadow = true;
        light.shadow.mapSize.set(shadowSize, shadowSize);
        Object.assign(light.shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 20, far: 340 });
        light.shadow.bias = -0.0004;
        light.shadow.normalBias = 0.05;
        light.target.position.copy(CENTER);
        scene.add(light, light.target);
    }
    sky.shadow.radius = 4;
    // Rebote del suelo y del aire: poco, para que las sombras respiren
    scene.add(new HemisphereLight('#c3d3df', '#b9ab95', 0.42));

    const offset = new Vector3();
    return {
        aimSun(right, up) {
            offset.copy(SUN).addScaledVector(SUN_RIGHT, right).addScaledVector(SUN_UP, up).normalize();
            sun.position.copy(CENTER).addScaledVector(offset, DISTANCE);
        },
        aimSky(x, y, z, intensity) {
            offset.set(x, y, z).normalize();
            sky.position.copy(CENTER).addScaledVector(offset, DISTANCE);
            sky.intensity = intensity;
        },
    };
}
