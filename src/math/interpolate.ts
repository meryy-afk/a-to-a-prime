/**
 * interpolate.ts: the animation paths. They must be mathematically honest.
 *
 * t runs from 0 (preimage) to 1 (image). We never move points with t itself
 * but with the eased value e = e(t), which starts slowly, speeds up and
 * slows down again (easeInOutCubic). e never goes below 0 or above 1, so the
 * animation never shows an angle or a scale factor the user did not choose.
 *
 * The key idea: every in-between frame is itself a transformation.
 *   translation  frame(e) = translation by e·v
 *   rotation     frame(e) = rotation by e·θ about the same center
 *   dilation     frame(e) = dilation by k(e) = 1 + e·(k − 1) about the same center
 *   reflection   frame(e) = each point slides along its perpendicular to the mirror
 * So the code can say:  position(t) = frame(e(t)) applied to P.
 */
import { IDENTITY, after, blend, det, invert, type Affine } from './affine';
import { classify } from './classify';
import { dilate, rotate, specToAffine, translate, type TransformSpec } from './transforms';
import { near, nearVec } from './vec';

/* ------------------------------------------------------------------ */
/* Easing                                                              */
/* ------------------------------------------------------------------ */

/**
 * easeInOutCubic: slow start, fast middle, slow end.
 *   e(t) = 4t³                 for t < ½
 *   e(t) = 1 − (−2t + 2)³ / 2  for t ≥ ½
 * e(0) = 0, e(½) = ½, e(1) = 1, and 0 ≤ e ≤ 1: no overshoot.
 */
export const easeInOutCubic = (t: number): number => {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/**
 * easeOutCubic: starts at full speed and slows down. Used only for short
 * re-targeting moves (when the user changes a value mid-animation), so that
 * a slider that keeps moving does not cause stop-and-go motion. Also no overshoot.
 */
export const easeOutCubic = (t: number): number => {
  const x = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - x, 3);
};

/* ------------------------------------------------------------------ */
/* The frame at eased progress e                                       */
/* ------------------------------------------------------------------ */

export type ReflectMode = 'fold' | 'flip';
export type DilateMode = 'direct' | 'composition';

export interface FrameOptions {
  reflectMode?: ReflectMode;
  dilateMode?: DilateMode;
}

export interface Frame {
  /** The in-between map: the moving figure is frame.T applied to the preimage. */
  T: Affine;
  /** For "Flip 3D": true while we see the back of the card (cos(π·e) < 0). */
  backFace: boolean;
}

/**
 * The in-between transformation at eased progress e (0 ≤ e ≤ 1).
 */
export const frameAt = (spec: TransformSpec, e: number, opts: FrameOptions = {}): Frame => {
  switch (spec.op) {
    case 'translate':
      // P(t) = P + e·v : every point moves by the same part of the same arrow.
      return { T: translate(e * spec.a, e * spec.b), backFace: false };

    case 'rotate':
      // P(t) = C + R(e·θ)(P − C) : every point stays on its circle around C.
      // (Never move points in straight lines here: a straight path would
      //  shrink the figure, and at 180° squash it through the center.)
      return { T: rotate(e * spec.angle, spec.center), backFace: false };

    case 'reflect': {
      const R = specToAffine(spec); // P′ = full reflection
      if (opts.reflectMode === 'flip') {
        // "Flip 3D": turn the plane 180° about the mirror, like a card, and look from above.
        // A point at distance d from the mirror is seen at distance d·cos(π·e).
        // Seen distance d·cos(πe) means the point is a fraction (1 − cos πe)/2 of the way to P′.
        const c = Math.cos(Math.PI * e);
        return { T: blend(IDENTITY, R, (1 - c) / 2), backFace: c < 0 };
      }
      // "Fold": P(t) = P + e·(P′ − P). Each point slides straight across the
      // mirror along its perpendicular. All points reach the mirror together at e = ½.
      return { T: blend(IDENTITY, R, e), backFace: false };
    }

    case 'dilate': {
      const k = spec.k;
      if (opts.dilateMode === 'composition' && k < 0) {
        // Show k < 0 as two steps: first a dilation by |k|, then a half-turn about C.
        const a = Math.abs(k);
        if (e <= 0.5) {
          const s = e / 0.5;
          return { T: dilate(1 + s * (a - 1), spec.center), backFace: false };
        }
        const s = (e - 0.5) / 0.5;
        return { T: after(rotate(180 * s, spec.center), dilate(a, spec.center)), backFace: false };
      }
      // k(t) = 1 + e·(k − 1),  P(t) = C + k(t)·(P − C) : every point slides along its ray from C.
      // For k < 0, k(t) passes through 0, so the figure goes through C and comes out turned.
      return { T: dilate(1 + e * (k - 1), spec.center), backFace: false };
    }
  }
};

/* ------------------------------------------------------------------ */
/* Durations: bigger changes take longer                                */
/* ------------------------------------------------------------------ */

/** Base duration in milliseconds at 1× speed (brief, section 8.6). */
export const durationFor = (spec: TransformSpec): number => {
  switch (spec.op) {
    case 'translate':
      return Math.min(2000, 600 + 90 * Math.hypot(spec.a, spec.b));
    case 'rotate':
      return Math.min(2600, 500 + 6 * Math.abs(spec.angle));
    case 'dilate':
      if (spec.k < 0) return 1200;
      if (spec.k === 0) return 700;
      return Math.min(2200, 700 + 400 * Math.abs(Math.log(Math.abs(spec.k))));
    case 'reflect':
      return 1200;
  }
};

/* ------------------------------------------------------------------ */
/* Re-targeting: moving from what is on screen to a new target          */
/* ------------------------------------------------------------------ */

/**
 * When the user changes a value, the red figure moves from where it is now
 * (map A0) to the new image (map A1). The move between them is
 *     D = A1 ∘ A0⁻¹
 * and D is itself a transformation, so we can animate it honestly:
 * a rotation turns, a dilation slides along rays, a translation slides.
 * If A0 has squashed the figure flat (det = 0, e.g. half-way through a fold),
 * there is no inverse and the points simply slide straight to their targets.
 */
export const retargetPath = (A0: Affine, A1: Affine): ((e: number) => Affine) => {
  const inv0 = invert(A0);
  if (!inv0 || Math.abs(det(A0)) < 1e-6) return (e) => blend(A0, A1, e);
  const D = after(A1, inv0);
  const c = classify(D);
  switch (c.kind) {
    case 'identity':
      return () => A1;
    case 'translation':
      return (e) => after(translate(e * c.vector.x, e * c.vector.y), A0);
    case 'rotation':
      return (e) => after(rotate(e * c.angle, c.center), A0);
    case 'dilation':
      return (e) => after(dilate(1 + e * (c.k - 1), c.center), A0);
    case 'spiral-similarity':
      return (e) => after(rotate(e * c.angle, c.center), after(dilate(1 + e * (c.scale - 1), c.center), A0));
    default:
      // Orientation-reversing moves (reflections, glide reflections): slide every point straight across.
      return (e) => after(blend(IDENTITY, D, e), A0);
  }
};

/** A rough duration for a re-targeting move (shorter than a full animation). */
export const retargetDuration = (A0: Affine, A1: Affine): number => {
  const inv0 = invert(A0);
  if (!inv0) return 360;
  const c = classify(after(A1, inv0));
  switch (c.kind) {
    case 'identity':
      return 0;
    case 'translation':
      return Math.min(700, 220 + 40 * Math.hypot(c.vector.x, c.vector.y));
    case 'rotation':
      return Math.min(800, 220 + 3 * Math.abs(c.angle));
    case 'dilation':
      return Math.min(700, 260 + 250 * Math.abs(Math.log(Math.abs(c.k) || 1)));
    default:
      return 480;
  }
};

/** Two specs that only differ in a way that a parameter sweep can show (same op and same center). */
export const sameFamily = (a: TransformSpec, b: TransformSpec): boolean => {
  if (a.op !== b.op) return false;
  if (a.op === 'translate') return true;
  if (a.op === 'rotate' && b.op === 'rotate') return nearVec(a.center, b.center);
  if (a.op === 'dilate' && b.op === 'dilate') return nearVec(a.center, b.center) && !near(a.k, 0) && !near(b.k, 0);
  return false;
};
