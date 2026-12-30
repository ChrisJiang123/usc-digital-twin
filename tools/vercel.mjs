// Puts the site into public/ for Vercel and adds the visit counter: node tools/vercel.mjs
// The counter is added here and not in index.html, so the offline file and local copies stay without it.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = join(root, 'public');
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
for (const p of ['js', 'data', 'vendor', 'licenses', 'THIRD_PARTY.md']) cpSync(join(root, p), join(out, p), { recursive: true });
const html = readFileSync(join(root, 'index.html'), 'utf8'), end = '</head>';
if (html.split(end).length !== 2) throw new Error('index.html: expected one </head>');
const counter = `<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)}</script>\n<script defer src="/_vercel/insights/script.js"></script>\n`;
writeFileSync(join(out, 'index.html'), html.replace(end, () => counter + end));
console.log('public/ is ready');
