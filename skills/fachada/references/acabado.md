# Acabado

La última pasada, cuando la dirección ya funciona. Es la diferencia entre "está bien" y "esto lo hizo alguien que sabe". Ningún punto se nota por separado; se nota cuando faltan diez.

## La pasada, en este orden

**1. Letra**
- [ ] Cuanto mayor el tamaño, más junto: 0 en el cuerpo, -0.02em hacia 32 px, -0.035em desde 48. En letra de menos de 13 px, un poco abierta.
- [ ] Interlineado al revés: 1.5 en párrafo, 1.1 en titular, 1 en cifra enorme.
- [ ] Dos tonos de texto, tres como mucho. El secundario se distingue por luz, no por ser más pequeño y además más gris y además más fino.
- [ ] Comillas «» o “”, puntos suspensivos `…`, espacio duro entre número y unidad (`18&nbsp;kg`), y `tabular-nums` donde una cifra cambia.
- [ ] Ninguna palabra sola en la última línea de un titular.

**2. Alineación**
- [ ] Traza líneas verticales sobre la captura: casi todo cae en tres o cuatro. Lo que queda a 3 px de una, se corrige.
- [ ] Alineado **a la vista**, no a la caja: el triángulo de "reproducir" va un poco a la derecha; un icono junto a texto se centra con las minúsculas; el botón con icono lleva menos relleno en ese lado.
- [ ] Texto y número de una misma fila comparten línea base aunque midan distinto (`align-items: baseline`).

**3. Superficie y luz**
- [ ] Radio interior = exterior − relleno.
- [ ] La sombra buena son varias: un filo de 1 px casi transparente, una corta que apoya y una larga y difusa que eleva. Teñidas del fondo, nunca negras puras.
- [ ] En oscuro, la elevación es un filo claro arriba (`inset 0 1px rgb(255 255 255 / .06)`) y una superficie algo más clara.
- [ ] El borde separa, no enmarca: si al quitarlo se sigue entendiendo, sobra.
- [ ] Las imágenes llevan un filo interior del 8-10 %, para que las claras no se fundan con el fondo.

**4. Respuesta**
- [ ] Todo lo que se pulsa responde antes de 100 ms, aunque el resultado tarde.
- [ ] Encima, pulsado y foco se distinguen entre sí. Pulsado es más breve que soltar.
- [ ] El primer ratón encima espera un poco para enseñar ayuda; los siguientes, ninguna espera.
- [ ] Nada cambia de sitio al cargar, al pasar el ratón ni al aparecer un error: su hueco ya estaba.
- [ ] Lo que se acaba de crear o cambiar se señala un instante, para encontrarlo.

**5. Los bordes del mundo**
- [ ] `--estres`: nombre larguísimo, siete cifras, traducción más larga.
- [ ] Cero, uno y mil elementos. "1 cita", no "1 citas".
- [ ] Título de la pestaña útil ("Citas de hoy, Barbería"), icono propio, vista al compartir si es pública, `color-scheme` y `theme-color`.
- [ ] Fechas, horas y dinero con `Intl` y la configuración del país, no a mano.
- [ ] Imprimir, si alguien va a imprimirlo.

Después, quita una cosa. Casi siempre hay una.

## Lo que el navegador ya hace solo

A 30 de diciembre de 2026. "Todos" es la versión actual de Chrome, Edge, Safari y Firefox: un teléfono sin actualizar puede no tenerlo, así que **siempre con respaldo** (`@supports`, o que sin ello simplemente no se anime).

| Para | Usa | Estado |
|---|---|---|
| Que la fila se convierta en su detalle | View Transitions en la misma página | Todos, desde 2025 |
| Lo mismo entre páginas de Laravel, PHP o HTML | `@view-transition { navigation: auto; }` | Todos, desde diciembre de 2026: respaldo obligado |
| Animar con el desplazamiento | `animation-timeline: view()` o `scroll()` | Todos, desde octubre de 2026: respaldo obligado |
| Menú o ayuda pegados a su botón | `anchor-name` y `position-anchor` | Todos, desde diciembre de 2026: respaldo obligado |
| Aparecer al montarse | `@starting-style` | Todos, desde 2024 |
| Caja de texto que crece al escribir | `field-sizing: content` | Todos, desde junio de 2026 |
| Titular equilibrado | `text-wrap: balance` | Todos, asentado |
| Animar hasta `height: auto` | `interpolate-size: allow-keywords` | **No en todos.** Mejor `grid-template-rows: 0fr → 1fr` |

Si dudas de una versión, compruébalo en MDN antes de apoyarte en ella.

**Continuidad entre páginas, sin JavaScript**, para sistemas con Blade o PHP:

```css
@media (prefers-reduced-motion: no-preference) {
    @view-transition { navigation: auto; }
    ::view-transition-group(*) { animation-duration: 220ms; animation-timing-function: var(--ease-out); }
}
/* El mismo nombre en la fila y en el título del detalle. Único por página: ponlo con el id del registro */
.row-title { view-transition-name: var(--vt); }  /* style="--vt: order-412" */
```

**Aparecer con el desplazamiento**, visible siempre si no hay soporte:

```css
@media (prefers-reduced-motion: no-preference) {
    @supports (animation-timeline: view()) {
        .piece { animation: arrive linear both; animation-timeline: view(); animation-range: entry 10% cover 30%; }
        @keyframes arrive { from { clip-path: inset(0 100% 0 0); } }
    }
}
```

**Desplegar a su altura**, en cualquier navegador:

```css
.fold { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 240ms var(--ease-out); }
.fold[data-open] { grid-template-rows: 1fr; }
.fold > * { min-height: 0; overflow: hidden; }
```

Lo plegado sigue recibiendo el foco: ponle `inert` mientras esté cerrado.
