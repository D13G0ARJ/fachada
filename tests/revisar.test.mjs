import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const scripts = fileURLToPath(new URL('../skills/fachada/scripts/', import.meta.url));
const ready = existsSync(join(scripts, 'node_modules/playwright-core'));
const options = { skip: ready ? false : 'falta: npm install --prefix skills/fachada/scripts', concurrency: true };

const page = (body) => `<!doctype html><html lang="es"><head><meta name="viewport" content="width=device-width"><title>Prueba</title></head><body>${body}</body></html>`;

function review(html, ...flags) {
    const dir = mkdtempSync(join(tmpdir(), 'fachada-'));
    writeFileSync(join(dir, 'page.html'), html);
    return new Promise((done) => {
        execFile(process.execPath, [join(scripts, 'revisar.mjs'), join(dir, 'page.html'), '--salida', dir, '--espera', '200', ...flags], (error, stdout, stderr) => {
            const report = join(dir, 'informe.json');
            const results = existsSync(report) ? JSON.parse(readFileSync(report, 'utf8')) : [];
            done({ code: error?.code ?? 0, ids: results.flatMap((result) => (result.issues ?? []).map((issue) => issue.id)), out: stdout + stderr });
        });
    });
}

test('comprobador en el navegador', options, async (t) => {
    await Promise.all([
        t.test('mide desborde, contraste y etiquetas', async () => {
            const { ids, code, out } = await review(page('<h1>Hola</h1><p style="color:#bbb">Texto claro</p><input><div style="width:900px;background:red">ancho</div>'), '--tamanos', 'telefono');
            for (const id of ['desborde-horizontal', 'contraste-bajo', 'campo-sin-etiqueta']) assert.ok(ids.includes(id), `${id}\n${out}`);
            assert.equal(code, 1);
        }),
        t.test('--tabulador distingue el foco invisible', async () => {
            const { ids, out } = await review(page('<h1>Hola</h1><button style="outline:0">Uno</button><button>Dos</button>'), '--tabulador');
            assert.ok(ids.includes('foco-invisible'), out);
        }),
        t.test('--tabulador acepta una página correcta', async () => {
            const { ids, code, out } = await review(page('<h1>Hola</h1><button>Uno</button><a href="page.html">Dos</a>'), '--tabulador');
            assert.deepEqual([ids, code], [[], 0], out);
        }),
        t.test('--estres descubre lo que no crece', async () => {
            const { ids, out } = await review(page('<h1>Hola</h1><p style="width:90px;overflow:hidden;white-space:nowrap">Ana Pérez</p>'), '--estres', '--tamanos', 'telefono');
            assert.ok(ids.includes('texto-cortado'), out);
        }),
        t.test('la etiqueta cuenta como zona táctil de una casilla', async () => {
            const row = (id, control) => `<div style="display:flex">${control}<label for="${id}" style="padding:14px 8px;min-width:120px">Recordarme</label></div>`;
            const box = 'style="width:20px;height:20px;padding:0"';
            const { ids, out } = await review(page(`<h1>Hola</h1>${row('a', `<input id="a" type="checkbox" ${box}>`)}${row('b', `<button id="b" role="checkbox" aria-checked="false" ${box}></button>`)}`), '--tamanos', 'telefono');
            assert.ok(!ids.includes('zona-tactil-chica'), out);
        }),
        t.test('espera al sombreador y saca su imagen fija', async () => {
            const dir = mkdtempSync(join(tmpdir(), 'fachada-'));
            const engine = readFileSync(join(scripts, '../assets/rich.js'), 'utf8').replaceAll('export ', '');
            const html = page(`<h1>Hola</h1><canvas style="width:300px;height:200px;display:block"></canvas><script type="module">${engine}
                shader(document.querySelector('canvas'), { animate: false, values: { u_a: 1, u_b: 0 }, springs: { u_a: { stiffness: 60 } }, fragment: 'void main(){outColor=vec4(u_a,.4,.1,1.);}' });</script>`);
            const { ids, out } = await review(html, '--tamanos', 'laptop');
            assert.ok(!ids.includes('no-se-queda-quieta') && !ids.includes('error-de-consola'), out);
            writeFileSync(join(dir, 'page.html'), html);
            const target = join(dir, 'still.webp');
            const result = await new Promise((done) => execFile(process.execPath, [join(scripts, 'fija.mjs'), join(dir, 'page.html'), '--salida', target, '--espera', '200'], (error, stdout, stderr) => done(stdout + stderr)));
            assert.ok(existsSync(target), result);
            assert.match(result, /300x20\d/);
        }),
    ]);
});
