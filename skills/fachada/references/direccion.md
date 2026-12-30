# Decidir la dirección visual

El objetivo es que cada decisión tenga una razón que venga del sistema. Si la única razón es "queda bien", es inercia.

## De dónde sale el material

Todo oficio tiene un mundo visual anterior a las pantallas. Parte de "Las cosas" y "Las palabras" del expediente ([nicho.md](nicho.md)); si faltan, reúne ocho cosas concretas de ese mundo:

- **Objetos y materiales:** qué se toca, de qué está hecho, qué color tiene de verdad.
- **Papeles:** recibos, fichas, etiquetas, planos, formularios, entradas.
- **Señales:** carteles, numeración, marcas de suelo, códigos de color del oficio.
- **Ritmo:** turnos, colas, temporadas, cuenta atrás.
- **Vocabulario:** cómo llaman a las cosas quienes trabajan ahí.

Descarta los dos primeros que se te ocurrieron: son los tópicos (pesas para gimnasio, cruz para clínica). Usa el resto por su **estructura**, no como disfraz. De una ficha de almacén interesa cómo ordena y resalta el código, no la textura de cartón.

En una pantalla de Operar el oficio se nota en detalles: cómo se escribe un código, qué se destaca, cómo se marca un estado. En Convencer, Vivir y el login puede ocupar toda la composición.

## Claro u oscuro

Sale de la escena, no del sector. Escribe una frase: "recepción con ventanal, 7 de la mañana" obliga a claro; "sofá de noche, a tres metros" obliga a oscuro. Si se usa en ambas, los dos temas, diseñados y probados. Oscuro no es invertir: baja la saturación, la elevación se hace con superficies más claras en vez de sombras, y el texto no es blanco puro.

## Color

1. **Elige cuánto color**, antes que cuál:
   - *Contenido:* neutros más un acento. Lo normal en Operar.
   - *Comprometido:* un color ocupa entre un tercio y la mitad de la superficie.
   - *Pleno:* el fondo es el color. Para logins, portadas y momentos.
2. **Neutros con intención.** Tíñelos levemente hacia el color principal o hacia su contrario. Gris puro de fábrica se nota.
3. **Un acento con un solo trabajo**: la acción principal y la selección. Si también decora, deja de señalar.
4. **Los estados son aparte.** Éxito, aviso, error e información no comparten tono con el acento. Si la marca es roja, el error necesita además icono y texto.
5. Trabaja en `oklch()`: cambia la luz sin ensuciar el tono y permite escalas parejas. En claro, un acento con texto blanco suele necesitar luminosidad de 0.55 o menos; los amarillos y limas llevan texto oscuro.
6. Contraste: 4.5:1 en texto, 3:1 en texto grande, iconos y bordes de campos.

**Combinaciones gastadas** (úsalas solo si el usuario o la marca las piden): índigo o violeta sobre blanco; degradado de morado a azul; crema con serif y terracota; casi negro con un neón; azul "de confianza" para todo lo serio; verde salvia para todo lo sano.

Para salir de ahí, prueba tonos con nombre de cosa del oficio y no de moda: verde de pizarra, rosa de copia de factura, violeta de sello de carnicero, azul de tiza de sastre. El tuyo saldrá de tu lista, no de esta.

## Letra

La letra es la mitad del carácter. Decide el **papel** antes que la familia:

- Operar: una sola familia trabajadora, con cifras tabulares, que distinga `1 l I` y `0 O`. Escala corta (1.125 a 1.2) y tamaños fijos en rem.
- Convencer, Vivir, login: una familia con carácter para titulares y otra neutra para leer. O una sola con mucho rango de peso y ancho.

Puntos de partida, todas gratuitas y en Google Fonts. No es un menú cerrado, y no uses siempre la primera:

| Carácter | Familias |
|---|---|
| Trabajadora, neutra | Figtree, Onest, Hanken Grotesk, Public Sans, Golos Text, Commissioner, Schibsted Grotesk, Reddit Sans |
| Muy legible, para todos | Atkinson Hyperlegible Next, Lexend, Andika |
| Industrial, señalización | Barlow, Archivo, Overpass, Saira, B612, Sofia Sans |
| Estrecha, para datos o rótulos | Barlow Condensed, Archivo Narrow, Sofia Sans Condensed, Asap Condensed, Encode Sans |
| Titular con presencia | Bricolage Grotesque, Anybody, Big Shoulders, Familjen Grotesk, Unbounded, Darker Grotesque, League Gothic |
| Cálida, redondeada | Rubik, Gabarito, Baloo 2, Fredoka, Grandstander |
| Editorial, con motivo | Literata, Brygada 1918, Petrona, Besley, Gelasio, Vollkorn |
| Cartel, solo muy grande | Alfa Slab One, Rozha One, Chonburi, Caprasimo, Limelight |
| Código y datos | JetBrains Mono, Martian Mono, Spline Sans Mono, Chivo Mono |

Aparecen por inercia en casi todo lo generado: Inter, Poppins, Space Grotesk, Outfit, Plus Jakarta Sans, DM Sans, Playfair Display, Fraunces, Instrument Serif, Cormorant. Si el proyecto ya usa una, respétala; si eliges tú, busca otra.

- Comprueba que la familia tenga tildes y ñ (subconjunto `latin` o `latin-ext`).
- Alójala en el proyecto: `@fontsource-variable/<familia>` o archivos propios. Nada de enlazar Google Fonts en producción.
- Serif, solo si hay lectura larga o tradición real detrás.
- Titulares: interlineado de 1 a 1.15, espaciado entre letras de -0.01 a -0.03em, `text-wrap: balance` (excepto si se parte con SplitText).
- Párrafos: de 45 a 75 caracteres por línea, interlineado de 1.5 a 1.65.

## Forma, espacio y profundidad

- **Radios por función**, no uno para todo. Decide la regla y cúmplela. Por ejemplo: controles 6, paneles 10, etiquetas 2. Recto del todo también es una decisión. Un elemento dentro de otro lleva radio menor: interior = exterior menos el relleno.
- **Agrupa con espacio antes que con cajas.** Primero distancia, luego una línea, luego un fondo y, por último, una tarjeta. Tarjeta dentro de tarjeta, nunca.
- **Ritmo desigual:** poco espacio dentro del grupo y mucho entre grupos. Si todo está a 24 px, nada está agrupado.
- **Una sola fuente de profundidad**: o bordes, o sombras, o capas de tono. Las sombras llevan desplazamiento, son suaves y están teñidas del fondo.
- **Iconos** de una sola librería, un grosor, un tamaño por contexto. Usa la del proyecto. Nunca emojis como iconos.

## Composición

Piensa la primera pantalla en bloques antes de escribir código y compara al menos dos disposiciones distintas. Preguntas útiles:

- ¿Qué se ve primero con los ojos entrecerrados? Debe ser lo más importante.
- ¿Hay algo grande y algo pequeño de verdad, o todo es mediano?
- ¿La estructura viene del contenido? Tres tarjetas iguales significan que las tres cosas importan lo mismo. Casi nunca es cierto.

En Operar lo distintivo está en **cómo se resuelve la tarea**, no en una cuadrícula rara. No reinventes la tabla, el formulario ni el menú.

## Imágenes

- Si hay imágenes reales del negocio, mandan.
- Si no, y hay herramienta para generarlas, pregunta antes de gastar créditos.
- Si no hay nada, resuelve con una pieza generada con código propia del oficio, o con tipografía y color. Mejor eso que una foto de banco genérica.
- No dibujes a mano figuras orgánicas en SVG (personas, animales, comida): salen torpes. Los objetos construidos, generados con código y con mucho detalle, sí: ver [riqueza.md](riqueza.md).
- Nada de capturas de producto falsas hechas con cajas.

## La firma

Un solo elemento que se recuerde y que **haga algo**, construido con el nivel de [riqueza.md](riqueza.md). Ejemplos de razonamiento, no para copiar:

- Caja de panadería: el tique se imprime en pantalla mientras se vende.
- Imprenta: cada pedido enseña sus tintas como marcas de registro que se alinean al avanzar.
- Tienda de telas: cada tela se elige sobre una caída que enseña su ancho real, no sobre un cuadradito.
- Agenda de barbería: el día es una regla continua, y los huecos libres se ven por su tamaño.

Si hay dos firmas, ninguna lo es.

## Tokens mínimos

```css
:root {
  /* color: superficie, texto, acento y estados, en claro y oscuro */
  --background; --surface; --surface-2; --border;
  --foreground; --muted-foreground;
  --primary; --primary-foreground; --ring;
  --success; --warning; --destructive; --info;
  /* letra */
  --font-sans; --font-display; --font-mono;
  /* forma */
  --radius-control; --radius-panel;
  /* movimiento: ver assets/base.css */
  --ease-out; --ease-in-out; --dur-1; --dur-2; --dur-3;
}
```

Si el proyecto ya tiene nombres (shadcn, Laravel Kit), usa los suyos y cambia los valores. Dos sistemas de tokens en paralelo son un defecto.
