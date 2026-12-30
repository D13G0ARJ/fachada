import { Color, DirectionalLight, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene } from 'three';

/*
 * Estudio de producto generado por código: una caja negra con ventanas de luz difusa.
 * El metal pulido no tiene color propio, solo enseña lo que lo rodea; por eso importan tanto los huecos negros.
 */
const SOFTBOXES = [
    // techo grande: la luz principal, que se apaga hacia un lado para dejar degradado en las caras
    { size: [6, 5], at: [-4.4, 9, -4.6], power: 5, color: '#fff1de', fade: 0.06 },
    // tira larga a la izquierda: el filo que recorre los biseles
    { size: [1, 11], at: [-10, 4.5, 0], power: 14, color: '#ffe9cf', fade: 1 },
    // tira fría a la derecha, para que el acero no sea del color del latón
    { size: [1.6, 9], at: [10, 5, 2.5], power: 6, color: '#b4cbff', fade: 0.6 },
    // contraluz bajo
    { size: [13, 0.9], at: [2, 2.6, -11], power: 9, color: '#dfe9ff', fade: 0.5 },
    // telón de fondo: lo que reflejan las caras planas cuando la cámara baja
    { size: [13, 4], at: [0, 5.6, -10.5], power: 1.7, color: '#f0e6d6', fade: 0.35 },
    // relleno tenue desde la cámara
    { size: [6, 2.4], at: [4, 6.5, 10], power: 1.4, color: '#ffe3c4', fade: 0.4 },
    // rebotes bajos: los cantos verticales miran al suelo y sin ellos salen negros
    { size: [7, 5], at: [-9, -5, 6], power: 0.95, color: '#ffdcb4', fade: 0.1 },
    { size: [5, 4], at: [9, -6, 5], power: 0.6, color: '#9db8f5', fade: 0.1 },
    { size: [3.4, 6], at: [2.5, -8, 7], power: 0.9, color: '#e9dcc8', fade: 0.05 },
];

/** Ventana de luz con caída de izquierda a derecha, como una tela de verdad. */
function softbox({ size: [width, height], at, power, color, fade }) {
    const geometry = new PlaneGeometry(width, height, 8, 1);
    const { position } = geometry.attributes;
    const levels = Array.from({ length: position.count }, (_, i) => {
        const level = fade + (1 - fade) * (0.5 - position.getX(i) / width);
        return [level, level, level];
    }).flat();
    geometry.setAttribute('color', new Float32BufferAttribute(levels, 3));
    const panel = new Mesh(geometry, new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), vertexColors: true, side: DoubleSide }));
    panel.position.set(...at);
    panel.lookAt(0, 0, 0);
    return panel;
}

export function createEnvironment(renderer, size) {
    const scene = new Scene();
    scene.background = new Color('#12151f');
    scene.add(...SOFTBOXES.map(softbox));

    const generator = new PMREMGenerator(renderer);
    const target = generator.fromScene(scene, 0.012, 0.1, 60, { size });
    generator.dispose();
    scene.traverse((node) => {
        node.geometry?.dispose();
        node.material?.dispose();
    });
    return target;
}

function shadowed(light, reach, mapSize) {
    light.castShadow = true;
    light.shadow.mapSize.set(mapSize, mapSize);
    Object.assign(light.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 190 });
    light.shadow.bias = -0.0004;
    light.shadow.normalBias = 0.03;
    return light;
}

const LIGHT_HEIGHT = 110;

/** El orden importa: la cenital es la segunda y los acabados la leen como oclusión. */
export function createLights(shadowSize) {
    const key = shadowed(new DirectionalLight('#fff0da', 1.2), 25, shadowSize);
    key.position.set(-48, LIGHT_HEIGHT, -44);
    key.shadow.radius = 3;
    const zenith = shadowed(new DirectionalLight('#ffffff', 0.15), 19, shadowSize / 2);
    zenith.position.set(0, LIGHT_HEIGHT, 0.01);
    return [key, zenith];
}
