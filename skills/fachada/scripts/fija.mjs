#!/usr/bin/env node
/**
 * Saca de una escena su imagen fija: la que se ve debajo del lienzo hasta que arranca y cuando no hay WebGL.
 * Oculta lo demás, espera al primer dibujo y guarda en WebP. Ver --ayuda.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const HELP = `
Uso: node fija.mjs <url|archivo.html> --salida escena.webp [opciones]

  --selector <css>     Qué capturar (por defecto canvas)
  --ventana 1440x900   Tamaño de la ventana; repite el comando con 390x844 para la de teléfono
  --escala 1           Densidad; en teléfono, 2
  --calidad 0.72       De 0 a 1
  --espera 1500        Milisegundos tras el primer dibujo
  --en-marcha          Sin pedir movimiento reducido (por defecto sí: sale la escena en reposo)
`;

const argv = process.argv.slice(2);
const option = (name, fallback) => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 ? argv[i + 1] : fallback;
};
const output = option('salida');
if (!argv.length || argv[0].startsWith('--') || !output) {
    console.log(HELP);
    process.exit(argv.includes('--ayuda') ? 0 : 2);
}

const { chromium } = await import('playwright-core').catch(() => {
    console.error('Falta playwright-core. Ejecuta:\n  npm install --prefix ~/.claude/skills/fachada/scripts');
    process.exit(2);
});

const url = /^(https?|file):/.test(argv[0]) ? argv[0] : pathToFileURL(resolve(argv[0])).href;
const [width, height] = option('ventana', '1440x900').split('x').map(Number);
const selector = option('selector', 'canvas');
const graphics = ['--enable-gpu', '--enable-unsafe-swiftshader', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])];
const args = [...graphics, ...(url.startsWith('file:') ? ['--allow-file-access-from-files'] : [])];

const browser = await chromium.launch({ channel: 'chrome', args }).catch(() => chromium.launch({ channel: 'msedge', args }));
try {
    const page = await browser.newPage({
        viewport: { width, height },
        deviceScaleFactor: Number(option('escala', 1)),
        reducedMotion: argv.includes('--en-marcha') ? 'no-preference' : 'reduce',
    });
    await page.goto(url, { waitUntil: 'load' });
    const scene = page.locator(selector).first();
    await scene.waitFor({ state: 'visible', timeout: 15_000 });
    await page.waitForFunction(() => !document.querySelector('canvas[data-scene=loading]'), null, { timeout: 30_000 });
    await page.waitForTimeout(Number(option('espera', 1500)));
    if (await page.locator('canvas[data-scene=failed]').count()) throw new Error('El sombreador no compila: mira la consola de la página');

    // visibility se puede devolver a un hijo; display no
    await page.evaluate((css) => {
        const target = document.querySelector(css);
        const style = document.createElement('style');
        style.textContent = 'body *, body *::before, body *::after { visibility: hidden !important } [data-fija], [data-fija] * { visibility: visible !important }';
        document.head.append(style);
        target.dataset.fija = '';
    }, selector);
    const png = (await scene.screenshot()).toString('base64');
    const blank = await browser.newPage(); // aparte: la página puede prohibir imágenes de datos
    const webp = await blank.evaluate(async ([source, quality]) => {
        const image = new Image();
        image.src = `data:image/png;base64,${source}`;
        await image.decode();
        const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
        canvas.getContext('2d').drawImage(image, 0, 0);
        return { data: canvas.toDataURL('image/webp', quality).split(',')[1], size: `${image.width}x${image.height}` };
    }, [png, Number(option('calidad', 0.72))]);
    const file = Buffer.from(webp.data, 'base64');
    mkdirSync(dirname(resolve(output)), { recursive: true });
    writeFileSync(output, file);
    const kb = Math.round(file.length / 1024);
    console.log(`${output}  ${webp.size}  ${kb} KB${kb > 150 ? '  (pasa de 150: baja --calidad o la ventana)' : ''}`);
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
} finally {
    await browser.close();
}
