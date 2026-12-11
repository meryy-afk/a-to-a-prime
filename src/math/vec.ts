/**
 * vec.ts: points and vectors on the coordinate plane.
 *
 * All mathematics on this site uses ordinary math coordinates:
 * x grows to the right and y grows UP (like in the textbook).
 * Only the drawing code (figure/worldToScreen.ts) flips y for the screen.
 */

export interface Vec {
  x: number;
  y: number;
}

/** Tolerance used everywhere: two numbers closer than this are treated as equal. */
export const EPS = 1e-9;

export const vec = (x: number, y: number): Vec => ({ x, y });
export const ORIGIN: Vec = Object.freeze({ x: 0, y: 0 });

/** P + Q */
export const add = (p: Vec, q: Vec): Vec => ({ x: p.x + q.x, y: p.y + q.y });

/** P − Q (the vector that goes from Q to P) */
export const sub = (p: Vec, q: Vec): Vec => ({ x: p.x - q.x, y: p.y - q.y });

/** k · P (stretch the vector P by the number k) */
export const scale = (p: Vec, k: number): Vec => ({ x: p.x * k, y: p.y * k });

/** Dot product P · Q = x₁x₂ + y₁y₂. It is 0 exactly when the vectors are perpendicular. */
export const dot = (p: Vec, q: Vec): number => p.x * q.x + p.y * q.y;

/**
 * 2D cross product P × Q = x₁y₂ − y₁x₂.
 * Positive when Q is counterclockwise from P, negative when clockwise.
 */
export const cross = (p: Vec, q: Vec): number => p.x * q.y - p.y * q.x;

/** Length |P| = √(x² + y²) (Pythagoras). */
export const len = (p: Vec): number => Math.hypot(p.x, p.y);

/** Distance between two points: |P − Q|. */
export const dist = (p: Vec, q: Vec): number => Math.hypot(p.x - q.x, p.y - q.y);

/** The point that is a fraction s of the way from P to Q: P + s(Q − P). */
export const lerp = (p: Vec, q: Vec, s: number): Vec => ({
  x: p.x + s * (q.x - p.x),
  y: p.y + s * (q.y - p.y),
});

/** Midpoint of PQ: ((x₁ + x₂)/2, (y₁ + y₂)/2). */
export const midpoint = (p: Vec, q: Vec): Vec => lerp(p, q, 0.5);

/** Turn a vector by +90° (counterclockwise): (x, y) → (−y, x). */
export const perp = (p: Vec): Vec => ({ x: -p.y, y: p.x });

/** A vector of length 1 with the same direction as P. */
export const normalize = (p: Vec): Vec => {
  const l = len(p);
  return l < EPS ? { x: 0, y: 0 } : { x: p.x / l, y: p.y / l };
};

/** Are two numbers equal within the tolerance? */
export const near = (a: number, b: number, tol = EPS): boolean => Math.abs(a - b) <= tol;

/** Are two points equal within the tolerance? */
export const nearVec = (p: Vec, q: Vec, tol = EPS): boolean =>
  near(p.x, q.x, tol) && near(p.y, q.y, tol);

export const degToRad = (deg: number): number => (deg * Math.PI) / 180;
export const radToDeg = (rad: number): number => (rad * 180) / Math.PI;

/**
 * Signed area of a polygon (the shoelace formula):
 *   area = ½ · Σ (xᵢ·yᵢ₊₁ − xᵢ₊₁·yᵢ)
 * Positive when the vertices A, B, C, … go counterclockwise,
 * negative when they go clockwise. Its sign is the polygon's ORIENTATION.
 */
export const signedArea = (pts: readonly Vec[]): number => {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    s += p.x * q.y - q.x * p.y;
  }
  return s / 2;
};

/**
 * Interior angle (in degrees) at vertex i of a polygon:
 * the angle between the two sides that meet at that vertex.
 */
export const angleAt = (pts: readonly Vec[], i: number): number => {
  const n = pts.length;
  const p = pts[i];
  const a = sub(pts[(i - 1 + n) % n], p);
  const b = sub(pts[(i + 1) % n], p);
  const la = len(a);
  const lb = len(b);
  if (la < EPS || lb < EPS) return 0;
  const c = Math.max(-1, Math.min(1, dot(a, b) / (la * lb)));
  return radToDeg(Math.acos(c));
};
