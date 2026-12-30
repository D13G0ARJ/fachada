# GSAP

Desde 2025 es gratis entero, también para uso comercial: `npm install gsap` incluye SplitText, DrawSVG, MorphSVG, Flip y ScrollTrigger. No hacen falta cuenta, licencia ni `.npmrc`. Si una guía dice lo contrario, es antigua.

## Contenido

- [Montaje seguro](#montaje-seguro): Vue, React, sin framework
- [Primer fotograma](#primer-fotograma)
- [Herramientas por efecto](#herramientas-por-efecto)
- [Recetas](#recetas): línea de tiempo, texto, trazo, Flip, puntero, desplazamiento
- [Errores que rompen](#errores-que-rompen)

## Montaje seguro

Tres cosas siempre: crear cuando el DOM existe, limitar los selectores al componente y deshacer al desmontar. `gsap.matchMedia()` hace las tres y además separa el movimiento reducido.

**Vue / Inertia / Nuxt.** Copia [assets/useGsap.ts](../assets/useGsap.ts) a los composables del proyecto:

```vue
<script setup lang="ts">
import { gsap } from 'gsap';
import { useTemplateRef } from 'vue';
import { useGsap } from '@/composables/useGsap';

const root = useTemplateRef<HTMLElement>('root');

const { safe, isReduced } = useGsap(root, ({ reduced }) => {
    if (reduced) {
        gsap.from('[data-enter]', { autoAlpha: 0, duration: 0.2 });
        return;
    }
    gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('[data-enter="lead"]', { yPercent: 40, autoAlpha: 0, duration: 0.7 })
        .from('[data-enter="support"]', { y: 12, autoAlpha: 0, duration: 0.45, stagger: 0.05 }, '-=0.45');
});

// Lo que se anima después, por un evento, va envuelto en safe(). Devuelve la animación: se puede esperar
const leave = safe(() => gsap.to('[data-form]', { y: -24, opacity: 0, duration: isReduced() ? 0 : 0.35 }));
async function onSuccess() {
    await leave();
    // cambiar de pantalla
}
</script>

<template>
    <main ref="root">…</main>
</template>
```

**React / Next.** `npm install gsap @gsap/react`, componente con `'use client'`:

```tsx
gsap.registerPlugin(useGSAP);

const root = useRef<HTMLDivElement>(null);
const { contextSafe } = useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.timeline().from('[data-enter]', { y: 12, autoAlpha: 0, stagger: 0.05 });
    });
}, { scope: root });

const nudge = contextSafe(() => { /* animaciones por evento */ });
```

**Sin framework / Blade.** Un módulo al final de la página:

```js
const mm = gsap.matchMedia();
mm.add('(prefers-reduced-motion: no-preference)', () => { /* … */ });
```

Con Livewire o Turbo, el DOM cambia sin recargar: `mm.revert()` antes de navegar y volver a crear después.

Registra los plugins una vez, al arrancar la aplicación. Los que use una sola pantalla, con `import()` dinámico.

## Primer fotograma

`gsap.from()` aplica el estado inicial al crearse. Si se crea antes de pintar (`onMounted` en una SPA) no hay destello. Con renderizado en servidor o Blade sí lo hay: la página se ve terminada, desaparece y entra. Solución con salida de emergencia:

```html
<script>document.documentElement.classList.add('js')</script>
```
```css
@media (prefers-reduced-motion: no-preference) {
  .js [data-enter] { visibility: hidden; animation: enter-failsafe 0s 2.5s forwards; }
}
@keyframes enter-failsafe { to { visibility: visible; } }
```

Con eso, usa `autoAlpha` y **`fromTo`** con el final explícito (`{ autoAlpha: 1, y: 0 }`): `from` leería como destino el estado oculto del CSS y el elemento no aparecería nunca. Quita la animación de emergencia al arrancar: `gsap.set('[data-enter]', { animation: 'none' })`.

**La letra también es primer fotograma.** Con `font-display: swap`, un titular grande arranca en Arial y salta a mitad de la animación. Precarga esa fuente y espera por ella antes de empezar, con límite para no dejar a nadie esperando:

```js
await Promise.race([document.fonts.load('800 1em "Familia"'), new Promise((r) => setTimeout(r, 400))]);
```

En un rótulo gigante puede usarse `font-display: block`; en el resto, `swap`.

**El campo con el foco y el botón principal no se ocultan jamás.** Un elemento con `visibility: hidden` no puede recibir el foco. Anima su contenedor con `y` u `opacity`, sin `autoAlpha`.

## Herramientas por efecto

| Quiero | Uso |
|---|---|
| Varias piezas en orden | `gsap.timeline()` con posiciones (`'<'`, `'-=0.3'`, etiquetas) |
| Titular que se descubre por líneas | `SplitText` con `mask: 'lines'` |
| Línea, plano o logo que se dibuja | `DrawSVGPlugin` |
| Un icono que se convierte en otro | `MorphSVGPlugin` |
| Un elemento que cambia de sitio o tamaño en la página | `Flip` |
| Seguir al puntero | `gsap.quickTo()` |
| Algo que recorre un camino | `MotionPathPlugin` |
| Avanzar con el desplazamiento | `ScrollTrigger` con `scrub` |
| Número que cambia | tween sobre un objeto, y `snap` |
| Dibujar con muchas partículas | `canvas` movido por `gsap.ticker` |

## Recetas

Son esqueletos: el gesto, las medidas y los tiempos salen de la dirección elegida.

**Titular por líneas**

```js
SplitText.create('[data-title]', {
  type: 'lines',
  mask: 'lines',
  autoSplit: true,               // espera a la fuente y se rehace al cambiar el ancho
  onSplit: (self) => gsap.from(self.lines, { yPercent: 105, duration: 0.8, stagger: 0.08, ease: 'power4.out' }),
});
```

Lo que devuelve `onSplit` se limpia solo. Quita `text-wrap: balance` de ese texto. Las letras sueltas (`chars`), solo en palabras cortas.

**Trazo que se dibuja**

```js
gsap.from('[data-stroke]', { drawSVG: 0, duration: 1.1, stagger: 0.08, ease: 'power2.inOut' });
```

**Cambio de disposición con Flip**

```js
const state = Flip.getState('[data-flip]');
applyChange();                    // en Vue: cambia el dato y espera nextTick()
Flip.from(state, { duration: 0.45, ease: 'power3.inOut', absolute: true });
```

**Reacción al puntero** (solo con ratón, y solo decorativa)

```js
mm.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
  const x = gsap.quickTo('[data-follow]', 'x', { duration: 0.5, ease: 'power3' });
  const move = (e) => x((e.clientX / innerWidth - 0.5) * 24);
  window.addEventListener('pointermove', move);
  return () => window.removeEventListener('pointermove', move);
});
```

**Sección fija que avanza con el desplazamiento**

```js
mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
  gsap.timeline({
    scrollTrigger: { trigger: '[data-story]', start: 'top top', end: '+=150%', pin: true, scrub: 0.6, invalidateOnRefresh: true },
    defaults: { ease: 'none' },
  }).to('[data-step="1"]', { autoAlpha: 0 }).from('[data-step="2"]', { autoAlpha: 0 }, '<');
});
```

Una por página como mucho. En teléfono, la misma historia en vertical y sin fijar. `ScrollTrigger.refresh()` cuando carguen datos o imágenes que cambien la altura. Nunca secuestres el desplazamiento de un sistema de trabajo.

**Movimiento de fondo continuo:** lento, casi invisible, y parado cuando no se ve (`document.hidden`, fuera de pantalla) o con movimiento reducido.

## Errores que rompen

| Error | Efecto |
|---|---|
| `transition` CSS sobre lo mismo que mueve GSAP | Tirones, llega tarde |
| Selectores sin ámbito | Anima otros componentes |
| No deshacer al desmontar | Fugas y animaciones duplicadas al volver |
| `gsap.context()` dentro de `matchMedia` | Sobra: ya crea el suyo |
| `from` disparado dos veces a medio camino | Se queda a media opacidad. Usa `fromTo` |
| `transform` puesto en CSS y animado con GSAP | Posiciones raras. Centra con grid o usa `xPercent` |
| ScrollTrigger en los pasos de una línea de tiempo | Va en la línea de tiempo, no en sus hijos |
| `once: true` en el ScrollTrigger de una **línea de tiempo** | Al recargar a media página lanza `reading 'end'` (visto en 3.15). Quítalo: por defecto ya se reproduce una sola vez |
| Animar treinta cosas con sombra o desenfoque | Se arrastra en teléfonos |
| Bloquear el formulario hasta que acabe | El usuario habitual lo odia al segundo día |
