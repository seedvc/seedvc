// Bundles the GitHub check into one file. GitHub runs it straight from the repository, so the result is committed.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('..', import.meta.url));
const { outputFiles: [f] } = await build({
  entryPoints: [`${root}src/action/main.ts`], outfile: `${root}action/index.mjs`, bundle: true, format: 'esm', platform: 'node', target: 'node20', legalComments: 'none', charset: 'utf8', write: false,
  banner: { js: "// Built from src/action by scripts/build-action.mjs. Do not edit.\nimport { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
});
// Where packages are installed differs between computers, and must not change the result.
const text = f.text.replace(/(?:\.\.\/|[\w.-]+\/)*node_modules\//g, 'node_modules/');
if (process.argv.includes('--check')) {
  if (readFileSync(`${root}action/index.mjs`, 'utf8') !== text) { console.error('action/index.mjs is out of date. Run: npm run action'); process.exit(1); }
} else (await import('node:fs')).writeFileSync(`${root}action/index.mjs`, text);
