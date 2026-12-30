#!/usr/bin/env node
/**
 * Abre una página sin ventana, la captura en varios tamaños y mide problemas.
 * Usa el Chrome o Edge instalado. Ver --ayuda.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const HELP = `
Uso: node revisar.mjs <url|archivo.html> [opciones]

  --salida <carpeta>      Dónde guardar (por defecto ./revision)
  --rutas /a,/b           Varias rutas de la misma web; también "#/a,#/b". Unos 10-15 s por ruta
  --tamanos a,b           telefono-chico (320), telefono-bajo (360x640), telefono, telefono-h (tumbado),
                          teclado (360x380, como con el teclado abierto), tablet, tablet-h, laptop,
                          escritorio, tv. Por defecto telefono-chico, telefono, tablet, tablet-h, laptop y escritorio
  --texto-grande          Letra al doble, como quien la amplía por la vista
  --estres                Alarga nombres y textos y agranda cifras, como los datos reales de un mal día
  --tabulador             Recorre la página con Tab: foco invisible, tapado, fuera de pantalla o atrapado
  --lento                 Teléfono modesto: procesador 4 veces más lento y red 4G floja. Mide cuánto tarda en
                          verse, saltos al cargar, bloqueos y peso. En local, sobre la versión compilada
  --tramos                Una hoja con la página por tramos de desplazamiento. Mejor que la captura
                          entera si hay elementos fijos o animación ligada al desplazamiento
  --gpu                   Con la tarjeta gráfica: las escenas WebGL salen nítidas y a su velocidad. Para las
                          capturas que verá el jurado o irán a un documento; sin ella salen en baja calidad
  --oscuro                Pide el tema oscuro
  --reducido              Como quien pidió menos movimiento. Combínalo con --accion para ver sus estados
  --pelicula              Graba la entrada y monta los fotogramas en una imagen
  --accion "js"           Actúa antes de capturar, para ver estados: error, vacío, abierto, enviado.
                          Con --pelicula graba lo que provoca. Dispone de escribir(selector, texto),
                          pulsar(selector) y esperar(ms), con await. Ej:
                          "escribir('[type=email]','a@example.com'); escribir('[type=password]','x'); pulsar('[type=submit]')"
  --nombre <x>            Añade x al nombre de las capturas, para no pisar las de otro estado
  --sin-conexion          Corta la red después de cargar y antes de --accion
  --tiempos 0,200,500     Milisegundos de cada fotograma
  --sesion <archivo.json> Sesión guardada de Playwright (storageState)
  --entrar <ruta> --usuario <x> --clave <y>
                          Entra por el formulario antes de capturar. Solo cuentas de prueba
  --espera <ms>           Espera mínima tras cargar o actuar (por defecto 1200). Después espera a que
                          la página se quede quieta, hasta 5 s más
`;

const argv = process.argv.slice(2);
const option = (name, fallback) => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 ? argv[i + 1] : fallback;
};
const flag = (name) => argv.includes(`--${name}`);

if (flag('ayuda') || argv.length === 0 || argv[0].startsWith('--')) {
    console.log(HELP);
    process.exit(flag('ayuda') ? 0 : 2);
}

let chromium;
try {
    ({ chromium } = await import('playwright-core'));
} catch {
    console.error('Falta playwright-core. Ejecuta:\n  npm install --prefix ~/.claude/skills/fachada/scripts');
    process.exit(2);
}

const SIZES = {
    'telefono-chico': { width: 320, height: 640, touch: true, scale: 2 },
    'telefono-bajo': { width: 360, height: 640, touch: true, scale: 2 },
    telefono: { width: 360, height: 740, touch: true, scale: 2 },
    'telefono-h': { width: 740, height: 360, touch: true, scale: 2 },
    teclado: { width: 360, height: 380, touch: true, scale: 2 },
    tablet: { width: 820, height: 1180, touch: true, scale: 1 },
    'tablet-h': { width: 1180, height: 820, touch: true, scale: 1 },
    laptop: { width: 1366, height: 768, touch: false, scale: 1 },
    escritorio: { width: 1920, height: 1080, touch: false, scale: 1 },
    tv: { width: 1920, height: 1080, touch: false, scale: 1 },
};

const out = resolve(option('salida', 'revision'));
const wait = Number(option('espera', 1200));
const sizes = option('tamanos', 'telefono-chico,telefono,tablet,tablet-h,laptop,escritorio').split(',').map((s) => s.trim());
const unknown = sizes.filter((s) => !SIZES[s]);
if (unknown.length) {
    console.error(`Tamaño desconocido: ${unknown.join(', ')}`);
    process.exit(2);
}

const target = argv[0];
const base = /^(https?|file):/.test(target) ? target : pathToFileURL(resolve(target)).href;
if (base.startsWith('file:') && !existsSync(new URL(base))) {
    console.error(`No existe: ${target}`);
    process.exit(2);
}
// Git Bash en Windows convierte "/ruta" en "C:/Program Files/Git/ruta" antes de que llegue aquí
const route = (value) => new URL(value.trim().replace(/^(#?)[a-z]:[\\/].*?[\\/]Git[\\/]/i, '$1/'), base).href;
const routes = option('rutas') ? option('rutas').split(',').map(route) : [base];
mkdirSync(out, { recursive: true });

// Sin GPU: un perfil nuevo compila los sombreadores en frío y congela las animaciones más de un segundo
// Con WebGL por programa: los sombreadores se ven, pero lentos; la fluidez se juzga en un navegador normal
const graphics = flag('gpu') ? ['--enable-gpu', '--enable-unsafe-swiftshader', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] : ['--disable-gpu', '--enable-unsafe-swiftshader'];
const args = [...graphics, ...(base.startsWith('file:') ? ['--allow-file-access-from-files'] : [])];

async function launch() {
    const errors = [];
    for (const channel of ['chrome', 'msedge', undefined]) {
        try {
            return await chromium.launch({ channel, headless: true, args });
        } catch (error) {
            errors.push(String(error.message).split('\n')[0]);
        }
    }
    throw new Error(`No se pudo abrir Chrome ni Edge:\n${errors.join('\n')}`);
}

const browser = await launch();
let session = option('sesion');

function contextFor(size, extra = {}) {
    const { width, height, touch, scale } = SIZES[size];
    return browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: scale,
        isMobile: touch,
        hasTouch: touch,
        locale: 'es',
        ignoreHTTPSErrors: true,
        colorScheme: flag('oscuro') ? 'dark' : 'light',
        reducedMotion: flag('reducido') ? 'reduce' : 'no-preference',
        storageState: session,
        ...extra,
    });
}

/** networkidle no llega nunca con websockets o recarga en caliente: se intenta y se sigue. */
async function open(page, url) {
    await page.goto(url, { waitUntil: 'load', timeout: 30_000 });
    await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});
    if (flag('texto-grande')) await page.addStyleTag({ content: 'html{font-size:200%!important}' });
    await page.evaluate(() => document.fonts.ready.then(() => null));
}

/** Espera a que dos capturas seguidas sean iguales. Devuelve si llegó a quedarse quieta. */
async function settle(page) {
    // rich.js marca su lienzo: compilar un sombreador sin gráfica puede tardar más que la propia espera
    await page.waitForFunction(() => !document.querySelector('canvas[data-scene=loading]'), null, { timeout: 12_000, polling: 200 }).catch(() => {});
    await page.waitForTimeout(wait);
    let previous;
    const deadline = Date.now() + 5000; // con WebGL por programa cada captura tarda: se cuenta el tiempo, no las vueltas
    while (Date.now() < deadline) {
        const shot = await page.screenshot({ type: 'jpeg', quality: 30, scale: 'css', caret: 'hide' });
        if (previous?.equals(shot)) return true;
        previous = shot;
        await page.waitForTimeout(300);
    }
    return false;
}

/** Datos incómodos: nombres larguísimos, cifras de siete dígitos, traducciones que ocupan más. */
function stress() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
        const text = node.textContent.trim();
        const parent = node.parentElement;
        if (text.length < 4 || !parent || parent.closest('script, style, svg, noscript, template, [data-sin-estres]')) continue;
        const letters = text.replace(/[^\p{L}]/gu, '').length;
        if (/\d/.test(text) && letters <= 3) { // cifra: solo crece el dinero; fechas, horas y códigos no
            if (/\d[.,]\d{2}(?!\d)/.test(text) || /[$€]/.test(text)) node.textContent = node.textContent.replace(/\d[\d.,]*/, '1.284.950,75');
            continue;
        }
        const words = text.split(/\s+/);
        const control = parent.closest('button, label, [role=button], [role=tab], nav, aside, header, th, legend, h1, h2, h3');
        // Un control crece como al traducirlo; un dato, como un nombre de verdad que no cabe
        const extra = control ? words[0].slice(0, Math.ceil(text.length * 0.35)) : words.length <= 6 ? `${text} ${text} de la Santísima Concepción` : text.slice(0, Math.ceil(text.length * 0.5));
        node.textContent = `${node.textContent.trimEnd()} ${extra}`;
    }
}

const actionCode = option('accion');

/** Ejecuta --accion con ayudas que rellenan como lo haría una persona, para que Vue y React se enteren. */
function act(page) {
    return page.evaluate((code) => {
        const find = (selector) => document.querySelector(selector) ?? (() => { throw new Error(`--accion: no existe ${selector}`); })();
        const escribir = (selector, text) => {
            const el = find(selector);
            const proto = { TEXTAREA: HTMLTextAreaElement, SELECT: HTMLSelectElement }[el.tagName] ?? HTMLInputElement;
            el.focus();
            Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, text);
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
        };
        const pulsar = (selector) => find(selector).click();
        const esperar = (ms) => new Promise((done) => setTimeout(done, ms));
        const start = Date.now();
        const AsyncFunction = (async () => {}).constructor;
        const running = new AsyncFunction('escribir', 'pulsar', 'esperar', code)(escribir, pulsar, esperar);
        // Los fallos inmediatos se cuentan; no se espera al final, para poder grabar mientras ocurre
        return Promise.race([running, esperar(30)]).then(() => start);
    }, actionCode);
}

async function signIn() {
    const context = await contextFor('laptop');
    const page = await context.newPage();
    await open(page, route(option('entrar')));
    const password = page.locator('input[type=password]').first();
    await page.locator('input:not([type=hidden]):not([type=password]):not([type=checkbox])').first().fill(option('usuario', ''));
    await password.fill(option('clave', ''));
    const before = page.url();
    await password.press('Enter');
    await page.waitForURL((url) => url.href !== before, { timeout: 10_000 }).catch(() => {
        throw new Error('No se pudo entrar: la página no cambió tras enviar el formulario');
    });
    session = await context.storageState();
    await context.close();
}

/** Se ejecuta dentro de la página. */
function measure({ touch }) {
    const issues = [];
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const paint = canvas.getContext('2d', { willReadFrequently: true });
    const rgba = (color) => {
        paint.clearRect(0, 0, 1, 1);
        paint.fillStyle = color;
        paint.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = paint.getImageData(0, 0, 1, 1).data;
        return [r, g, b, a / 255];
    };
    const over = (top, under) => [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);
    const light = ([r, g, b]) => {
        const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const contrast = (a, b) => {
        const [x, y] = [light(a), light(b)].sort((m, n) => n - m);
        return (x + 0.05) / (y + 0.05);
    };
    const describe = (el) => {
        const text = (el.getAttribute('aria-label') || el.innerText || el.getAttribute('name') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
        const cls = typeof el.className === 'string' ? el.className.split(/\s+/).filter(Boolean).slice(0, 2).join('.') : '';
        return `<${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : cls ? `.${cls}` : ''}> ${text ? `"${text}"` : ''}`.trim();
    };
    const visible = (el) => {
        const r = el.getBoundingClientRect();
        return r.width > 1 && r.height > 1 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    };
    const report = (id, level, list, note) => {
        if (list.length) issues.push({ id, level, count: list.length, note, examples: [...new Set(list)].slice(0, 6) });
    };
    const all = [...document.body.querySelectorAll('*')].filter((el) => !['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT'].includes(el.tagName));
    const width = document.documentElement.clientWidth;

    // Desborde horizontal: solo si la página se puede arrastrar de lado
    if (document.documentElement.scrollWidth > width + 1) {
        const clipped = (el) => {
            for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
                if (getComputedStyle(p).overflowX !== 'visible') return true;
            }
            return false;
        };
        const guilty = all.filter((el) => visible(el) && el.getBoundingClientRect().right > width + 1 && !clipped(el));
        report('desborde-horizontal', 'FALLA', guilty.length ? guilty.map(describe) : ['(documento)'], `la página mide ${document.documentElement.scrollWidth} y cabe ${width}`);
    }

    // Marcos que se desplazan de lado por unos pocos píxeles: no es una tabla ancha, es un descuadre
    const nudged = all.filter((el) => {
        const extra = el.scrollWidth - el.clientWidth;
        return extra > 1 && extra < 24 && visible(el) && ['auto', 'scroll'].includes(getComputedStyle(el).overflowX);
    });
    report('marco-descuadrado', 'MIRAR', nudged.map((el) => `${describe(el)} sobran ${el.scrollWidth - el.clientWidth} px`), 'se arrastra de lado sin motivo');

    // Zonas táctiles
    if (touch) {
        const controls = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role=switch]')].filter((el) => visible(el) && !el.disabled);
        const small = controls.filter((el) => {
            if (el.tagName === 'A' && getComputedStyle(el).display === 'inline') return false; // enlace dentro de un texto
            if (el.closest('[class*="sr-only"]')) return false;
            const r = el.getBoundingClientRect();
            // Una casilla se pulsa también por su etiqueta, sea nativa o un botón con role=checkbox
            const byLabel = ['checkbox', 'radio'].includes(el.type) || ['checkbox', 'radio', 'switch'].includes(el.getAttribute('role'));
            const label = byLabel && el.labels?.[0]?.getBoundingClientRect();
            const box = label ? { width: Math.max(r.right, label.right) - Math.min(r.left, label.left), height: label.height } : r;
            const after = getComputedStyle(el, '::after'); // zona ampliada con pseudoelemento
            const extra = after.position === 'absolute' && after.content !== 'none' ? parseFloat(after.height) || 0 : 0;
            return Math.max(box.height, r.height, extra) < 43.5 || Math.max(box.width, r.width) < 43.5;
        });
        report('zona-tactil-chica', 'MIRAR', small.map((el) => {
            const r = el.getBoundingClientRect();
            return `${describe(el)} ${Math.round(r.width)}x${Math.round(r.height)}`;
        }), 'mínimo 44 px');
        const zoom = [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]), select, textarea')]
            .filter((el) => visible(el) && parseFloat(getComputedStyle(el).fontSize) < 16);
        report('campo-con-zoom-ios', 'FALLA', zoom.map(describe), 'letra menor de 16 px en un campo');
    }

    // Una capa grande que se mezcla con lo de abajo invalida cualquier medida de color
    const overlay = all.some((el) => {
        const r = el.getBoundingClientRect();
        return getComputedStyle(el).mixBlendMode !== 'normal' && r.width * r.height > innerWidth * innerHeight * 0.15;
    });

    // Contraste del texto. Sobre imágenes o degradados no se puede medir: se avisa.
    const low = [];
    const scenes = [...document.querySelectorAll('canvas, video')].filter(visible).map((el) => [el, el.getBoundingClientRect()]);
    const unknown = [];
    const tiny = [];
    for (const el of all) {
        const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
        if (!own || !visible(el) || el.closest('svg, [disabled], [aria-disabled=true], [aria-hidden=true]')) continue;
        const style = getComputedStyle(el);
        const layers = [];
        let picture = false;
        let blended = overlay;
        let opacity = 1;
        for (let p = el; p; p = p.parentElement) {
            const s = getComputedStyle(p);
            opacity *= Number(s.opacity);
            if (s.mixBlendMode !== 'normal') blended = true;
            if (layers.at(-1)?.[3] === 1) continue;
            if (s.backgroundImage !== 'none') { picture = true; break; }
            const color = rgba(s.backgroundColor);
            if (color[3] > 0) layers.push(color);
        }
        // Un lienzo o vídeo hermano que pasa por debajo no es "fondo" de nadie: sin una capa opaca propia, no se puede medir
        if (scenes.length && !picture) {
            const box = el.getBoundingClientRect();
            let cover = el;
            while (cover && rgba(getComputedStyle(cover).backgroundColor)[3] < 1) cover = cover.parentElement;
            picture = scenes.some(([scene, r]) => (!cover || cover.contains(scene)) && r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top);
        }
        const size = parseFloat(style.fontSize);
        if (size < 12) tiny.push(`${describe(el)} ${size}px`);
        if (picture || blended) { unknown.push(describe(el)); continue; }
        const back = layers.reverse().reduce((under, top) => over(top, under), [255, 255, 255, 1]);
        const ink = rgba(style.color);
        ink[3] *= opacity;
        const ratio = contrast(over(ink, back), back);
        const big = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
        if (ratio < (big ? 3 : 4.5) - 0.05) low.push(`${describe(el)} ${ratio.toFixed(1)}:1`);
    }
    report('contraste-bajo', 'FALLA', low, 'mínimo 4.5:1, o 3:1 en texto grande');
    report('contraste-sin-medir', 'MIRAR', unknown, 'texto sobre imagen, degradado o capa mezclada; mirar la captura');
    report('letra-diminuta', 'MIRAR', tiny, 'menos de 12 px');

    // Texto tapado por otra cosa, en la primera pantalla
    const covered = all.filter((el) => {
        const node = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
        if (!node || !visible(el) || el.closest('svg')) return false;
        const range = document.createRange();
        range.selectNodeContents(node);
        return [...range.getClientRects()].some((r) => [0.1, 0.5, 0.9].some((at) => {
            const [x, y] = [r.left + r.width * at, r.top + r.height / 2];
            if (r.width < 4 || x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return false;
            const hit = document.elementFromPoint(x, y);
            if (!hit || hit.contains(el) || el.contains(hit) || hit.closest('label')?.contains(el)) return false;
            for (let p = hit; p && !p.contains(el); p = p.parentElement) {
                const s = getComputedStyle(p);
                if (['fixed', 'sticky'].includes(s.position)) return false; // barras: es su trabajo
                if (rgba(s.backgroundColor)[3] > 0.5 || s.backgroundImage !== 'none' || p.tagName === 'IMG') return true;
            }
            return false;
        }));
    });
    report('texto-tapado', 'MIRAR', covered.map(describe), 'otro elemento lo cubre');

    // Texto cortado sin puntos suspensivos
    const cut = all.filter((el) => {
        if (!visible(el) || !el.innerText?.trim() || el.children.length > 0) return false;
        const s = getComputedStyle(el);
        return s.overflowX === 'hidden' && s.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 2;
    });
    report('texto-cortado', 'MIRAR', cut.map(describe), 'no cabe en su caja');

    // Botones en dos líneas
    const wrapped = [...document.querySelectorAll('button, [role=button]')].filter((el) => {
        if (!visible(el) || el.querySelector('div, p, br, img')) return false;
        const node = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
        if (!node) return false;
        const range = document.createRange();
        range.selectNodeContents(node);
        return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1;
    });
    report('boton-en-dos-lineas', 'MIRAR', wrapped.map(describe), 'acortar el texto o ensanchar');

    // Nombres accesibles
    const nameless = [...document.querySelectorAll('button, a[href], [role=button]')].filter((el) => visible(el)
        && !el.innerText?.trim() && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby') && !el.title
        && !el.querySelector('img[alt]:not([alt=""]), svg title') && !el.textContent.trim());
    report('control-sin-nombre', 'FALLA', nameless.map(describe), 'aria-label');
    const unlabeled = [...document.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]), select, textarea')]
        .filter((el) => visible(el) && !el.labels?.length && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby'));
    report('campo-sin-etiqueta', 'FALLA', unlabeled.map((el) => `${describe(el)} ${el.placeholder ?? ''}`), 'el texto de ejemplo no es una etiqueta');
    const fakes = all.filter((el) => ['DIV', 'SPAN', 'LI', 'TR', 'IMG'].includes(el.tagName) && visible(el) && getComputedStyle(el).cursor === 'pointer'
        && getComputedStyle(el.parentElement).cursor !== 'pointer' && el.tabIndex < 0 && !el.closest('a, button, label, summary, [role=button]') && !el.querySelector('a, button, input, select, textarea'));
    report('se-pulsa-pero-no-es-boton', 'MIRAR', fakes.map(describe), 'con teclado no se puede; usar button o a');
    const blind = [...document.images].filter((img) => visible(img) && !img.hasAttribute('alt'));
    report('imagen-sin-alt', 'FALLA', blind.map((img) => img.src.slice(-60)), 'alt="" si solo adorna');
    const loginFields = [...document.querySelectorAll('input[type=password], input[type=email]')].filter((el) => visible(el) && !el.autocomplete);
    report('sin-autocomplete', 'MIRAR', loginFields.map(describe), 'el gestor de contraseñas depende de esto');
    const head = [
        !document.documentElement.lang && 'falta lang en <html>',
        !document.title.trim() && 'falta el título de la pestaña',
        !document.querySelector('meta[name=viewport]') && 'falta meta viewport',
        !document.querySelector('h1') && 'ningún h1',
        !document.querySelector('link[rel~=icon]') && 'sin icono de pestaña',
    ].filter(Boolean);
    report('base-de-pagina', 'MIRAR', head, '');
    const broken = [...document.images].filter((img) => img.complete && !img.naturalWidth && img.src);
    report('imagen-rota', 'FALLA', broken.map((img) => img.src.slice(0, 80)), '');

    return issues;
}

/** Recorre la página para que aparezca lo que entra con el desplazamiento. */
async function scrollThrough(page) {
    await page.evaluate(async () => {
        const step = innerHeight * 0.7;
        const limit = Math.min(document.documentElement.scrollHeight, 15_000);
        for (let y = 0; y < limit; y += step) {
            scrollTo({ top: y, behavior: 'instant' });
            await new Promise((r) => setTimeout(r, 90));
        }
        scrollTo({ top: 0, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 250));
    });
}

const suffix = `${flag('oscuro') ? '-oscuro' : ''}${flag('texto-grande') ? '-grande' : ''}${flag('estres') ? '-estres' : ''}${option('nombre') ? `-${option('nombre')}` : ''}`;
const slug = (url) => {
    const { pathname, hash, search } = new URL(url);
    const path = (url.startsWith('file:') ? '' : pathname) + search + hash; // el hash cuenta: muchas SPA navegan con él
    return path.replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '') || (url.startsWith('file:') ? 'pagina' : 'inicio');
};

async function inspect(url, size) {
    const context = await contextFor(size);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text().slice(0, 160)));
    const name = `${slug(url)}-${size}${suffix}`;
    const fold = join(out, `${name}.png`);
    const full = join(out, `${name}-entera.png`);
    try {
        await open(page, url);
        if (actionCode) await page.waitForTimeout(wait);
        if (flag('sin-conexion')) await context.setOffline(true);
        if (actionCode) await act(page);
        if (flag('estres')) {
            await page.waitForTimeout(wait);
            await page.evaluate(stress);
        }
        const still = await settle(page);
        await page.screenshot({ path: fold });
        const issues = await page.evaluate(measure, { touch: SIZES[size].touch });
        if (!still) issues.push({ id: 'no-se-queda-quieta', level: 'MIRAR', count: 1, note: 'sigue moviéndose; la captura puede estar a medias', examples: [] });
        if (flag('tramos')) return { url, size, shots: [await strips(page, size, name)], issues };
        if (!actionCode) await scrollThrough(page);
        const tall = await page.evaluate(() => document.documentElement.scrollHeight > innerHeight * 1.15);
        if (tall) await page.screenshot({ path: full, fullPage: true });
        if (!actionCode) { // tras recorrerla ya está lo que entra con el desplazamiento
            const later = await page.evaluate(measure, { touch: SIZES[size].touch });
            later.filter((x) => !issues.some((y) => y.id === x.id)).forEach((x) => issues.push(x));
        }
        if (errors.length) issues.push({ id: 'error-de-consola', level: 'FALLA', count: errors.length, note: '', examples: [...new Set(errors)].slice(0, 5) });
        return { url, size, shots: tall ? [fold, full] : [fold], issues };
    } finally {
        await context.close();
    }
}

async function sheet(context, path, images, { columns, cell }) {
    const page = await context.newPage();
    await page.setViewportSize({ width: columns * (cell + 12) + 12, height: 800 });
    await page.setContent(`<body style="margin:0;padding:12px;background:#333;display:grid;grid-template-columns:repeat(${columns},${cell}px);gap:12px;font:14px sans-serif;color:#fff">${images
        .map(({ data, label }) => `<figure style="margin:0"><img src="data:image/jpeg;base64,${data}" style="width:100%;display:block"><figcaption style="padding:4px 0">${label}</figcaption></figure>`)
        .join('')}</body>`);
    await page.screenshot({ path, fullPage: true });
    return path;
}

async function strips(page, size, name) {
    const narrow = SIZES[size].width < 600;
    const { total, view } = await page.evaluate(() => ({ total: document.documentElement.scrollHeight, view: innerHeight }));
    const count = Math.min(narrow ? 10 : 8, Math.max(1, Math.ceil(total / (view * 0.85))));
    const images = [];
    for (let i = 0; i < count; i++) {
        const top = count === 1 ? 0 : Math.round(((total - view) * i) / (count - 1));
        await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), top);
        await page.waitForTimeout(700);
        images.push({ data: (await page.screenshot({ type: 'jpeg', quality: 80, scale: 'css' })).toString('base64'), label: `${top} px` });
    }
    return sheet(page.context(), join(out, `${name}-tramos.png`), images, narrow ? { columns: Math.min(5, count), cell: 300 } : { columns: Math.min(2, count), cell: 800 });
}

/** Recargar a media página rompe disparadores que solo se probaron desde arriba. */
async function reloadHalfway(url) {
    const context = await contextFor('laptop');
    try {
        const page = await context.newPage();
        await open(page, url);
        const tall = await page.evaluate(() => {
            const room = document.documentElement.scrollHeight - innerHeight;
            scrollTo({ top: room * 0.6, behavior: 'instant' });
            return room > 200;
        });
        if (!tall) return { url, size: 'recarga', shots: [], issues: [] };
        await page.waitForTimeout(500);
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));
        await page.reload({ waitUntil: 'load' });
        await page.waitForTimeout(wait);
        const issues = errors.length ? [{ id: 'error-al-recargar-a-media-pagina', level: 'FALLA', count: errors.length, note: '', examples: [...new Set(errors)] }] : [];
        return { url, size: 'recarga', shots: [], issues };
    } finally {
        await context.close();
    }
}

/** Con movimiento reducido, el contenido visible debe ser el mismo. */
async function compareReduced(url) {
    const read = async (reducedMotion) => {
        const context = await contextFor('laptop', { reducedMotion });
        try {
            const page = await context.newPage();
            await open(page, url);
            await settle(page);
            await scrollThrough(page);
            return await page.evaluate(() => [...document.querySelectorAll('h1,h2,h3,p,button,a,label,input,td,li')]
                .filter((el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
                .map((el) => `${el.tagName}:${(el.innerText || el.name || '').trim().slice(0, 40)}`));
        } finally {
            await context.close();
        }
    };
    const [normal, reduced] = await Promise.all([read('no-preference'), read('reduce')]);
    const seen = new Set(reduced);
    const lost = [...new Set(normal)].filter((item) => !seen.has(item));
    const issues = lost.length
        ? [{ id: 'oculto-con-movimiento-reducido', level: 'FALLA', count: lost.length, note: 'se ve con animación y no sin ella', examples: lost.slice(0, 6) }]
        : [];
    return { url, size: 'movimiento-reducido', shots: [], issues };
}

/** Si un ojo notaría la diferencia entre dos capturas. Un píxel suelto que cambia un punto de tono no cuenta. */
function looksDifferent(page, one, two) {
    return page.evaluate(async (images) => {
        const [a, b] = await Promise.all(images.map(async (data) => {
            const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
            const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
            ctx.drawImage(bitmap, 0, 0);
            return ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
        }));
        let changed = 0;
        for (let i = 0; i < a.length; i += 4) {
            if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40) changed++;
        }
        return changed >= 12;
    }, [one.toString('base64'), two.toString('base64')]);
}

/** Recorre con Tab como quien no usa ratón. El foco se ve si la zona cambia al quitarlo. */
async function tabThrough(url, size) {
    const context = await contextFor(size, { reducedMotion: 'reduce', deviceScaleFactor: 1 });
    try {
        const page = await context.newPage();
        await open(page, url);
        if (actionCode) await act(page);
        await settle(page);
        await page.evaluate(() => document.activeElement?.blur());
        const judge = await context.newPage(); // aparte: la página revisada puede prohibir fetch de datos
        await page.bringToFront();
        const lists = { 'foco-invisible': [], 'foco-tapado': [], 'foco-fuera-de-pantalla': [] };
        const shots = [];
        const seen = new Set();
        let trapped = '';
        let repeated = 0;
        const deadline = Date.now() + 25_000;
        for (let i = 0; i < 40 && Date.now() < deadline; i++) {
            await page.keyboard.press('Tab');
            const now = await page.evaluate(() => {
                let el = document.activeElement;
                while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
                if (!el || el === document.body || el === document.documentElement) return null;
                window.__focusIds ??= new WeakMap();
                if (!window.__focusIds.has(el)) window.__focusIds.set(el, (window.__focusCount = (window.__focusCount ?? 0) + 1));
                // Un radio o casilla oculto enseña el foco en su etiqueta
                const own = el.getBoundingClientRect();
                const box = own.width < 4 || Number(getComputedStyle(el).opacity) === 0 ? (el.labels?.[0] ?? el.parentElement).getBoundingClientRect() : own;
                const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
                const label = (el.getAttribute('aria-label') || el.innerText || el.labels?.[0]?.innerText || el.name || '').trim().replace(/\s+/g, ' ').slice(0, 40);
                return {
                    id: window.__focusIds.get(el),
                    name: `<${el.tagName.toLowerCase()}> "${label}"`,
                    box: { x: box.x, y: box.y, width: box.width, height: box.height },
                    out: box.width < 2 || box.bottom < 0 || box.right < 0 || box.top > innerHeight || box.left > innerWidth,
                    covered: !!hit && !el.contains(hit) && !hit.contains(el) && !el.labels?.[0]?.contains(hit),
                };
            });
            if (!now) break; // salió al navegador: vuelta completa
            if (seen.has(now.id)) {
                repeated++;
                if (repeated > 3) { if (seen.size < 4 && !(await page.evaluate(() => !!document.querySelector('dialog[open], [aria-modal=true]')))) trapped = now.name; break; }
                continue;
            }
            seen.add(now.id);
            if (now.out) { lists['foco-fuera-de-pantalla'].push(now.name); continue; }
            if (now.covered) lists['foco-tapado'].push(now.name);
            const view = SIZES[size];
            const x = Math.max(0, Math.floor(now.box.x - 8));
            const y = Math.max(0, Math.floor(now.box.y - 8));
            const clip = { x, y, width: Math.min(view.width - x, Math.ceil(now.box.width + 16)), height: Math.min(view.height - y, Math.ceil(now.box.height + 16)) };
            if (clip.width < 2 || clip.height < 2) continue;
            const grab = () => page.screenshot({ clip, caret: 'hide', animations: 'disabled' });
            const focused = await grab();
            if (shots.length < 12) shots.push({ data: (await page.screenshot({ type: 'jpeg', quality: 70 })).toString('base64'), label: `${seen.size}. ${now.name.replace(/[<>]/g, '')}` });
            await page.evaluate(() => { window.__last = document.activeElement; window.__last.blur(); });
            const plain = await grab();
            await page.evaluate(() => window.__last.focus({ preventScroll: true, focusVisible: true }));
            if (!(await looksDifferent(judge, focused, plain))) lists['foco-invisible'].push(now.name);
        }
        const issues = Object.entries(lists).filter(([, list]) => list.length).map(([id, list]) => ({ id, level: id === 'foco-invisible' ? 'FALLA' : 'MIRAR', count: list.length, note: 'al recorrer con Tab', examples: [...new Set(list)] }));
        if (trapped) issues.push({ id: 'foco-atrapado', level: 'FALLA', count: 1, note: 'Tab no sale de aquí', examples: [trapped] });
        if (!seen.size) issues.push({ id: 'nada-recibe-foco', level: 'FALLA', count: 1, note: 'la página no se puede usar con teclado', examples: [] });
        const path = shots.length ? [await sheet(context, join(out, `${slug(url)}-${size}-tabulador${suffix}.png`), shots, { columns: 3, cell: 460 })] : [];
        return { url, size: `tabulador (${size}, ${seen.size} paradas)`, shots: path, issues };
    } finally {
        await context.close();
    }
}

/** Equipo y red modestos. Un ordenador de desarrollo esconde todo esto. */
async function slowDevice(url) {
    const context = await contextFor('telefono');
    try {
        const page = await context.newPage();
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 90_000 });
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        const weights = new Map();
        const names = new Map();
        const plain = []; // texto que el servidor manda sin comprimir
        cdp.on('Network.responseReceived', ({ requestId, response }) => {
            names.set(requestId, response.url);
            const headers = Object.keys(response.headers).map((key) => key.toLowerCase());
            if (response.url.startsWith('http') && /javascript|css|html|json|svg/.test(response.mimeType) && !headers.includes('content-encoding')) plain.push(requestId);
        });
        cdp.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => weights.set(requestId, encodedDataLength));
        await page.addInitScript(() => {
            window.__slow = { lcp: 0, cls: 0, blocked: 0, longest: 0, moved: [] };
            const watch = (type, use) => new PerformanceObserver((list) => list.getEntries().forEach(use)).observe({ type, buffered: true });
            const name = (el) => (el?.tagName ? `<${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : typeof el.className === 'string' && el.className ? `.${el.className.split(' ')[0]}` : ''}>` : '');
            watch('largest-contentful-paint', (e) => { __slow.lcp = e.startTime; __slow.what = name(e.element); });
            watch('layout-shift', (e) => { if (!e.hadRecentInput) { __slow.cls += e.value; __slow.moved.push(...(e.sources ?? []).map((s) => name(s.node))); } });
            watch('longtask', (e) => { __slow.blocked += Math.max(0, e.duration - 50); __slow.longest = Math.max(__slow.longest, e.duration); });
        });
        await page.goto(url, { waitUntil: 'load', timeout: 60_000 });
        await page.waitForTimeout(4000);
        const slow = await page.evaluate(() => {
            const big = [...document.images].filter((img) => img.naturalWidth > 200 && img.clientWidth && img.naturalWidth > img.clientWidth * devicePixelRatio * 1.6)
                .map((img) => `${img.src.split('/').pop().slice(0, 60)} mide ${img.naturalWidth} px y se ve a ${img.clientWidth}`);
            return { ...window.__slow, big };
        });
        const heavy = [...weights].map(([id, size]) => [names.get(id) ?? '', size]).sort((a, b) => b[1] - a[1]);
        const kb = Math.round(heavy.reduce((sum, [, size]) => sum + size, 0) / 1024);
        let wasted = 0;
        for (const id of plain.filter((id) => weights.get(id) > 10_000)) {
            const reply = await cdp.send('Network.getResponseBody', { requestId: id }).catch(() => null);
            if (reply) wasted += Math.max(0, weights.get(id) - gzipSync(Buffer.from(reply.body, reply.base64Encoded ? 'base64' : 'utf8')).length);
        }
        wasted = Math.round(wasted / 1024);
        const issues = [];
        const add = (id, bad, note, examples) => bad && issues.push({ id, level: 'MIRAR', count: 1, note, examples });
        add('servidor-sin-comprimir', wasted > 50, `con gzip bajarían ${wasted} KB menos y saldría antes: mide detrás de un servidor que comprima, o cuéntalo al leer lo demás`, []);
        add('tarda-en-verse', slow.lcp > 2500, `lo principal aparece a los ${(slow.lcp / 1000).toFixed(1)} s; objetivo 2,5`, [slow.what].filter(Boolean));
        add('salta-al-cargar', slow.cls > 0.1, `salto acumulado ${slow.cls.toFixed(2)}; objetivo 0,1`, [...new Set(slow.moved.filter(Boolean))].slice(0, 5));
        add('se-bloquea', slow.blocked > 600, `${Math.round(slow.blocked)} ms sin responder, el peor de ${Math.round(slow.longest)} ms. Con WebGL cuenta de más: aquí va sin tarjeta gráfica`, []);
        add('pesa-mucho', kb > 1500, `${kb} KB`, heavy.slice(0, 5).map(([name, size]) => `${Math.round(size / 1024)} KB  ${name.split('/').pop().slice(0, 70)}`));
        const js = Math.round(heavy.filter(([name]) => /\.m?js(?:\?|$)/.test(name)).reduce((sum, [, size]) => sum + size, 0) / 1024);
        const fonts = heavy.filter(([name]) => /\.woff2?(?:\?|$)/.test(name));
        add('mucho-javascript', js > 350, `${js} KB; cargar aparte lo que no hace falta para la primera pantalla`, []);
        add('muchas-letras', fonts.length > 4, `${fonts.length} archivos de letra`, fonts.map(([name]) => name.split('/').pop().slice(0, 60)));
        add('imagen-de-mas', slow.big.length > 0, 'servir la medida que se ve', slow.big.slice(0, 5));
        const summary = `lento: visible en ${(slow.lcp / 1000).toFixed(1)} s · salto ${slow.cls.toFixed(2)} · bloqueo ${Math.round(slow.blocked)} ms · ${kb} KB (${js} de JavaScript)`;
        return { url, size: 'lento', shots: [], issues, summary };
    } finally {
        await context.close();
    }
}

async function film(url, size) {
    const context = await contextFor(size, { deviceScaleFactor: 1 });
    try {
        const page = await context.newPage();
        const cdp = await context.newCDPSession(page);
        const frames = [];
        cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
            frames.push({ data, at: metadata.timestamp * 1000 });
            cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
        });
        const start = () => cdp.send('Page.startScreencast', { format: 'jpeg', quality: 70, everyNthFrame: 1 });
        const times = option('tiempos', '0,100,200,350,500,700,900,1200,1600,2200').split(',').map(Number);
        const last = Math.max(...times);

        // first-paint y no first-contentful-paint: este último no cuenta lo que nace transparente
        let zero;
        if (actionCode) {
            await open(page, url);
            await settle(page);
            if (flag('sin-conexion')) await context.setOffline(true);
            await start();
            await page.waitForTimeout(150);
            zero = await act(page);
        } else {
            // Arrancar en frío se come el principio de la animación. Se calienta con una página vacía
            // del mismo origen: cargar la real gastaría las entradas que solo se ven una vez.
            await page.route(url, (route) => route.fulfill({ contentType: 'text/html', body: '<body>.</body>' }), { times: 1 });
            await page.goto(url);
            await start();
            await page.waitForTimeout(400);
            await page.goto(url, { waitUntil: 'load', timeout: 30_000 });
            zero = await page.evaluate(() => new Promise((done) => {
                const read = () => {
                    const paint = performance.getEntriesByName('first-paint')[0];
                    if (paint || performance.now() > 8000) done(performance.timeOrigin + (paint?.startTime ?? 0));
                    else requestAnimationFrame(read);
                };
                read();
            }));
        }
        await page.waitForTimeout(last + 300);
        await cdp.send('Page.stopScreencast').catch(() => {});

        if (!frames.length) throw new Error('No se grabó ningún fotograma');
        // El navegador solo manda fotograma cuando algo cambia: vale el último anterior a cada instante
        const picks = times.map((ms) => ({ ms, frame: frames.filter((f) => f.at <= zero + ms + 8).at(-1) ?? frames[0] }));
        const narrow = SIZES[size].width < 600;
        const path = join(out, `${slug(url)}-${size}-pelicula${actionCode ? '-accion' : ''}${suffix}.png`);
        await sheet(context, path, picks.map((p) => ({ data: p.frame.data, label: `${p.ms} ms` })), narrow ? { columns: Math.min(5, picks.length), cell: 260 } : { columns: 3, cell: 520 });
        return { url, size, shots: [path], issues: [], frames: frames.length };
    } finally {
        await context.close();
    }
}

/** De tres en tres: más a la vez falsea tiempos y carga el equipo. */
async function pool(jobs, limit = 3) {
    const results = [];
    const queue = jobs.entries();
    await Promise.all(Array.from({ length: Math.min(limit, jobs.length) }, async () => {
        for (const [i, job] of queue) {
            results[i] = await job().catch((error) => ({ failed: String(error.message).split('\n')[0] }));
        }
    }));
    return results;
}

let results;
try {
    if (option('entrar')) await signIn();
    if (flag('pelicula')) {
        const filmSizes = option('tamanos') ? sizes : ['laptop', 'telefono'];
        results = await pool(routes.flatMap((url) => filmSizes.map((size) => () => film(url, size))), 1); // de una en una para no falsear el tiempo
    } else if (flag('tabulador')) {
        const own = option('tamanos') ? sizes : ['laptop'];
        results = await pool(routes.flatMap((url) => own.map((size) => () => tabThrough(url, size))));
    } else if (flag('lento')) {
        results = await pool(routes.map((url) => () => slowDevice(url)), 1); // sola, para no falsear la medida
    } else {
        results = await pool(routes.flatMap((url) => [...sizes.map((size) => () => inspect(url, size)), ...(actionCode || flag('tramos') || flag('estres') ? [] : [() => compareReduced(url), () => reloadHalfway(url)])]));
    }
} catch (error) {
    console.error(error.message);
    await browser.close();
    process.exit(2);
}
await browser.close();

let failures = 0;
for (const url of routes) {
    const own = results.filter((r) => r.url === url);
    console.log(`\n== ${slug(url)}`);
    own.flatMap((r) => r.shots).forEach((path) => console.log(`   captura: ${path}`));
    own.filter((r) => r.summary).forEach((r) => console.log(`   ${r.summary}`));

    // El mismo problema en varios tamaños se cuenta una vez
    const merged = new Map();
    for (const { size, issues } of own) {
        for (const issue of issues) {
            const entry = merged.get(issue.id) ?? { ...issue, sizes: [], examples: new Set() };
            entry.sizes.push(size);
            issue.examples.forEach((example) => entry.examples.add(example));
            merged.set(issue.id, entry);
        }
    }
    if (!merged.size && own.length && !flag('pelicula')) console.log('   sin problemas medibles');
    for (const issue of [...merged.values()].sort((x, y) => x.level.localeCompare(y.level))) {
        if (issue.level === 'FALLA') failures++;
        console.log(`   ${issue.level}  ${issue.id}${issue.note ? ` (${issue.note})` : ''}  en ${issue.sizes.join(', ')}`);
        [...issue.examples].slice(0, 8).forEach((example) => console.log(`        ${example}`));
    }
}
for (const { failed } of results.filter((r) => r.failed)) {
    failures++;
    console.log(`\nNO SE PUDO REVISAR: ${failed}`);
}
if (!flag('pelicula')) {
    writeFileSync(join(out, 'informe.json'), JSON.stringify(results, null, 2));
    console.log(`\n${failures} fallas.${flag('lento') ? '' : ' Ahora abre las capturas: medir no es mirar.'}`);
}
process.exitCode = failures ? 1 : 0;
