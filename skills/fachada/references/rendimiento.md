# Que cargue ya y no vaya lento

Una interfaz espectacular que tarda se siente barata. La riqueza y la velocidad no compiten si se respeta un orden: **primero se ve, luego se usa, después impresiona**.

## Límites

Se miden con `revisar.mjs <url> --lento` (teléfono modesto, red 4G floja), sobre la versión compilada: el servidor de desarrollo siempre sale mal. Mide **antes de tocar nada** y otra vez al final, con el equipo tranquilo: un ordenador ocupado dobla los tiempos. Muchos servidores locales (`artisan serve`, por ejemplo) no comprimen; el comprobador avisa y dice cuántos KB sobran por eso.

| | Panel, tabla, caja | Login, portada |
|---|---|---|
| Lo principal, visible | 1,5 s | 2,5 s |
| Salto al cargar | 0,05 | 0,1 |
| JavaScript de la primera pantalla | 200 KB | 350 KB |
| Letras | 2 archivos | 3 archivos |
| Imagen principal | no lleva | 150 KB |
| Respuesta al tocar | 100 ms | 100 ms |

Son KB transferidos. Si el proyecto ya trae sus letras, la del titular es la única que se añade. Si ya parte por encima de un límite, no lo empeores y dilo; no reescribas medio sistema sin que lo pidan.

## El orden de carga de una pieza rica

1. **HTML y CSS:** formulario y textos, utilizables sin JavaScript de la escena.
2. **Una imagen fija de la escena** debajo del lienzo, igual a su primer fotograma (JPG o AVIF de 40-120 KB, con `preload`). Sin ella hay casi un segundo de vacío que parece un fallo de carga, y además es lo que ve quien no tiene WebGL.
3. **La escena**, en un archivo aparte que se pide cuando lo anterior ya está pintado.
4. **La entrada animada** arranca cuando la escena está lista, nunca antes.

```ts
// En el componente de la pantalla: el formulario no espera a la escena
onMounted(() => {
    requestAnimationFrame(() => setTimeout(async () => {
        const { mountScene } = await import('./scene/coldRoom');
        if (canvas.value) scene = mountScene(canvas.value);   // null si no hay WebGL: queda la imagen
    }));
});
onBeforeUnmount(() => scene?.destroy());
```

GSAP, Three.js, gráficos, editores y mapas: siempre con `import()` en la pantalla que los usa, jamás en el archivo de arranque.

La imagen fija se saca de la propia escena, y se repite cada vez que la escena cambia:

```bash
node ~/.claude/skills/fachada/scripts/fija.mjs <url> --salida public/images/scene.webp
node ~/.claude/skills/fachada/scripts/fija.mjs <url> --salida public/images/scene-phone.webp --ventana 390x844 --escala 2
```

Sale en reposo, con la escena ya asentada. La entrada animada parte de ahí; si parte de otro estado (a oscuras, vacía), se verá un salto.

### Vue o React sin render en servidor

Con Inertia o una SPA, la página está en blanco hasta que arranca el JavaScript, y ninguna imagen puesta en un componente lo arregla. Tiene que salir en el HTML:

```blade
@if (str_starts_with($page['component'], 'auth/'))
    <link rel="preload" as="image" href="/images/scene.webp" media="(min-width: 64rem)" fetchpriority="high">
@endif
```

```css
/* Mientras la raíz está vacía ocupa el sitio exacto de la escena; al montar, desaparece sola */
#app:empty::before {
    content: '';
    display: block;
    background: var(--scene-base) url('/images/scene.webp') center / cover;
}
```

## Mientras se mueve

`rich.js` ya vigila la fluidez: si el equipo no llega a unos 40 fotogramas por segundo, baja la definición de la escena y, si no basta, para el movimiento de ambiente y conserva la respuesta a la persona. Para una escena propia, `createGovernor()` da lo mismo. Además:

- Mide cajas una vez y al cambiar de tamaño, no en cada fotograma.
- En un sombreador, saca del bucle lo caro: un `fbm` dentro de diez muestras son diez `fbm`. Los bucles largos y las matrices constantes también alargan la compilación, que en un equipo modesto son segundos: si tarda, menos vueltas y tablas calculadas en JavaScript.
- `rest: 20` en lo que queda abierto horas.
- `will-change` solo mientras dura la animación.
- Muchas filas: paginar. Y en listas largas, `content-visibility: auto` con `contain-intrinsic-size`.

## Que se sienta rápido

- La acción cambia la pantalla al tocar; el servidor confirma después. Si falla, vuelve atrás y lo explica. No con dinero, permisos ni lo que no se deshace: ahí, "Guardando…" y confirmar.
- Pide la siguiente pantalla al acercarse al enlace (`prefetch` de Inertia, Next o Nuxt).
- Al filtrar o cambiar de página, los datos viejos se atenúan; no se vacía la tabla.
- Búsqueda: esperar 200-250 ms sin teclear y cancelar la petición anterior.
- Esqueleto solo si tarda más de 300 ms, con la forma real.

## Imágenes y letras

- La medida que se ve, no la original: `srcset` y `sizes`, AVIF o WebP, `width` y `height` siempre.
- `loading="lazy"` en lo que queda abajo; en la principal, `fetchpriority="high"` y nunca `lazy`.
- Letra variable: un archivo cubre todos los pesos. Solo el subconjunto necesario. `preload` a la del titular, para que no cambie de letra a la vista.

## Lo que lo hunde

Animar `filter: blur()` a pantalla completa, sombras grandes en cada fila, `backdrop-filter` sobre algo que se desplaza, vídeo de fondo en teléfono, dos librerías de animación, un icono que arrastra la librería entera.

Las medidas de aquí van sin tarjeta gráfica: sirven para la carga, no para la fluidez de una escena. Esa se confirma en un teléfono real, y se le dice al usuario.
