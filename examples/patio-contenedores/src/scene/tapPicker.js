import { Raycaster, Vector2 } from 'three';

const DRAG_PIXELS = 7;

/** Distingue tocar de arrastrar y da el rayo que sale del dedo. */
export function onTap(canvas, camera, signal, callback) {
    const down = new Vector2();
    const caster = new Raycaster();
    canvas.addEventListener('pointerdown', (event) => down.set(event.clientX, event.clientY), { signal });
    canvas.addEventListener(
        'pointerup',
        (event) => {
            if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > DRAG_PIXELS) return;
            const box = canvas.getBoundingClientRect();
            caster.setFromCamera(new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2), camera);
            callback(caster.ray);
        },
        { signal },
    );
}
