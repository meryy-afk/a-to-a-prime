/**
 * slop-check.ts: turns the design rules of the brief (sections 10 and 11.2)
 * into checks. Scans src/ and index.html; exits with an error if any rule is broken.
 *
 * Run: npm run audit
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.cwd();
const files: string[] = [];
const walk = (dir: string) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|css|html)$/.test(name) && !/\.test\.ts$/.test(name)) files.push(p);
  }
};
walk(join(ROOT, 'src'));
files.push(join(ROOT, 'index.html'));

/** Files that hold reader-facing copy (the words on the site). */
const isCopy = (rel: string) =>
  /^src[\\/](content|pages|sections|ui)[\\/]/.test(rel) || rel === `src${sep}App.tsx` || rel === 'index.html';

/** Remove comments, so that rules apply to code and copy, not to explanations for the student. */
const stripComments = (s: string, ext: string) => {
  let out = s.replace(/\/\*[\s\S]*?\*\//g, '');
  if (ext !== 'css') out = out.replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
  if (ext === 'html') out = out.replace(/<!--[\s\S]*?-->/g, '');
  return out;
};

const BANNED_WORDS = [
  'unlock', 'unleash', 'seamless', 'elevate', 'empower', 'revolutionize', 'cutting-edge', 'next-level',
  'supercharge', 'effortless', 'magic', 'magical', 'journey', 'dive in', 'deep dive', 'harness',
  'game-changer', 'leverage', 'robust', 'world-class', 'delightful', 'immersive', "let's explore",
  'discover the power of', "whether you're", "in today's world",
];

const problems: string[] = [];
let uppercaseCount = 0;

for (const file of files) {
  const rel = relative(ROOT, file);
  const ext = file.split('.').pop()!;
  const raw = readFileSync(file, 'utf8');
  const code = stripComments(raw, ext);
  const lineOf = (idx: number) => code.slice(0, idx).split('\n').length;
  const fail = (rule: string, idx: number, found: string) => problems.push(`${rel} (near line ${lineOf(idx)}): ${rule}: "${found}"`);
  const each = (re: RegExp, rule: string) => {
    for (const m of code.matchAll(re)) fail(rule, m.index ?? 0, m[0]);
  };

  each(/\b(linear|radial|conic|repeating-linear|repeating-radial)-gradient\b/g, 'gradient');
  each(/backdrop-filter/g, 'backdrop-filter (glassmorphism)');
  each(/\b(Inter|Space Grotesk|Instrument Serif|Geist|Poppins|Montserrat)\b/g, 'banned font');
  each(/(from\s+|require\()\s*['"](lucide[^'"]*|shadcn[^'"]*|@radix-ui\/themes)['"]/g, 'banned UI kit or icon pack');
  each(/\p{Extended_Pictographic}/gu, 'emoji');
  each(/@keyframes\s+[\w-]*(fade|reveal)[\w-]*/gi, 'entrance animation keyframes');
  each(/IntersectionObserver/g, 'IntersectionObserver (reveal effects are banned)');
  for (const m of code.matchAll(/text-transform\s*:\s*uppercase/g)) {
    uppercaseCount++;
    void m;
  }
  // box-shadow blur must be at most 6px (the only shadow allowed is a 1 to 2px one under a dragged handle)
  for (const m of code.matchAll(/(box-shadow|--[\w-]*shadow[\w-]*)\s*:\s*([^;]+);/g)) {
    for (const part of m[2].split(/,(?![^(]*\))/)) {
      const lengths = [...part.matchAll(/(-?\d*\.?\d+)px/g)].map((x) => Number(x[1]));
      if (lengths.length >= 3 && lengths[2] > 6) fail('box-shadow blur over 6px', m.index ?? 0, part.trim());
    }
  }
  if (isCopy(rel)) {
    each(/—/g, 'em dash in copy');
    const lower = code.toLowerCase();
    for (const w of BANNED_WORDS) {
      const re = new RegExp(`(^|[^a-z])${w.replace(/[-']/g, (c) => `\\${c}`)}([^a-z]|$)`, 'g');
      for (const m of lower.matchAll(re)) fail('banned word', m.index ?? 0, w);
    }
  }
}

if (uppercaseCount > 2) problems.push(`text-transform: uppercase is used ${uppercaseCount} times (at most 2 allowed)`);

if (problems.length) {
  console.error(`slop-check: ${problems.length} problem(s)\n` + problems.map((p) => `  - ${p}`).join('\n'));
  process.exit(1);
}
console.log(`slop-check: OK (${files.length} files scanned)`);
