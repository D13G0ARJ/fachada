# Riqueza: que no se quede simple

Una interfaz puede tener buena idea, buen color y buena letra y aun así verse **pobre**: formas planas, todo del mismo peso, nada que responda. Quitar lo genérico es la mitad del trabajo. La otra mitad es poner algo que merezca mirarse.

Lo que hacen las páginas que se recuerdan: el marco (menú, botones, texto) es casi mudo, y **una pieza se lleva todo el detalle, la luz y el movimiento**. No reparten efectos: los concentran. Por eso ni "todo sobrio" ni "todo con efectos" funciona.

## Por qué se ve simple

Mira la captura al 100 % y marca:

- [ ] La pieza principal está hecha con menos de unas veinte partes, o con rectángulos y círculos lisos.
- [ ] Todo es plano: ninguna luz viene de ningún sitio.
- [ ] No hay nada muy grande ni nada muy pequeño.
- [ ] Al pasar el ratón, escribir o fallar, la escena no se entera.
- [ ] La escena ocupa menos de la mitad y alrededor hay color liso sin intención.
- [ ] Se entiende entera en un segundo y no hay nada más que descubrir.

Con dos marcas, no está terminada.

## El dial de riqueza

| | Riqueza | Dónde va |
|---|---|---|
| Login, portada, landing, lanzamiento | 7-10 | Una pieza protagonista, construida con mimo |
| Vacíos, éxitos, bienvenida, cierre del día | 4-7 | Un momento corto |
| Panel de inicio | 3-6 | **El dato principal**, dibujado como nadie lo dibuja en ese sector |
| Tablas, formularios, caja, uso intensivo | 1-3 | Precisión: alineación, estados, respuesta al toque. Nada decorativo |

Cuando el usuario dice "pro", "con animaciones", "que impresione" o "se ve simple", sube la pieza: a 8 o más en lo que se ve de vez en cuando, y al tope de su fila más uno en pantallas de trabajo (un panel, 7). **No subas el marco.**

En un panel, la materia se permite si **es** el dato: una llave colgada en el día en que vence una membresía informa; una textura de cartón detrás de una tabla, no.

## Los seis ingredientes

La pieza protagonista lleva al menos cuatro:

1. **Tres distancias de detalle.** Silueta que se reconoce de lejos; partes que se distinguen a media distancia; detalle fino que se descubre de cerca (graduaciones, numeración, costuras, perforaciones, vetas).
2. **Una luz.** Un solo punto de origen, y todo la obedece: borde claro donde da, sombra de contacto corta y oscura, sombra de ambiente larga y suave, reflejo que se mueve con el ratón.
3. **Materia.** Se nota de qué está hecho: papel con fibra, metal con vetas, vidrio que deforma lo de detrás, tela con trama. Con patrón, degradado cónico o ruido, no con una foto de textura.
4. **Profundidad.** Por lo menos tres planos que se solapan. Algo pasa por delante del titular o del formulario.
5. **Respuesta.** Reacciona a lo que hace la persona: puntero, foco, texto escrito, error, éxito.
6. **Verdad.** Medidas, códigos, nombres y proporciones del oficio, creíbles para un experto.

## Cómo construirla

Casi nada rico se escribe a mano pieza por pieza: **se genera**. Una función que dibuja 300 marcas de una regla con sus números da más detalle que una tarde de SVG, y además responde a datos. Piensa la pieza como un sistema con parámetros y muévela cambiándolos.

| Quiero | Técnica |
|---|---|
| Objeto del oficio con partes repetidas (regla, panel, estantería, bandeja, teclado, plano) | SVG o DOM **generado con bucles**, luz con degradados, GSAP para la coreografía |
| Objeto que se tiene en la mano (credencial, tique, frasco, ficha) | DOM con `perspective`, sombra doble, brillo e inclinación: `tilt()` |
| Papel, cinta, tela que se dobla o se arranca | Tiras: el objeto cortado en 12-24 franjas que giran un poco cada una |
| Muchos puntos que forman algo y se transforman (nombre, mapa, logotipo, plano) | `particles()` en canvas |
| Líquido, humo, vidrio, metal, luz, relieve, tejido | `shader()` en WebGL2 |
| Historia que avanza con el desplazamiento | `stage()`, o ScrollTrigger si el proyecto ya usa GSAP |
| Texto como materia | SplitText, letra variable cuyos ejes se animan, recorte con `clip-path` |
| Objeto 3D con geometría de verdad | Three.js, y solo si gira o se abre |

`particles`, `shader`, `tilt`, `stage` y el muelle `Spring` están en [assets/rich.js](../assets/rich.js), sin dependencias y ya con movimiento reducido, pausa fuera de pantalla, calidad que baja sola en equipos lentos, compilación sin congelar la página, recuperación de la gráfica y `destroy()`. Cópialo al proyecto con `rich.d.ts`. En Vue, crear en `onMounted` y destruir en `onBeforeUnmount`; en React, en `useEffect`.

```js
const field = particles(canvas, { shape: drawPlan });   // drawPlan(ctx, w, h) pinta la figura; se conserva su color
field.to(drawName);                                     // las mismas partículas viajan a otra figura
field.burst(x, y);                                      // golpe: error, clic, éxito

const light = shader(canvas, { values: { u_open: 0 }, fragment: `void main(){ … outColor = vec4(finish(c, .03), 1.); }` });
light?.set('u_open', 1);                                // con muelle. null si no hay WebGL: ten un fondo CSS digno debajo
```

Si una parte pesa más que otra, dale su propio muelle: `springs: { u_door: { stiffness: 60, damping: 18 } }`. Para que el lienzo aparezca sobre la imagen fija sin parpadeo: `canvas { opacity: 0; transition: opacity .3s } canvas[data-scene=ready] { opacity: 1 }`.

El sombreador trae `hash`, `noise`, `fbm` y `finish` (un grano mínimo que evita las franjas en degradados oscuros). Escríbelo **para el material del oficio**. Una mancha de colores que ondula no es una escena: es el degradado morado con más trabajo.

El texto dentro de una escena WebGL va como HTML encima, colocado con la misma cuenta que la cámara. En la pantalla que queda abierta horas, `rest: 20` detiene el sombreador cuando nadie toca nada. En `particles`, los puntos se reparten por superficie pintada: engrosa lo importante o las líneas finas del fondo se los llevan.

**Dibujar a mano:** objetos con geometría clara, bien; también comida o naturaleza si su forma es un volumen simple (una rueda de queso, un disco, una gota). Personas, animales, manos y platos servidos en SVG salen torpes. Para eso, fotos del cliente o generadas; si generar gasta créditos, enseña antes el encargo y el precio y pregunta. Sin imágenes, elige una pieza que no las necesite.

## Muelles

Lo que sigue al puntero, se suelta o puede cambiar a medio camino pide un muelle, no una duración: no salta y conserva la velocidad.

| Carácter | Rigidez / freno |
|---|---|
| Control pequeño: pulsar, interruptor | 400 / 34 |
| Lo normal: seguir, inclinar, colocarse | 200 / 24 |
| Superficie grande, fondo | 80 / 18 |
| Pieza juguetona, con rebote a la vista | 240 / 12 |

Color y opacidad siguen con transición CSS.

## Que toque el dato

En un panel, la riqueza no es una ilustración: es que el dato principal tenga **forma propia**. El almacén se ve como estantes que se vacían; la semana de la barbería, como una regla con huecos; la caja, como el arqueo de billetes. Se lee antes que una gráfica de barras y nadie más lo tiene. Lo de alrededor, tablas y texto de siempre.

Y la respuesta al toque: la fila que se convierte en su detalle en vez de saltar a otra pantalla, el total que cambia cifra a cifra, el interruptor con peso. Eso se nota cien veces al día sin estorbar.

## Que no pese

Los límites y el orden de carga están en [rendimiento.md](rendimiento.md). Lo imprescindible:

- Debajo del lienzo, una imagen fija de su primer fotograma.
- Una sola pieza pesada por pantalla. Dos lienzos a la vez, no.
- Lee píxeles una vez al cargar, jamás dentro del bucle.
- No animes a la vez `transform` y algo que repinta (`box-shadow`, `border-radius`, `filter`) en el mismo elemento: el navegador vuelve a pintar y a subir la capa en cada fotograma. Anima la opacidad de una sombra ya hecha.
- Ruido SVG (`feTurbulence`), quieto. Animado hunde un teléfono.
- El formulario y el texto funcionan antes de que cargue la escena, y sin ella.
- En teléfono, la misma idea con la mitad de partes. No la misma escena encogida.

## Terminada

Tapa el formulario y el logo. ¿Se sabe todavía de qué oficio es? ¿Un experto encontraría un detalle que le haga sonreír? ¿Hay algo que solo se descubre a la segunda visita? Si las tres son sí, para. Si añadir más no mejora ninguna, también.
