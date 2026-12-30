/** Compila src/ en dist/. Uso: npm install && npm run build */
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

await build({
    absWorkingDir: root,
    entryPoints: { app: 'src/main.js', scene: 'src/scene/index.js', styles: 'src/styles/index.css' },
    outdir: 'dist',
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['chrome111', 'safari16.4', 'firefox115'],
    external: ['../fonts/*', '../assets/*'],
    legalComments: 'inline',
    logLevel: 'info',
});
