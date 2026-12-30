# Dar opciones para elegir

Cuando el usuario pide opciones ("dame 5", "enséñame varias", "¿cuál pondrías?"). Si no dice cuántas, cinco. Se enseñan **funcionando**, no descritas: nadie elige bien una interfaz leyendo un párrafo.

Antes hay que tener el expediente de [nicho.md](nicho.md). Sin él salen cinco pieles de la misma pantalla.

## 1. Repartir el terreno

El fallo típico es que las cinco sean la misma con otro color. Se evita decidiendo **antes de diseñar** en qué se separan. Escribe la tabla y no empieces hasta que cada fila sea distinta:

| | De dónde sale la idea | Esqueleto | Superficie | Letra | Técnica de la pieza | Apuesta |
|---|---|---|---|---|---|---|
| 1 | | | | | | segura |
| 2 | | | | | | media |
| … | | | | | | atrevida |

- **De dónde sale:** cada una de un hallazgo distinto del expediente. Repártelas entre un objeto, un lugar, un papel o documento, un proceso o ciclo, y un dato.
- **Esqueleto:** dónde vive el formulario o lo principal. No repitas ninguno: dentro del objeto, a un lado, al pie, a pantalla completa, sobre la escena, sin escena y todo letra…
- **Superficie:** clara, oscura, un color pleno, partida, materia. Como mucho dos claras y una casi negra.
- **Letra:** cinco familias de cinco caracteres.
- **Técnica:** no repitas más de una vez. Al menos una se apoya solo en letra y composición.
- **Apuesta:** al menos una segura, que el cliente más prudente aprobaría, y una que dé un poco de miedo. **Todas tienen que ser defendibles:** no metas rellenos para que gane la tuya.

Descarta las que ya estén en `~/.claude/fachada/historial.md`. Si hay marca real, las cinco la respetan y se separan en lo demás.

## 2. Construir

```bash
node ~/.claude/skills/fachada/scripts/opciones.mjs preparar <proyecto>/.fachada/opciones/<pantalla> --letras "familia-uno,familia-dos"
```

(`anybody:standard` trae todos los ejes de una letra, para animar su ancho.)

Deja en `lib/` GSAP, `rich.js` (global `Rich`) y las letras, para que todo abra con doble clic. Escribe el formulario, sus textos y su lógica **una sola vez** en `src/` (`form.html`, `comun.css`, `comun.js`), y cada opción en `src/1.html`, `src/2.html`… con `<!--INCLUIR form.html-->` donde toque. `montar` las ensambla en `1.html`, `2.html`…

Cada opción incluye:

- La primera pantalla completa, en PC y teléfono.
- **La pieza protagonista terminada** al nivel de [riqueza.md](riqueza.md), con su entrada. Es lo que se está eligiendo; un boceto pobre engaña.
- Un estado que demuestre el gesto: en un login, el error y el éxito. Con cualquier dato que se escriba; di en las notas cómo provocarlos.
- Los campos reales del sistema, iguales en las cinco, para comparar diseño y no contenido. Los textos, ya limpios de eslóganes; di qué cambiaste.
- La entrada, siempre: la regla de verla una sola vez es para el sistema real, aquí estorba.

No incluye: las demás pantallas, conexión con el servidor ni todos los estados. Eso, solo para la elegida.

Hazlas de una en una, empezando por la más arriesgada: si dejas la difícil para el final, sale floja.

## 3. Montar y mirar

Escribe `opciones.json` (el formato sale con `opciones.mjs --ayuda`) y:

```bash
node ~/.claude/skills/fachada/scripts/opciones.mjs montar <carpeta>
```

Crea `index.html` para compararlas en PC, tablet y teléfono, y `hoja.png` con todas juntas. Con `estados` en el JSON captura además error, éxito o lo que definas, de todas a la vez, en `estados.png`. **Abre la hoja** y pregúntate:

1. Con los ojos entrecerrados, ¿se confunden dos? Rehaz la más débil desde otra fila de la tabla.
2. ¿Hay alguna que darías por mala si la eligieran? Mejórala o cámbiala.
3. ¿Alguna se ve simple? Pasa la lista de riqueza.
4. ¿Se lee todo el texto que cae sobre un lienzo, también en teléfono? El contraste ahí no se mide solo.

Después, el jurado ve la hoja una vez: [jurado.md](jurado.md), "Con opciones". Sobre las cinco, una pasada de `revisar.mjs`; `--pelicula` solo para el gesto que dudes, que es lo que más tarda.

## 4. Recomendar

Elige una y mójate. El criterio es **lo que más le conviene a quien va a usarla cada día**, no la más vistosa. Al usuario:

- Qué entendiste del sistema, en dos líneas.
- Cada opción en una línea: nombre, idea y para quién es mejor.
- Tu recomendada y por qué, con lo que pierde frente a la segunda.
- La ruta de `index.html`, y que puede mezclar ("la 2 con el color de la 4").

Y **para**: espera a que elija. No toques el código del proyecto antes.

## 5. Con la elegida

Apunta en `~/.claude/fachada/gustos.md` cuál eligió y por qué. Llévala al proyecto con sus componentes y su stack, completa: todos los estados, pantallas hermanas, pasos 4 a 6 de la skill. No pegues el HTML de muestra tal cual: se reescribe con el orden de [codigo.md](codigo.md) y la carga de [rendimiento.md](rendimiento.md). En `DESIGN.md` y en el historial va solo la elegida. Las descartadas se quedan en `.fachada/opciones`, por si cambia de idea.
