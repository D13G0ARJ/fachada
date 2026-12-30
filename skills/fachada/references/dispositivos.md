# Teléfono, tablet, escritorio y TV

Adaptar no es encoger. Cada aparato se usa en otra postura y con otra mano. Decide primero **qué hace la persona en cada uno**: a veces el teléfono necesita tres pantallas del sistema y el PC las treinta. Lo que esté en el teléfono tiene que funcionar entero; no escondas una función importante, cámbiala de forma.

## Qué cambia en cada uno

| | Teléfono 360-430 | Tablet 768-1180 | Escritorio 1280+ | TV |
|---|---|---|---|---|
| Navegación | Barra inferior de 3 a 5 destinos; el resto en "Más" | Riel de iconos con texto, o lateral plegable | Lateral fija o superior | Fila o riel con foco |
| Listas | Filas de dos líneas con lo esencial | Lista y detalle a la vez | Tabla completa | Carruseles |
| Detalle | Página completa con volver | Panel derecho | Panel derecho o página | Pantalla completa |
| Acción principal | Abajo, al alcance del pulgar | Donde quede la mano, abajo o derecha | Arriba a la derecha o junto al dato | Primer elemento con foco |
| Filtros | Hoja inferior, con número de filtros activos | Barra visible | Barra visible | Evitar |
| Formularios | Una columna | Una o dos | Una o dos, ancho limitado | Evitar; vincular con el teléfono |
| Entrada | Dedo | Dedo, lápiz, teclado | Ratón y teclado, a veces dedo | Mando |

La **tablet se olvida casi siempre** y es el aparato de cajas, almacenes, consultorios y restaurantes. Pruébala en vertical y horizontal.

**Tablas en teléfono**, por orden de preferencia: fila de dos líneas (qué es y su dato clave; debajo, lo secundario); tabla con primera columna fija si comparar es la tarea; nunca una tabla encogida ni tarjetas con las doce columnas repetidas.

## Reglas de medida

- Diseña desde 360 px. Prueba también 320 y el texto ampliado al 200 %.
- Los cortes salen de donde se rompe el contenido, no de modelos de aparato. Para componentes reutilizables, `@container` en vez de `@media`.
- Zona táctil de 44 px como mínimo (48 en Android) y 8 px entre vecinas. El dibujo puede ser menor; la zona no.
- En escritorio con mucha densidad, filas de 32 a 40 px están bien con ratón. Con `@media (pointer: coarse)` suben a 44. En listas compactas haz táctil **la fila entera** en vez de separar cada enlace.
- Por encima de 1440, el contenido no se estira sin fin: más columnas o más contexto, no líneas de 200 caracteres.
- Los hijos de grid o flex que contienen texto o tablas necesitan `min-width: 0`; es la causa número uno del desborde horizontal.

## Que en el teléfono no parezca una página web

| Problema | Solución |
|---|---|
| Zoom al tocar un campo (iOS) | Campos a 16 px o más. Nunca `user-scalable=no` |
| Queda el efecto de ratón tras tocar | Todo `:hover` dentro de `@media (hover: hover) and (pointer: fine)` |
| Destello gris al tocar | `-webkit-tap-highlight-color: transparent`, siempre con un `:active` propio |
| Altura mal calculada | `100dvh` en apps, `100svh` en portadas. Nunca `100vh` |
| Contenido bajo la muesca | `viewport-fit=cover` y `env(safe-area-inset-*)` |
| El teclado tapa el botón | `interactive-widget=resizes-content` y acción pegada al final del formulario |
| Teclado equivocado | `inputmode="numeric"` o `"decimal"`, `type="tel"`, `type="email"`, `enterkeyhint` |
| Toque lento | `touch-action: manipulation` y respuesta en `:active` |
| La página de atrás se mueve con el panel abierto | `overscroll-behavior: contain` en el panel |
| El texto de los botones se selecciona | `user-select: none` solo en controles |
| La barra de estado no combina | `theme-color` para claro y oscuro |

`assets/base.css` ya trae el suelo común.

**Gestos:** siempre como atajo de algo que también tiene botón. Deslizar para borrar sin un botón visible no existe para la mitad de la gente.

**Hojas inferiores** en lugar de modales centrados y desplegables largos. Se cierran arrastrando, con el botón y con atrás.

**El botón atrás** (Android y navegador) cierra lo último abierto: hoja, panel, modal. No saca de la página con cambios sin guardar.

## Escritorio

- Teclado completo: orden de tabulación lógico, `Esc` cierra, `/` o `Ctrl K` busca si hay mucho que buscar, `Enter` guarda.
- Selección múltiple con `Shift` y `Ctrl` si hay acciones en lote.
- Enlaces de verdad (`<a>`), para poder abrir en otra pestaña.
- **Electron o Tauri:** barra de título propia solo si se hace bien (arrastrar, doble clic, botones del sistema), tamaño mínimo de ventana, recordar posición, menú contextual en campos de texto, sin parpadeo blanco al abrir (color de fondo de la ventana igual al tema).

## App nativa

Si el proyecto es Android o iOS nativo, Flutter, React Native o Expo, manda la plataforma: navegación, gestos, tamaños de texto del sistema y componentes de Material 3 o las guías de Apple. La dirección visual entra por color, letra, forma y firma, no por rehacer controles. En WebView o Capacitor se aplican además las reglas de arriba, y el botón atrás se conecta a mano.

GSAP no existe ahí: en React Native, Reanimated; en Compose y SwiftUI, sus propias animaciones.

## TV

- Se ve a tres metros: texto de 24 px o más sobre 1080p, márgenes del 5 %.
- El foco es el cursor: que cambie de tamaño **y** de contorno, y no se pierda jamás. Al volver, regresa donde estaba.
- Mueve la lista bajo un foco estable. Nada depende del ratón.
- Los aparatos son lentos: pocas sombras, cero desenfoques, animar solo `transform` y `opacity`.

## Accesibilidad mínima

- Contraste comprobado, foco visible, todo utilizable con teclado.
- `label` en cada campo; `aria-label` en botones que solo tienen icono.
- Color nunca como única señal.
- Errores unidos al campo con `aria-describedby`; cambios importantes en una región `aria-live`.
- Elementos nativos antes que `div` con papeles: `button`, `dialog`, `details`, `select`.

## Rendimiento

Un teléfono de gama baja es el caso normal. Límites y técnicas, en [rendimiento.md](rendimiento.md); lo mínimo: Imágenes con dimensiones y en AVIF o WebP, lo que está fuera de pantalla con `loading="lazy"`, la imagen principal con `fetchpriority="high"`. Fuentes: dos familias como mucho, variables, con `font-display: swap` (salvo el titular animado; ver [gsap.md](gsap.md)). Listas de más de unos cientos de filas: paginar en el servidor.
