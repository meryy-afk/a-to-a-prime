/**
 * practice.ts: the content of two more kinds of challenge.
 *
 * "Find the rule": a machine sends every point P to P′. The reader moves P,
 * watches P′, and picks the machine's rule from four. This is how the rules
 * of the textbook were found in the first place: by trying points.
 *
 * "Spot the mistake": a worked solution with one wrong line, made from the
 * mistakes students really make (clockwise for counterclockwise, the wrong
 * mirror, forgetting the center, a sign slip, the wrong order). The reader
 * finds the first wrong line; then the site explains why it is wrong and
 * how to catch such a mistake yourself.
 *
 * Every rule shown here is written FROM its map (texRule), and every line of
 * a solution is computed from the points, so the text and the mathematics
 * cannot disagree. practice.test.ts checks the rest.
 */
import { apply, compose, type Affine } from '../../math/affine';
import { texNum } from '../../math/format';
import { dilate, reflect, rotate, specToAffine, translate, yAxis, type TransformSpec } from '../../math/transforms';
import type { Vec } from '../../math/vec';

/* ------------------------------------------------------------------ */
/* Writing a map as a coordinate rule                                    */
/* ------------------------------------------------------------------ */

const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

/** A coefficient in TeX: 2, \tfrac{1}{2}, 3. */
const coef = (x: number): string => {
  const m = Math.abs(x);
  if (near(m, 0.5)) return '\\tfrac{1}{2}';
  if (near(m, 1 / 3)) return '\\tfrac{1}{3}';
  return texNum(Math.round(m * 1e6) / 1e6);
};

/** a·x + b·y + e, with clean signs and without zero terms: −y, x + 3, 2x, −x + 4. */
export const texLinear = (a: number, b: number, e: number): string => {
  const terms: string[] = [];
  const add = (k: number, v: string) => {
    if (near(k, 0)) return;
    const body = v ? (near(Math.abs(k), 1) ? v : `${coef(k)}${v}`) : coef(k);
    if (!terms.length) terms.push(k < 0 ? `-${body}` : body);
    else terms.push(k < 0 ? `- ${body}` : `+ ${body}`);
  };
  add(a, 'x');
  add(b, 'y');
  add(e, '');
  return terms.length ? terms.join(' ') : '0';
};

/** The rule of an affine map: (x, y) ↦ (…, …). */
export const texRule = (T: Affine): string =>
  `(x,\\ y) \\mapsto (${texLinear(T.a, T.b, T.e)},\\ ${texLinear(T.c, T.d, T.f)})`;

/** The same rule as plain text, for screen readers: (x, y) ↦ (−y, x). */
export const plainRule = (T: Affine): string =>
  texRule(T)
    .replace(/\\mapsto/g, '↦')
    .replace(/\\tfrac\{1\}\{2\}/g, '½')
    .replace(/\\tfrac\{1\}\{3\}/g, '⅓')
    .replace(/\\ /g, ' ')
    .replace(/-/g, '−');

/** A map from its two coordinate formulas: x′ = a·x + b·y + e, y′ = c·x + d·y + f. */
const L = (a: number, b: number, e: number, c: number, d: number, f: number): Affine => ({ a, b, c, d, e, f });

/* ------------------------------------------------------------------ */
/* Find the rule                                                         */
/* ------------------------------------------------------------------ */

export interface Machine {
  id: string;
  /** What the machine is, said in words after the answer. */
  name: string;
  spec: TransformSpec;
  /** Three wrong rules that look alike. */
  decoys: Affine[];
  /** A nudge for the reader who is stuck. */
  hint: string;
}

const O: Vec = { x: 0, y: 0 };
const TRY_AXES = 'Try P(1, 0) and P(0, 1): where do the two arrows of the axes go?';
const TRY_FIXED = 'Look for points that do not move: they lie on the mirror or at the center.';

export const MACHINES: Machine[] = [
  {
    id: 'rot90',
    name: 'a rotation by 90° counterclockwise about O',
    spec: { op: 'rotate', angle: 90, center: O },
    decoys: [L(0, 1, 0, -1, 0, 0), L(-1, 0, 0, 0, -1, 0), L(0, 1, 0, 1, 0, 0)],
    hint: TRY_AXES,
  },
  {
    id: 'rot270',
    name: 'a rotation by 90° clockwise about O',
    spec: { op: 'rotate', angle: -90, center: O },
    decoys: [L(0, -1, 0, 1, 0, 0), L(0, -1, 0, -1, 0, 0), L(1, 0, 0, 0, -1, 0)],
    hint: TRY_AXES,
  },
  {
    id: 'rot180',
    name: 'a rotation by 180° about O (a half-turn)',
    spec: { op: 'rotate', angle: 180, center: O },
    decoys: [L(0, -1, 0, 1, 0, 0), L(-1, 0, 0, 0, 1, 0), L(1, 0, 0, 0, -1, 0)],
    hint: 'Try a few points: is the origin always halfway between P and P′?',
  },
  {
    id: 'reflX',
    name: 'a reflection in the x-axis',
    spec: { op: 'reflect', line: { kind: 'x-axis' } },
    decoys: [L(-1, 0, 0, 0, 1, 0), L(0, 1, 0, 1, 0, 0), L(-1, 0, 0, 0, -1, 0)],
    hint: TRY_FIXED,
  },
  {
    id: 'reflY',
    name: 'a reflection in the y-axis',
    spec: { op: 'reflect', line: { kind: 'y-axis' } },
    decoys: [L(1, 0, 0, 0, -1, 0), L(0, -1, 0, 1, 0, 0), L(0, 1, 0, 1, 0, 0)],
    hint: TRY_FIXED,
  },
  {
    id: 'reflYX',
    name: 'a reflection in the line y = x',
    spec: { op: 'reflect', line: { kind: 'y=x' } },
    decoys: [L(0, -1, 0, -1, 0, 0), L(0, -1, 0, 1, 0, 0), L(1, 0, 0, 0, -1, 0)],
    hint: TRY_FIXED,
  },
  {
    id: 'reflYmX',
    name: 'a reflection in the line y = −x',
    spec: { op: 'reflect', line: { kind: 'y=-x' } },
    decoys: [L(0, 1, 0, 1, 0, 0), L(-1, 0, 0, 0, -1, 0), L(0, 1, 0, -1, 0, 0)],
    hint: TRY_FIXED,
  },
  {
    id: 'trans',
    name: 'a translation by the vector (3, −2)',
    spec: { op: 'translate', a: 3, b: -2 },
    decoys: [L(1, 0, -3, 0, 1, 2), L(1, 0, 3, 0, 1, 2), L(1, 0, -2, 0, 1, 3)],
    hint: 'Move P anywhere: is the arrow from P to P′ always the same?',
  },
  {
    id: 'dil2',
    name: 'a dilation with center O and scale factor 2',
    spec: { op: 'dilate', k: 2, center: O },
    decoys: [L(1, 0, 2, 0, 1, 2), L(2, 0, 0, 0, 1, 0), L(-2, 0, 0, 0, -2, 0)],
    hint: 'Compare the distances OP and OP′, and look at the direction from O.',
  },
  {
    id: 'dilHalfNeg',
    name: 'a dilation with center O and scale factor −1/2',
    spec: { op: 'dilate', k: -0.5, center: O },
    decoys: [L(0.5, 0, 0, 0, 0.5, 0), L(-2, 0, 0, 0, -2, 0), L(-1, 0, 0.5, 0, -1, 0.5)],
    hint: 'Try P(2, 0) and P(0, 2). Is O between P and P′?',
  },
  {
    id: 'reflX2',
    name: 'a reflection in the line x = 2',
    spec: { op: 'reflect', line: { kind: 'x=h', h: 2 } },
    decoys: [L(-1, 0, 0, 0, 1, 0), L(-1, 0, 2, 0, 1, 0), L(1, 0, -4, 0, 1, 0)],
    hint: TRY_FIXED,
  },
  {
    id: 'rot90P',
    name: 'a rotation by 90° counterclockwise about the point (1, 1)',
    spec: { op: 'rotate', angle: 90, center: { x: 1, y: 1 } },
    decoys: [L(0, -1, 0, 1, 0, 0), L(0, 1, 0, -1, 0, 2), L(-1, 0, 2, 0, 1, 0)],
    hint: 'One point does not move at all. Find it: it is the center.',
  },
];

/** The four options of a machine, shuffled, so the place of the right answer gives nothing away. */
export const optionsOf = (m: Machine, random: () => number = Math.random): { T: Affine; right: boolean }[] => {
  const all = [{ T: specToAffine(m.spec), right: true }, ...m.decoys.map((T) => ({ T, right: false }))];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
};

/* ------------------------------------------------------------------ */
/* Spot the mistake                                                      */
/* ------------------------------------------------------------------ */

export interface SolutionLine {
  tex: string;
  /** The first wrong line of the solution. */
  wrong?: boolean;
}

export interface Mistake {
  id: string;
  title: string;
  task: string;
  pre: Vec[];
  /** The right transformation (one map, or steps done in order). */
  steps: TransformSpec[];
  /** What the student's solution does to each point. */
  student: (p: Vec, i: number) => Vec;
  lines: SolutionLine[];
  why: string;
  check: string;
}

const pt = (p: Vec) => `(${texNum(p.x)},\\ ${texNum(p.y)})`;
const LET = ['A', 'B', 'C'];
/** Rows "A(2, 1) → A′(1, −2)" for every point, under a map (from and to are the primes of the names). */
const rows = (pre: Vec[], T: Affine, from = '', to = "'"): SolutionLine[] =>
  pre.map((p, i) => ({ tex: `${LET[i]}${from}${pt(p)} \\to ${LET[i]}${to}${pt(apply(T, p))}` }));

const CW90 = rotate(-90);
const pre1 = [
  { x: 2, y: 1 },
  { x: 5, y: 1 },
  { x: 2, y: 3 },
];
const pre2 = [
  { x: 1, y: 3 },
  { x: 4, y: 2 },
  { x: 2, y: -1 },
];
const pre3 = [
  { x: 2, y: 3 },
  { x: 5, y: 1 },
  { x: 6, y: 4 },
];
const pre4 = [
  { x: 1, y: 4 },
  { x: 3, y: 1 },
  { x: 4, y: 3 },
];
const pre5 = [
  { x: 3, y: 2 },
  { x: 5, y: 2 },
  { x: 3, y: 5 },
];
const pre6 = [
  { x: 3, y: 2 },
  { x: 5, y: 2 },
  { x: 3, y: 4 },
];
const pre7 = [
  { x: 1, y: 2 },
  { x: 3, y: 1 },
  { x: 2, y: -1 },
];
const pre8 = [
  { x: 1, y: 0 },
  { x: 4, y: 1 },
  { x: 2, y: 3 },
];

const P5: Vec = { x: 1, y: 1 };
const P6: Vec = { x: 1, y: 2 };
const T4 = translate(-3, 2);
const slip4 = (p: Vec, i: number): Vec => (i === 0 ? { x: p.x - 3, y: p.y - 2 } : apply(T4, p));
const K7 = dilate(-2);
const slip7 = (p: Vec, i: number): Vec => (i === 1 ? { x: -2 * p.x, y: 2 * p.y } : apply(K7, p));
const REFL_Y = reflect(yAxis());
const ROT90 = rotate(90);
const STUDENT8 = compose(ROT90, REFL_Y); // the student rotated first, then reflected

export const MISTAKES: Mistake[] = [
  {
    id: 'clockwise',
    title: 'Which way is counterclockwise?',
    task: 'Rotate triangle ABC with A(2, 1), B(5, 1), C(2, 3) by 90° counterclockwise about the origin.',
    pre: pre1,
    steps: [{ op: 'rotate', angle: 90, center: O }],
    student: (p) => apply(CW90, p),
    lines: [{ tex: `\\text{Rule: } ${texRule(CW90)}`, wrong: true }, ...rows(pre1, CW90)],
    why: 'The rule (x, y) ↦ (y, −x) turns by 90° clockwise. A quarter turn counterclockwise is (x, y) ↦ (−y, x), so A′ is (−1, 2), B′ is (−1, 5) and C′ is (−3, 2).',
    check: 'Turn the point (1, 0) a quarter turn counterclockwise in your head: it must land on (0, 1). The rule (y, −x) sends it to (0, −1).',
  },
  {
    id: 'mirror',
    title: 'The wrong mirror',
    task: 'Reflect triangle ABC with A(1, 3), B(4, 2), C(2, −1) in the line y = x.',
    pre: pre2,
    steps: [{ op: 'reflect', line: { kind: 'y=x' } }],
    student: (p) => apply(L(0, -1, 0, -1, 0, 0), p),
    lines: [{ tex: `\\text{Rule: } ${texRule(L(0, -1, 0, -1, 0, 0))}`, wrong: true }, ...rows(pre2, L(0, -1, 0, -1, 0, 0))],
    why: 'The rule (x, y) ↦ (−y, −x) is the reflection in the line y = −x. In the line y = x the two coordinates only swap places: (x, y) ↦ (y, x).',
    check: 'A point on the mirror does not move. (2, 2) lies on y = x, but (−y, −x) sends it to (−2, −2).',
  },
  {
    id: 'axis',
    title: 'Which coordinate changes?',
    task: 'Reflect triangle ABC with A(2, 3), B(5, 1), C(6, 4) in the x-axis.',
    pre: pre3,
    steps: [{ op: 'reflect', line: { kind: 'x-axis' } }],
    student: (p) => apply(reflect(yAxis()), p),
    lines: [{ tex: `\\text{Rule: } ${texRule(reflect(yAxis()))}`, wrong: true }, ...rows(pre3, reflect(yAxis()))],
    why: 'A reflection in the x-axis keeps x and changes the sign of y: (x, y) ↦ (x, −y). The rule (−x, y) is the reflection in the y-axis.',
    check: 'Points on the mirror stay where they are. (3, 0) lies on the x-axis, but (−x, y) sends it to (−3, 0).',
  },
  {
    id: 'sign',
    title: 'A sign slip',
    task: 'Translate triangle ABC with A(1, 4), B(3, 1), C(4, 3) by the vector (−3, 2).',
    pre: pre4,
    steps: [{ op: 'translate', a: -3, b: 2 }],
    student: slip4,
    lines: [
      { tex: `\\text{Rule: } ${texRule(T4)}` },
      { tex: `A(1,\\ 4) \\to A'(1 - 3,\\ 4 - 2) = A'(-2,\\ 2)`, wrong: true },
      { tex: `B(3,\\ 1) \\to B'(3 - 3,\\ 1 + 2) = B'(0,\\ 3)` },
      { tex: `C(4,\\ 3) \\to C'(4 - 3,\\ 3 + 2) = C'(1,\\ 5)` },
    ],
    why: 'The vector is (−3, 2), so 2 is added to the y-coordinate: 4 + 2 = 6. A′ is (−2, 6).',
    check: 'In a translation every arrow is the same. Here the arrow from A to A′ is (−3, −2), but the arrows from B to B′ and from C to C′ are (−3, 2).',
  },
  {
    id: 'center-dil',
    title: 'The forgotten center (dilation)',
    task: 'Dilate triangle ABC with A(3, 2), B(5, 2), C(3, 5) with center P(1, 1) and scale factor 2.',
    pre: pre5,
    steps: [{ op: 'dilate', k: 2, center: P5 }],
    student: (p) => apply(dilate(2), p),
    lines: [{ tex: `\\text{Rule: } ${texRule(dilate(2))}`, wrong: true }, ...rows(pre5, dilate(2))],
    why: 'The rule (kx, ky) is a dilation with center O. With center P(1, 1) every point slides along its ray from P: (x, y) ↦ (1 + 2(x − 1), 1 + 2(y − 1)). So A′ is (5, 3), B′ is (9, 3) and C′ is (5, 9).',
    check: 'The center of a dilation does not move. The rule (2x, 2y) sends P(1, 1) to (2, 2).',
  },
  {
    id: 'center-rot',
    title: 'The forgotten center (rotation)',
    task: 'Rotate triangle ABC with A(3, 2), B(5, 2), C(3, 4) by 90° counterclockwise about P(1, 2).',
    pre: pre6,
    steps: [{ op: 'rotate', angle: 90, center: P6 }],
    student: (p) => apply(ROT90, p),
    lines: [{ tex: `\\text{Rule: } ${texRule(ROT90)}`, wrong: true }, ...rows(pre6, ROT90)],
    why: 'The rule (−y, x) turns about the origin. About P(1, 2): move P to O, turn, move back: (x, y) ↦ (1 − (y − 2), 2 + (x − 1)). So A′ is (1, 4), B′ is (1, 6) and C′ is (−1, 4).',
    check: 'The center of a rotation does not move. The rule (−y, x) sends P(1, 2) to (−2, 1).',
  },
  {
    id: 'negative',
    title: 'A negative scale factor',
    task: 'Dilate triangle ABC with A(1, 2), B(3, 1), C(2, −1) with center O and scale factor −2.',
    pre: pre7,
    steps: [{ op: 'dilate', k: -2, center: O }],
    student: slip7,
    lines: [
      { tex: `\\text{Rule: } ${texRule(K7)}` },
      { tex: `A(1,\\ 2) \\to A'(-2 \\cdot 1,\\ -2 \\cdot 2) = A'(-2,\\ -4)` },
      { tex: `B(3,\\ 1) \\to B'(-2 \\cdot 3,\\ -2 \\cdot 1) = B'(-6,\\ 2)`, wrong: true },
      { tex: `C(2,\\ -1) \\to C'(-2 \\cdot 2,\\ -2 \\cdot (-1)) = C'(-4,\\ 2)` },
    ],
    why: 'The scale factor multiplies both coordinates: −2 · 1 = −2, so B′ is (−6, −2).',
    check: 'With k < 0 the center lies between a point and its image, on one line. (3, 1), O and (−6, 2) are not on one line: the arrow to (−6, 2) is not a multiple of the arrow to (3, 1).',
  },
  {
    id: 'order',
    title: 'The order of two steps',
    task: 'Reflect triangle ABC with A(1, 0), B(4, 1), C(2, 3) in the y-axis, then rotate the image by 90° counterclockwise about O.',
    pre: pre8,
    steps: [
      { op: 'reflect', line: { kind: 'y-axis' } },
      { op: 'rotate', angle: 90, center: O },
    ],
    student: (p) => apply(STUDENT8, p),
    lines: [
      { tex: `\\text{Step 1, rotation: } ${texRule(ROT90)}`, wrong: true },
      ...rows(pre8, ROT90),
      { tex: `\\text{Step 2, reflection: } ${texRule(REFL_Y)}` },
      ...rows(pre8.map((p) => apply(ROT90, p)), REFL_Y, "'", "''"),
    ],
    why: 'The task names the reflection first, so it is done first: A → A′ by the reflection, then A′ → A″ by the rotation. In the other order the result is a different map: (y, x) instead of (−y, −x).',
    check: 'Follow one point in the right order. A(1, 0) is reflected to (−1, 0) and then turned to (0, −1). The solution ends at A″(0, 1).',
  },
];

/** The right image of a mistake's triangle. */
export const rightImage = (m: Mistake): Vec[] => {
  const T = compose(...m.steps.map(specToAffine));
  return m.pre.map((p) => apply(T, p));
};

