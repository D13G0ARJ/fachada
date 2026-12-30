# Código ordenado

Otra persona, o el usuario dentro de un año, tiene que encontrar cada cosa a la primera. **Manda el orden que ya tenga el proyecto**: sus carpetas, sus nombres, su formato. Lo de aquí es para lo que no esté decidido.

## Dónde vive cada cosa

```text
resources/js/                     (o src/)
  pages/auth/Login.vue            la pantalla: coloca piezas, sin lógica visual
  components/auth/LoginForm.vue   el formulario: campos, estados, envío
  components/auth/LoginScene.vue  la pieza rica: lienzo, imagen fija, montar y destruir
  components/auth/scene/coldRoom.ts    la escena en sí, sin saber nada de Vue
  composables/useGsap.ts          ayudas compartidas
  lib/rich.js  lib/rich.d.ts
resources/css/
  tokens.css                      color, letra, radios, movimiento
  app.css                         suelo común
```

En Blade con archivos sueltos, lo mismo: `partials/`, `public/css/` y `public/js/` por pantalla, no todo dentro de la vista.

## Reglas

- **La pieza visual, aislada.** Recibe datos y avisa con eventos (`state="error"`, `@done`). Se tiene que poder borrar y que la pantalla siga funcionando. El formulario no sabe que existe.
- **Un componente, un trabajo.** Hacia las 200 líneas, mira si son dos; a las 300, casi seguro.
- **Tres usos, un componente.** Con dos parecidos, espera. No crees `Button2`: añade una variante al que hay.
- **Valores con nombre.** Color, espacio, radio, duración y curva salen de tokens. Los números de una escena van juntos arriba, con unidad: `const STRIP_COUNT = 15`.
- **Nombres por lo que es**, no por cómo se ve: `ExpiryBoard`, no `BlueBox`. En el idioma que use el código; las rutas, en inglés.
- **Los textos** de la interfaz, juntos o en su archivo de idioma si el proyecto lo tiene.
- **Comentarios solo del porqué**: "Safari pierde el foco si se oculta antes". No narres lo que ya se lee.
- **Tipos en lo que cruza un componente**: propiedades, eventos y respuesta del servidor. Sin `any`.
- **Sin dependencias por comodidad.** Antes de instalar, mira si el navegador o el proyecto ya lo hace.
- **CSS plano:** sin `!important` ni cadenas largas de selectores. Cada bloque lleva al lado sus cortes de tamaño y su movimiento reducido.
- El código de muestra puede ir comprimido en un solo archivo. **El que entra al proyecto, no**: se reescribe con este orden.

## Antes de entregar

```bash
node ~/.claude/skills/fachada/scripts/detectar.mjs <archivos tocados>
```

Marca componentes largos, colores sueltos, registros olvidados, animaciones que recolocan la página, librerías enteras e imágenes sin medida. Después, lo que tenga el proyecto: formato, lint, tipos, pruebas y compilar. Y a mano:

- [ ] Ni archivos, estilos ni importaciones de la versión anterior que ya nadie use. Búscalos antes de borrar.
- [ ] El cambio toca solo lo pedido.
- [ ] Al salir de la pantalla no queda nada corriendo: animaciones, oyentes, temporizadores.
