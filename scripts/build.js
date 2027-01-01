import { copyFile, mkdir } from 'node:fs/promises';
import { build } from 'esbuild';

await mkdir('dist', { recursive: true });
await copyFile('src/index.html', 'dist/index.html');
await build({
  entryPoints: ['src/main.jsx'],
  bundle: true,
  minify: true,
  sourcemap: true,
  outfile: 'dist/app.js',
  loader: { '.jsx': 'jsx', '.woff2': 'file' },
  assetNames: 'assets/[name]-[hash]'
});
