# Fichas por tipo de sistema

Esto es un punto de partida, no el análisis: el análisis se hace en [nicho.md](nicho.md) y manda sobre la ficha. Cada ficha dice qué importa en ese oficio, qué estructura suele servir, de dónde sacar material visual y cuál es la trampa. **No dicen colores ni letras a propósito**: una tabla de "clínica = celeste" es justo lo que hace que todas las clínicas se vean iguales. El aspecto se decide en [direccion.md](direccion.md).

Si el sistema mezcla varios tipos, manda el de la tarea que más se repite. Si no está en la lista, busca el oficio más parecido por **ritmo de uso y consecuencia del error**, no por sector.

## Contenido

- [Venta y mostrador](#venta-y-mostrador): punto de venta, restaurante, panadería, cocina
- [Gestión interna](#gestión-interna): ERP, inventario, CRM, facturación, recursos humanos
- [Salud](#salud): clínica, consultorio, farmacia, veterinaria
- [Dinero y ley](#dinero-y-ley): finanzas, banca, bufete, seguros
- [Citas y membresías](#citas-y-membresías): gimnasio, barbería, reservas
- [Educación](#educación): escuela, universidad, cursos, horarios
- [Gobierno e instituciones](#gobierno-e-instituciones)
- [Logística y campo](#logística-y-campo): reparto, flota, inspección
- [Mensajería e IA](#mensajería-e-ia): chat, bots, agentes, centro de atención
- [Datos y monitoreo](#datos-y-monitoreo): analítica, IoT, estado de servicios
- [Herramientas](#herramientas): utilidades de escritorio, editores, para programadores
- [Ocio y contenido](#ocio-y-contenido): TV, música, juegos
- [Venta al público](#venta-al-público): tienda, landing, inmobiliaria, turismo, portafolio

---

## Venta y mostrador

**Punto de venta / caja.** De pie, con prisa y alguien mirando. Cobrar está siempre visible y no se mueve de sitio.
- Estructura: productos a la izquierda, cuenta a la derecha en tablet y PC. En teléfono, la cuenta es una barra inferior con el total que se abre.
- Importa: botones de 56 px o más, total enorme, teclado numérico propio, lector de código de barras (el foco vuelve solo a la búsqueda), deshacer en vez de confirmar, seguir vendiendo sin internet.
- Material: etiquetas de precio, tiques, rótulos de mercado, vitrinas, pizarras de fábrica.
- Trampa: fotos grandes y animaciones que frenan la venta número 80.

**Pantalla de cocina.** Se lee a dos metros, con vapor y manos ocupadas.
- Comandas por antigüedad, con el tiempo como dato principal. Cambio de color por retraso **y** por forma o texto. Un toque para avanzar.

**Restaurante de cara al público.** El visitante quiere saber qué se come, cuánto cuesta, dónde y si está abierto.
- La carta es HTML, nunca un PDF. Horario, mapa y teléfono sin buscar. Teléfono primero.
- "Abierto ahora" se calcula con la hora del local, no la del visitante. Cocina y local pueden cerrar a horas distintas.
- Alérgenos y platos por peso, claros antes de pedir.
- Reserva: personas, día y hora. Solo turnos que existen, días cerrados desactivados, y qué pasa si se llega tarde. Al confirmar, repite los datos y ofrece guardarla en el calendario.
- Trampa: vídeo de portada pesado y el "Reservar" repetido seis veces. Uno siempre a mano (en teléfono, en la barra inferior) basta.

## Gestión interna

**ERP / inventario / administración.** La misma persona, ocho horas al día. Le importa encontrar, cambiar y seguir.
- Estructura: navegación agrupada por trabajo real ("Comprar", "Vender"), no por tabla de la base de datos. Arriba si hay cinco secciones o menos; lateral a partir de ahí. Lista con filtros a la vista, detalle en panel lateral o página propia.
- Importa: densidad, teclado, números alineados a la derecha con cifras tabulares, filtros que se guardan en la URL, acciones en lote, historial de quién cambió qué.
- La portada muestra **lo que hay que resolver hoy** (existencias bajo mínimo, facturas vencidas), cada cosa con su acción. No cuatro tarjetas con números y una flecha verde.
- Material: fichas de almacén, estanterías numeradas, libros de cuentas, planos, etiquetas de caja.
- Trampa: hacerlo "bonito" con aire y tarjetas hasta que solo caben seis filas.

**CRM.** El centro es la persona y lo próximo que hay que hacer con ella. Línea de tiempo por contacto; tablero de etapas solo si de verdad se arrastra.

**Facturación.** Que el documento se vea como saldrá impreso. Impuestos y totales calculados a la vista. Estado (borrador, emitida, pagada, vencida) inequívoco.

**Recursos humanos / nómina.** Datos sensibles: nunca a la vista por defecto, y claro quién puede verlos.

## Salud

**Clínica / historia médica.** Un error tiene consecuencias. Calma por orden, no por colores pastel.
- Importa: identidad del paciente fija arriba (nombre, edad, alergias), alergias imposibles de pasar por alto, unidades siempre escritas, fechas completas, confirmar lo irreversible, bloqueo por inactividad sin perder lo escrito.
- Material: señalización de hospital, etiquetas de muestra, fichas clínicas, instrumentos, material quirúrgico.
- Trampa: azul celeste, corazón con latido y foto de médico sonriendo.

**Portal del paciente.** Personas mayores, nerviosas, en su teléfono. Letra grande, lenguaje llano, próxima cita y resultados primero.

**Farmacia.** Es un punto de venta con caducidades, lotes y recetas. Nombres parecidos bien diferenciados.

**Veterinaria.** La ficha es del animal, el contacto es del dueño; la especie cambia los datos.

## Dinero y ley

**Finanzas / banca.** La confianza viene de la exactitud: decimales completos, moneda siempre visible, fecha y hora de la última actualización, y ver el resumen antes de confirmar un movimiento.
- Rojo y verde no bastan: añade signo.
- Trampa: gráficos con degradado que no responden a ninguna pregunta.

**Bufete / legal.** Plazos, expedientes y documentos. El vencimiento es el dato principal. Lectura larga cómoda, versiones y quién tocó qué.
- Trampa: mazo de juez, balanza y serif dorado sobre negro.

**Seguros.** Formularios largos: por pasos, guardado continuo y decir qué documentos hacen falta antes de empezar.

## Citas y membresías

**Gimnasio.** Dos mundos: recepción (rápido: entra, no entra, debe) y socio en su teléfono (rutina, clases, progreso).
- El control de acceso se lee a tres metros: estado gigante con texto, no solo color.
- Material: discos con sus pesos, marcado de suelo, cronómetros, dorsales, pizarras de rutina.
- Trampa: negro con verde neón y degradado sobre una foto de abdominales.

**Barbería / spa / reservas.** El calendario es el producto. Reservar en tres toques: servicio, persona, hora. Mostrar solo huecos libres, con la hora local y la duración.
- En recepción: vista por profesional en columnas, arrastrar para mover.

**Hotel.** Rejilla de habitaciones por noches; llegadas y salidas de hoy primero.

## Educación

**Gestión escolar.** Tres públicos con pantallas distintas: administración (denso), profesor (pasar lista en un minuto desde el teléfono), familia (qué pasa con mi hijo).

**Cursos en línea.** "Continuar donde lo dejaste" es la acción principal. Progreso real, no medallas porque sí.

**Horarios.** La rejilla semanal en teléfono se vuelve lista del día. Los choques se marcan al crearlos, no al guardar.

**Infantil.** Objetivos táctiles enormes, sin depender de leer, respuesta sonora y visual inmediata.

## Gobierno e instituciones

Cualquiera debe poder usarlo: contraste alto, lenguaje llano, teléfonos baratos y mala conexión. Una pregunta por pantalla en trámites. Decir plazo, coste y requisitos antes de empezar. Número de trámite fácil de copiar.
- Respeta la identidad oficial. Lo distintivo es que se entienda a la primera.
- Material: señalización pública, formularios bien hechos, sellos, mapas.

## Logística y campo

**Reparto / conductor.** Una mano, sol directo, moviéndose. Una parada a la vez, botón enorme abajo, navegar y llamar a un toque, funciona sin señal y lo dice.
- Fondo claro de alto contraste de día, oscuro de noche.

**Central / flota.** Mapa y lista sincronizados; lo que va mal sube solo.

**Inspección / recogida de datos.** Formularios con foto, ubicación y borrador automático. El avance de sincronización siempre visible.

## Mensajería e IA

**Chat / centro de atención.** Tres zonas en PC: conversaciones, hilo, contexto del cliente. En teléfono, una a la vez con vuelta clara.
- Importa: quién atiende (persona o bot), sin leer, tiempo de espera, respuestas rápidas por teclado, estado de entrega.
- El hilo no salta cuando llega un mensaje y el usuario está leyendo arriba.

**Agentes de IA.** Mostrar qué hace, qué ha hecho y cómo pararlo. Las acciones con consecuencias se aprueban con el detalle exacto delante.
- Trampa: morado, destellos, esferas brillantes y texto con degradado. La IA es la herramienta, no el tema.

**Constructor de flujos.** Lienzo con zoom, conexiones legibles, errores señalados en el nodo.

## Datos y monitoreo

**Analítica.** Cada gráfico contesta una pregunta escrita en su título ("Las ventas del sábado duplican a las del lunes"). Comparación y periodo siempre visibles. Elegir bien el tipo de gráfico importa más que su color.

**Monitoreo / IoT / estado.** Silencio cuando todo va bien; lo que falla ocupa sitio. Hora del último dato, y diferencia clara entre "cero" y "sin datos".
- Oscuro solo si de verdad es una sala con poca luz.

## Herramientas

**Utilidad de escritorio.** Se abre, hace una cosa y se cierra. Ventana compacta, atajos, recuerda tamaño y posición, respeta el tema del sistema.
- Trampa: meterle una barra lateral y un panel a algo que cabe en una vista.

**Editor / creación.** El lienzo manda y los controles se apartan. Deshacer ilimitado, guardado automático, atajos visibles en los menús.

**Para programadores.** Buscar con teclado, copiar con un clic, código legible. Monoespaciada solo para código y datos.
- Trampa: negro con verde terminal.

**Control remoto / domótica.** Se usa a oscuras y sin mirar: zonas grandes, posiciones fijas, vibración al pulsar, estado real del aparato y no el supuesto.

## Ocio y contenido

**TV / vídeo.** Se mira a tres metros con un mando. Foco inconfundible, cuatro direcciones siempre predecibles, márgenes seguros del 5 %. Las carátulas ponen el color; la interfaz se apaga.
- Trampa: copiar Netflix pieza por pieza.

**Música / pódcast.** Reproductor siempre a mano y que nunca se corta al navegar.

**Juegos.** El menú pertenece al mundo del juego. Aquí sí: letra con carácter, sonido y exageración.

## Venta al público

**Tienda.** Foto, precio, talla, existencias y envío antes de pulsar comprar. Filtros usables con el pulgar. Pagar sin crear cuenta.
- El producto pone el color.

**Landing de producto.** Una promesa concreta, el producto real a la vista, una prueba, una acción. Si hay capturas, que sean del producto de verdad.
- Trampa: titular centrado, dos botones, tres tarjetas con icono, logos grises, preguntas frecuentes.

**Inmobiliaria.** Mapa, precio, metros y fotos grandes. Comparar y guardar.

**Turismo / hotelería.** El lugar manda: fotografía propia, precio final claro y fechas flexibles.

**Portafolio.** El trabajo aparece en la primera pantalla. Menos proyectos, mejor contados.

**Evento / lanzamiento.** Qué, cuándo, dónde y cómo entro. Aquí cabe la mayor dosis de atrevimiento.
