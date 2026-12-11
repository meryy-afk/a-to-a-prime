/**
 * format.ts: how numbers, points and lines are written on the site.
 *
 * Rules (from the project brief, section 8.4):
 *  - integers are shown exactly: 3, −2, 0;
 *  - a number that is exactly a short decimal is shown exactly: 0.5, 2.25;
 *  - any other number is rounded to 2 decimals and marked with ≈;
 *  - the true minus sign "−" (U+2212) is used, never a hyphen;
 *  - the prime "′" (U+2032) is used, never an apostrophe;
 *  - anything smaller than 0.000000001 counts as 0, so "−0" never appears.
 */
import { EPS, near, type Vec } from './vec';
import type { Line } from './transforms';

export const MINUS = '−';
export const PRIME = '′';
export const DOUBLE_PRIME = '″';
export const TRIPLE_PRIME = '‴';
export const QUAD_PRIME = '⁗';
export const TIMES = '×';
export const DEG = '°';
export const APPROX = '≈';

/** Treat tiny numbers as 0 (removes −0 and rounding dust). */
export const clean = (x: number): number => (Math.abs(x) < EPS ? 0 : x);

/** Round to a whole number when x is within the tolerance of one. */
const snap = (x: number): number => {
  const r = Math.round(x);
  return near(x, r) ? r : x;
};

/** Is x (within 1e-9) a number with at most 2 decimal places? Then it can be shown exactly. */
export const isExact = (x: number): boolean => {
  const h = x * 100;
  return near(h, Math.round(h), 1e-7);
};

/** Write a number with the true minus sign, without ≈. */
export const num = (x: number): string => {
  const v = clean(snap(x));
  let s: string;
  if (Number.isInteger(v)) s = String(Math.abs(v));
  else if (isExact(v)) s = String(Math.round(Math.abs(v) * 100) / 100);
  else s = Math.abs(v).toFixed(2);
  return (v < 0 && s !== '0' && s !== '0.00' ? MINUS : '') + s;
};

/** Write a number, with "≈ " in front when it had to be rounded. */
export const fmt = (x: number): string => (isExact(x) ? num(x) : `${APPROX} ${num(x)}`);

/** Write a point: (2, −3). Rounded values get one ≈ in front: ≈ (1.41, 2). */
export const fmtPoint = (p: Vec): string => {
  const body = `(${num(p.x)}, ${num(p.y)})`;
  return isExact(p.x) && isExact(p.y) ? body : `${APPROX} ${body}`;
};

/** Point coordinates without the ≈ mark (for tight places such as figure labels). */
export const pointBody = (p: Vec): string => `(${num(p.x)}, ${num(p.y)})`;

/** Write an angle in degrees: 90°, ≈ 33.69°. */
export const fmtDeg = (deg: number): string => `${fmt(deg)}${DEG}`;

/** Primes for the n-th image: A, A′, A″, A‴, A⁗. */
export const primes = (n: number): string =>
  n <= 0 ? '' : n === 1 ? PRIME : n === 2 ? DOUBLE_PRIME : n === 3 ? TRIPLE_PRIME : n === 4 ? QUAD_PRIME : `(${n})`;

/** The label of a vertex in the n-th image: label("A", 1) = "A′". */
export const primeLabel = (name: string, n: number): string => name + primes(n);

/** Vertex names A, B, C, …, Z, then A₁, B₁, … */
export const vertexName = (i: number): string => {
  const letter = String.fromCharCode(65 + (i % 26));
  const round = Math.floor(i / 26);
  return round === 0 ? letter : letter + String.fromCharCode(0x2080 + round);
};

/** " + 3" or " − 5" (for building expressions such as x − 5). Returns "" for 0. */
export const signed = (x: number): string => {
  const v = clean(snap(x));
  if (v === 0) return '';
  return v > 0 ? ` + ${num(v)}` : ` ${MINUS} ${num(-v)}`;
};

/**
 * Turn a number into a simple fraction when it is one (denominator up to 12):
 * 0.3333… → {n: 1, d: 3}. Returns null if it is not.
 */
export const toFraction = (x: number, maxDen = 12): { n: number; d: number } | null => {
  for (let d = 1; d <= maxDen; d++) {
    const n = Math.round(x * d);
    if (near(x * d, n, 1e-9)) return { n, d };
  }
  return null;
};

/**
 * Write a scale factor: integers and short decimals as they are,
 * thirds, sixths and so on as fractions (1/3, −2/3), anything else ≈ 2 decimals.
 */
export const fmtScale = (k: number): string => {
  if (isExact(k)) return num(k);
  const f = toFraction(k);
  if (f) return `${f.n < 0 ? MINUS : ''}${Math.abs(f.n)}/${f.d}`;
  return fmt(k);
};

/** The same scale factor as TeX for KaTeX (uses \tfrac for fractions). */
export const texScale = (k: number): string => {
  if (isExact(k)) return texNum(k);
  const f = toFraction(k);
  if (f) return `${f.n < 0 ? '-' : ''}\\tfrac{${Math.abs(f.n)}}{${f.d}}`;
  return texNum(k);
};

/** A number for TeX. KaTeX turns "-" into a true minus sign by itself. */
export const texNum = (x: number): string => num(x).replace(MINUS, '-');

/* ------------------------------------------------------------------ */
/* Sentences                                                           */
/* ------------------------------------------------------------------ */

const units = (n: number): string => `${num(Math.abs(n))} ${near(Math.abs(n), 1) ? 'unit' : 'units'}`;

/**
 * The textbook's way to describe a translation:
 * (−5, −3) → "5 units to the left and 3 units down".
 */
export const translationSentence = (a: number, b: number): string => {
  const parts: string[] = [];
  if (clean(a) !== 0) parts.push(`${units(a)} to the ${a > 0 ? 'right' : 'left'}`);
  if (clean(b) !== 0) parts.push(`${units(b)} ${b > 0 ? 'up' : 'down'}`);
  if (parts.length === 0) return 'no movement (the zero vector)';
  return parts.join(' and ');
};

/** "counterclockwise" for positive angles, "clockwise" for negative ones. */
export const turnDirection = (deg: number): 'counterclockwise' | 'clockwise' =>
  deg >= 0 ? 'counterclockwise' : 'clockwise';

/** Name of a point for sentences: "O" for the origin, otherwise its coordinates. */
export const centerName = (c: Vec): string =>
  near(c.x, 0) && near(c.y, 0) ? 'O' : fmtPoint(c);

/* ------------------------------------------------------------------ */
/* Lines                                                               */
/* ------------------------------------------------------------------ */

/**
 * The equation of a line in textbook form:
 * "x = 3", "y = −2", "y = x", "y = −x", "y = 2x + 1", "y ≈ 0.58x".
 */
export const lineEquation = (l: Line): string => {
  const { n, d } = l;
  if (near(n.y, 0, 1e-9)) {
    const h = d / n.x; // vertical line x = h
    return `x ${isExact(h) ? '=' : APPROX} ${num(h)}`;
  }
  // n.x·x + n.y·y = d  →  y = (−n.x/n.y)·x + d/n.y
  const m = clean(snap(-n.x / n.y));
  const c = clean(snap(d / n.y));
  const exact = isExact(m) && isExact(c);
  let rhs: string;
  if (m === 0) rhs = num(c);
  else {
    const mPart = near(m, 1) ? 'x' : near(m, -1) ? `${MINUS}x` : `${num(m)}x`;
    rhs = mPart + signed(c);
  }
  return `y ${exact ? '=' : APPROX} ${rhs}`;
};

/** "the x-axis", "the y-axis" or "the line y = x". */
export const lineName = (l: Line): string => {
  const eq = lineEquation(l);
  if (eq === 'y = 0') return 'the x-axis';
  if (eq === 'x = 0') return 'the y-axis';
  return `the line ${eq}`;
};

/** A line through point P with direction u, converted to n·X = d. */
export const lineThrough = (p: Vec, u: Vec): Line => {
  const l = Math.hypot(u.x, u.y);
  const n = { x: -u.y / l, y: u.x / l };
  return { n, d: n.x * p.x + n.y * p.y };
};

