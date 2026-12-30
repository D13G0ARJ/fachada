#!/usr/bin/env node
/**
 * Mantiene iguales la skill del repositorio y la instalada en ~/.claude/skills/fachada.
 *   node scripts/sync.mjs            repositorio -> instalada
 *   node scripts/sync.mjs --pull     instalada -> repositorio
 *   node scripts/sync.mjs --check    solo dice qué difiere
 * Copia y actualiza; nunca borra. Lo que sobra en el destino se avisa.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '../skills/fachada');
const INSTALLED = join(homedir(), '.claude/skills/fachada');
const IGNORED = new Set(['node_modules', '.letras']);

const pull = process.argv.includes('--pull');
const check = process.argv.includes('--check');
const [from, to] = pull ? [INSTALLED, REPO] : [REPO, INSTALLED];

const list = (root, dir = root) => !existsSync(dir) ? [] : readdirSync(dir, { withFileTypes: true })
    .filter((entry) => !IGNORED.has(entry.name))
    .flatMap((entry) => entry.isDirectory() ? list(root, join(dir, entry.name)) : [relative(root, join(dir, entry.name))]);
// Git puede cambiar los saltos de línea: no cuentan como diferencia
const read = (path) => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');

const files = list(from);
const changed = files.filter((file) => !existsSync(join(to, file)) || read(join(from, file)) !== read(join(to, file)));
const extra = list(to).filter((file) => !files.includes(file));

for (const file of changed) {
    if (!check) {
        mkdirSync(dirname(join(to, file)), { recursive: true });
        copyFileSync(join(from, file), join(to, file));
    }
    console.log(`${check ? 'difiere' : 'copiado'}  ${file}`);
}
extra.forEach((file) => console.log(`sobra    ${file} (en ${to}; bórralo a mano si ya no se usa)`));
if (!changed.length && !extra.length) console.log('Iguales.');
process.exitCode = check && (changed.length || extra.length) ? 1 : 0;
