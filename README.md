<div align="center">

<img src="docs/media/hero.jpg" alt="Página de una relojería inventada, con el movimiento del reloj abierto y sus engranajes a la vista" width="100%">

# Fachada

**Interfaces que parecen de tu negocio, no de una IA.**

[![Pruebas](https://github.com/D13G0ARJ/fachada/actions/workflows/tests.yml/badge.svg)](https://github.com/D13G0ARJ/fachada/actions/workflows/tests.yml)
![Node 22+](https://img.shields.io/badge/Node-22%2B-11151f)
![Licencia MIT](https://img.shields.io/badge/licencia-MIT-11151f)

**Español** · [English](README.en.md)

</div>

Fachada es una skill para [Claude Code](https://claude.com/claude-code) que diseña y construye frontend: webs, paneles, logins, puntos de venta y apps, en teléfono, tablet y escritorio.

Antes de dibujar nada estudia de qué va tu sistema: quién lo usa, dónde, con qué prisa y qué objetos hay en ese oficio. De ahí saca el color, la letra y una pieza visual que solo tendría sentido en ese negocio. Luego la comprueba en un navegador de verdad.

## Hecho con Fachada

Todos los negocios son inventados. Para verlos, descarga el repositorio y abre el `index.html` de cada carpeta de [examples](examples): no hay nada que instalar.

<table>
<tr>
<td colspan="2"><img src="docs/media/watch.webp" alt="El reloj se desmonta capa a capa al bajar por la página"><br><b><a href="examples/relojeria">Relojería</a>.</b> Al bajar por la página, el reloj se desmonta. Los dientes de cada rueda son los que tendría de verdad.</td>
</tr>
<tr>
<td colspan="2"><img src="docs/media/wind-farm.jpg" alt="Sala de control de un parque eólico marino, con los aerogeneradores y sus estelas sobre el mar"><br><b><a href="examples/parque-eolico">Parque eólico</a>.</b> El mapa es el parque: se ve qué turbina le quita viento a cuál.</td>
</tr>
<tr>
<td width="50%"><img src="docs/media/container-yard.jpg" alt="Patio de contenedores en tres dimensiones, con uno señalado en su pila"><br><b><a href="examples/patio-contenedores">Patio de contenedores</a>.</b> Busca un contenedor y enseña cuáles hay que mover para sacarlo.</td>
<td width="50%"><img src="docs/media/cold-room.jpg" alt="Acceso de un almacén frigorífico visto tras una cortina de láminas"><br><b><a href="examples/cuarto-frio">Almacén frigorífico</a>.</b> Entrar al sistema es cruzar la cortina de la cámara.</td>
</tr>
<tr>
<td><img src="docs/media/hardware-store.jpg" alt="Acceso de una ferretería con un tablero de tornillos ordenados por medida"><br><b>Ferretería.</b> El tablero de muestras, con cada tornillo a su medida. Hecha sobre Laravel y Vue; aquí, solo la foto.</td>
<td><img src="docs/media/phones.jpg" alt="Tres de los ejemplos en teléfono"><br><b>En teléfono.</b> La misma idea, compuesta de nuevo para la mano.</td>
</tr>
</table>

## Qué obtienes

| | |
| --- | --- |
| **Una dirección con motivo** | Descarta primero lo que saldría por inercia y te explica qué eligió y por qué. |
| **Una pieza que se recuerda** | Luz, materia y movimiento concentrados en un solo sitio. El resto, callado y preciso. |
| **Cinco opciones, si las pides** | Funcionando, para abrirlas y elegir. No bocetos. |
| **Rápida de verdad** | Primero se ve, luego se usa, después impresiona. Con límites de peso y tiempo que se miden. |
| **Código ordenado** | Componentes pequeños, respetando la estructura y los componentes que ya tengas. |
| **Un jurado que no la diseñó** | Otro agente juzga solo las capturas, sin saber qué se pretendía. |
| **Memoria de tu gusto** | Apunta lo que apruebas y lo que rechazas, y no repite el aspecto de tus proyectos anteriores. |

## Instalación

Desde Claude Code:

```
/plugin marketplace add D13G0ARJ/fachada
/plugin install fachada@fachada
```

Para que pueda ver lo que construye hacen falta [Node 22](https://nodejs.org) o superior y Chrome o Edge. La primera vez, Claude instala lo demás.

<details>
<summary>Instalar sin plugin</summary>

```bash
git clone https://github.com/D13G0ARJ/fachada && cd fachada
node scripts/sync.mjs
npm install --prefix ~/.claude/skills/fachada/scripts
```

Copia la skill a `~/.claude/skills/fachada`. Repite el segundo paso para actualizarla.

</details>

## Úsala

Pide lo que necesites con tus palabras:

> Hazme el login de este sistema, con animaciones.

> Mejora este panel. Se ve muy hecho por IA.

> Dame 5 opciones para la pantalla de inicio.

> Que tenga el nivel de esta página: https://…

> Este formulario no se usa bien en el teléfono.

Para un arreglo pequeño va directa al código. La ceremonia se guarda para cuando se decide el aspecto.

## Cómo funciona

```mermaid
flowchart LR
  A[Estudia el<br>oficio] --> B[Decide la<br>dirección]
  B --> C[Construye<br>y anima]
  C --> D[Comprueba en<br>el navegador]
  D --> E[Jurado<br>independiente]
  E -->|corrige| C
```

Las comprobaciones también se pueden usar sueltas, sobre cualquier web:

```bash
cd skills/fachada/scripts && npm install

node revisar.mjs https://example.com              # seis tamaños: desbordes, contraste, zonas táctiles
node revisar.mjs https://example.com --lento      # un teléfono modesto con red floja
node revisar.mjs https://example.com --tabulador  # solo con el teclado
node revisar.mjs https://example.com --estres     # nombres larguísimos y cifras enormes
node revisar.mjs https://example.com --pelicula   # una animación, fotograma a fotograma
node detectar.mjs ../../../src                    # señales de interfaz genérica en el código
```

## Qué hay en el repositorio

```
skills/fachada/
  SKILL.md        el proceso, paso a paso
  references/     guías que Claude abre solo cuando las necesita
  assets/         motor de efectos sin dependencias, GSAP para Vue y estilos base
  scripts/        capturas, medidas y análisis
examples/         los ejemplos de arriba, con su código
tests/            pruebas de la skill, el motor y los comprobadores
```

## Lo que no hace

- **No sustituye a probar en un teléfono de verdad.** Mide en un navegador de escritorio que imita tamaños; los gestos y la fluidez hay que sentirlos.
- **Comprueba en Chrome y Edge.** Safari y Firefox, a mano.
- **No inventa pruebas.** Los clientes, premios y testimonios que falten quedan señalados como pendientes.

## Contribuir

Los reportes y las mejoras son bienvenidos. Antes de enviar un cambio:

```bash
npm install --prefix skills/fachada/scripts
npm test
```

Las ideas y fuentes que hay detrás están en [CREDITOS.md](skills/fachada/CREDITOS.md).

## Licencia

[MIT](LICENSE). Lo que construyas con ella es tuyo.
