export const find = (selector, root = document) => root.querySelector(selector);

/** Escribe solo si cambia: no se pierde la selección ni se repinta de más. */
export function setText(element, text) {
    if (element.textContent !== text) element.textContent = text;
}

/** Cambia el contenido sin perder el foco de lo que lleve el mismo `data-key`. */
export function setHtml(element, html) {
    if (element.dataset.html === html) return;
    const key = element.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    element.innerHTML = html;
    element.dataset.html = html;
    if (key) element.querySelector(`[data-key="${key}"]`)?.focus({ preventScroll: true });
}

/** Un solo oyente por zona: `data-action` dice qué hacer y `data-value`, con qué. */
export function onAction(root, actions) {
    root.addEventListener('click', (event) => {
        const target = event.target.closest('[data-action]');
        if (target && root.contains(target)) actions[target.dataset.action]?.(target.dataset.value, target);
    });
}

const ICONS = {
    boat: '<path d="M2.5 9.5h11l-1.6 3.6a1 1 0 0 1-.9.6H5a1 1 0 0 1-.9-.6zM5 9.500V6.200h5l1.5 3.300M7.3 6.200V3"/>',
    check: '<path d="m3.5 8.5 3 3 6-7"/>',
    close: '<path d="m4 4 8 8M12 4l-8 8"/>',
};
export const icon = (name) => `<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">${ICONS[name]}</svg>`;
