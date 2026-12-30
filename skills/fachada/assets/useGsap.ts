import { gsap } from 'gsap';
import { onBeforeUnmount, onMounted } from 'vue';
import type { Ref } from 'vue';

type Setup = (options: { reduced: boolean }) => void | (() => void);

/**
 * GSAP limitado a un componente: crea al montar, limpia al desmontar
 * y avisa si la persona pidió menos movimiento.
 *
 * `safe` envuelve animaciones que nacen de un evento, para que también se limpien.
 * Devuelven lo que devuelva la animación, para poder esperarla, y no hacen nada
 * si el componente ya no está. `isReduced` sirve dentro de esos eventos.
 */
export function useGsap(root: Readonly<Ref<HTMLElement | null>>, setup: Setup) {
    let media: gsap.MatchMedia | undefined;
    let context: gsap.Context | undefined;

    onMounted(() => {
        if (!root.value) {
            return;
        }

        media = gsap.matchMedia(root.value);
        media.add(
            {
                full: '(prefers-reduced-motion: no-preference)',
                reduced: '(prefers-reduced-motion: reduce)',
            },
            (current) => {
                context = current;

                return setup({ reduced: Boolean(current.conditions?.reduced) });
            },
        );
    });

    onBeforeUnmount(() => {
        media?.revert();
        context = undefined;
    });

    function safe<Args extends unknown[], Result>(animate: (...args: Args) => Result) {
        return (...args: Args): Result | undefined => {
            let result: Result | undefined;

            context?.add(() => {
                result = animate(...args);
            });

            return result;
        };
    }

    const isReduced = (): boolean => Boolean(context?.conditions?.reduced);

    return { safe, isReduced };
}
