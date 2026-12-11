/**
 * contrast-check.ts: computes WCAG 2.2 contrast ratios for the color tokens
 * in src/styles/tokens.css, in both themes.
 *   text:                          at least 4.5 : 1
 *   figure strokes and UI parts:   at least 3 : 1
 * Grid lines are left out on purpose: like graph paper they are meant to be faint,
 * and they carry no information on their own (the axes and the numbers do).
 */
import { readFileSync } from 'node:fs';

const css = readFileSync('src/styles/tokens.css', 'utf8');

const block = (selector: RegExp): Record<string, string> => {
  const m = css.match(selector);
  if (!m) throw new Error(`block not found: ${selector}`);
  const vars: Record<string, string> = {};
  for (const d of m[1].matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) vars[d[1]] = d[2].trim();
  return vars;
};

const light = block(/:root\s*\{([\s\S]*?)\n\}/);
const dark = { ...light, ...block(/:root\[data-theme='dark'\]\s*\{([\s\S]*?)\n\}/) };

type RGBA = [number, number, number, number];
const parse = (c: string): RGBA => {
  const hex = c.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  const rgba = c.match(/^rgba?\(([^)]+)\)$/);
  if (rgba) {
    const [r, g, b, a = '1'] = rgba[1].split(',').map((s) => s.trim());
    return [Number(r), Number(g), Number(b), Number(a)];
  }
  throw new Error(`cannot parse color ${c}`);
};
/** Put a see-through color on top of a solid background. */
const over = (fg: RGBA, bg: RGBA): RGBA => {
  const a = fg[3];
  return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a), 1];
};
const lum = ([r, g, b]: RGBA) => {
  const ch = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
};
const ratio = (a: RGBA, b: RGBA) => {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

// [foreground, background, minimum, what it is]
const TEXT = 4.5;
const GRAPHIC = 3;
const pairs: [string, string, number, string][] = [
  ['ink', 'paper', TEXT, 'body text'],
  ['ink', 'paper-2', TEXT, 'text on panels'],
  ['ink-2', 'paper', TEXT, 'secondary text'],
  ['ink-2', 'paper-2', TEXT, 'secondary text on panels'],
  ['pre', 'paper', TEXT, 'blue labels and coordinates'],
  ['img', 'paper', TEXT, 'red labels and coordinates'],
  ['pencil', 'paper', TEXT, 'pencil labels (angles)'],
  ['paper', 'ink', TEXT, 'tooltip text'],
  ['ink', 'highlight', TEXT, 'text on the highlighter'],
  ['pre', 'paper-2', GRAPHIC, 'blue pen on panels'],
  ['img', 'paper-2', GRAPHIC, 'red pen on panels'],
  ['pencil', 'paper-2', GRAPHIC, 'pencil on panels'],
  ['mid', 'paper', GRAPHIC, 'intermediate image'],
  ['focus', 'paper', GRAPHIC, 'focus ring'],
  ['focus', 'paper-2', GRAPHIC, 'focus ring on panels'],
  ['ink', 'paper', GRAPHIC, 'axes, mirror line, vector'],
  ['ink-2', 'paper', GRAPHIC, 'control borders (hover) and slider ticks'],
];

let failed = 0;
for (const [name, theme] of [['light', light], ['dark', dark]] as const) {
  console.log(`\n${name} theme`);
  const paper = parse(theme['paper']);
  for (const [f, b, min, what] of pairs) {
    const bgBase = parse(theme[b]);
    const bg = bgBase[3] < 1 ? over(bgBase, paper) : bgBase;
    const fg0 = parse(theme[f]);
    const fg = fg0[3] < 1 ? over(fg0, bg) : fg0;
    const r = ratio(fg, bg);
    const ok = r >= min;
    if (!ok) failed++;
    console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${r.toFixed(2).padStart(5)} : 1  (needs ${min})  --${f} on --${b}  ${what}`);
  }
}
if (failed) {
  console.error(`\ncontrast-check: ${failed} pair(s) below the threshold`);
  process.exit(1);
}
console.log('\ncontrast-check: OK');
