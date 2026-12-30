import { find, onAction, setText } from './dom.js';

const STAY = 9000; // milisegundos; se para con el ratón encima o el foco dentro

/** Aviso de algo ya hecho, con la opción de deshacerlo. */
export function mountNotice(store) {
    const root = find('[data-part="notice"]');
    let timer = 0;
    let shown = null;
    const wait = () => {
        clearTimeout(timer);
        if (shown) timer = setTimeout(() => store.dismiss(), STAY);
    };
    onAction(root, { undo: () => store.undo() });
    for (const type of ['pointerenter', 'focusin']) root.addEventListener(type, () => clearTimeout(timer));
    for (const type of ['pointerleave', 'focusout']) root.addEventListener(type, wait);

    store.subscribe(({ notice }) => {
        if (notice === shown) return;
        shown = notice;
        root.dataset.open = Boolean(notice);
        root.inert = !notice;
        if (notice) setText(find('[data-place="notice-text"]', root), notice.text);
        wait();
    });
}
