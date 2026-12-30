#!/usr/bin/env node
/**
 * Busca en el código señales de interfaz genérica y errores típicos.
 * Uso: node detectar.mjs <carpeta|archivo...> [--json] [--max N]
 *
 * FALLA  = casi siempre es un error. Código de salida 1.
 * MIRAR  = puede ser una decisión. Hay que mirarlo.
 * Para aceptar una línea: comentario "fachada-ok: motivo" en ella o en la anterior.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const args = process.argv.slice(2);
const json = args.includes('--json');
const maxIndex = args.indexOf('--max');
const max = maxIndex >= 0 ? Number(args[maxIndex + 1]) : 5;
const targets = args.filter((arg, i) => !arg.startsWith('--') && (maxIndex < 0 || i !== maxIndex + 1));

if (targets.length === 0) {
    console.log('Uso: node detectar.mjs <carpeta|archivo...> [--json] [--max N]');
    process.exit(2);
}

const MARKUP = ['.vue', '.jsx', '.tsx', '.svelte', '.html', '.php', '.astro'];
const STYLE = ['.css', '.scss', '.less'];
const SCRIPT = ['.js', '.ts', '.mjs'];
const SKIP = new Set(['node_modules', 'vendor', 'dist', 'build', '.git', '.next', '.nuxt', '.output', 'storage', 'coverage', 'wayfinder', '.svelte-kit', 'android', 'ios']);

const FONTS = 'Inter|Poppins|Space Grotesk|Outfit|Plus Jakarta Sans|DM Sans|Playfair Display|Fraunces|Instrument Serif|Cormorant(?: Garamond)?';

/** on: m = marcado, s = estilos, j = scripts */
const RULES = [
    // Errores
    { id: 'zoom-bloqueado', level: 'FALLA', on: 'm', re: /user-scalable\s*=\s*(?:no|0)|maximum-scale\s*=\s*1(?!\d)/i, fix: 'Nunca bloquear el zoom; campos a 16 px' },
    { id: 'transicion-total', level: 'MIRAR', on: 'msj', re: /transition(?:-property)?\s*:\s*all\b|\btransition-all\b/, fix: 'Nombrar las propiedades que cambian' },
    { id: 'nace-de-cero', level: 'MIRAR', on: 'msj', re: /scale\(0\)|\bscale\s*:\s*0\s*[,}]|\bscale-0\b/, fix: 'Partir de 0.95 con opacidad' },
    { id: 'altura-vh', level: 'FALLA', on: 'msj', re: /\b(?:min-)?h-screen\b|(?:min-)?height\s*:\s*100vh/, fix: '100dvh en apps, 100svh en portadas' },
    { id: 'scroll-manual', level: 'MIRAR', on: 'mj', re: /addEventListener\(\s*['"`]scroll['"`]/, fix: 'IntersectionObserver, ScrollTrigger o animation-timeline. Vale si es pasivo, solo anota un destino y el trabajo va en requestAnimationFrame' },
    { id: 'fuente-remota', level: 'MIRAR', on: 'ms', re: /fonts\.googleapis\.com/, fix: 'Alojar la fuente en el proyecto' },
    { id: 'entrada-lenta', level: 'MIRAR', on: 'msj', re: /(?:transition|animation)[^;{}]*\bease-in\b(?!-)|(?:^|\s|["'`])ease-in(?=\s|["'`])/, fix: 'ease-out para entrar y responder' },
    { id: 'relleno', level: 'FALLA', on: 'm', re: /lorem ipsum|john doe|jane doe|\bacme\b/i, fix: 'Contenido inventado pero propio del oficio' },
    { id: 'enlace-muerto', level: 'FALLA', on: 'm', re: /href=["']#["']/, fix: 'Destino real o quitarlo' },

    // Velocidad
    { id: 'anima-maquetacion', level: 'MIRAR', on: 'ms', re: /transition(?:-property)?\s*:[^;{}]*\b(?<!-)(?:width|height|top|left|right|bottom|margin|padding)\b|\btransition-\[(?:width|height|top|left|margin|padding)/, fix: 'transform, opacity o clip-path; para altura, grid-template-rows' },
    { id: 'libreria-entera', level: 'MIRAR', on: 'mj', re: /import\s+(?:\*\s+as\s+THREE|_|lodash|moment)\b[^;]*from\s*['"](?:three|lodash|moment)['"]/, fix: 'Importar solo lo que se usa, o cargarlo aparte con import()' },
    { id: 'imagen-sin-medida', level: 'MIRAR', on: 'm', re: /<img\b(?=[^>]*>)(?![^>]*(?:\bwidth=|\bsize-|\bw-\S+[^>]*\bh-|aspect-))[^>]*>/i, fix: 'width y height, para que la página no salte al cargar' },

    // Orden
    { id: 'registro-olvidado', level: 'MIRAR', on: 'mj', re: /\bconsole\.(?:log|debug)\(|\bdebugger\b/, fix: 'Quitarlo antes de entregar' },

    // Inercia visual
    { id: 'degradado-morado', level: 'MIRAR', on: 'ms', re: /\b(?:from|via|to)-(?:purple|violet|indigo|fuchsia)-\d+|gradient\([^)]*(?:#(?:6366f1|8b5cf6|7c3aed|a855f7|4f46e5|667eea|764ba2)|purple|violet|indigo)/i, fix: 'Un color sacado del oficio' },
    { id: 'texto-degradado', level: 'MIRAR', on: 'ms', re: /bg-clip-text|background-clip\s*:\s*text/, fix: 'Peso, tamaño o color sólido' },
    { id: 'franja-lateral', level: 'MIRAR', on: 'ms', re: /\bborder-[ls]-(?:[2348]|\[)|border-(?:left|inline-start)\s*:\s*(?:[3-9]|\d\d)px/, fix: 'Fondo teñido, o icono y texto' },
    { id: 'antetitulo', level: 'MIRAR', on: 'ms', re: /\buppercase\b[^"'`]*\btracking-(?:wide|wider|widest|\[)|\btracking-(?:wide|wider|widest|\[)[^"'`]*\buppercase\b|text-transform\s*:\s*uppercase/, fix: 'Quitar la etiqueta en mayúsculas o escribirla normal' },
    { id: 'vidrio', level: 'MIRAR', on: 'ms', re: /backdrop-blur|backdrop-filter\s*:\s*blur/, fix: 'Superficie sólida salvo que algo pase por debajo' },
    { id: 'flota-al-pasar', level: 'MIRAR', on: 'm', re: /hover:(?:-translate-y|scale-1)/, fix: 'Cambio de fondo o borde, solo en lo que se pulsa' },
    { id: 'fuente-de-siempre', level: 'MIRAR', on: 'msj', re: new RegExp(`(?:font-family|--font-[\\w-]+)\\s*:\\s*["']?(?:${FONTS})\\b|family=(?:${FONTS.replaceAll(' ', '\\+')})\\b`), fix: 'Elegir por carácter; ver direccion.md' },
    { id: 'tres-iguales', level: 'MIRAR', on: 'm', re: /\b(?:md|lg):grid-cols-[34]\b/, fix: '¿De verdad las tres o cuatro cosas importan igual?' },
    { id: 'pulso', level: 'MIRAR', on: 'm', re: /\banimate-(?:pulse|ping|bounce)\b/, fix: 'Solo si comunica un estado real' },
    { id: 'emoji', level: 'MIRAR', on: 'm', re: /[\u{1F300}-\u{1FAFF}\u{2728}\u{2705}\u{26A1}\u{2B50}]/u, fix: 'Icono de la librería del proyecto' },
    { id: 'raya-larga', level: 'MIRAR', on: 'm', re: />[^<>{}]*—[^<>{}]*</, fix: 'Punto, coma o paréntesis' },
    { id: 'frase-hecha', level: 'MIRAR', on: 'mj', re: /siguiente nivel|todo en un solo lugar|potencia tu|sin esfuerzo|bienvenido de (?:nuevo|vuelta)|algo sali[oó] mal|soluci[oó]n integral|next level|seamless|unleash|supercharge|welcome back|something went wrong/i, fix: 'Decir qué hace, con las palabras del oficio' },
];

const SUPPRESS = /fachada-ok/;
const findings = [];
const stats = { files: 0, animates: false, gsap: [], reduced: false, hoverRaw: [], long: [], loose: [], focusKilled: [], focusVisible: false };

function walk(path) {
    const info = statSync(path);
    if (info.isFile()) {
        return [path];
    }
    return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
        if (SKIP.has(entry.name) || entry.isSymbolicLink()) {
            return [];
        }
        return entry.isDirectory() || entry.isFile() ? walk(join(path, entry.name)) : [];
    });
}

function kindOf(file) {
    const ext = extname(file);
    if (/\.min\.|\.d\.ts$|\.(?:test|spec)\./.test(file)) return '';
    if (MARKUP.includes(ext)) return ext === '.php' && !file.endsWith('.blade.php') ? '' : 'msj';
    if (STYLE.includes(ext)) return 's';
    if (SCRIPT.includes(ext)) return 'j';
    return '';
}

/** Blanquea comentarios conservando los saltos, para no acusar a lo que solo se menciona. */
function withoutComments(text) {
    const blank = (match) => match.replace(/[^\n]/g, ' ');
    return text
        .replace(/\/\*[\s\S]*?\*\//g, blank)
        .replace(/<!--[\s\S]*?-->/g, blank)
        .replace(/\{\{--[\s\S]*?--\}\}/g, blank)
        .replace(/(^|\s)\/\/[^\n]*/g, blank);
}

for (const file of new Set(targets.flatMap(walk))) {
    const kind = kindOf(file);
    if (!kind) continue;

    const raw = readFileSync(file, 'utf8');
    if (raw.length > 1_500_000) continue;
    stats.files++;

    const rawLines = raw.split('\n');
    const code = withoutComments(raw);
    const lines = code.split('\n');
    const name = relative(process.cwd(), file) || file;

    lines.forEach((line, i) => {
        if (line.length > 5000 || SUPPRESS.test(rawLines[i]) || SUPPRESS.test(rawLines[i - 1] ?? '')) return;
        for (const rule of RULES) {
            if (![...rule.on].some((k) => kind.includes(k))) continue;
            if (rule.re.test(line)) findings.push({ ...rule, re: undefined, file: name, line: i + 1, text: line.trim().slice(0, 110) });
        }
    });

    // Orden: una página suelta .html es una muestra; en un componente sí se exige
    if (/\.(?:vue|[jt]sx|svelte|astro|blade\.php)$/.test(file) && !/[\\/]components[\\/]ui[\\/]/.test(file)) {
        if (rawLines.length > 300) stats.long.push([name, rawLines.length]);
        const loose = lines.filter((line, i) => /#[0-9a-f]{6}\b|\b(?:rgb|hsl|oklch)a?\(\s*\d/i.test(line) && !/--[\w-]+\s*:/.test(line) && !SUPPRESS.test(rawLines[i])).length;
        if (loose >= 3) stats.loose.push([name, loose]);
    }

    if (/from\s+['"]gsap|gsap\.min\.js|\bgsap\.(?:to|from|timeline)/.test(code)) {
        const cleans = /useGSAP|useGsap|\.revert\(|matchMedia/.test(code) || !/\.(?:vue|[jt]sx|svelte)$/.test(file);
        if (!cleans) stats.gsap.push(name);
    }
    if (/prefers-reduced-motion|useReducedMotion|motion-reduce:|motion-safe:/.test(code)) stats.reduced = true;
    if (/@keyframes|\banimation\s*:|\bgsap\b|motion\/react|animate-(?!none)/.test(code)) stats.animates = true;
    if (/outline\s*:\s*(?:none|0)\b|outline-none/.test(code)) stats.focusKilled.push(name);
    if (/focus-visible|focus:ring|:focus\b/.test(code)) stats.focusVisible = true;
    if (kind !== 'j' && /:hover\b[^{]*\{[^}]*(?:transform|scale|translate)/.test(code) && !/hover:\s*hover/.test(code)) stats.hoverRaw.push(name);
}

const add = (id, level, file, fix) => findings.push({ id, level, file, line: 0, text: '', fix });
stats.gsap.forEach((file) => add('gsap-sin-limpiar', 'FALLA', file, 'useGSAP, useGsap o revert() al desmontar'));
stats.hoverRaw.forEach((file) => add('hover-en-tactil', 'MIRAR', file, 'Dentro de @media (hover: hover) and (pointer: fine)'));
stats.long.forEach(([file, count]) => add('componente-largo', 'MIRAR', `${file} (${count} líneas)`, 'Separar pieza visual, datos y partes; ver codigo.md'));
stats.loose.forEach(([file, count]) => add('color-suelto', 'MIRAR', `${file} (${count} líneas)`, 'Llevar el color a un token'));
if (stats.animates && !stats.reduced) add('sin-movimiento-reducido', 'MIRAR', '(todo)', 'Contemplar prefers-reduced-motion si hay animación');
if (stats.focusKilled.length && !stats.focusVisible) add('foco-borrado', 'FALLA', stats.focusKilled[0], 'Diseñar :focus-visible');

if (json) {
    console.log(JSON.stringify({ files: stats.files, findings }, null, 2));
} else {
    const groups = Map.groupBy
        ? Map.groupBy(findings, (f) => `${f.level}|${f.id}`)
        : findings.reduce((map, f) => map.set(`${f.level}|${f.id}`, [...(map.get(`${f.level}|${f.id}`) ?? []), f]), new Map());

    const ordered = [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
    for (const [key, items] of ordered) {
        const [level, id] = key.split('|');
        console.log(`\n${level}  ${id}  x${items.length}  ->  ${items[0].fix}`);
        items.slice(0, max).forEach((f) => console.log(`   ${f.file}${f.line ? `:${f.line}` : ''}  ${f.text}`));
        if (items.length > max) console.log(`   ... y ${items.length - max} más`);
    }
    const fails = findings.filter((f) => f.level === 'FALLA').length;
    console.log(`\n${stats.files} archivos. ${fails} fallas, ${findings.length - fails} por mirar.`);
}

process.exitCode = findings.some((f) => f.level === 'FALLA') ? 1 : 0;
