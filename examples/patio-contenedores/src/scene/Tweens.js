export const ease = {
    inOut: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
    out: (t) => 1 - (1 - t) ** 4,
    linear: (t) => t,
};

/** Animaciones con duración, todas en el mismo reloj: así se pausan y se cortan juntas. */
export class Tweens {
    #active = new Set();
    paused = false;

    /** onStart despierta el bucle de pintado, que duerme cuando nada se mueve. */
    constructor(onStart) {
        this.onStart = onStart;
    }

    get busy() {
        return this.#active.size > 0 && !this.paused;
    }

    /** Llama a apply(0..1) hasta terminar. La promesa se resuelve también si se corta. */
    run(duration, apply, { curve = ease.inOut, group = 'default' } = {}) {
        return new Promise((resolve) => {
            if (duration <= 0) {
                apply(1);
                resolve();
                return;
            }
            this.#active.add({ elapsed: 0, duration, apply, curve, group, resolve });
            this.onStart();
        });
    }

    tick(seconds) {
        if (this.paused) return;
        for (const tween of [...this.#active]) {
            tween.elapsed += seconds;
            const done = tween.elapsed >= tween.duration;
            tween.apply(tween.curve(done ? 1 : tween.elapsed / tween.duration));
            if (!done) continue;
            this.#active.delete(tween);
            tween.resolve();
        }
    }

    /** Termina ya las de un grupo, dejándolas en su final o donde estén. */
    stop(group, finish = false) {
        for (const tween of [...this.#active]) {
            if (tween.group !== group) continue;
            this.#active.delete(tween);
            if (finish) tween.apply(1);
            tween.resolve();
        }
    }
}
