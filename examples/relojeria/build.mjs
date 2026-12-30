import { build } from 'esbuild';

/*
 * Tres archivos: estilos, página y escena. La escena va aparte porque la página no la espera.
 * Formato iife, y no módulos, para que index.html se abra con doble clic.
 */
const common = { bundle: true, minify: true, format: 'iife', target: ['es2022', 'chrome111', 'safari16.4', 'firefox115'], logLevel: 'info', legalComments: 'none' };

await Promise.all([
    build({ ...common, entryPoints: { page: 'src/page/main.js', movement: 'src/movement/entry.js' }, outdir: 'dist' }),
    build({ ...common, entryPoints: { styles: 'src/styles/main.css' }, outdir: 'dist', external: ['../assets/*'] }),
]);
