# Patio de Terminal Marisma

Ejemplo de la skill Fachada. Terminal, líneas, códigos, matrículas y personas son inventados. Se abre con doble clic en `index.html`.

**Nicho.** Patio de contenedores con grúas pórtico. El encargado trabaja de pie, con tablet y al sol; el gruista, con el teléfono. Lo caro es remover: para sacar un contenedor de abajo hay que apartar los de encima, y la grúa no cambia de bahía con carga colgada, así que todo se resuelve en la misma bahía. Mientras, el camión espera y su turno corre.

**Dirección.** Maqueta de arquitectura a media mañana: hormigón pintado, chapa gastada, marisma en láminas de cartón. Papel claro y tinta casi negra para leer al sol. Descartado: panel azul con cuatro cifras y mapa de cuadraditos.

**Firma.** El patio es el control. Buscar levanta la columna numerada y deja lo demás en escayola; la grúa ejecuta el plan. El plano y el corte de la bahía hacen lo mismo sin 3D.

**Color.** El amarillo de grúa marca lo que se pide y la acción principal. El rojo, solo tiempo o temperatura fuera de límite.

**Letra.** Sofia Sans Semi Condensed en todo, también en la chapa. El dígito de control va recuadrado, como en la puerta de un contenedor.

**Movimiento.** Solo explica: levantar, apartar, cargar. En reposo la escena afina la luz y deja de pintar. Con movimiento reducido, cada paso enseña su resultado.

**Evitar.** Colores primarios, tarjetas sueltas, rótulos en gris fino, más de una acción amarilla por vista.

## Código

`src/domain` reglas del patio, sin pantalla. `src/state` estado, rutas y reloj. `src/ui` vistas en HTML. `src/scene` el 3D, que se puede quitar entero. `src/styles` tokens y estilos. Para compilar: `npm install && npm run build`.
