import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../skills/fachada/scripts/detectar.mjs', import.meta.url));

function detect(name, content) {
    const file = join(mkdtempSync(join(tmpdir(), 'fachada-')), name);
    writeFileSync(file, content);
    const run = spawnSync(process.execPath, [script, file, '--json'], { encoding: 'utf8' });
    return { ids: JSON.parse(run.stdout).findings.map((finding) => finding.id), status: run.status };
}

test('señala lo que casi siempre es un error y sale con 1', () => {
    const { ids, status } = detect('Page.vue', '<template><div class="h-screen"><a href="#">Lorem ipsum</a></div></template>');
    assert.deepEqual([...new Set(ids)].sort(), ['altura-vh', 'enlace-muerto', 'relleno']);
    assert.equal(status, 1);
});

test('señala lentitud y desorden', () => {
    const { ids } = detect('Card.vue', `<script setup>console.log(1);import * as THREE from 'three'</script>
<template><img src="a.png" alt=""></template>
<style>.a{transition: height .2s;color:#ff0000}
.b{color:#00ff00}
.c{color:#0000ff}</style>${'\n'.repeat(310)}`);
    for (const id of ['registro-olvidado', 'libreria-entera', 'imagen-sin-medida', 'anima-maquetacion', 'color-suelto', 'componente-largo']) assert.ok(ids.includes(id), id);
});

test('acepta código correcto, comentarios y lo justificado', () => {
    const { ids, status } = detect('styles.css', `/* transition: all */
:root { --ink: #112233; }
/* fachada-ok: la marca lo pide */
.title { background-clip: text; }
.button { transition: background-color 150ms; min-height: 100dvh; max-width: 20rem; }`);
    assert.deepEqual(ids, []);
    assert.equal(status, 0);
});
