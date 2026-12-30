import { CALLOUTS } from './content.js';

/** A qué distancia de una capa siguen a la vista sus rótulos. */
const NEAR = 0.2;
const REAL_TIME = 1;
const SLOW_MOTION = 0.2;

function createLabels(list) {
    return CALLOUTS.flatMap((group, step) =>
        group.map(({ text, main, reach, ...spot }) => {
            const node = document.createElement('li');
            node.className = 'callout';
            node.toggleAttribute('data-main', Boolean(main));
            if (reach) node.style.setProperty('--reach', `${reach}px`);
            const name = document.createElement('span');
            name.textContent = text;
            node.append(name);
            list.append(node);
            return { node, step, room: node.offsetWidth, ...spot };
        }),
    );
}

function loadScene(src) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = () => resolve(window.CalibreNieva);
        script.onerror = reject;
        document.head.append(script);
    });
}

/** Une el desplazamiento de la página con el desmontaje del movimiento. */
export function setupStory(root) {
    const canvas = root.querySelector('canvas');
    const labels = createLabels(root.querySelector('.callouts'));
    const steps = [...root.querySelectorAll('.step')];
    const speed = root.querySelector('.speed');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let offsets = [];
    let movement = null;

    const measure = () => {
        const top = root.getBoundingClientRect().top + scrollY;
        offsets = steps.map((step) => step.getBoundingClientRect().top + scrollY - top);
    };
    const progress = () => {
        const y = scrollY - root.offsetTop;
        const next = offsets.findIndex((offset) => offset > y);
        if (next === 0) return 0;
        if (next === -1) return offsets.length - 1;
        return next - 1 + (y - offsets[next - 1]) / (offsets[next] - offsets[next - 1]);
    };
    const seek = () => movement?.seek(reduced ? Math.round(progress()) : progress());

    function placeLabels(at) {
        const width = canvas.clientWidth;
        labels.forEach(({ node, step, layer, at: point, side, room }) => {
            const shown = Math.abs(at - step) < NEAR;
            node.toggleAttribute('data-shown', shown);
            if (!shown) return;
            const { x, y } = movement.project(layer, point);
            const left = side === 'left' ? x > room : x > width - room;
            node.toggleAttribute('data-left', left);
            node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        });
    }

    async function mount() {
        const scene = await loadScene(root.dataset.scene);
        await document.fonts.load('600 20px Ysabeau');
        movement = await scene.mountMovement(canvas, { compact: innerWidth < 900 || matchMedia('(pointer: coarse)').matches, still: reduced });
        if (!movement) return;
        movement.onFrame(placeLabels);
        seek();
        new IntersectionObserver(([entry]) => movement.setActive(entry.isIntersecting)).observe(root);
        speed.hidden = reduced;
        // Primero se pinta un fotograma y luego se retira la imagen fija
        requestAnimationFrame(() => requestAnimationFrame(() => root.setAttribute('data-live', '')));
    }

    measure();
    // fachada-ok: solo apunta el destino; el dibujo va en su propio bucle y se para fuera de pantalla
    addEventListener('scroll', seek, { passive: true });
    addEventListener('resize', () => {
        measure();
        seek();
    });
    speed.addEventListener('change', ({ target }) => movement?.setRate(target.value === 'real' ? REAL_TIME : SLOW_MOTION));
    // Sin WebGL o sin el archivo de la escena queda la imagen fija, y el texto se lee igual
    requestAnimationFrame(() => setTimeout(() => mount().catch(() => {})));
}
