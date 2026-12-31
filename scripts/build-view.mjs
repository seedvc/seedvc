// Puts the page assistants show in a chat into one file, with nothing to fetch.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('..', import.meta.url));
const bundle = async (entry) => (await build({ entryPoints: [`${root}${entry}`], bundle: true, minify: true, format: 'iife', target: 'es2022', charset: 'utf8', legalComments: 'none', write: false, define: { LOGO: JSON.stringify([...readFileSync(`${root}src/view/logo.svg`, 'utf8').matchAll(/ d="([^"]+)"/g)].map((m) => m[1])), LOGO_BOX: JSON.stringify(/viewBox="([^"]+)"/.exec(readFileSync(`${root}src/view/logo.svg`, 'utf8'))[1]) } })).outputFiles[0].text.trim();
const css = readFileSync(`${root}src/view/view.css`, 'utf8').replace(/\n+/g, '\n').trim();
const js = (await bundle('src/view/main.ts')).replaceAll('</script', '<\\/script');
writeFileSync(`${root}dist/view.html`, `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>seed.vc</title>\n<style>\n${css}\n</style>\n</head>\n<body>\n<div id="view"></div>\n<script>${js}</script>\n</body>\n</html>\n`);
