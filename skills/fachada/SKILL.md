---
name: fachada
description: Diseño y construcción profesional de cualquier frontend (web, móvil, tablet, escritorio) sin aspecto de hecho por IA. Analiza a fondo el sistema y su nicho y de ahí deduce la interfaz; la construye con una pieza visual rica (partículas, luz, física, GSAP) y animación con criterio, la comprueba con capturas en todos los tamaños y la somete a un jurado independiente. Aprende de referencias y del gusto del usuario. Si se piden, da varias opciones funcionando para elegir. Úsala siempre que se cree, rediseñe o mejore algo visual - un sistema nuevo, login, panel, dashboard, tabla, formulario, punto de venta, landing, app, menú, portal - aunque solo digan "hazme un sistema de X", "que se vea pro", "mejora la UI", "mejora el login", "dame 5 opciones", "se ve muy simple", "se ve muy IA", "que quede como esta página", "ponle animaciones" o "usa GSAP". Also use for any frontend, UI, UX, redesign, responsive, motion or GSAP request in English. No es para backend sin interfaz ni para videos.
argument-hint: "[qué construir o mejorar] · ej: login con GSAP para un gimnasio · dame 5 opciones de login · rediseña este panel"
---

# Fachada

Una interfaz se ve "hecha por IA" cuando nadie decidió nada: la misma tarjeta redondeada, el mismo morado, el mismo panel de cuatro números, sirva para una clínica o para una ferretería. El arreglo tiene dos mitades: **entender el nicho y tomar decisiones que solo tengan sentido para él**, y **construir una pieza con tanto detalle que merezca mirarse**. Sin la primera sale una plantilla con efectos; sin la segunda, una buena idea que se ve pobre.

Mientras esta skill esté activa, es la única autoridad de diseño: no cargues a la vez impeccable, design-taste-frontend, frontend-design ni ui-ux-pro-max. Sus reglas se contradicen entre sí y mezclarlas da resultados tibios. Lo útil de ellas ya está aquí. Si el usuario pide una por su nombre, usa esa.

## Orden de autoridad

1. Lo que pide el usuario en este mensaje.
2. Las reglas del proyecto (`CLAUDE.md`, `DESIGN.md`) y sus componentes existentes.
3. Esta skill.

Si el usuario pide morado, Inter o vidrio esmerilado, se hace, y se hace bien. Las advertencias de esta skill son contra lo que sale **por inercia**, no contra lo que alguien eligió.

## Qué tipo de encargo es

| Encargo | Qué hacer |
|---|---|
| **Sistema o pantalla sin identidad previa** | Todo el proceso, pasos 1 a 6 |
| **Pantalla nueva en un sistema con identidad** | Lee `DESIGN.md`, los tokens y dos pantallas reales. Hereda. Salta el paso 3 |
| **Opciones** ("dame 5", "¿cuál pondrías?") | Pasos 1 y 2, y luego [opciones.md](references/opciones.md). Termina esperando a que elija |
| **Rediseño** ("mejora el login", "mejora la UI", "se ve muy IA", "se ve simple") | Captura lo actual con `revisar.mjs`, anota qué funciona, y haz pasos 1 a 6. Conserva rutas, textos legales, nombres de campos y funciones |
| **Retoque** ("este botón no se ve", "arregla el móvil") | Ve directo al código. Pasos 4 a 6, solo en lo pedido |
| **Solo animación** | Lee [movimiento.md](references/movimiento.md) y, si toca, [gsap.md](references/gsap.md). Pasos 5 y 6 |
| **Solo opinión** | Captura, mira y responde con una lista ordenada por gravedad. No toques código |

"Mejora esta pantalla" es un rediseño, no un retoque: empieza por el nicho aunque solo vayas a tocar un archivo. Un arreglo puntual, en cambio, no necesita ceremonia. No escribas un plan de diseño para cambiar un color.

## 1. Leer el sistema

**Lee [nicho.md](references/nicho.md) y hazlo entero** cuando se vaya a decidir aspecto. Es lo que más cambia el resultado: radiografía del proyecto (`scripts/radiografia.mjs`), expediente del oficio con pruebas, investigación fuera y, sobre todo, la lista de hallazgos traducidos a decisiones de pantalla. El modelo de datos cuenta de qué va el sistema mejor que su nombre.

No sigas sin poder responder con hechos concretos:

- **Quién** lo usa y con cuánta destreza. "Usuarios" no es respuesta; "la cajera, de pie, con fila esperando" sí.
- **Dónde** y con qué luz: mostrador al sol, consultorio, almacén con guantes, sofá de noche.
- **En qué aparato** de verdad, y cuál es el segundo.
- **Cuántas veces** al día repite la tarea principal. Esto decide la densidad y cuánta animación aguanta.
- **Qué pasa si se equivoca**: nada, pierde dinero, daña a alguien.
- **La acción** que justifica que el sistema exista. Una sola.

Después busca en [sistemas.md](references/sistemas.md) **solo la ficha** de tu tipo de sistema (el índice está arriba); no hace falta leerlo entero. Las fichas dicen qué **importa** en ese oficio, no qué aspecto darle.

Pregunta solo si la respuesta cambia el diseño y no puedes deducirla; máximo dos preguntas, juntas. Si puedes deducirlo, decláralo y sigue.

Lee también `~/.claude/fachada/gustos.md` si existe: lo que el usuario ya aprobó o rechazó. Si pasa webs o capturas de ejemplo, o el encargo decide una identidad nueva, sigue [referencias.md](references/referencias.md): mirar de cerca dos o tres trabajos excelentes sube el nivel más que cualquier regla.

## 2. Clasificar cada pantalla

El modo se elige por pantalla, no por producto. El mismo sistema puede tener los cuatro.

| Modo | El usuario viene a | Manda | Ejemplos |
|---|---|---|---|
| **Operar** | terminar una tarea | claridad, velocidad, costumbre | panel, tabla, caja, ajustes |
| **Convencer** | decidir | una idea, una prueba, una acción | landing, precios, menú público |
| **Leer** | entender | tipografía, orientación | ayuda, informe, artículo |
| **Vivir** | disfrutar la obra | el contenido por delante | portafolio, catálogo de cine, galería |

El **login** es un caso propio: es Operar en lo funcional (se entra rápido, todos los días) y el único momento de marca en lo visual. Lee [login.md](references/login.md).

Fija cuatro diales de 1 a 10 y di por qué. El cuarto es la **riqueza** de la pieza protagonista; sus valores están en [riqueza.md](references/riqueza.md). Los otros tres:

| | Variedad (1 simétrico, 10 atrevido) | Movimiento (1 quieto, 10 cine) | Densidad (1 galería, 10 cabina) |
|---|---|---|---|
| Operar, uso intensivo | 2-4 | 1-3 | 7-9 |
| Operar, uso ocasional | 3-5 | 2-4 | 4-6 |
| Login | 5-8 | 4-8 | 2-3 |
| Convencer | 6-9 | 5-8 | 2-5 |
| Leer | 3-5 | 1-3 | 3-5 |
| Vivir | 6-9 | 5-9 | 1-4 |

## 3. Decidir la dirección

Lee [direccion.md](references/direccion.md): explica cómo sacar color, letra, forma y composición del propio oficio.

En resumen:

1. Escribe **la versión previsible**: lo que saldría para este encargo sin pensar. Es la que no vas a hacer.
2. Lee `~/.claude/fachada/historial.md` si existe. Son las direcciones de los sistemas anteriores del usuario. La nueva no puede repetir la combinación de tono, letra y forma de ninguno de los últimos cinco. Sin esto, cada proyecto por separado parece original y todos juntos parecen el mismo.
3. Piensa tres direcciones que salgan de **hallazgos distintos del expediente** (objetos, documentos, señalización, materiales, ciclo) y elige una por lo bien que sirve a la tarea.
4. Fíjala en tokens: color, letra, espaciado, radios, sombras, movimiento.
5. Define **la firma**: un solo elemento memorable, propio de este sistema. Todo lo demás, callado y preciso. Callado es el marco, no la firma: en ella se gasta el esfuerzo que se ahorra en lo demás.
6. **La prueba del cambio de nombre:** si al cambiar el logo la interfaz sirve igual para otro negocio, la dirección no está decidida. Vuelve al punto 3.

Muéstrale al usuario la dirección en pocas líneas y sigue construyendo sin esperar permiso (si pidió opciones, manda [opciones.md](references/opciones.md)):

> **Nicho:** panadería de barrio que cobra en dos monedas; la tasa cambia cada día y equivocarla sale de su bolsillo.
> **Lectura:** caja; la usa la dependienta de pie, en tablet, unas 200 ventas al día.
> **Previsible (descartado):** crema, serif y tarjetas redondeadas.
> **Dirección:** vitrina de mostrador. Fondo claro frío, un amarillo de rótulo para cobrar, letra ancha legible a un metro, productos como etiquetas de precio.
> **Firma:** el tique se imprime en pantalla a medida que se añaden productos.
> **Diales:** variedad 4 · movimiento 2 · densidad 7 · riqueza 3, toda en el tique

## 4. Construir

Lee antes de escribir código solo lo que toque. Para una página pública, de `componentes.md` bastan formulario, botones y estados; para un login, `login.md` cubre el formulario y sus estados, así que `componentes.md` sobra:

- [dispositivos.md](references/dispositivos.md): siempre que haya más de un tamaño, o sea, casi siempre.
- [riqueza.md](references/riqueza.md): siempre que haya login, portada, landing, panel de inicio o un momento que destacar. Cómo construir la pieza para que no se vea simple.
- [componentes.md](references/componentes.md): tablas, formularios, modales, paneles, navegación, estados, textos.
- [codigo.md](references/codigo.md): siempre que el resultado entre en un proyecto. Dónde va cada cosa y qué se comprueba.
- [rendimiento.md](references/rendimiento.md): siempre que haya pieza rica, imágenes, librerías o listas grandes. Límites de carga y en qué orden aparece todo.
- [acabado.md](references/acabado.md): la última pasada, con la pantalla ya construida, y lo que el navegador hace solo (transiciones entre páginas, desplazamiento). En retoques, solo si se pide pulir.
- [senales-ia.md](references/senales-ia.md): lo que delata a una interfaz genérica y qué poner en su lugar.

Principios:

- **Primero se ve, luego se usa, después impresiona.** La escena se carga aparte, sobre una imagen fija de sí misma, y el formulario o los datos no la esperan nunca. Lo que no cumple los límites de carga no está terminado, por bonito que sea.
- **La pieza visual vive aislada** en su propio componente, y se puede quitar sin romper la pantalla.
- **Respeta el stack del proyecto.** Usa sus componentes, su librería de iconos y sus tokens. Antes de crear un componente, busca si ya existe.
- **Una sola pantalla dentro de un armazón compartido** (AdminLTE, Filament, un layout propio): el menú y la barra son de todas. Rediseña el contenido y, del armazón, toca solo color y letra si el salto se nota al navegar; dilo y explica cómo deshacerlo.
- **Los tokens primero.** Ningún color ni tamaño suelto dentro de un componente. Si el proyecto viene de una plantilla (shadcn, Laravel Kit), cambiar sus tokens es el primer paso: dejarlos de fábrica es la señal más común. Si el encargo es una sola pantalla, redefine esos mismos tokens en su contenedor: hereda todo dentro y no cambia nada fuera.
- **Contenido real del oficio.** Productos, nombres y cantidades creíbles para ese negocio, siempre inventados. Nunca datos personales del usuario ni "Lorem ipsum". En una página pública hay dos clases de dato: lo que hace falta para ver el diseño (carta, precios, horario) se inventa y se marca como ejemplo en la propia página; lo que pretende convencer (cifras, clientes, premios, testimonios) o puede hacer daño si alguien lo cree (dirección, teléfono, licencia) no se inventa, se deja pendiente. Avisa de ambos al terminar.
- **Todos los estados.** Normal, encima, foco, pulsado, desactivado, cargando, vacío, error, sin conexión. Una pantalla que solo funciona con datos perfectos está a medias.
- **Una función que no existe no se dibuja.** Nada de botones que no hacen nada.
- **URLs en inglés** aunque la interfaz esté en español.

Plantillas listas en `assets/`: [base.css](assets/base.css) (suelo táctil, foco, movimiento reducido, curvas), [useGsap.ts](assets/useGsap.ts) (GSAP seguro en Vue), [rich.js](assets/rich.js) con [rich.d.ts](assets/rich.d.ts) (partículas, sombreadores, muelles, inclinación y escena con desplazamiento, sin dependencias). Cópialas y adáptalas; no las enlaces desde la carpeta de la skill. De `rich.js`, deja solo lo que uses.

## 5. Animar

Lee [movimiento.md](references/movimiento.md). Para GSAP, además [gsap.md](references/gsap.md).

La regla que más importa: **cuanto más se repite una acción, menos se anima**. Lo que se hace cien veces al día no se anima. Lo que se ve una vez (entrar, terminar, estrenar) puede ser espectacular.

Si el usuario pide animaciones o GSAP, que se noten: una secuencia pensada, con principio y fin, que cuente algo del sistema. Que todo aparezca subiendo y desvaneciéndose no es una animación, es el valor por defecto.

## 6. Comprobar

No digas que está listo sin haberlo visto. Las dos herramientas necesitan Node y usan el Chrome o Edge ya instalado, sin abrir ventanas.

```bash
# Señales de IA y errores típicos en el código
node ~/.claude/skills/fachada/scripts/detectar.mjs <carpeta o archivos>

# Capturas y medidas en teléfono, tablet y escritorio
node ~/.claude/skills/fachada/scripts/revisar.mjs <url o archivo.html> --salida <carpeta temporal>

# Ver una animación fotograma a fotograma
node ~/.claude/skills/fachada/scripts/revisar.mjs <url> --pelicula --salida <carpeta temporal>

# Página larga, con elementos fijos o animación al desplazarse
node ~/.claude/skills/fachada/scripts/revisar.mjs <url> --tramos --tamanos laptop,telefono --salida <carpeta temporal>

# Un estado: rellena, pulsa y captura (o graba, añadiendo --pelicula)
node ~/.claude/skills/fachada/scripts/revisar.mjs <url> --nombre error --salida <carpeta temporal> \
  --accion "escribir('[type=email]','a@example.com'); escribir('[type=password]','mala'); pulsar('[type=submit]')"

# Resistencia, antes de dar por buena una pantalla: datos larguísimos, solo teclado, equipo modesto
node ~/.claude/skills/fachada/scripts/revisar.mjs <url> --estres --tamanos telefono,laptop --salida <carpeta temporal>
node ~/.claude/skills/fachada/scripts/revisar.mjs <url> --tabulador --salida <carpeta temporal>
node ~/.claude/skills/fachada/scripts/revisar.mjs <url> --lento --salida <carpeta temporal>
```

Si hay escena WebGL, añade `--gpu` a las capturas que vas a juzgar o a enseñar: sin la tarjeta gráfica salen borrosas y el jurado critica un defecto que no existe.

Si la skill está instalada en otra carpeta (como plugin, por ejemplo), cambia `~/.claude/skills/fachada` por la carpeta de este archivo. La primera vez, si falta la dependencia: `npm install --prefix ~/.claude/skills/fachada/scripts`.

Si el servidor de desarrollo no está encendido, enciéndelo y apágalo al acabar. Para pantallas con sesión, mira `--entrar` y `--sesion` en `revisar.mjs --ayuda`.

**Abre las capturas y míralas.** Los scripts miden; no juzgan, y "sin problemas medibles" no significa que esté bien. Captura también los estados que importan: error, vacío, abierto, sin conexión. Al mirar, pregúntate:

1. ¿Se entiende en tres segundos qué es y qué hacer?
2. ¿Pasa la prueba del cambio de nombre?
3. ¿El teléfono está pensado o solo encogido?
4. ¿Se ve simple? Pasa la lista "Por qué se ve simple" de [riqueza.md](references/riqueza.md) sobre la captura.
5. ¿Qué quitaría del marco? Quítalo.

Arregla todo junto y vuelve a comprobar.

**El jurado.** En identidad nueva, login, landing, panel principal o rediseño, pasa después las capturas a un agente que no haya visto el proceso: [jurado.md](references/jurado.md). Quien diseña ve lo que quiso hacer; el jurado ve lo que hay. Dos rondas como mucho: pulir sin fin gasta tiempo y empeora.

## Al terminar

- **Sistema o identidad nueva:** escribe `DESIGN.md` en la raíz del proyecto (nicho en cinco líneas, dirección, tokens, firma, reglas de movimiento, qué evitar), corto, para que la próxima pantalla salga igual. Añade una línea a `~/.claude/fachada/historial.md`, creando el archivo si falta (si no se puede escribir ahí, dale la línea al usuario): `fecha | tipo de sistema | tono | letras | forma | firma`. Sin nombres de clientes.
- **Gusto:** si el usuario eligió, rechazó o corrigió el aspecto, apúntalo en `~/.claude/fachada/gustos.md` (cómo, en [referencias.md](references/referencias.md)).
- **Al usuario:** qué dirección tomaste y por qué, qué comprobaste y qué no. Lo que solo se puede sentir en un aparato real (gestos, teclado, fluidez en un teléfono viejo) dilo como pendiente; no lo des por probado.
