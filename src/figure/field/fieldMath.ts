/**
 * fieldMath.ts: the points behind the page.
 *
 * The background is not decoration: it is the same coordinate plane as the
 * figures. Every dot is a point with whole-number coordinates, and every
 * move of the background is one of the transformations of chapter 2. So
 * the background shows the first idea of the chapter: a transformation
 * moves EVERY point of the plane, not only the shape we are looking at.
 *
 * Why whole-number points: the moves used here (translations by whole
 * vectors, quarter and half turns about a whole point, reflections in the
 * axes and in y = ±x, and a dilation by 2 followed by 1/2) send whole
 * points to whole points, so a dot always lands exactly on another place
 * of the grid, and its coordinates can be read exactly.
 */
import { apply, type Affine } from '../../math/affine';
import { specToAffine, type TransformSpec } from '../../math/transforms';
import type { Vec } from '../../math/vec';

/** A small seeded random generator (mulberry32), so the field looks the same on every visit. */
export const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Whole-number points in a box, each kept with the given probability. */
export const latticeSubset = (
  rng: () => number,
  box: { xmin: number; xmax: number; ymin: number; ymax: number },
  density: number,
  keep: (p: Vec) => boolean = () => true,
): Vec[] => {
  const out: Vec[] = [];
  for (let x = Math.ceil(box.xmin); x <= Math.floor(box.xmax); x++) {
    for (let y = Math.ceil(box.ymin); y <= Math.floor(box.ymax); y++) {
      if (rng() < density && keep({ x, y })) out.push({ x, y });
    }
  }
  return out;
};

/**
 * Wrap a point into the square −H ≤ x, y < H (a torus). A translation that
 * pushes a dot out of one side brings it back in at the other side; the
 * square is larger than the screen, so this never happens where it is seen.
 */
export const wrap = (p: Vec, H: number): Vec => {
  const side = 2 * H;
  const w = (v: number) => ((((v + H) % side) + side) % side) - H;
  return { x: w(p.x), y: w(p.y) };
};

/** Which part of the chapter the background repeats. */
export type AmbientMode = 'cycle' | 'translate' | 'rotate' | 'reflect' | 'compose' | 'dilate';

export interface AmbientStep {
  spec: TransformSpec;
  /** True when the step is an isometry of the square grid, so the dots may be wrapped after it. */
  wrap: boolean;
}

const O: Vec = { x: 0, y: 0 };
const VECTORS: Vec[] = [
  { x: 3, y: 1 },
  { x: -2, y: 2 },
  { x: 1, y: -3 },
  { x: -3, y: -1 },
  { x: 2, y: 2 },
];
const MIRRORS: TransformSpec[] = [
  { op: 'reflect', line: { kind: 'y-axis' } },
  { op: 'reflect', line: { kind: 'y=x' } },
  { op: 'reflect', line: { kind: 'x-axis' } },
  { op: 'reflect', line: { kind: 'y=-x' } },
];

/**
 * The next few steps of the background for a mode. A dilation by 2 is
 * always followed by a dilation by 1/2 about the same center, so the dots
 * come back and the field never thins out or piles up.
 */
export const ambientSteps = (mode: AmbientMode, n: number): AmbientStep[] => {
  const iso = (spec: TransformSpec): AmbientStep => ({ spec, wrap: true });
  const v = VECTORS[n % VECTORS.length];
  const mirror = MIRRORS[n % MIRRORS.length];
  switch (mode) {
    case 'translate':
      return [iso({ op: 'translate', a: v.x, b: v.y })];
    case 'rotate':
      return [iso({ op: 'rotate', angle: n % 3 === 2 ? 180 : n % 3 === 1 ? -90 : 90, center: O })];
    case 'reflect':
      return [iso(mirror)];
    case 'compose':
      // a glide reflection: a reflection in the x-axis, then a translation along it
      return [iso({ op: 'reflect', line: { kind: 'x-axis' } }), iso({ op: 'translate', a: n % 2 ? -4 : 4, b: 0 })];
    case 'dilate':
      return n % 2
        ? [iso({ op: 'dilate', k: -1, center: O })]
        : [
            { spec: { op: 'dilate', k: 2, center: O }, wrap: false },
            { spec: { op: 'dilate', k: 0.5, center: O }, wrap: true },
          ];
    case 'cycle': {
      const order: AmbientMode[] = ['translate', 'rotate', 'reflect', 'dilate'];
      return ambientSteps(order[n % order.length], Math.floor(n / order.length));
    }
  }
};

/** Apply a step to a list of points, wrapping them back into the square when that is safe. */
export const applyStep = (step: AmbientStep, pts: Vec[], H: number): Vec[] => {
  const T: Affine = specToAffine(step.spec);
  return pts.map((p) => {
    const q = apply(T, p);
    // the moves keep whole points whole; rounding removes the tiny errors of sin and cos
    const r = { x: Math.round(q.x * 1e6) / 1e6, y: Math.round(q.y * 1e6) / 1e6 };
    return step.wrap ? wrap(r, H) : r;
  });
};
