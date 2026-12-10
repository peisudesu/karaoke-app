// Inlines src/ into one self-contained dist/index.html (works offline, one file).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const src = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const ORDER = ['notes.js', 'pitch.js', 'capture.js', 'judge.js', 'recommend.js', 'profiles.js', 'verdict.js', 'songs.js', 'app.js'];
const js = ORDER.map(f => `// ---- ${f}\n` + src(f)
  .replace(/^import .*?;\s*$/gm, '')
  .replace(/^export (const|function|let)/gm, '$1')).join('\n');
const html = src('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${src('style.css')}</style>`)
  .replace('<script type="module" src="app.js"></script>', () => `<script type="module">\n${js}</script>`);
if (/\bimport |^export /m.test(js)) throw new Error('leftover import/export');
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/index.html', import.meta.url), html);
writeFileSync(new URL('../dist/.check.mjs', import.meta.url), js);
console.log('dist/index.html', html.length, 'bytes');
