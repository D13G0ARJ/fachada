import { YardScene } from './YardScene.js';

/** Paquete aparte: la pantalla lo pide cuando ya se puede usar. Devuelve null si no hay WebGL 2. */
window.mountYardScene = async (options) => {
    try {
        await document.fonts.load('700 20px "Sofia Sans Semi Condensed"');
        const scene = new YardScene(options);
        await scene.start();
        return scene;
    } catch (error) {
        console.warn('Patio 3D no disponible, sigue el plano.', error);
        return null;
    }
};
