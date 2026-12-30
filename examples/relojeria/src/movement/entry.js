import { mountMovement } from './index.js';

// Con file:// el navegador no deja importar módulos: la escena se publica en window y la página la pide aparte
window.CalibreNieva = { mountMovement };
