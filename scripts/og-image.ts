/**
 * og-image.ts: makes the share image (1200 × 630) and the PNG icons.
 *
 * The figure is computed with the site's own math engine (a triangle and its
 * image after a rotation by 90° about O), written as SVG, and photographed by
 * Playwright together with the title. Output goes to public/:
 *   og.png (1200 × 630), favicon-32.png, apple-touch-icon.png (180 × 180).
 *
 * Run: npm run og
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser } from 'playwright';
import { applyAll } from '../src/math/affine';
import { rotate } from '../src/math/transforms';
import type { Vec } from '../src/math/vec';

const root = resolve(import.meta.dirname, '..');
// Fonts are embedded as data URLs: a page opened from a file may not load fonts from other files.
const font = (p: string) => `data:font/woff2;base64,${readFileSync(resolve(root, 'node_modules', p)).toString('base64')}`;

async function launch(): Promise<Browser> {
  try {
    return await chromium.launch({ channel: 'msedge' });
  } catch {
    return await chromium.launch();
  }
}

/* ---------- the figure: triangle ABC and its image after a rotation by 90° about O ---------- */
const pre: Vec[] = [
  { x: 1, y: 1 },
  { x: 5, y: 2 },
  { x: 2, y: 4 },
];
const img = applyAll(rotate(90), pre);
const U = 46; // px per unit
const O = { x: 300, y: 330 }; // where the origin goes in the 600 × 630 figure area
const sx = (p: Vec) => O.x + p.x * U;
const sy = (p: Vec) => O.y - p.y * U; // one y-flip, as in worldToScreen()
const poly = (pts: Vec[]) => pts.map((p) => `${sx(p).toFixed(1)},${sy(p).toFixed(1)}`).join(' ');

let grid = '';
for (let i = -7; i <= 7; i++) {
  const major = i % 5 === 0;
  grid += `<line x1="${O.x + i * U}" y1="0" x2="${O.x + i * U}" y2="630" stroke="${major ? '#cbc6bb' : '#e2ded5'}" />`;
  grid += `<line x1="0" y1="${O.y + i * U}" x2="600" y2="${O.y + i * U}" stroke="${major ? '#cbc6bb' : '#e2ded5'}" />`;
}
// pencil arcs from each vertex to its image, about O
const arcs = pre
  .map((p) => {
    const r = Math.hypot(p.x, p.y) * U;
    const q = applyAll(rotate(90), [p])[0];
    return `<path d="M${sx(p)} ${sy(p)}A${r} ${r} 0 0 0 ${sx(q)} ${sy(q)}" fill="none" stroke="#6f6a60" stroke-width="1.5" stroke-dasharray="5 4" />`;
  })
  .join('');

const figure = `<svg width="600" height="630" viewBox="0 0 600 630" xmlns="http://www.w3.org/2000/svg">
  ${grid}
  <line x1="0" y1="${O.y}" x2="600" y2="${O.y}" stroke="#16181d" stroke-width="2" />
  <line x1="${O.x}" y1="0" x2="${O.x}" y2="630" stroke="#16181d" stroke-width="2" />
  ${arcs}
  <polygon points="${poly(pre)}" fill="rgba(31,79,180,0.12)" stroke="#1f4fb4" stroke-width="4" stroke-linejoin="round" />
  <polygon points="${poly(img)}" fill="rgba(200,50,30,0.12)" stroke="#c8321e" stroke-width="4" stroke-linejoin="round" />
  <circle cx="${O.x}" cy="${O.y}" r="6" fill="#16181d" />
</svg>`;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Plex'; font-weight: 600; src: url('${font('@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff2')}') format('woff2'); }
@font-face { font-family: 'SourceSerif'; src: url('${font('@fontsource-variable/source-serif-4/files/source-serif-4-latin-opsz-normal.woff2')}') format('woff2'); }
@font-face { font-family: 'KMath'; font-style: italic; src: url('${font('katex/dist/fonts/KaTeX_Math-Italic.woff2')}') format('woff2'); }
@font-face { font-family: 'KMain'; src: url('${font('katex/dist/fonts/KaTeX_Main-Regular.woff2')}') format('woff2'); }
html, body { margin: 0; width: 1200px; height: 630px; background: #f7f5f0; overflow: hidden; }
.wrap { display: grid; grid-template-columns: 600px 600px; height: 630px; }
.text { padding: 72px 24px 0 72px; color: #16181d; }
.mark { font: italic 44px KMath; margin: 0 0 36px; }
.mark .to { font: 40px KMain; color: #4a4f57; font-style: normal; }
.mark .p { font-family: SourceSerif; font-style: normal; }
h1 { font: 600 66px/1.05 Plex; letter-spacing: -0.02em; margin: 0; }
p.sub { font: 28px/1.4 SourceSerif; color: #4a4f57; margin: 28px 0 0; }
.fig { border-left: 1px solid #cbc6bb; }
</style></head><body><div class="wrap">
<div class="text">
  <p class="mark"><span style="color:#1f4fb4">A</span> <span class="to">→</span> <span style="color:#c8321e">A<span class="p">′</span></span></p>
  <h1>Transformations on the coordinate plane</h1>
  <p class="sub">An explorable guide to translation, rotation, reflection and dilation.</p>
</div>
<div class="fig">${figure}</div>
</div></body></html>`;

async function main() {
  mkdirSync(resolve(root, 'qa'), { recursive: true });
  const htmlPath = resolve(root, 'qa', 'og.html');
  writeFileSync(htmlPath, html);
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(pathToFileURL(htmlPath).href);
  // wait until every font is really loaded (fonts.ready alone can resolve too early)
  const loaded = await page.evaluate(async () => {
    const faces = await Promise.all([
      document.fonts.load('600 66px Plex'),
      document.fonts.load('28px SourceSerif'),
      document.fonts.load('italic 44px KMath'),
      document.fonts.load('40px KMain'),
    ]);
    return faces.map((f) => f.length);
  });
  if (loaded.some((n) => n === 0)) throw new Error(`a font did not load: ${loaded.join(', ')}`);
  await page.screenshot({ path: resolve(root, 'public', 'og.png') });

  // icons from the SVG favicon
  const svg = readFileSync(resolve(root, 'public', 'favicon.svg'), 'utf8');
  for (const [name, size] of [
    ['favicon-32.png', 32],
    ['apple-touch-icon.png', 180],
  ] as const) {
    const p = await browser.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<html><body style="margin:0;background:#f7f5f0">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await p.screenshot({ path: resolve(root, 'public', name) });
    await p.close();
  }
  await browser.close();
  console.log('og-image: public/og.png, public/favicon-32.png, public/apple-touch-icon.png');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
