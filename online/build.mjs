import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
await mkdir(new URL('../supabase/functions/partita/', import.meta.url), { recursive: true });
await build({
  absWorkingDir: root,
  entryPoints: ['online/edge.ts'],
  outfile: 'supabase/functions/partita/index.ts',
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  external: ['npm:*'],
  alias: { '@dartcave/core': './core/src/index.ts' },
  banner: { js: '// @ts-nocheck\n// Generato da online/build.mjs. Modificare i sorgenti in online/.' },
});
