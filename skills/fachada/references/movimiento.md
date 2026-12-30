# Movimiento

Una animación buena hace que algo se entienda o que un momento se recuerde. Si no hace ninguna de las dos cosas, sobra. El resultado de esta página a veces es **cero líneas de código**, y está bien.

## 1. ¿Se anima?

| Cada cuánto ocurre | Qué hacer |
|---|---|
| Más de 100 veces al día, o por teclado | Nada. Respuesta instantánea |
| Decenas de veces al día | Casi imperceptible: color, fondo, 100-150 ms |
| De vez en cuando (modal, panel, aviso) | Animación normal |
| Una vez (entrar, terminar, estrenar, portada) | Aquí se gasta el presupuesto |

## 2. ¿Para qué?

Tiene que ser una de estas: **respuesta** (te oí), **origen** (de dónde sale o a dónde va), **estado** (cambió), **continuidad** (evita un salto), **explicación** (cómo funciona) o **momento** (solo en lo que se ve una vez). Si no puedes nombrarla, no la hagas.

Los datos que alguien está leyendo no se mueven por estilo.

El login es las dos cosas: la primera vez, momento; a diario, trámite. Por eso la entrada completa se enseña una vez.

## 3. ¿Con qué?

Para lo cotidiano, de más barato a más caro: usa el primero que alcance. Para la pieza protagonista manda la idea, no el ahorro: ver [riqueza.md](riqueza.md).

| Necesidad | Herramienta |
|---|---|
| Ratón encima, pulsar, foco, abrir y cerrar | Transición CSS |
| Aparecer al montarse | CSS `@starting-style` |
| Cambiar de pantalla o de estado con continuidad | View Transitions, también entre páginas de Blade o PHP: receta en [acabado.md](acabado.md) |
| Aparecer al entrar en pantalla | `animation-timeline: view()` con respaldo, o IntersectionObserver |
| Entradas y salidas en React o Vue, gestos, reordenar | La librería que ya tenga el proyecto (Motion, `<Transition>` de Vue) |
| Secuencias de varias piezas, texto partido, SVG que se dibuja, desplazamiento con pausa | **GSAP** |
| Seguir al puntero, soltar, cambiar a medio camino | Muelle: `Spring` de `assets/rich.js`, o los de Motion |
| Partículas, líquido, luz, materia | `particles()` y `shader()` de `assets/rich.js` |
| Escena 3D | Three.js, con motivo de peso |

GSAP brilla cuando hay **coreografía**. Para un botón o un desplegable es peso de más: sigue siendo CSS aunque GSAP esté instalado. Si el usuario pide GSAP, úsalo en la secuencia que lo merece y haz bien en CSS lo pequeño.

No animes el mismo elemento con dos herramientas. Una `transition` CSS sobre `transform` y un tween de GSAP en `x` se pelean, y se ve a tirones.

## 4. Valores

```css
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);      /* entrar, salir, responder */
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);  /* moverse de un sitio a otro */
--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);   /* paneles y hojas */
```

| Qué | Duración |
|---|---|
| Pulsar | 100-160 ms |
| Desplegable, ayuda emergente | 125-200 ms |
| Modal, panel, hoja | 200-400 ms |
| Secuencia de login | 700-1200 ms en total |
| Portada de landing | hasta 1800 ms en total, sin bloquear nada |

- Nunca `ease-in` al entrar: tarda justo cuando el usuario mira.
- La salida es más corta que la entrada y sigue el mismo camino.
- Nada nace de `scale(0)`. Desde 0.95 con opacidad.
- Los desplegables crecen desde quien los abrió (`transform-origin`); los modales, desde el centro.
- `transform`, `opacity` y `clip-path`. No animes `width`, `height`, `top`, `left` ni márgenes. Excepción: la altura de un acordeón.
- Desenfoque por debajo de 20 px y en zonas pequeñas.
- Lo que puede pulsarse dos veces seguidas usa transiciones, no `@keyframes`: las primeras continúan desde donde van.

## 5. Coreografía

Cuando se mueven varias cosas a la vez, reparte papeles:

- **Protagonista:** una sola cosa. Empieza primero y recorre más.
- **Acompañantes:** menos distancia, menos tiempo, algo solapados.
- **Fondo:** solo opacidad, o quieto.

Reglas:

- Una entrada por contenedor. Si entra el panel, su contenido ya viene dentro.
- Solapa: la siguiente pieza empieza antes de que acabe la anterior. En fila parece una cola.
- Varía distancia, duración y retraso por importancia. Todo igual suena a metrónomo.
- En interfaz de trabajo, un escalonado completo no pasa de 300 ms y solo afecta a los primeros elementos.
- Nada espera a la animación: se puede escribir y pulsar desde el primer instante.
- No se repite al volver atrás ni al fallar una validación.

**De dónde sale una buena idea:** del verbo del sistema. Una cerradura gira, un tique se imprime, una barra se carga, una regla se extiende, un sello cae, una persiana sube, una ruta se traza. Ese gesto, abstraído, vale más que cualquier catálogo de efectos.

## 6. Movimiento reducido

Va en la misma entrega, no después. Reducido no significa apagado: se quitan desplazamientos, escalas, bucles y paralaje, y se quedan los cambios de opacidad y color que informan.

El contenido es visible aunque el JavaScript falle. Si algo empieza oculto, tiene que haber una salida.

> **Si el usuario dice "no se anima nada":** mira primero si Windows tiene los efectos de animación apagados (Configuración, Accesibilidad, Efectos visuales). El navegador lo traduce en movimiento reducido y la página hace lo correcto.

## 7. Revisar

Una captura fija no enseña una animación, y una animación parada a mitad parece un error de maquetación. `revisar.mjs --pelicula` graba la entrada y monta los fotogramas en una sola imagen con su tiempo. Mira:

- ¿Se entiende el gesto con cuatro fotogramas?
- ¿Hay un fotograma vacío, o un destello del estado final antes de empezar?
- ¿A los 1200 ms está todo en su sitio?

Lo que no se puede juzgar así (si un rebote "se siente" bien, la fluidez en un teléfono viejo) díselo al usuario para que lo pruebe.
