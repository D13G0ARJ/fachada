#!/usr/bin/env node
// Prepara, monta y captura varias propuestas de una pantalla para que el usuario elija. Ver references/opciones.md.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HELP = `
Uso:
  node opciones.mjs preparar <carpeta> [--letras "sora,archivo-narrow"]
      Deja en <carpeta>/lib: rich.js (global Rich), gsap y sus plugins, y las letras pedidas con lib/fonts.css.
      Las letras son nombres de Fontsource, en minúsculas y con guiones. Por defecto solo traen el peso;
      "anybody:standard" trae todos sus ejes (ancho, inclinación…) para poder animarlos.
  node opciones.mjs montar <carpeta>
      Lee opciones.json, crea index.html para compararlas y captura todas en laptop y teléfono en hoja.png.
      Si hay carpeta src, antes arma cada N.html desde src/N.html: <!--INCLUIR comun.css--> se sustituye por
      ese archivo de src (los .css y .js entran ya con su etiqueta). Así el formulario se escribe una vez.

  opciones.json:
  { "titulo": "Login de…", "lectura": "una frase", "recomendada": 2,
    "estados": { "error": "await escribir('[type=password]','mala'); await pulsar('[type=submit]')" },   (opcional: se capturan en estados.png)
    "opciones": [ { "archivo": "1.html", "nombre": "…", "idea": "…", "porque": "…", "gana": "…", "cede": "…", "riesgo": "segura|media|atrevida" } ] }
`;

const [mode, folder] = process.argv.slice(2);
const option = (name) => {
    const at = process.argv.indexOf(`--${name}`);
    return at > 0 ? process.argv[at + 1] : undefined;
};
const fail = (message) => {
    console.error(message);
    process.exit(1);
};
if (!['preparar', 'montar'].includes(mode) || !folder) {
    console.log(HELP);
    process.exit(process.argv.includes('--ayuda') ? 0 : 1);
}

const here = dirname(fileURLToPath(import.meta.url));
const dir = resolve(folder);

if (mode === 'preparar') prepare();
else await mount();

function prepare() {
    const lib = join(dir, 'lib');
    mkdirSync(lib, { recursive: true });

    // Si queda dentro de un proyecto con git, que no se cuele en un commit
    const own = join(dir.split(/[\\/]\.fachada(?=[\\/]|$)/)[0], '.fachada');
    if (/[\\/]\.fachada([\\/]|$)/.test(dir) && !existsSync(join(own, '.gitignore'))) writeFileSync(join(own, '.gitignore'), '*\n');

    // file:// no admite módulos: la misma pieza, como script clásico
    const source = readFileSync(join(here, '../assets/rich.js'), 'utf8');
    const names = [...source.matchAll(/^export (?:const|function|class) (\w+)/gm)].map((m) => m[1]);
    writeFileSync(join(lib, 'rich.js'), `window.Rich=(()=>{\n${source.replace(/^export /gm, '')}\nreturn {${names.join(',')}};\n})();\n`);

    const gsap = join(here, 'node_modules/gsap/dist');
    const wanted = ['gsap', 'SplitText', 'DrawSVGPlugin', 'MorphSVGPlugin', 'Flip', 'ScrollTrigger', 'MotionPathPlugin'];
    if (existsSync(gsap)) wanted.forEach((name) => copyFileSync(join(gsap, `${name}.min.js`), join(lib, `${name}.min.js`)));
    else console.log(`Falta GSAP: npm install --prefix "${here}"`);

    const families = (option('letras') ?? '').split(',').map((name) => name.trim().toLowerCase().replaceAll(' ', '-')).filter(Boolean);
    const css = [];
    for (const entry of families) {
        const [family, axes = 'wght'] = entry.split(':');
        if (!/^[a-z0-9-]+$/.test(family)) fail(`Nombre de letra no válido: ${family}`);
        const found = ['@fontsource-variable', '@fontsource'].some((scope) => font(`${scope}/${family}`, axes, css, lib));
        if (!found) console.log(`No existe en Fontsource: ${family}`);
    }
    if (css.length) writeFileSync(join(lib, 'fonts.css'), css.join('\n'));
    console.log(`Listo ${lib}: ${readdirSync(lib).join(', ')}`);
    if (css.length) console.log(`Familias para font-family: ${[...new Set(css.join('').match(/font-family: '[^']+'/g))].join('; ')}`);
}

function font(name, axes, css, lib) {
    const cache = join(here, '.letras');
    const home = join(cache, 'node_modules', name);
    if (!existsSync(home)) {
        mkdirSync(cache, { recursive: true });
        if (!existsSync(join(cache, 'package.json'))) writeFileSync(join(cache, 'package.json'), '{"private":true}');
        try {
            // El nombre ya está validado: solo letras, números y guiones
            execFileSync('npm', ['install', name, '--prefix', `"${cache}"`, '--no-audit', '--no-fund', '--ignore-scripts', '--silent'], { stdio: 'ignore', shell: true });
        } catch {
            return false;
        }
    }
    const variable = name.includes('variable');
    const sheets = variable ? [[`${axes.replace(/\W/g, '')}.css`, 'index.css']] : [['400.css'], ['700.css']];
    for (const choices of sheets) {
        const sheet = choices.map((choice) => join(home, choice)).find(existsSync);
        if (!sheet) continue;
        for (const [block] of readFileSync(sheet, 'utf8').matchAll(/@font-face\s*\{[^}]+\}/g)) {
            const file = block.match(/url\(\.\/files\/([^)]+\.woff2)\)/)?.[1];
            if (!file || !/-latin(-ext)?-/.test(file)) continue;
            copyFileSync(join(home, 'files', file), join(lib, file));
            css.push(block.replace(/src:[^;]+;/, `src: url(./${file}) format('woff2');`));
        }
    }
    return true;
}

function assemble() {
    const src = join(dir, 'src');
    if (!existsSync(src)) return;
    const include = (text) => text.replace(/<!--\s*INCLUIR\s+([\w.-]+)\s*-->/g, (_, name) => {
        const body = readFileSync(join(src, name), 'utf8');
        if (name.endsWith('.css')) return `<style>\n${body}\n</style>`;
        if (name.endsWith('.js')) return `<script>\n${body}\n</script>`;
        return include(body);
    });
    readdirSync(src).filter((name) => /^\d+\.html$/.test(name)).forEach((name) => writeFileSync(join(dir, name), include(readFileSync(join(src, name), 'utf8'))));
}

async function mount() {
    const { chromium } = await import('playwright-core').catch(() => fail(`Falta playwright-core: npm install --prefix "${here}"`));
    const data = JSON.parse(readFileSync(join(dir, 'opciones.json'), 'utf8'));
    assemble();
    const missing = data.opciones.filter((o) => !existsSync(join(dir, o.archivo)));
    if (missing.length) fail(`No existen: ${missing.map((o) => o.archivo).join(', ')}`);
    const template = readFileSync(join(here, '../assets/opciones.html'), 'utf8');
    writeFileSync(join(dir, 'index.html'), template.replace('/*DATOS*/null', () => JSON.stringify(data).replaceAll('<', '\\u003c')));

    let browser;
    for (const channel of ['chrome', 'msedge']) {
        browser ??= await chromium.launch({ channel, headless: true, args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] }).catch(() => undefined);
    }
    if (!browser) fail('No encuentro Chrome ni Edge.');
    const shots = join(dir, 'capturas');
    mkdirSync(shots, { recursive: true });
    const problems = [];

    const shoot = async (item, index, size, view, action) => {
        const context = await browser.newContext(view);
        const page = await context.newPage();
        const where = `${item.archivo} (${size})`;
        page.on('pageerror', (error) => problems.push(`${where}: ${error.message}`));
        page.on('console', (message) => message.type() === 'error' && problems.push(`${where}: ${message.text().slice(0, 300)}`));
        await page.goto(pathToFileURL(join(dir, item.archivo)).href, { waitUntil: 'load' });
        await page.waitForTimeout(3200);
        if (action) {
            await page.exposeFunction('__escribir', (selector, text) => page.locator(selector).first().fill(text, { timeout: 4000 }));
            await page.exposeFunction('__pulsar', (selector) => page.locator(selector).first().click({ timeout: 4000 }));
            await page.evaluate(`(async()=>{const escribir=__escribir,pulsar=__pulsar,esperar=(ms)=>new Promise((r)=>setTimeout(r,ms));${action}})()`).catch((error) => problems.push(`${where}: ${error.message.split('\n')[0]}`));
            await page.waitForTimeout(1300);
        }
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (extra > 1) problems.push(`${where}: se sale ${extra}px por el lado`);
        const file = join(shots, `${index + 1}-${size}.png`);
        await page.screenshot({ path: file });
        await context.close();
        return pathToFileURL(file).href;
    };
    const LAPTOP = { viewport: { width: 1366, height: 768 } };
    const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
    const jobs = data.opciones.flatMap((item, index) => [['laptop', LAPTOP], ['telefono', PHONE]].map(([size, view]) => [item, index, size, view]));
    const images = [];
    // De tres en tres: más a la vez falsea las animaciones
    for (let i = 0; i < jobs.length; i += 3) images.push(...(await Promise.all(jobs.slice(i, i + 3).map((job) => shoot(...job)))));

    const page = await browser.newPage({ viewport: { width: 1500, height: 800 } });
    const rows = data.opciones.map((o, i) => `<figure><b>${i + 1}</b><img class="w" src="${images[i * 2]}"><img src="${images[i * 2 + 1]}"></figure>`).join('');
    const sheet = join(dir, 'capturas', '_hoja.html');
    writeFileSync(sheet, `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:12px;background:#777;display:grid;grid-template-columns:1fr 1fr;gap:12px;font:700 20px sans-serif}figure{margin:0;display:flex;gap:8px;align-items:flex-start}img{height:300px}.w{flex:none}b{color:#fff}</style>${rows}`);
    await page.goto(pathToFileURL(sheet).href);
    await page.waitForLoadState('load');
    await page.screenshot({ path: join(dir, 'hoja.png'), fullPage: true });
    const states = Object.entries(data.estados ?? {});
    if (states.length) {
        const work = data.opciones.flatMap((item, index) => states.map(([name, action]) => [item, index, name, LAPTOP, action]));
        const shown = [];
        for (let i = 0; i < work.length; i += 3) shown.push(...(await Promise.all(work.slice(i, i + 3).map((job) => shoot(...job)))));
        writeFileSync(sheet, `<!doctype html><body style="margin:0;padding:12px;background:#777;display:grid;gap:12px;grid-template-columns:repeat(${Math.max(2, states.length)},1fr)">${shown.map((src) => `<img style="width:100%" src="${src}">`).join('')}`);
        await page.goto(pathToFileURL(sheet).href);
        await page.screenshot({ path: join(dir, 'estados.png'), fullPage: true });
        console.log(`Estados (${states.map(([name]) => name).join(', ')}): ${join(dir, 'estados.png')}`);
    }
    await page.goto(pathToFileURL(join(dir, 'index.html')).href);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(shots, 'comparador.png') });
    await browser.close();

    console.log(`Comparador: ${join(dir, 'index.html')}`);
    console.log(`Hoja con todas: ${join(dir, 'hoja.png')}  (mírala: ¿son distintas de verdad?)`);
    console.log(problems.length ? `\nPROBLEMAS\n${[...new Set(problems)].map((p) => `  ${p}`).join('\n')}` : 'Sin errores de consola ni desbordes.');
    process.exitCode = problems.length ? 1 : 0;
}
