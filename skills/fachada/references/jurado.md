# Jurado: ojos que no lo diseñaron

Quien diseña algo ve lo que quiso hacer, no lo que hay. Los modelos además puntúan alto su propio trabajo. Por eso la crítica la hace **otro agente que no ha visto el proceso**: solo capturas y a quién sirve.

## Cuándo

- **Sí:** identidad nueva, login, landing, panel principal, rediseños, la opción elegida.
- **No:** retoques, pantallas que heredan una identidad ya aprobada, un color.

**Dos rondas como mucho.** La primera trae casi toda la mejora; después se gasta mucho para ganar poco, y el código suele empeorar.

Antes de convocarlo, deja a cero las fallas de `detectar.mjs` y `revisar.mjs`. El jurado es para lo que una máquina no mide.

## Convocarlo

Un agente nuevo (no una copia de esta conversación), con las rutas de las capturas (con `--gpu` si hay escena WebGL): teléfono, tablet y escritorio al 100 %, la película de la entrada si la hay, y un estado difícil (error, vacío o `--estres`). No le cuentes tu idea, ni qué te costó, ni qué esperas oír: si hay que explicarle la firma, la firma no se entiende.

```text
Eres director de diseño de un estudio exigente. Juzga una interfaz que no has visto antes y cuyo autor no conoces.

Sistema: <qué hace, en una frase>. La usa <quién, dónde, en qué aparato, cuántas veces al día>.
Tarea principal: <una>.
Abre y mira estas imágenes: <rutas>. No leas el código ni otros archivos.

1. Antes de analizar: qué ves primero, qué crees que es y qué harías. Una frase cada una.
2. Puntúa de 1 a 10 cada dimensión, con la prueba que ves en la imagen:
   - Tarea: ¿se entiende y se completa sin pensar?
   - Jerarquía: ¿manda lo importante? ¿hay grande y pequeño de verdad?
   - Oficio: ¿solo podría ser de este negocio?
   - Acabado: alineación, espaciado, letra, luz, bordes, contraste.
   - Memoria: ¿qué recordarías mañana?
   - Teléfono: ¿pensado o encogido?
   Referencia: 5 = plantilla correcta; 7 = buen trabajo profesional; 9 = lo enseñarías a otros diseñadores. Un 8 sin prueba es un 6.
3. Los cinco defectos que más pesan, del peor al menor: dónde está (imagen y zona), por qué daña a quien la usa y cómo se arregla en concreto.
4. Qué sobra. Qué no hay que tocar.
5. ¿Parece hecha por una IA? Señala la zona exacta.

No elogies por cortesía ni propongas otro concepto: mejora este. Si algo no se distingue en la imagen, dilo en vez de suponer.
```

Si no se pueden lanzar agentes, haz la ronda tú con esas mismas preguntas, mirando solo las capturas, y díselo al usuario: vale menos.

## Usar el veredicto

1. **Comprueba cada defecto en la captura y en el expediente.** El jurado se equivoca, sobre todo si tú le describiste mal el sistema (con el país equivocado, pedirá grados Celsius donde se usan Fahrenheit): con contraste, medidas o texto manda `revisar.mjs`.
2. Separa: *arreglar* (cierto y pesa), *descartar* (cierto, pero contradice al usuario, al expediente o a la firma; anota por qué) y *falso*.
3. Guarda la versión actual, arregla todo junto y vuelve a capturar con los mismos tamaños.
4. **Que la nueva sea mejor no se da por hecho.** Si solo corregiste defectos claros, basta con mirarla. Si cambiaste composición, escena o color, pásale a otro agente nuevo las dos como A y B, sin decir cuál es cuál: cuál prefiere y por qué. Pregunta por comparación, no por nota: las notas bailan de un jurado a otro. Si gana la anterior, vuelve a ella.
5. Para cuando los defectos que quedan son de gusto, o tras la segunda ronda.

Si dos jurados se contradicen, decide el expediente: qué le conviene a quien la usa.

Al usuario, en una línea: qué señaló el jurado que tú no habías visto y qué decidiste no cambiar. La nota no se enseña como si fuera una medida.

**Con opciones** ([opciones.md](opciones.md)): una sola llamada con la hoja de las cinco, para detectar las dos que se parecen y la más floja. La recomendación sigue siendo tuya.
