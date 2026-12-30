// Bundles the site into one HTML file that opens with a double click: node tools/build-single.mjs
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), at = p => join(root, p);
const out = await build({ entryPoints: [at('js/main.js')], bundle: true, format: 'iife', target: 'es2020', charset: 'utf8', legalComments: 'inline', write: false });
const js = out.outputFiles[0].text.replaceAll('</script', '<\\/script').replaceAll('<!--', '<\\!--');
const json = n => `<script type="application/json" id="d-${n}">${readFileSync(at(`data/${n}.json`), 'utf8').replaceAll('</', '<\\/')}</script>\n`;
const bin = (id, p) => `<script type="application/octet-stream" id="d-${id}">${readFileSync(at(p)).toString('base64')}</script>\n`;
let data = ['relief', 'buildings', 'ground', 'trees', 'graphs', 'props', 'stars', 'people', 'sounds'].map(json).join('');
data += bin('terrain-bin', 'data/terrain.bin') + bin('people-bin', 'data/people.bin') + bin('warrior-bin', 'data/warrior.bin');
for (const a of JSON.parse(readFileSync(at('data/people.json'), 'utf8')).avatars) data += bin('p-' + a.id, `data/p/${a.id}.webp`);
const tag = '<script type="module" src="js/main.js"></script>', html = readFileSync(at('index.html'), 'utf8');
if (!html.includes(tag)) throw new Error('index.html: the module tag is missing');
mkdirSync(at('dist'), { recursive: true });
writeFileSync(at('dist/usc-virtual-campus.html'), html.replace(tag, () => `${data}<script>\n${js}\n</script>`));
console.log('dist/usc-virtual-campus.html');
