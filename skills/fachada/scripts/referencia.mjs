#!/usr/bin/env node
/**
 * Mide una web de referencia: letras, colores por superficie, radios, sombras, espacios, movimiento y técnicas.
 * Uso: node referencia.mjs <url> [url...] --salida <carpeta>
 * Deja capturas y medidas.md. Sirve para entender proporciones, no para copiar el diseño.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const argv = process.argv.slice(2);
const at = argv.indexOf('--salida');
const out = resolve(at >= 0 ? argv[at + 1] : 'referencias');
const urls = argv.filter((arg, i) => /^(https?|file):/.test(arg) && i !== at + 1);
if (!urls.length) {
    console.log('Uso: node referencia.mjs <url> [url...] --salida <carpeta>');
    process.exit(2);
}

let chromium;
try {
    ({ chromium } = await import('playwright-core'));
} catch {
    console.error('Falta playwright-core. Ejecuta:\n  npm install --prefix ~/.claude/skills/fachada/scripts');
    process.exit(2);
}

/** Se ejecuta dentro de la página. */
function study() {
    const add = (map, key, by = 1) => key && map.set(key, (map.get(key) ?? 0) + by);
    const top = (map, n) => [...map].sort((a, b) => b[1] - a[1]).slice(0, n);
    const paint = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    const hex = (color) => {
        paint.clearRect(0, 0, 1, 1);
        paint.fillStyle = color;
        paint.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = paint.getImageData(0, 0, 1, 1).data;
        return a < 20 ? '' : `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}${a < 250 ? ` al ${Math.round(a / 2.55)}%` : ''}`;
    };
    const maps = Object.fromEntries(['type', 'ink', 'back', 'radius', 'shadow', 'space', 'move', 'easing'].map((k) => [k, new Map()]));
    const buttons = new Map();
    const pageArea = document.documentElement.scrollWidth * document.documentElement.scrollHeight;

    for (const el of document.body.querySelectorAll('*')) {
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2 || !el.checkVisibility()) continue;
        const s = getComputedStyle(el);
        const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
        if (text.length > 1) {
            const size = parseFloat(s.fontSize);
            const line = s.lineHeight === 'normal' ? 'normal' : (parseFloat(s.lineHeight) / size).toFixed(2);
            const track = s.letterSpacing === 'normal' ? '0' : `${(parseFloat(s.letterSpacing) / size).toFixed(3)}em`;
            add(maps.type, `${s.fontFamily.split(',')[0].replaceAll('"', '')} · ${Math.round(size * 10) / 10}px · peso ${s.fontWeight} · línea ${line} · tracking ${track}`, text.length);
            add(maps.ink, hex(s.color), text.length);
        }
        add(maps.back, hex(s.backgroundColor), Math.round((r.width * r.height * 1000) / pageArea) / 10);
        if (s.borderTopLeftRadius !== '0px') add(maps.radius, s.borderTopLeftRadius);
        if (s.boxShadow !== 'none') add(maps.shadow, s.boxShadow);
        for (const value of [s.paddingTop, s.paddingLeft, s.rowGap, s.marginTop]) {
            const px = Math.round(parseFloat(value));
            if (px > 0 && px < 300) add(maps.space, `${px}px`);
        }
        if (s.transitionDuration !== '0s') {
            add(maps.move, `${s.transitionProperty.slice(0, 70)} · ${s.transitionDuration.split(',')[0]}`);
            add(maps.easing, s.transitionTimingFunction.match(/^(?:[\w-]+\([^)]*\)|[\w-]+)/)?.[0]);
        }
        if (s.animationName !== 'none') add(maps.move, `@keyframes ${s.animationName.slice(0, 40)} · ${s.animationDuration.split(',')[0]}`);
        if (el.matches('button, [role=button], a[class*="btn" i], a[class*="button" i]') && r.height > 24) {
            add(buttons, `alto ${Math.round(r.height)} · letra ${s.fontSize}/${s.fontWeight} · relleno ${s.paddingLeft} · radio ${s.borderTopLeftRadius}`);
        }
    }
    const scripts = [...document.scripts].map((x) => x.src).join(' ');
    const tech = Object.entries({
        GSAP: window.gsap || /gsap/i.test(scripts),
        ScrollTrigger: window.ScrollTrigger || /scrolltrigger/i.test(scripts),
        Lenis: window.lenis || window.Lenis || document.documentElement.classList.contains('lenis'),
        'Three.js': window.__THREE__ || window.THREE,
        Rive: /rive/i.test(scripts),
        Lottie: window.lottie || document.querySelector('lottie-player, dotlottie-player'),
        Spline: document.querySelector('spline-viewer'),
        Framer: document.querySelector('[data-framer-name]'),
        Webflow: document.documentElement.dataset.wfSite,
    }).filter(([, found]) => found).map(([name]) => name);
    return {
        title: document.title,
        height: +(document.documentElement.scrollHeight / innerHeight).toFixed(1),
        ...Object.fromEntries(Object.entries(maps).map(([k, m]) => [k, top(m, { type: 12, space: 10 }[k] ?? 7)])),
        buttons: top(buttons, 5),
        tech,
        media: Object.fromEntries(['canvas', 'video', 'svg', 'img'].map((t) => [t, document.querySelectorAll(t).length])),
    };
}

const LABELS = { type: 'Letra (por cantidad de texto)', ink: 'Color del texto', back: 'Color de fondo (% de la página, con solapes)', radius: 'Radios', shadow: 'Sombras', space: 'Espacios más usados', buttons: 'Botones', move: 'Transiciones y animaciones CSS', easing: 'Curvas' };

let browser;
for (const channel of ['chrome', 'msedge', undefined]) {
    browser = await chromium.launch({ channel, headless: true, args: ['--disable-gpu', '--enable-unsafe-swiftshader'] }).catch(() => null);
    if (browser) break;
}
if (!browser) {
    console.error('No se pudo abrir Chrome ni Edge');
    process.exit(2);
}

mkdirSync(out, { recursive: true });
let failed = 0;
const report = ['# Medidas de las referencias', '', 'Para entender proporciones y técnicas. No se copian textos, imágenes, marca ni composición.'];
const sections = await Promise.all(urls.map(async (url) => {
    const lines = [];
    const { hostname, pathname } = new URL(url);
    const name = `${hostname}${pathname}`.replace(/^www\./, '').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
    try {
        await Promise.all([['laptop', { width: 1366, height: 768 }], ['telefono', { width: 390, height: 844 }]].map(async ([size, viewport]) => {
            const page = await browser.newPage({ viewport });
            const response = await page.goto(url, { waitUntil: 'load', timeout: 45_000 });
            if (response && response.status() >= 400) throw new Error(`respondió ${response.status()}`);
            await page.waitForTimeout(3000);
            await page.screenshot({ path: join(out, `${name}-${size}.png`) });
            if (size === 'laptop') {
                // Recorrido: lo que aparece al desplazarse también cuenta
                const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
                for (let i = 1; i <= 4 && total > 300; i++) {
                    await page.mouse.wheel(0, Math.min(total / 4, 2500));
                    await page.waitForTimeout(900);
                    await page.screenshot({ path: join(out, `${name}-${size}-${i}.png`) });
                }
                const data = await page.evaluate(study);
                lines.push('', `## ${data.title || name}`, '', url, '', `Largo: ${data.height} pantallas. Técnicas a la vista: ${data.tech.join(', ') || 'ninguna reconocida (puede ir empaquetada)'}. ${Object.entries(data.media).map(([k, v]) => `${k}: ${v}`).join(', ')}.`);
                for (const [key, label] of Object.entries(LABELS)) {
                    if (data[key].length) lines.push('', `**${label}**`, '', ...data[key].map(([value, count]) => `- ${value}  (${Math.round(count * 10) / 10})`));
                }
            }
            await page.close();
        }));
        console.log(`medida: ${url}`);
    } catch (error) {
        failed++;
        console.log(`NO SE PUDO: ${url}: ${String(error.message).split('\n')[0]}`);
    }
    return lines;
}));
report.push(...sections.flat());
await browser.close();
writeFileSync(join(out, 'medidas.md'), report.join('\n') + '\n');
console.log(`\n${join(out, 'medidas.md')} y capturas en ${out}. Abre las capturas: las medidas solas no enseñan por qué funciona.`);
process.exitCode = failed === urls.length ? 1 : 0;
