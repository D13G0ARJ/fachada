import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

// rich.js es un módulo sin package.json propio: se carga como .mjs
const copy = join(mkdtempSync(join(tmpdir(), 'fachada-')), 'rich.mjs');
copyFileSync(fileURLToPath(new URL('../skills/fachada/assets/rich.js', import.meta.url)), copy);
const { Spring, createGovernor, range } = await import(pathToFileURL(copy).href);

test('el muelle llega a su destino y se detiene, a cualquier ritmo', () => {
    for (const fps of [30, 60, 144]) {
        const spring = new Spring(0);
        spring.target = 1;
        let frames = 0;
        while (spring.step(1 / fps) && frames < fps * 5) frames++;
        assert.equal(spring.value, 1);
        assert.ok(frames / fps < 2, `${fps} fps: ${frames / fps} s`);
    }
});

test('la calidad no se toca si va fluido', () => {
    const governor = createGovernor();
    for (let i = 0; i < 600; i++) governor.frame(16.7);
    assert.deepEqual([governor.quality, governor.tired], [1, false]);
});

test('a 30 fps baja la calidad, pero no para', () => {
    const governor = createGovernor();
    for (let i = 0; i < 600; i++) governor.frame(33);
    assert.deepEqual([governor.quality, governor.tired], [0.5, false]);
});

test('en un equipo que no puede, para el movimiento de ambiente', () => {
    const governor = createGovernor();
    for (let i = 0; i < 200; i++) governor.frame(80);
    assert.deepEqual([governor.quality, governor.tired], [0.5, true]);
});

test('range recorta entre 0 y 1', () => {
    assert.deepEqual([range(-1, 0, 2), range(1, 0, 2), range(9, 0, 2)], [0, 0.5, 1]);
});
