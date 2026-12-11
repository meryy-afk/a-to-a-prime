/**
 * Puzzles for the Challenge: a random preimage and its image; the reader names
 * the transformation. An answer is right when it is the SAME MAP, not the same
 * words: "270° clockwise" and "90° counterclockwise" are both right, and so is
 * "dilation with k = −1" for a half-turn. We compare the affine maps.
 *
 * Levels (brief, section 7.3):
 *   1. axes, and multiples of 90° about O (plus translations);
 *   2. any center or line, and dilations with positive k;
 *   3. negative k, and compositions of two transformations.
 */
import { applyAll, compose, nearAffine, type Affine } from '../../math/affine';
import { classify } from '../../math/classify';
import { lineDirection, linePoint, specToAffine, type TransformSpec } from '../../math/transforms';
import { dist, signedArea, type Vec } from '../../math/vec';

export type Level = 1 | 2 | 3;

export interface Puzzle {
  level: Level;
  pre: Vec[];
  /** How the image was made (one step, or two for a composition). */
  steps: TransformSpec[];
  target: Affine;
  /** The single transformation, as a spec, for showing the rule and replaying the answer. */
  answer: TransformSpec;
  prompt: string;
}

type Rng = () => number;
const pick = <T,>(rng: Rng, xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)];
const int = (rng: Rng, a: number, b: number) => a + Math.floor(rng() * (b - a + 1));
const O: Vec = { x: 0, y: 0 };

/** A scalene triangle with whole-number vertices in a box, not too thin. */
const triangle = (rng: Rng, x0: number, x1: number, y0: number, y1: number): Vec[] => {
  for (;;) {
    const t = [0, 1, 2].map(() => ({ x: int(rng, x0, x1), y: int(rng, y0, y1) }));
    const area = Math.abs(signedArea(t));
    const s = [dist(t[0], t[1]), dist(t[1], t[2]), dist(t[2], t[0])];
    const scalene = Math.abs(s[0] - s[1]) > 0.3 && Math.abs(s[1] - s[2]) > 0.3 && Math.abs(s[0] - s[2]) > 0.3;
    if (area >= 3 && scalene) return t;
  }
};

const inView = (pts: Vec[], lim = 10) => pts.every((p) => Math.abs(p.x) <= lim && Math.abs(p.y) <= lim);

/** Turn a single affine map back into a spec the answer form can show (null if it has no such form). */
export const specOf = (T: Affine): TransformSpec | null => {
  const c = classify(T);
  switch (c.kind) {
    case 'translation':
      return { op: 'translate', a: c.vector.x, b: c.vector.y };
    case 'rotation':
      return { op: 'rotate', angle: c.angle, center: c.center };
    case 'dilation':
      return { op: 'dilate', k: c.k, center: c.center };
    case 'reflection': {
      // write the line the way the textbook would: x = h, y = h, y = x, y = −x or y = mx + c
      const { n, d } = c.line;
      const r = (x: number) => Math.round(x * 1e9) / 1e9;
      if (Math.abs(n.y) < 1e-9) return { op: 'reflect', line: { kind: 'x=h', h: r(d / n.x) } };
      const m = r(-n.x / n.y);
      const cc = r(d / n.y);
      if (m === 0) return { op: 'reflect', line: { kind: 'y=h', h: cc } };
      if (cc === 0 && m === 1) return { op: 'reflect', line: { kind: 'y=x' } };
      if (cc === 0 && m === -1) return { op: 'reflect', line: { kind: 'y=-x' } };
      if (m === 1 || m === -1 || Number.isInteger(m)) return { op: 'reflect', line: { kind: 'mx+c', m, c: cc } };
      const p = linePoint(c.line);
      const u = lineDirection(c.line);
      return { op: 'reflect', line: { kind: 'two-points', p, q: { x: p.x + u.x, y: p.y + u.y } } };
    }
    default:
      return null;
  }
};

const ONE_STEP: Record<Level, ((rng: Rng) => TransformSpec)[]> = {
  1: [
    (rng) => {
      let a = 0;
      let b = 0;
      while (a === 0 && b === 0) {
        a = int(rng, -6, 6);
        b = int(rng, -6, 6);
      }
      return { op: 'translate', a, b };
    },
    (rng) => ({ op: 'rotate', angle: pick(rng, [90, 180, 270, -90]), center: O }),
    (rng) => ({ op: 'reflect', line: { kind: pick(rng, ['x-axis', 'y-axis'] as const) } }),
  ],
  2: [
    (rng) => ({ op: 'rotate', angle: pick(rng, [90, 180, -90]), center: { x: int(rng, -3, 3), y: int(rng, -3, 3) } }),
    (rng) => {
      const kind = pick(rng, ['x=h', 'y=h', 'y=x', 'y=-x', 'mx+c'] as const);
      if (kind === 'x=h' || kind === 'y=h') return { op: 'reflect', line: { kind, h: int(rng, -3, 3) } };
      if (kind === 'mx+c') return { op: 'reflect', line: { kind, m: pick(rng, [1, -1]), c: int(rng, -3, 3) } };
      return { op: 'reflect', line: { kind } };
    },
    (rng) => ({ op: 'dilate', k: pick(rng, [2, 3, 0.5]), center: { x: int(rng, -3, 3), y: int(rng, -3, 3) } }),
  ],
  3: [(rng) => ({ op: 'dilate', k: pick(rng, [-0.5, -2, -1.5]), center: { x: int(rng, -2, 2), y: int(rng, -2, 2) } })],
};

/** Two-step puzzles for level 3: the composition is again ONE transformation of the four kinds. */
const TWO_STEP: ((rng: Rng) => TransformSpec[])[] = [
  (rng) => {
    const h = int(rng, -3, 1);
    return [
      { op: 'reflect', line: { kind: 'x=h', h } },
      { op: 'reflect', line: { kind: 'x=h', h: h + int(rng, 1, 3) } },
    ];
  },
  () => [
    { op: 'reflect', line: { kind: 'x-axis' } },
    { op: 'reflect', line: { kind: 'y=x' } },
  ],
  (rng) => [
    { op: 'rotate', angle: 90, center: O },
    { op: 'reflect', line: { kind: pick(rng, ['y-axis', 'x-axis'] as const) } },
  ],
  (rng) => [
    { op: 'rotate', angle: pick(rng, [90, -90]), center: O },
    { op: 'rotate', angle: pick(rng, [90, 180]), center: O },
  ],
];

export function generate(level: Level, rng: Rng = Math.random): Puzzle {
  for (let attempt = 0; attempt < 200; attempt++) {
    const two = level === 3 && rng() < 0.6;
    const steps = two ? pick(rng, TWO_STEP)(rng) : [pick(rng, ONE_STEP[level])(rng)];
    const pre = level === 1 ? triangle(rng, 1, 5, 1, 5) : triangle(rng, -3, 4, -2, 5);
    const target = compose(...steps.map(specToAffine));
    const img = applyAll(target, pre);
    if (!inView(img)) continue;
    if (img.every((p, i) => dist(p, pre[i]) < 1e-9)) continue; // the identity is not a puzzle
    const answer = two ? specOf(target) : steps[0];
    if (!answer) continue;
    const prompt = two
      ? 'The red image was made by two transformations, one after the other. Which single transformation maps the blue triangle onto it?'
      : 'Which transformation maps the blue triangle onto the red one?';
    return { level, pre, steps, target, answer, prompt };
  }
  // fall back to a sure puzzle
  const steps: TransformSpec[] = [{ op: 'rotate', angle: 90, center: O }];
  return { level, pre: [{ x: 1, y: 1 }, { x: 5, y: 2 }, { x: 2, y: 4 }], steps, target: specToAffine(steps[0]), answer: steps[0], prompt: 'Which transformation maps the blue triangle onto the red one?' };
}

/** Right when the reader's transformation is the same map as the puzzle's. */
export const isRight = (p: Puzzle, ans: TransformSpec): boolean => nearAffine(specToAffine(ans), p.target, 1e-6);
