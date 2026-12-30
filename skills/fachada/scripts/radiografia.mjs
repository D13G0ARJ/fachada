#!/usr/bin/env node
// Radiografía de un proyecto: junta en una página las pistas que dicen de qué va el sistema.
// Solo lee. No interpreta: eso lo hace quien diseña (references/nicho.md).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, extname, join, relative, resolve } from 'node:path';

const root = resolve(process.argv[2] ?? '.');
if (process.argv.includes('--ayuda') || !existsSync(root)) {
    console.log('Uso: node radiografia.mjs <carpeta del proyecto>');
    process.exit(existsSync(root) ? 0 : 1);
}

const SKIP = /^(node_modules|vendor|dist|build|out|coverage|storage|target|venv|env|__pycache__|public[\\/]build|bootstrap|tmp|logs?)$/i;
const CODE = /\.(php|vue|tsx?|jsx?|mjs|svelte|astro|html|py|rb|prisma|sql|css|scss|json|md|kt|dart|cs|ya?ml)$/i;
const MEDIA = /\.(svg|png|jpe?g|webp|avif|ico|woff2?|ttf|otf|mp4)$/i;
const code = [];
const media = [];
const papers = [];
let truncated = false;

(function walk(dir, depth) {
    let entries;
    try {
        entries = readdirSync(dir, { withFileTypes: true });
    } catch {
        return;
    }
    for (const entry of entries) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) {
            if (depth < 9 && !entry.name.startsWith('.') && !SKIP.test(entry.name)) walk(path, depth + 1);
        } else if (/\.(pdf|docx?|xlsx?|pptx?|csv|txt)$/i.test(entry.name) && !/^(robots|humans|requirements|license|llms)/i.test(entry.name)) papers.push(path);
        else if (MEDIA.test(entry.name)) media.push(path);
        else if (CODE.test(entry.name) && !/(\.lock|-lock\.json|\.min\.|\.d\.ts|\.map)/.test(entry.name)) {
            if (code.length >= 4000) truncated = true;
            else if (statSync(path).size < 400_000) code.push(path);
        }
    }
})(root, 0);

const cache = new Map();
const read = (path) => {
    if (!cache.has(path)) cache.set(path, readFileSync(path, 'utf8'));
    return cache.get(path);
};
const rel = (path) => relative(root, path).replaceAll('\\', '/');
const isTest = (path) => /(^|\/)(tests?|spec|__tests__|e2e|docs?)\//i.test(rel(path)) || /\.(test|spec)\./.test(path);
const sources = code.filter((path) => !isTest(path));
const count = (list) => [...list.reduce((map, item) => map.set(item, (map.get(item) ?? 0) + 1), new Map())].sort((a, b) => b[1] - a[1]);
const section = (title, lines, limit = 40) => {
    const list = lines.filter(Boolean);
    if (!list.length) return;
    console.log(`\n## ${title}`);
    list.slice(0, limit).forEach((line) => console.log(`- ${line}`));
    if (list.length > limit) console.log(`- … y ${list.length - limit} más`);
};
const first = (...names) => names.map((name) => join(root, name)).find(existsSync);

// --- Qué es -----------------------------------------------------------------
console.log(`# Radiografía de ${basename(root)}`);
const manifests = ['package.json', 'composer.json'].map((name) => first(name)).filter(Boolean).map((path) => {
    try {
        return JSON.parse(read(path));
    } catch {
        return {};
    }
});
const packages = manifests.flatMap((m) => Object.keys({ ...m.dependencies, ...m.devDependencies, ...m.require }));
const NOTABLE = /^(vue|react|svelte|next|nuxt|astro|@inertiajs|laravel\/framework|livewire|filament|.*(adminlte|coreui|tabler)|bootstrap$|express|fastify|@nestjs\/core|electron|@capacitor|expo|react-native|tailwindcss|shadcn|reka-ui|@radix|@headlessui|primevue|vuetify|@mui|gsap|motion|framer-motion|three|lenis|chart|apexcharts|echarts|d3|leaflet|mapbox|maplibre|@fontsource|lucide|@tabler|pinia|.*(barcode|qr|escpos|printer|dompdf|excel|stripe|paypal|whatsapp|baileys|openai|anthropic|pusher|reverb|socket))/i;
section('Qué es', [
    ...manifests.map((m) => m.description && !/skeleton application/i.test(m.description) && `Descripción: ${m.description}`),
    packages.length && `Piezas: ${[...new Set(packages.filter((name) => NOTABLE.test(name)))].slice(0, 40).join(', ')}`,
    ...['CLAUDE.md', 'DESIGN.md', 'PRODUCT.md', '.fachada/nicho.md'].map((name) => first(name) && `Existe ${name}: léelo entero`),
]);
const readme = first('README.md', 'readme.md');
if (readme) {
    const text = read(readme).split('\n').map((line) => line.trim()).filter((line) => line && !/^(!\[|<|\[!|```|---)/.test(line)).slice(0, 14);
    section('README, el principio', text.map((line) => line.slice(0, 220)), 14);
}

section('Documentos del cliente (léelos: suelen explicar el negocio mejor que el código)', papers.map(rel), 15);

const manuals = code.filter((path) => /\.md$/i.test(path) && !/^(readme|changelog|license|contributing|claude|agents|design|security|code_of_conduct)/i.test(basename(path)) && rel(path).split('/').length <= 3);
section('Otros escritos del proyecto (manuales, notas)', manuals.map((path) => `${rel(path)} (${Math.round(statSync(path).size / 1024)} KB)`), 12);
const apps = code.filter((path) => /^(package|composer)\.json$/.test(basename(path))).map((path) => rel(path).split('/').slice(0, -1).join('/')).filter(Boolean);
if (apps.length) section('Más de una aplicación dentro: averigua cuál está viva antes de tocar', [...new Set(apps)]);

// --- Qué guarda -------------------------------------------------------------
const PLUMBING = /^(users?_?(roles|permissions)?|password_reset.*|sessions?|cache.*|jobs?|job_batches|failed_jobs|migrations|personal_access_tokens|passkeys|roles?|permissions?|model_has_.*|role_has_.*|telescope.*|activity_log|processed_requests|media|notifications|oauth.*|accounts|verification.*)$/i;
const tables = new Map();
const addTable = (name, columns) => {
    const clean = columns.filter((column) => column && !/^(id|created_at|updated_at|deleted_at|createdAt|updatedAt|remember_token)$/.test(column));
    tables.set(name, [...new Set([...(tables.get(name) ?? []), ...clean])]);
};
for (const path of sources) {
    const text = read(path);
    if (path.endsWith('.php') && text.includes('Schema::')) {
        for (const [, name, body] of text.matchAll(/Schema::(?:create|table)\(\s*['"](\w+)['"][\s\S]*?\{([\s\S]*?)\n\s*\}\);/g)) {
            addTable(name, [...body.matchAll(/\$table->(\w+)\(\s*['"](\w+)['"]/g)].filter(([, method]) => !/^(drop|index|unique|primary|rename|foreign$)/.test(method)).map((m) => m[2]));
        }
    } else if (path.endsWith('.prisma')) {
        for (const [, name, body] of text.matchAll(/^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm)) addTable(name, [...body.matchAll(/^\s+(\w+)\s+\w/gm)].map((m) => m[1]));
    } else if (/CREATE TABLE/i.test(text)) {
        for (const [, name, body] of text.matchAll(/CREATE TABLE(?: IF NOT EXISTS)?\s+[`"[]?(?:\w+[`"\]]?\.[`"[]?)?(\w+)[`"\]]?\s*\(([\s\S]*?)\)\s*(?:;|`|"|'|ENGINE)/gi)) {
            addTable(name, [...body.matchAll(/(?:^|,)\s*[`"[]?(\w+)[`"\]]?\s+(?:\w)/gm)].map((m) => m[1]).filter((c) => !/^(primary|foreign|unique|constraint|check|key|index|references)$/i.test(c)));
        }
    } else if (/\b(pgTable|sqliteTable|mysqlTable)\(/.test(text)) {
        for (const [, name, body] of text.matchAll(/(?:pg|sqlite|mysql)Table\(\s*['"](\w+)['"]\s*,\s*\{([\s\S]*?)\n\}/g)) addTable(name, [...body.matchAll(/^\s+(\w+):/gm)].map((m) => m[1]));
    } else if (/new\s+(mongoose\.)?Schema\(/.test(text)) {
        addTable(basename(path, extname(path)), [...text.matchAll(/^\s{2,4}(\w+):\s*[{[\w]/gm)].map((m) => m[1]));
    } else if (path.endsWith('.py') && /models\.Model/.test(text)) {
        for (const [, name, body] of text.matchAll(/class (\w+)\([^)]*models\.Model[^)]*\):([\s\S]*?)(?=\nclass |$)/g)) addTable(name, [...body.matchAll(/^\s{4}(\w+)\s*=\s*models\./gm)].map((m) => m[1]));
    }
}
const domain = [...tables].filter(([name]) => !PLUMBING.test(name)).sort((a, b) => b[1].length - a[1].length);
section('Qué guarda (lo del negocio, de más a menos campos)', domain.map(([name, columns]) => `**${name}**: ${columns.slice(0, 22).join(', ')}${columns.length > 22 ? '…' : ''}`), 45);
if (!domain.length) {
    const models = sources.filter((path) => /(models?|entities|types|schemas?)\//i.test(rel(path)));
    section('Sin tablas a la vista. Modelos y tipos', models.map(rel), 25);
}

// --- Estados: el ciclo de vida del oficio -----------------------------------
const states = [];
for (const path of sources.filter((p) => !/\.(css|scss|md|json)$/.test(p))) {
    const text = read(path);
    for (const [, name, body] of text.matchAll(/->enum\(\s*['"](\w+)['"]\s*,\s*\[([^\]]+)\]/g)) states.push(`${name}: ${body.replace(/['"\s]+/g, ' ').trim()}`);
    for (const [, name, body] of text.matchAll(/\benum\s+(\w+)[^{]{0,40}\{([\s\S]{0,900}?)\}/g)) {
        const cases = path.endsWith('.php') ? [...body.matchAll(/case\s+(\w+)/g)].map((m) => m[1]) : [...body.matchAll(/^\s*(\w+)/gm)].map((m) => m[1]);
        if (cases.length > 1) states.push(`${name}: ${cases.slice(0, 14).join(', ')}`);
    }
    for (const [, name, body] of text.matchAll(/type\s+(\w*(?:Status|State|Estado|Kind|Type|Role)\w*)\s*=\s*((?:\s*\|?\s*['"][^'"]+['"])+)/g)) states.push(`${name}: ${body.replace(/['"|\s]+/g, ' ').trim()}`);
}
section('Estados y tipos', [...new Set(states)], 30);

// --- Qué se puede hacer y quién ---------------------------------------------
const routes = [];
for (const path of sources) {
    const text = read(path);
    if (/(^|\/)routes?(\/|\.)/i.test(rel(path)) || /Route::|router\.(get|post)|app\.(get|post)\(/.test(text)) {
        for (const [, method, url] of text.matchAll(/(?:Route::|router\.|app\.|->)(get|post|put|patch|delete|resource|inertia|livewire|view)\(\s*['"`]([^'"`]{1,80})['"`]/g)) if (!/:\/\/|\s|^\w+\.\w+$/.test(url)) routes.push(`${url.replace(/^(?!\/)/, '/')} (${method})`);
        for (const [, url] of text.matchAll(/\bpath:\s*['"]([^'"]{1,80})['"]/g)) routes.push(url || '/');
    }
}
const pages = sources.filter((path) => /(^|\/)(pages|views|screens|routes|app)\//i.test(rel(path)) && /\.(vue|tsx|jsx|svelte|astro|blade\.php|html)$/.test(path) && !/\/(components?|partials|layouts?|ui)\//i.test(rel(path)));
section('Pantallas', pages.map(rel), 45);
section('Rutas', [...new Set(routes)], 45);
const abilities = sources.flatMap((path) => [...read(path).matchAll(/['"]((?:ver|crear|editar|eliminar|gestionar|view|create|edit|update|delete|manage|approve|export)[ ._:-][a-zñáéíóú _.-]{3,40})['"]/gi)].map((m) => m[1]));
const roles = sources.filter((path) => /\.(php|ts|js|py|rb|prisma)$/.test(path) && !/blade/.test(path)).flatMap((path) => [...read(path).matchAll(/(?:assignRole|hasRole|syncRoles|role:)\(?\s*\[?\s*['"]([\wÁ-ú -]{3,30})['"]|\b(?:rol|role)['"]?\s*(?:=>|===?|:)\s*['"]([\wÁ-ú -]{3,30})['"]|Role::(?:firstOrCreate|create)\(\s*\[\s*['"]name['"]\s*=>\s*['"]([^'"]{3,30})/gi)].map((m) => m[1] ?? m[2] ?? m[3])).filter((name) => !/^(rol|roles|role|object|string)$/i.test(name));
section('Quién y con qué permisos', [roles.length && `Posibles roles: ${[...new Set(roles)].slice(0, 20).join(', ')}`, abilities.length && `Permisos: ${[...new Set(abilities)].slice(0, 30).join(', ')}`]);

// --- Con qué palabras -------------------------------------------------------
const phrases = [];
for (const path of sources.filter((p) => /\.(vue|tsx|jsx|svelte|astro|blade\.php|html)$/.test(p))) {
    const template = read(path).replace(/<(script|style)[\s\S]*?<\/\1>/g, path.endsWith('sx') ? '$&' : '');
    for (const [, text] of template.matchAll(/>\s*([A-ZÁÉÍÓÚÑ¿¡][^<>{}=;]{2,60}?)\s*</g)) phrases.push(text.replace(/\s+/g, ' '));
    for (const [, text] of template.matchAll(/\b(?:label|title|placeholder|description)=["']([^"'{}]{3,60})["']/g)) phrases.push(text);
}
section('Palabras en pantalla (las más repetidas)', [count(phrases).slice(0, 70).map(([text]) => text).join(' | ')]);

// --- Pistas de uso ----------------------------------------------------------
const CLUES = [
    ['escáner o código de barras', /barcode|c[oó]digo de barras|scanner|\bean13\b/i],
    ['impresora de tiques o etiquetas', /escpos|thermal|tiquetera|ticket(?:era)?[\s_-]?print|@page\s*\{/i],
    ['teclado numérico o PIN', /\bpin(pad|_code|Code)\b|keypad/i],
    ['mapa o ubicación', /leaflet|mapbox|maplibre|geolocation|latitude/i],
    ['cámara o fotos', /getUserMedia|capture=["']environment/i],
    ['sin conexión', /serviceWorker|offlineQueue|indexedDB|workbox/i],
    ['tiempo real', /pusher|laravel-echo|reverb|socket\.io|WebSocket\(/i],
    ['WhatsApp', /whatsapp|baileys/i],
    ['dinero y monedas', /Intl\.NumberFormat|tasa_?(de_)?cambio|exchange_?rate|\bVES\b|\bBs\.?\b/],
    ['tema oscuro', /prefers-color-scheme|\.dark\b|darkMode/],
];
section('Pistas de cómo y dónde se usa', CLUES.map(([label, pattern]) => {
    const hits = sources.filter((path) => !/\.(md|json)$/.test(path) && pattern.test(read(path)));
    return hits.length && `${label}: ${hits.length} archivo(s), p. ej. ${rel(hits[0])}`;
}));

// --- Qué aspecto tiene hoy --------------------------------------------------
const styles = sources.filter((path) => !/welcome\.(blade|vue)/i.test(path)).filter((path) => /\.(css|scss|vue|svelte|astro|html|blade\.php)$/.test(path) || /tailwind\.config/.test(path));
const fonts = styles.flatMap((path) => [...read(path).matchAll(/(?:font-family|--font-[\w-]+)\s*:\s*['"]?([A-Z][\w ]{2,30})/g)].map((m) => m[1].trim()));
const colors = styles.flatMap((path) => [...read(path).matchAll(/#[0-9a-f]{6}\b|oklch\([^)]+\)|hsl\([^)]+\)/gi)].map((m) => m[0].toLowerCase()));
const themes = sources.flatMap((path) => (/\.(vue|tsx|jsx|svelte|html|blade\.php)$/.test(path) ? [...read(path).matchAll(/\b(?:bg|text|from|to|border)-((?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d{2,3})\b/g)].map((m) => m[1]) : []));
const show = (list, n) => count(list).slice(0, n).map(([value, times]) => `${value} ×${times}`).join(', ');
section('Aspecto de hoy', [
    fonts.length && `Letras: ${show(fonts, 8)}`,
    colors.length && `Colores: ${show(colors, 14)}`,
    themes.length && `Tailwind: ${show(themes, 12)}`,
    ...media.filter((path) => /(logo|brand|marca|isotipo|icon|favicon)/i.test(basename(path))).slice(0, 10).map((path) => `Marca: ${rel(path)}`),
    media.length && `Imágenes, vídeos y letras propias: ${media.length}${media.length ? ` (carpetas: ${count(media.map((p) => rel(p).split('/').slice(0, -1).join('/') || '.')).slice(0, 6).map(([dir, n]) => `${dir} ${n}`).join(', ')})` : ''}`,
], 20);

console.log(`\n${code.length} archivos leídos${truncated ? ' (hay más: pásale una subcarpeta)' : ''}. Esto son pistas, no conclusiones: sigue con references/nicho.md.`);
