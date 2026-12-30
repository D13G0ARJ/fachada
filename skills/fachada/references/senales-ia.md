# Señales de interfaz genérica

Ninguna es un pecado por sí sola. Son lo que aparece cuando nadie decide, y juntas delatan. Si una está ahí por una razón del sistema, se queda; si está "porque queda bien", se cambia.

## Estructura

| Señal | En su lugar |
|---|---|
| Portada de panel con cuatro tarjetas: número grande, etiqueta, icono en cuadradito, "+12 % vs. mes pasado" | Lo que hay que resolver hoy, con su acción. Los números van juntos en una línea o tabla, y solo los que cambian una decisión |
| Tres tarjetas iguales: icono, título, dos líneas | Jerarquía real: una cosa grande y las otras menores, una lista, una comparación o una demostración |
| Todo metido en tarjetas redondeadas con sombra suave | Espacio y líneas. Tarjeta solo si el objeto se mueve, se pulsa entero o flota |
| Titular centrado, párrafo, dos botones, y debajo captura inclinada | Abrir con lo más característico del producto, funcionando |
| Etiqueta pequeña EN MAYÚSCULAS encima de cada título | Quitarla. El título basta |
| Numerar secciones 01, 02, 03 | Solo si el orden importa |
| Foto a la izquierda y texto a la derecha, luego al revés, y así seis veces | Como mucho dos seguidas |
| Login: tarjeta centrada sobre degradado, o mitad formulario y mitad degradado con una cita | Ver [login.md](login.md) |
| Modal para todo | Editar en el sitio, panel lateral o página |
| Caja de "Acciones rápidas" lejos de lo que cambian | Cada acción en la fila o el dato que toca |
| Varios botones rellenos compitiendo | Uno relleno por vista; el resto, discretos |

## Superficie

| Señal | En su lugar |
|---|---|
| Degradado morado a azul, manchas borrosas de color, resplandor | Un color comprometido, o ninguno |
| Texto con degradado | Peso, tamaño o un color sólido |
| Vidrio esmerilado como adorno | Superficie sólida. El desenfoque solo cuando algo pasa por debajo y debe intuirse |
| Borde izquierdo grueso de color en tarjetas y avisos | Fondo teñido completo, o icono y texto |
| El mismo radio grande en botones, campos, tarjetas e imágenes | Radios por función |
| Iconos dentro de cuadraditos de color pastel | Icono solo, alineado con el texto, o nada |
| Emojis o símbolos de texto como iconos | Librería de iconos |
| Puntos de color delante de todo, y uno verde parpadeando | Solo cuando comunican un estado real |
| Etiquetas de estado en pastilla de colores en todas las columnas | Texto normal para lo normal; color solo para lo que pide atención |
| **La plantilla de buen gusto:** tarjetas blancas, borde gris fino, un acento azul, icono en cuadradito y mucho aire | Es lo que queda al "limpiar" sin decidir nada. Le falta el oficio: vuelve al expediente |
| Idea correcta pero pobre: formas planas, sin luz, nada responde | [riqueza.md](riqueza.md) |
| Cuadrícula de líneas o puntos de fondo | Fondo liso, salvo que la cuadrícula mida algo |
| Letra monoespaciada para "parecer técnico" | Solo código, datos y medidas |
| Tokens de shadcn sin tocar | Sus componentes con tu color, letra y radios |

## Movimiento

| Señal | En su lugar |
|---|---|
| Todo entra subiendo y apareciendo, sección tras sección | Una secuencia con intención, y el resto quieto |
| Tarjetas que se elevan o crecen al pasar el ratón | Respuesta solo en lo que se pulsa: cambio de fondo o de borde |
| `transition: all` | Nombrar las propiedades |
| Rebotes y elásticos en una herramienta de trabajo | Desaceleración limpia |
| Contadores que suben de 0 a 1.284 | El número, ya |
| Mancha de colores que ondula de fondo | Una materia del oficio, o nada |
| Aviso de "¡Guardado con éxito!" cuando ya se ve el cambio | Nada. Avisar solo si el resultado no está a la vista o se puede deshacer |

## Textos

| Señal | En su lugar |
|---|---|
| "Potencia tu negocio", "Lleva tu gestión al siguiente nivel", "Todo en un solo lugar", "sin esfuerzo", "revolucionario" | Qué hace, con las palabras del oficio: "Cobra, imprime el tique y descuenta del inventario" |
| "¡Bienvenido de nuevo! 👋" | El nombre del sistema, o directamente lo pendiente |
| Una línea de ayuda bajo cada título que repite el título | Quitarla, salvo que evite un error real |
| "Enviar", "Aceptar", "Haz clic aquí" | El verbo real: "Guardar cita", "Cobrar 18,50" |
| "Ups, algo salió mal" | Qué pasó y qué hacer: "No se guardó: falta el teléfono" |
| "No hay datos" | "Todavía no hay citas para hoy. Crear cita" |
| Raya larga (—) y punto medio (·) separándolo todo | Punto, coma o una línea aparte |
| Flecha → al final de cada botón | Solo si lleva a otro sitio y ayuda |
| John Doe, Acme, Lorem ipsum, 99,9 % | Datos inventados y creíbles en ese negocio y ese país |
| Cifras de clientes, premios y testimonios inventados | Hueco marcado como pendiente y aviso al usuario |
| Títulos Con Todas Las Palabras En Mayúscula | En español, solo la primera |

Usa un solo tratamiento (tú o usted) en todo el sistema. Público general, tú; salud, banca, ley y gobierno, usted salvo que el usuario diga otra cosa.

## Lo que falta

A menudo la diferencia está en lo que nadie hizo:

- Color de selección de texto, cursor de escritura y barra de desplazamiento acordes al tema.
- Anillo de foco diseñado.
- Cifras tabulares en columnas.
- Título de pestaña e icono propios.
- Página 404 y pantalla sin conexión.
- Estado vacío, texto larguísimo, nombre de cuatro palabras, precio de siete cifras.
- Autorrelleno del navegador que no tiñe los campos de otro color.

`scripts/detectar.mjs` busca en el código las que se pueden encontrar solas. Si una es intencionada, escribe `fachada-ok: motivo` en un comentario de esa línea o de la anterior.
