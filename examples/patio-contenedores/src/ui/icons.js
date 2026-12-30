import { raw } from './html.js';

/** Trazo de 1,75 sobre 24 px, extremos rectos: mismo peso que la letra. */
const PATHS = {
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    stop: '<path d="M6 6h12v12H6z"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    undo: '<path d="M8 4 4 8l4 4M4 8h10a6 6 0 0 1 0 12H8"/>',
    truck: '<path d="M2 6h12v11H2zM14 10h4.5L22 13.5V17h-8z"/><circle cx="6.5" cy="18" r="1.9"/><circle cx="17.5" cy="18" r="1.9"/>',
    plug: '<path d="M9 2.5V8M15 2.5V8M6 8h12v3.5a6 6 0 0 1-12 0zM12 17.5v4"/>',
    crane: '<path d="M3 21V5h18v16M3 9h18M12 9v4M8 13h8v5H8z"/>',
    arrow: '<path d="M4 12h15m-5-5 5 5-5 5"/>',
    alert: '<path d="M12 3.5 22 20.5H2zM12 10v5M12 17.2v.6"/>',
};

export const icon = (name) =>
    raw(`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>`);
