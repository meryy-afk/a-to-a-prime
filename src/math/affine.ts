/**
 * affine.ts: every transformation on this site is an AFFINE MAP
 *
 *      P′ = M · P + v
 *
 * where M is a 2 × 2 matrix and v is a vector.
 *
 *      ⎡x′⎤   ⎡a  b⎤ ⎡x⎤   ⎡e⎤        x′ = a·x + b·y + e
 *      ⎣y′⎦ = ⎣c  d⎦ ⎣y⎦ + ⎣f⎦   i.e.  y′ = c·x + d·y + f
 *
 * The matrix M does the turning, flipping and stretching;
 * the vector v does the sliding.
 */
import { EPS, near, type Vec } from './vec';

export interface Affine {
  /** Matrix entries, row by row: M = [[a, b], [c, d]]. */
  a: number;
  b: number;
  c: number;
  d: number;
  /** Translation part v = (e, f). */
  e: number;
  f: number;
}

export const IDENTITY: Affine = Object.freeze({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });

/** Apply the map to a point: P′ = M·P + v. */
export const apply = (T: Affine, p: Vec): Vec => ({
  x: T.a * p.x + T.b * p.y + T.e,
  y: T.c * p.x + T.d * p.y + T.f,
});

/** Apply the map to every vertex of a polygon. */
export const applyAll = (T: Affine, pts: readonly Vec[]): Vec[] => pts.map((p) => apply(T, p));

/**
 * Determinant det M = ad − bc.
 * |det M| tells how areas are multiplied.
 * The SIGN of det M tells whether orientation is kept (+) or reversed (−).
 */
export const det = (T: Affine): number => T.a * T.d - T.b * T.c;

/**
 * Composition, in the order you DO the transformations.
 *
 *   compose(T1, T2, T3) means: first T1, then T2, then T3.
 *
 * In function notation this is T3 ∘ T2 ∘ T1 (the last one is written first),
 * so the matrices multiply right-to-left: M = M3 · M2 · M1.
 * This matches the textbook's prime notation: A → A′ → A″ → A‴.
 */
export const compose = (...ts: Affine[]): Affine => ts.reduce((acc, t) => after(t, acc), IDENTITY);

/**
 * after(S, T) = S ∘ T: first T, then S.
 *   S(T(P)) = Ms(Mt·P + vt) + vs = (Ms·Mt)·P + (Ms·vt + vs)
 */
export const after = (S: Affine, T: Affine): Affine => ({
  a: S.a * T.a + S.b * T.c,
  b: S.a * T.b + S.b * T.d,
  c: S.c * T.a + S.d * T.c,
  d: S.c * T.b + S.d * T.d,
  e: S.a * T.e + S.b * T.f + S.e,
  f: S.c * T.e + S.d * T.f + S.f,
});

/** The inverse map (undoes T). Returns null when T squashes the plane (det = 0). */
export const invert = (T: Affine): Affine | null => {
  const D = det(T);
  if (Math.abs(D) < EPS) return null;
  const a = T.d / D;
  const b = -T.b / D;
  const c = -T.c / D;
  const d = T.a / D;
  return { a, b, c, d, e: -(a * T.e + b * T.f), f: -(c * T.e + d * T.f) };
};

/**
 * A weighted mix of two maps: (1 − s)·S + s·T.
 * Because both are affine, the mix is affine too. Used for the "fold"
 * animation of a reflection, where every point slides straight to its image.
 */
export const blend = (S: Affine, T: Affine, s: number): Affine => ({
  a: S.a + s * (T.a - S.a),
  b: S.b + s * (T.b - S.b),
  c: S.c + s * (T.c - S.c),
  d: S.d + s * (T.d - S.d),
  e: S.e + s * (T.e - S.e),
  f: S.f + s * (T.f - S.f),
});

/** Are two maps the same within a tolerance? */
export const nearAffine = (S: Affine, T: Affine, tol = 1e-9): boolean =>
  near(S.a, T.a, tol) &&
  near(S.b, T.b, tol) &&
  near(S.c, T.c, tol) &&
  near(S.d, T.d, tol) &&
  near(S.e, T.e, tol) &&
  near(S.f, T.f, tol);

/**
 * Solve (I − M)·c = v for c: the point that the map does not move
 * (the center of a rotation or of a dilation). Returns null if there is none.
 */
export const fixedPoint = (T: Affine): Vec | null => {
  // (I − M) = [[1 − a, −b], [−c, 1 − d]]
  const p = 1 - T.a;
  const q = -T.b;
  const r = -T.c;
  const s = 1 - T.d;
  const D = p * s - q * r;
  if (Math.abs(D) < 1e-12) return null;
  // Cramer's rule
  return { x: (T.e * s - q * T.f) / D, y: (p * T.f - r * T.e) / D };
};
