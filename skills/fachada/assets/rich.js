/**
 * Piezas para escenas ricas, sin dependencias: bucle que duerme, muelles, partículas, sombreador y escena fija.
 * Copiar al proyecto junto con rich.d.ts. En páginas sin compilar: scripts/opciones.mjs deja lib/rich.js (global Rich).
 * Todo respeta el movimiento reducido, para fuera de pantalla, baja de calidad solo si el equipo va lento
 * y se deshace con destroy().
 */

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const motionQuery = () => matchMedia('(prefers-reduced-motion: reduce)');

export const isReduced = () => motionQuery().matches;
export const canHover = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
/** Dónde cae v entre a y b, de 0 a 1. */
export const range = (v, a, b) => clamp((v - a) / (b - a));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = (t) => 1 - (1 - t) ** 3;
export const smooth = (t) => t * t * (3 - 2 * t);

/**
 * Bucle de animación. step(dt, t, ms) recibe segundos, tiempo total y lo que duró de verdad el fotograma. Devuelve true si aún hay movimiento; si no, se duerme hasta wake().
 * No corre con el elemento fuera de pantalla ni con la pestaña oculta.
 */
export function createLoop(element, step) {
    let frame = 0;
    let last = 0;
    let time = 0;
    let visible = true;
    let awake = true;
    let dead = false;

    const tick = (now) => {
        frame = 0;
        const spent = last ? now - last : 0; // 0: recién despertado, no hay medida
        const dt = last ? Math.min(spent / 1000, 0.05) : 1 / 60;
        last = now;
        time += dt;
        awake = Boolean(step(dt, time, spent));
        schedule();
    };
    const schedule = () => {
        if (dead || frame) return;
        if (awake && visible && !document.hidden) frame = requestAnimationFrame(tick);
        else last = 0;
    };
    const stop = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        last = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : schedule());
    const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) schedule();
        else stop();
    });

    observer.observe(element);
    document.addEventListener('visibilitychange', onVisibility);
    schedule();

    return {
        wake() {
            awake = true;
            schedule();
        },
        destroy() {
            dead = true;
            stop();
            observer.disconnect();
            document.removeEventListener('visibilitychange', onVisibility);
        },
    };
}

/** Muelle: persigue target sin saltos aunque cambie a mitad de camino. */
export class Spring {
    constructor(value = 0, { stiffness = 200, damping = 24, mass = 1, precision = 0.005 } = {}) {
        Object.assign(this, { value, target: value, velocity: 0, stiffness, damping, mass, precision });
    }

    step(dt) {
        // Pasos fijos: se comporta igual a 30, 60 o 144 Hz
        for (let left = dt; left > 1e-6; left -= 1 / 240) {
            const h = Math.min(left, 1 / 240);
            const force = -this.stiffness * (this.value - this.target) - this.damping * this.velocity;
            this.velocity += (force / this.mass) * h;
            this.value += this.velocity * h;
        }
        if (Math.abs(this.velocity) < this.precision && Math.abs(this.target - this.value) < this.precision) {
            this.jump(this.target);
            return false;
        }
        return true;
    }

    jump(to) {
        this.value = this.target = to;
        this.velocity = 0;
    }
}

/**
 * Vigila la fluidez. Por debajo de unos 40 fotogramas por segundo baja la calidad por escalones, hasta la mitad;
 * si ni así, `tired` pide parar el movimiento de ambiente. Nunca vuelve a subir: subir y bajar se nota más.
 */
export function createGovernor(onChange) {
    let frames = 0;
    let total = 0;
    let warmup = 4; // los primeros siempre son lentos
    const state = { quality: 1, tired: false };
    return Object.assign(state, {
        frame(ms) {
            if (!ms || state.tired || warmup-- > 0) return;
            frames++;
            total += ms;
            if (frames < 5 || (frames < 40 && total < 700)) return;
            const mean = total / frames;
            frames = total = 0;
            if (mean < 25) return;
            if (state.quality > 0.5) state.quality = Math.max(0.5, state.quality * (mean > 50 ? 0.5 : 0.75));
            else if (mean > 45) state.tired = true;
            else return;
            onChange?.(state);
        },
    });
}

/** Ajusta el lienzo a su caja. Densidad máxima 2: más no se nota y cuesta el doble. */
function fit(canvas, maxDpr) {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, maxDpr);
    const width = Math.max(1, Math.round(box.width * dpr));
    const height = Math.max(1, Math.round(box.height * dpr));
    const changed = canvas.width !== width || canvas.height !== height;
    if (changed) Object.assign(canvas, { width, height });
    return { width, height, dpr, changed };
}

/**
 * Partículas que forman figuras y pasan de una a otra.
 * Una figura es una función (ctx, ancho, alto) que PINTA: letras, un trazado, una imagen. Se conserva su color.
 */
export function particles(canvas, { shape, count = 5000, size = 1.6, repel = 70, stiffness = 60, damping = 11, drift = 0.6, maxDpr = 2 }) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const x = new Float32Array(count);
    const y = new Float32Array(count);
    const vx = new Float32Array(count);
    const vy = new Float32Array(count);
    const tx = new Float32Array(count);
    const ty = new Float32Array(count);
    const seed = Float32Array.from({ length: count }, () => Math.random());
    const color = new Array(count).fill('#000');
    const pointer = { x: -1e4, y: -1e4 };
    let current = shape;
    let view = fit(canvas, maxDpr);
    let active = count; // las figuras van barajadas: menos puntos siguen cubriéndola entera
    const governor = createGovernor(({ quality }) => { active = Math.round(count * quality); });

    // Se leen los píxeles una sola vez por figura, nunca dentro del bucle
    function aim(paint) {
        const { width, height } = view;
        const scale = Math.min(1, 700 / Math.max(width, height));
        const sample = document.createElement('canvas');
        sample.width = Math.max(1, Math.round(width * scale));
        sample.height = Math.max(1, Math.round(height * scale));
        const pen = sample.getContext('2d', { willReadFrequently: true });
        pen.scale(scale * view.dpr, scale * view.dpr);
        paint(pen, width / view.dpr, height / view.dpr);
        const { data } = pen.getImageData(0, 0, sample.width, sample.height);
        const lit = [];
        for (let i = 3; i < data.length; i += 4) if (data[i] > 40) lit.push((i - 3) / 4);
        if (!lit.length) return;
        // Reparto parejo y barajado: sin barajar, la figura entra barrida de arriba abajo
        for (let i = 0; i < count; i++) {
            const pixel = lit[Math.floor(((i + seed[i]) / count) * lit.length)];
            const k = (i * 7919) % count;
            tx[k] = ((pixel % sample.width) + Math.random()) / scale;
            ty[k] = (Math.floor(pixel / sample.width) + Math.random()) / scale;
            color[k] = `rgb(${data[pixel * 4]},${data[pixel * 4 + 1]},${data[pixel * 4 + 2]})`;
        }
    }

    function draw(time) {
        ctx.clearRect(0, 0, view.width, view.height);
        const base = size * view.dpr * Math.sqrt(count / active);
        for (let i = 0; i < active; i++) {
            const wave = drift * view.dpr * Math.sin(time * 0.9 + seed[i] * 40);
            const side = base * (0.6 + seed[i] * 0.8);
            ctx.fillStyle = color[i];
            ctx.fillRect(x[i] + wave, y[i] + wave * 0.6, side, side);
        }
    }

    function settle() {
        x.set(tx);
        y.set(ty);
        vx.fill(0);
        vy.fill(0);
        draw(0);
    }

    const loop = createLoop(canvas, (dt, time, ms) => {
        governor.frame(ms);
        if (isReduced()) {
            settle();
            return false;
        }
        const radius = repel * view.dpr;
        const drag = Math.exp(-damping * dt);
        let moving = drift > 0 && !governor.tired;
        for (let i = 0; i < active; i++) {
            const pull = stiffness * (0.6 + seed[i] * 0.8);
            vx[i] = (vx[i] + (tx[i] - x[i]) * pull * dt) * drag;
            vy[i] = (vy[i] + (ty[i] - y[i]) * pull * dt) * drag;
            const dx = x[i] - pointer.x;
            const dy = y[i] - pointer.y;
            const distance = Math.hypot(dx, dy);
            if (distance < radius && distance > 0.01) {
                const push = (1 - distance / radius) * 2600 * view.dpr * dt;
                vx[i] += (dx / distance) * push;
                vy[i] += (dy / distance) * push;
            }
            x[i] += vx[i] * dt;
            y[i] += vy[i] * dt;
            if (!moving && Math.abs(vx[i]) + Math.abs(vy[i]) > 0.5) moving = true;
        }
        draw(time);
        return moving;
    });

    const onMove = (event) => {
        if (event.pointerType !== 'mouse') return;
        const box = canvas.getBoundingClientRect();
        pointer.x = (event.clientX - box.left) * view.dpr;
        pointer.y = (event.clientY - box.top) * view.dpr;
        loop.wake();
    };
    const observer = new ResizeObserver(() => {
        view = fit(canvas, maxDpr);
        if (!view.changed) return;
        aim(current);
        if (isReduced()) settle();
        loop.wake();
    });

    aim(shape);
    for (let i = 0; i < count; i++) {
        const angle = seed[i] * Math.PI * 2;
        const far = Math.max(view.width, view.height) * (0.25 + Math.random() * 0.4);
        x[i] = view.width / 2 + Math.cos(angle) * far;
        y[i] = view.height / 2 + Math.sin(angle) * far;
    }
    if (isReduced()) settle();
    observer.observe(canvas);
    window.addEventListener('pointermove', onMove, { passive: true });

    return {
        /** Cambia de figura: las mismas partículas viajan a la nueva. */
        to(next) {
            current = next;
            aim(next);
            loop.wake();
        },
        /** Empujón hacia fuera desde un punto (px de la caja): un golpe, un error, un éxito. */
        burst(px, py, force = 500) {
            if (isReduced()) return;
            for (let i = 0; i < count; i++) {
                const dx = x[i] - px * view.dpr;
                const dy = y[i] - py * view.dpr;
                const distance = Math.hypot(dx, dy) || 1;
                const push = (force * view.dpr * (0.4 + seed[i])) / (1 + distance / (120 * view.dpr));
                vx[i] += (dx / distance) * push;
                vy[i] += (dy / distance) * push;
            }
            loop.wake();
        },
        destroy() {
            loop.destroy();
            observer.disconnect();
            window.removeEventListener('pointermove', onMove);
        },
    };
}

const VERTEX = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;

/** Utilidades GLSL que el sombreador puede usar: hash, noise, fbm, y finish (grano que evita bandas). */
const PRELUDE = `#version 300 es
precision highp float;
uniform vec2 u_res;uniform float u_time;uniform vec2 u_pointer;out vec4 outColor;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
vec3 finish(vec3 c,float grain){return c+(hash(gl_FragCoord.xy+fract(u_time)*61.)-.5)*(grain+1./255.);}
`;

/**
 * Un sombreador a pantalla completa de su caja. `fragment` es el cuerpo GLSL ES 3.00 con main() que escribe outColor.
 * Recibe u_res (px), u_time (s), u_pointer (0 a 1, origen abajo a la izquierda, suavizado) y los uniforms de `values`.
 * `spring` ajusta el carácter de esos cambios y `springs` el de alguno suelto: { u_open: { stiffness: 80 } }. `rest` (segundos) lo detiene si nadie toca nada; al mover el ratón, sigue.
 * Compila sin congelar la página; hasta entonces el lienzo es transparente. Devuelve null si no hay WebGL2, y si no
 * compila avisa por onError y no pinta nada. canvas.dataset.scene dice en qué va: loading, ready o failed. Pon SIEMPRE debajo una imagen fija de la escena o un fondo CSS digno.
 */
export function shader(canvas, { fragment, values = {}, still = 4, animate = true, spring = { stiffness: 120, damping: 22 }, springs: custom = {}, rest = 0, maxDpr = 1.5, onError = console.error }) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true });
    if (!gl) return null;
    const names = Object.keys(values);
    const header = names.map((name) => `uniform float ${name};`).join('');
    const eased = Object.fromEntries(names.map((name) => [name, new Spring(values[name], { ...spring, ...custom[name], precision: 0.001 })]));
    const px = new Spring(0.5, { stiffness: 60, damping: 16, precision: 0.001 });
    const py = new Spring(0.5, { stiffness: 60, damping: 16, precision: 0.001 });
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    let program = null;
    let places = null; // null: aún compilando
    let failed = false;
    let view = null; // null: hay que volver a medir la caja
    const governor = createGovernor(() => { view = null; });

    function build() {
        places = null;
        canvas.dataset.scene = 'loading';
        const compile = (type, source) => {
            const item = gl.createShader(type);
            gl.shaderSource(item, source);
            gl.compileShader(item);
            return item;
        };
        program = gl.createProgram();
        gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
        gl.attachShader(program, compile(gl.FRAGMENT_SHADER, PRELUDE + header + fragment));
        gl.linkProgram(program);
    }

    /** Preguntar por el resultado antes de tiempo bloquea la página: con la extensión se espera a que avise. */
    function ready() {
        if (places) return true;
        if (gl.isContextLost() || (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR))) return false;
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            failed = true;
            canvas.dataset.scene = 'failed';
            onError(new Error(gl.getAttachedShaders(program).map((item) => gl.getShaderInfoLog(item)).join('') || gl.getProgramInfoLog(program)));
            return false;
        }
        places = Object.fromEntries(['u_res', 'u_time', 'u_pointer', ...names].map((name) => [name, gl.getUniformLocation(program, name)]));
        return true;
    }

    function draw(time) {
        if (gl.isContextLost()) return;
        view ??= fit(canvas, maxDpr * governor.quality);
        const { width, height } = view;
        gl.viewport(0, 0, width, height);
        gl.useProgram(program);
        gl.uniform2f(places.u_res, width, height);
        gl.uniform1f(places.u_time, time);
        gl.uniform2f(places.u_pointer, px.value, py.value);
        for (const name of names) gl.uniform1f(places[name], eased[name].value);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (canvas.dataset.scene !== 'ready') canvas.dataset.scene = 'ready';
    }

    build();

    let idle = 0;
    const loop = createLoop(canvas, (dt, time, ms) => {
        if (!ready()) return !failed && !gl.isContextLost(); // los muelles esperan: la entrada no se pierde compilando
        governor.frame(ms);
        idle += dt;
        const reduced = isReduced();
        const springs = [px, py, ...Object.values(eased)];
        if (reduced) springs.forEach((spring) => spring.jump(spring.target));
        const moving = springs.map((spring) => spring.step(dt)).some(Boolean);
        draw(reduced || !animate ? still : still + time);
        return !reduced && ((animate && !governor.tired && !(rest && idle > rest)) || moving);
    });

    const onMove = (event) => {
        if (event.pointerType !== 'mouse' || isReduced()) return;
        const box = canvas.getBoundingClientRect();
        px.target = clamp((event.clientX - box.left) / box.width);
        py.target = clamp(1 - (event.clientY - box.top) / box.height);
        idle = 0;
        loop.wake();
    };
    const onLost = (event) => event.preventDefault();
    const onRestored = () => {
        build();
        loop.wake();
    };
    const observer = new ResizeObserver(() => {
        view = null;
        loop.wake();
    });
    observer.observe(canvas);
    window.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    return {
        /** Lleva un uniform a un valor nuevo con muelle: set('u_open', 1). */
        set(name, value) {
            eased[name].target = value;
            idle = 0;
            loop.wake();
        },
        destroy() {
            loop.destroy();
            observer.disconnect();
            window.removeEventListener('pointermove', onMove);
            canvas.removeEventListener('webglcontextlost', onLost);
            canvas.removeEventListener('webglcontextrestored', onRestored);
        },
    };
}

/**
 * Objeto que se inclina hacia el ratón y tiene brillo. Escribe --rx, --ry (grados), --lx, --ly (%) y --lit (0 a 1);
 * el CSS decide qué hacer con ellas. Con el dedo no hace nada: dale un :active.
 */
export function tilt(element, { max = 8, stiffness = 170, damping = 20 } = {}) {
    const rx = new Spring(0, { stiffness, damping });
    const ry = new Spring(0, { stiffness, damping });
    const lit = new Spring(0, { stiffness, damping });
    const light = { x: 50, y: 50 };
    const loop = createLoop(element, (dt) => {
        const moving = [rx, ry, lit].map((spring) => spring.step(dt)).some(Boolean);
        element.style.setProperty('--rx', `${rx.value.toFixed(2)}deg`);
        element.style.setProperty('--ry', `${ry.value.toFixed(2)}deg`);
        element.style.setProperty('--lit', lit.value.toFixed(3));
        element.style.setProperty('--lx', `${light.x.toFixed(1)}%`);
        element.style.setProperty('--ly', `${light.y.toFixed(1)}%`);
        return moving;
    });
    const move = (event) => {
        if (event.pointerType !== 'mouse' || !canHover() || isReduced()) return;
        const box = element.getBoundingClientRect();
        light.x = ((event.clientX - box.left) / box.width) * 100;
        light.y = ((event.clientY - box.top) / box.height) * 100;
        ry.target = (light.x / 50 - 1) * max;
        rx.target = (1 - light.y / 50) * max;
        lit.target = 1;
        loop.wake();
    };
    const leave = () => {
        rx.target = ry.target = lit.target = 0;
        loop.wake();
    };
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerleave', leave);
    return {
        destroy() {
            loop.destroy();
            element.removeEventListener('pointermove', move);
            element.removeEventListener('pointerleave', leave);
        },
    };
}

/**
 * Escena fija gobernada por el desplazamiento. `section` es alta (300svh, por ejemplo) y su hijo, sticky de 100svh.
 * render(p) recibe el avance de 0 a 1, solo cuando cambia. Es una correspondencia directa: con movimiento
 * reducido sigue funcionando, porque quien mueve es la persona. No pongas transition a lo que escriba render.
 */
export function stage(section, render) {
    let frame = 0;
    let last = -1;
    const update = () => {
        frame = 0;
        const box = section.getBoundingClientRect();
        const p = clamp(-box.top / Math.max(1, box.height - innerHeight));
        if (Math.abs(p - last) < 0.0002) return;
        last = p;
        render(p);
    };
    const ask = () => {
        if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    // fachada-ok: un solo cálculo por fotograma, y sigue el avance exacto que los observadores no dan
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    return {
        destroy() {
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', ask);
            window.removeEventListener('resize', ask);
        },
    };
}
