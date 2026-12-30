# Componentes y pantallas de trabajo

Cómo deben comportarse. El aspecto sale de la dirección; el comportamiento, de aquí. Si el proyecto ya tiene el componente (en Laravel Kit: `DataTable`, `FormModal`, `useProtectedForm`), úsalo y dale estilo: no hagas otro.

## Reglas fijas de los sistemas del usuario

Se cumplen aunque no las pida:

- **Componentes reutilizables y pequeños.** Nada de copiar y pegar marcado entre pantallas.
- **Toda tabla paginada, con búsqueda, filtros y orden en el servidor.** Nunca listas infinitas.
- **Los formularios no pierden lo escrito.** Borrador local, reintento al volver la conexión y sin duplicar el envío. Contraseñas y datos sensibles no se guardan en el aparato.
  Si el proyecto no tiene esto resuelto, no lo inventes: está hecho y probado en [Laravel Kit](https://github.com/D13G0ARJ/laravel-kit) (`resources/js`; antes de descargarlo, mira si hay una copia en el equipo): `composables/useProtectedForm.ts`, `lib/drafts.ts`, `lib/offlineQueue.ts` y `lib/unsavedChanges.ts`. Cópialo o adáptalo.
- **Al cerrar un modal o cambiar de sección con cambios sin guardar, se pregunta**: guardar, descartar o seguir editando. Incluye clic fuera, `Esc`, botón atrás y recargar.
- **Datos de prueba siempre inventados**, con correos `@example.com`.

## Tabla

- Columnas en orden de decisión: qué es, cómo está, cuánto. Lo demás, en el detalle o en columnas opcionales.
- Texto a la izquierda; números a la derecha con `tabular-nums`; fechas en un solo formato. Encabezado alineado con su columna.
- La fila entera abre el detalle, y además hay un enlace real. Las acciones frecuentes a la vista, el resto en un menú.
- Encabezado fijo al desplazarse. La primera columna, también si hay desplazamiento horizontal.
- Filtros visibles con su valor, botón de limpiar y todo reflejado en la URL. "28 de 1.204 productos".
- Separación por una línea fina **o** por espacio, no rejilla completa ni bandas de color además.
- Al cambiar de página o filtro: conserva la altura y atenúa los datos anteriores en vez de vaciar la tabla.
- Vacío por falta de datos y vacío por el filtro son mensajes distintos.
- Selección múltiple: al marcar, aparece la barra de acciones con el número elegido.

## Formulario

- Una columna por defecto. Dos solo para pares naturales (ciudad y código postal).
- El ancho del campo sugiere lo que cabe: un código postal no mide lo mismo que una dirección.
- Etiqueta encima. Ayuda debajo si evita un error. Marca lo opcional, no lo obligatorio, si la mayoría es obligatorio.
- Valida al salir del campo y corrige en vivo mientras se arregla. Al enviar, el foco va al primer error.
- Pocas opciones a la vista (botones, radios); de seis en adelante, desplegable; muchas, buscador.
- Dinero, documentos y teléfonos con formato al escribir, admitiendo que se peguen de cualquier forma.
- Formularios largos: secciones con título, no un muro. Pasos solo si dependen uno del otro.
- Botón principal activo siempre; al pulsar, explica qué falta. Un botón gris sin motivo no enseña nada.
- Guardar dice qué guarda y confirma dónde ocurrió.

## Modal, panel y página

| Úsalo para | |
|---|---|
| **En el sitio** | cambiar un dato |
| **Panel lateral** | ver, crear o editar algo sin perder la lista. Con muchos campos, panel ancho y URL propia |
| **Modal** | decisión corta que bloquea, o formulario breve |
| **Página** | formularios largos en los que la lista de atrás no aporta |

Foco dentro al abrir, y de vuelta a quien lo abrió al cerrar. `Esc` cierra. El fondo no se desplaza. En teléfono, hoja inferior o pantalla completa.

**Confirmar:** solo lo que no se puede deshacer. Nombra la cosa y la consecuencia: "¿Eliminar la factura 0412? No se podrá recuperar." Botones: "Eliminar factura" y "Cancelar". Para lo reversible, hazlo y ofrece deshacer.

## Portada de un sistema

Contesta "¿qué tengo que hacer ahora?" antes que "¿cómo vamos?".

1. Lo pendiente o fuera de lo normal, con su acción.
2. El trabajo de hoy: citas, pedidos, entregas.
3. Las dos o tres cifras que esa persona decide, con comparación y periodo.
4. Accesos a lo que más usa.

Cambia según el papel de quien entra. Si todo está bien, dilo en una línea y no rellenes con gráficos.

## Navegación

- Agrupa por trabajo, con las palabras de quien lo usa. Más de siete entradas piden grupos.
- La sección actual se distingue por algo más que el color. `aria-current="page"`.
- Icono y texto. Solo icono, nada más si hay ayuda emergente y son universales.
- Solo se ve lo que ese usuario puede abrir.
- Buscador general en sistemas grandes.

## Botones

- Un principal por zona. Secundario con borde o fondo suave. Terciario como texto. Peligro, solo en el último paso.
- El texto no se parte en dos líneas. Ancho estable al cargar.
- Los seis estados, con foco visible. Al pulsar: `scale(0.97)` o cambio de fondo, 120 ms.

## Estados

**Cargando:** menos de 300 ms, nada. Hasta 2 s, esqueleto con la forma real del contenido. Más, progreso y qué se está haciendo. Al guardar, el indicador va en el botón.

**Vacío:** qué irá aquí y el botón para empezar. En sistemas nuevos, ofrece importar.

**Error:** qué pasó, qué se conservó y qué hacer. Nunca un código solo. El resto de la pantalla sigue funcionando.

**Sin conexión:** aviso discreto y fijo, qué sigue funcionando y cuánto hay por sincronizar.

**Sin permiso:** quién puede darlo.

## Avisos

Emergentes solo para confirmar algo que ya pasó y no se ve. No para errores de formulario ni para información que haga falta leer con calma. Con un `<dialog>` modal abierto, lo que queda fuera es inerte: un aviso con "Deshacer" tiene que pintarse dentro o esperar al cierre. Se pausan con el ratón encima, se pueden cerrar y no tapan el botón principal en teléfono.

## Gráficos

- El título es la conclusión o la pregunta. Unidades y periodo siempre.
- Barras para comparar, línea para el tiempo, número suelto si solo hay un dato. Tarta con tres porciones como mucho.
- Las barras empiezan en cero. Rótulo directo mejor que leyenda.
- Colores distinguibles sin ver el color: también por posición, trazo o texto.
- En teléfono, menos marcas en los ejes y toque para ver el valor.
- Si existe la skill `dataviz`, úsala para gráficos complejos con los tokens de este proyecto.

## Imprimir

Facturas, tiques, recetas e informes se imprimen. `@media print`: fuera navegación y botones, tinta negra, saltos de página donde toca, encabezado de tabla repetido. Tiques de 58 y 80 mm con su propio ancho.
