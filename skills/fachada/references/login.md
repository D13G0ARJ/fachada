# Login y acceso

Es la puerta del sistema: la primera impresión para quien lo compra y un trámite de cinco segundos para quien lo usa a diario. Tiene que servir a los dos. **La escena puede ser espectacular; el formulario tiene que ser aburridamente bueno.**

## Lo que sale por inercia

- Tarjeta blanca centrada sobre un degradado.
- Mitad formulario, mitad degradado morado con una cita o una captura inclinada.
- "¡Bienvenido de nuevo!" y "Ingresa tus credenciales para continuar".
- Partículas unidas por líneas, manchas de color flotando.
- Botones de Google y GitHub en un sistema interno que no los tiene.

## Composición

Antes de componer, ten el expediente de [nicho.md](nicho.md): la escena sale de un hallazgo, no del nombre del sector. Constrúyela con [riqueza.md](riqueza.md); en un login, la riqueza va de 7 a 10.

La división en dos mitades no está prohibida: está prohibido que la otra mitad no diga nada. Alternativas, según el sistema:

| Idea | Cuándo |
|---|---|
| **El oficio como escena:** un gráfico propio ocupa la pantalla y el formulario vive dentro de su orden | Casi siempre es la mejor |
| **El formulario como objeto del oficio:** una ficha, una credencial, un tique, un panel de acceso | Cuando el objeto existe de verdad en ese trabajo |
| **Solo tipografía:** el nombre enorme y el formulario alineado a su retícula | Marcas con buen nombre, despachos, herramientas |
| **Color pleno:** un único color, formulario sin caja | Sistemas rápidos, equipos pequeños |
| **Fotografía real a sangre**, con el formulario en zona tranquila | Solo si hay fotos propias |
| **Acceso rápido:** elegir usuario y poner PIN | Cajas, cocinas, almacenes con aparato compartido |

En teléfono la escena no desaparece ni se queda en una franja muerta: se reduce a su gesto esencial, arriba o de fondo, y el formulario queda completo por encima del teclado.

## El formulario

- Se ve entero sin desplazarse a 360 × 640 (`--tamanos telefono-bajo`), y con el teclado abierto (`teclado`) el campo activo y el botón se alcanzan.
- Foco puesto en el primer campo en escritorio. En teléfono no: abriría el teclado y taparía la escena.
- `type="email"` o `text`, `autocomplete="username"`; la contraseña con `autocomplete="current-password"`; el código con `inputmode="numeric" autocomplete="one-time-code"`. Los gestores de contraseñas dependen de esto.
- Campos de 16 px o más. Etiqueta siempre visible.
- Botón de mostrar contraseña, con `aria-label` y `aria-pressed`. Aviso de mayúsculas activadas.
- Pegar permitido.
- "¿Olvidaste tu contraseña?" cerca de la contraseña, después de ella en el orden del tabulador.
- Un solo botón principal con su verbo: "Entrar".
- Autorrelleno del navegador sin fondo amarillo o azul (ver `assets/base.css`).
- Solo los métodos que existen de verdad. Si hay passkeys, ofrécelas.

## Estados

| Estado | Qué pasa |
|---|---|
| Enviando | El botón conserva su ancho y dice "Entrando…"; no se puede enviar dos veces |
| Datos incorrectos | "El correo o la contraseña no coinciden." No digas cuál de los dos. El correo se conserva y el foco va a la contraseña |
| Demasiados intentos | Cuánto falta, con cuenta atrás |
| Cuenta desactivada | A quién acudir |
| Sin conexión | Se dice, y se puede reintentar sin volver a escribir |
| Sesión caducada | Por qué está aquí, y al entrar vuelve donde estaba |
| Correcto | Transición breve hacia el sistema, unos 400 ms de espera añadida como mucho |

El error se anuncia con `role="alert"`. El campo lleva `aria-invalid` y `aria-describedby`. El hueco del mensaje existe desde el principio (`min-height` de una línea bajo el campo): si aparece de la nada, empuja el botón justo cuando el dedo va hacia él.

## Animarlo

Cuatro momentos. Cada uno hace un trabajo y todos usan el mismo gesto, el del sistema.

1. **Entrada (700-1200 ms).** El protagonista es la escena o el nombre, nunca los campos uno por uno. El formulario se puede usar desde el fotograma cero: como mucho, un desplazamiento corto de todo el bloque.
2. **Mientras se escribe.** La escena responde con sutileza a algo real: el foco pasa a la contraseña, el campo queda completo. Una reacción, no cinco.
3. **Error.** Corto y claro: el gesto falla y vuelve. 300-400 ms. Con movimiento reducido, solo color y texto.
4. **Éxito.** El gesto se completa y entrega al sistema: la puerta se abre, el tique se corta, la ruta llega. Empieza **mientras** la petición está en curso, no después.

Ejemplos de razonamiento, para que se vea el nivel; no los copies:

- *Teatro:* el plano de butacas se dibuja fila a fila; con el foco en la contraseña se ilumina una; al entrar, sube el telón.
- *Imprenta:* cuatro planchas de tinta desalineadas forman el nombre al registrarse; con el error se descuadran; al entrar, la hoja sale.
- *Clínica:* una pestaña de carpeta entre muchas se adelanta con el formulario; al entrar, la ficha se abre.
- *Cine en casa:* la pantalla empieza a oscuras y la luz de proyección abre el encuadre desde el centro.

**Lo que un jurado señaló en logins ya buenos:** contraseña de muestra rellena, que parece texto de ejemplo; un perfil o cargo ya elegido que no es el de quien entra; el error que empuja el botón; un adorno del panel más llamativo que "Entrar"; y el lienzo vacío durante el primer segundo.

**Quien entra cada día:** guarda en `localStorage` que ya vio la entrada completa (`sessionStorage` la repetiría en cada pestaña) y muestra después una versión de 300 ms o ninguna. Es lo que distingue una animación bonita de una pensada.

**Esqueleto con GSAP en Vue** (montaje en [gsap.md](gsap.md)):

```ts
const { safe } = useGsap(root, ({ reduced }) => {
    if (reduced || localStorage.getItem('login-intro')) return;
    gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: () => localStorage.setItem('login-intro', '1') })
        .from('[data-scene] path', { drawSVG: 0, duration: 0.9, stagger: 0.03, ease: 'power2.inOut' })
        .from('[data-brand]', { yPercent: 60, opacity: 0, duration: 0.6 }, 0.25)
        .from('[data-form]', { y: 16, duration: 0.5 }, 0.2);   // sin ocultarlo
});

const onError = safe(() => gsap.fromTo('[data-form]', { x: -8 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.35)' }));
// El único rebote admitido: dice "no" y no se ve en el uso normal
```

`DrawSVGPlugin` hay que registrarlo antes. Con Inertia, `form.post(url, { onError, viewTransition: true })` enlaza la salida con la primera pantalla donde el navegador lo admita. Con movimiento reducido, `onError` no debe mover nada: `useGsap` devuelve también `isReduced()`.

## Las pantallas hermanas

Registro, recuperar contraseña, verificar código, segundo factor y primera contraseña comparten escena y estructura. Si solo se diseña el login, el resto delata la plantilla. Entre ellas cambia el formulario, no la escena.

En el segundo factor: un solo campo con aspecto de casillas, que admita pegar el código entero y se envíe solo al completarse.
