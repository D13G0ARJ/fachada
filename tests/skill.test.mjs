import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const skill = join(root, 'skills/fachada');
const text = (path) => readFileSync(path, 'utf8');
const pages = ['SKILL.md', 'CREDITOS.md', ...readdirSync(join(skill, 'references')).map((name) => `references/${name}`)];

test('la cabecera cabe en los límites de Claude Code', () => {
    const [, header] = text(join(skill, 'SKILL.md')).split(/^---$/m);
    assert.match(header, /^name: fachada$/m);
    const description = header.match(/^description: (.*)$/m)[1];
    assert.ok(description.length <= 1024, `la descripción mide ${description.length}`);
    assert.ok(text(join(skill, 'SKILL.md')).split('\n').length < 300);
});

test('ningún enlace interno está roto', () => {
    for (const page of [...pages.map((name) => join(skill, name)), join(root, 'README.md'), join(root, 'README.en.md')]) {
        for (const [, link] of text(page).replace(/```[\s\S]*?```/g, '').matchAll(/(?:\]\(|(?:src|href)=")([^)"#]+)[)"#]/g)) {
            if (/^(https?:|mailto:)/.test(link)) continue;
            assert.ok(existsSync(join(dirname(page), link)), `${page}: ${link}`);
        }
    }
});

test('todas las guías se usan desde alguna otra', () => {
    const all = pages.map((name) => text(join(skill, name)));
    for (const name of readdirSync(join(skill, 'references'))) {
        const uses = pages.filter((page, i) => page !== `references/${name}` && all[i].includes(name));
        assert.ok(uses.length, `nadie enlaza ${name}`);
    }
});

test('cada opción de revisar.mjs que nombra la skill existe', () => {
    const source = text(join(skill, 'scripts/revisar.mjs'));
    for (const page of pages) {
        for (const [, flag] of text(join(skill, page)).matchAll(/revisar\.mjs[^\n`]*?(--[a-z-]+)/g)) {
            assert.ok(source.includes(`  ${flag}`) || flag === '--ayuda', `${page}: ${flag}`);
        }
    }
});
