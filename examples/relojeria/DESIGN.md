# Calibre Nieva

Taller, datos y precios inventados. Se abre con doble clic en `index.html`.

- **Nicho:** relojería de autor, unas 40 piezas al año. Quien llega es coleccionista: mira los acabados con lupa y espera más de un año. El error caro es un dato técnico falso; por eso los dientes, las relaciones y los rubíes que se cuentan son los que se ven.
- **Dirección:** banco de relojero de noche. Fondo de acero pavonado, alpaca para la acción, rubí solo en la pieza (el error es un rosa claro). Ysabeau para titulares, por su esqueleto de letra grabada; Hanken Grotesk para leer.
- **Firma:** el movimiento se desmonta en el orden real. La regla de alpaca de los plazos repite su materia.
- **Movimiento:** solo se mueve la pieza. Los textos no se animan. Con movimiento reducido no late y cambia de capa sin recorrido.
- **Evitar:** dorados en la interfaz, letras gigantes, tarjetas, una segunda pieza 3D.

## Dónde está cada cosa

| | |
|---|---|
| `src/movement/calibre.js` | medidas, dientes y posiciones: lo demás se deduce de aquí |
| `src/movement/geometry`, `parts` | generadores de contornos y piezas |
| `src/movement/finishes.js`, `studio.js` | acabados y luz |
| `src/movement/kinematics.js`, `choreography.js` | engrane y desmontaje |
| `src/page`, `src/styles` | página, textos de los rótulos, estilos |

Para recompilar: `npm install` y `npm run build`.
