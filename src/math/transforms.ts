/**
 * transforms.ts: the four transformations of Chapter 2, written as affine maps.
 *
 *   translation   P′ = P + v
 *   rotation      P′ = C + R(θ)·(P − C)
 *   reflection    P′ = P − 2(n·P − d)·n
 *   dilation      P′ = C + k·(P − C)
 */
import type { Affine } from './affine';
import { EPS, ORIGIN, degToRad, dot, len, near, sub, type Vec } from './vec';

/* ------------------------------------------------------------------ */
/* Exact sine and cosine                                               */
/* ------------------------------------------------------------------ */

/**
 * cos and sin of an angle in degrees.
 * For multiples of 90° we return exact values (0, 1 or −1), because the
 * computer's Math.cos(π/2) is 0.0000000000000000612 instead of 0.
 */
export const cosSinDeg = (deg: number): [number, number] => {
  const r = ((deg % 360) + 360) % 360;
  if (near(r, 0) || near(r, 360)) return [1, 0];
  if (near(r, 90)) return [0, 1];
  if (near(r, 180)) return [-1, 0];
  if (near(r, 270)) return [0, -1];
  const t = degToRad(deg);
  return [Math.cos(t), Math.sin(t)];
};

/* ------------------------------------------------------------------ */
/* Lines                                                               */
/* ------------------------------------------------------------------ */

/**
 * A line stored as   n · X = d
 * n is a UNIT normal vector (length 1, perpendicular to the line)
 * and d is the signed distance of the line from the origin O.
 * Example: the line x = 3 has n = (1, 0), d = 3.
 */
export interface Line {
  n: Vec;
  d: number;
}

/** Make a line from any normal vector (not necessarily of length 1). */
const fromNormal = (nx: number, ny: number, d: number): Line => {
  const l = Math.hypot(nx, ny);
  return { n: { x: nx / l, y: ny / l }, d: d / l };
};

/** The x-axis: y = 0. */
export const xAxis = (): Line => ({ n: { x: 0, y: 1 }, d: 0 });
/** The y-axis: x = 0. */
export const yAxis = (): Line => ({ n: { x: 1, y: 0 }, d: 0 });
/** The line y = x, written as −x + y = 0. */
export const yEqualsX = (): Line => fromNormal(-1, 1, 0);
/** The line y = −x, written as x + y = 0. */
export const yEqualsMinusX = (): Line => fromNormal(1, 1, 0);
/** A vertical line x = h. */
export const verticalLine = (h: number): Line => ({ n: { x: 1, y: 0 }, d: h });
/** A horizontal line y = h. */
export const horizontalLine = (h: number): Line => ({ n: { x: 0, y: 1 }, d: h });
/** The line y = mx + c, written as −m·x + y = c. */
export const slopeIntercept = (m: number, c: number): Line => fromNormal(-m, 1, c);
/**
 * The line through two points P and Q.
 * Its direction is Q − P; a normal is that direction turned by 90°.
 */
export const throughPoints = (p: Vec, q: Vec): Line | null => {
  const u = sub(q, p);
  if (len(u) < EPS) return null;
  const nx = -u.y;
  const ny = u.x;
  return fromNormal(nx, ny, nx * p.x + ny * p.y);
};

/** A direction vector along the line (length 1). */
export const lineDirection = (l: Line): Vec => ({ x: -l.n.y, y: l.n.x });

/** The point of the line closest to O. */
export const linePoint = (l: Line): Vec => ({ x: l.n.x * l.d, y: l.n.y * l.d });

/** Signed distance from P to the line (positive on the side n points to). */
export const signedDistance = (l: Line, p: Vec): number => dot(l.n, p) - l.d;

/** The foot of the perpendicular from P to the line. */
export const footOnLine = (l: Line, p: Vec): Vec => {
  const s = signedDistance(l, p);
  return { x: p.x - s * l.n.x, y: p.y - s * l.n.y };
};

/** Describes how a line was chosen in the interface. */
export type LineSpec =
  | { kind: 'x-axis' }
  | { kind: 'y-axis' }
  | { kind: 'y=x' }
  | { kind: 'y=-x' }
  | { kind: 'x=h'; h: number }
  | { kind: 'y=h'; h: number }
  | { kind: 'mx+c'; m: number; c: number }
  | { kind: 'two-points'; p: Vec; q: Vec };

export const lineFromSpec = (s: LineSpec): Line | null => {
  switch (s.kind) {
    case 'x-axis':
      return xAxis();
    case 'y-axis':
      return yAxis();
    case 'y=x':
      return yEqualsX();
    case 'y=-x':
      return yEqualsMinusX();
    case 'x=h':
      return verticalLine(s.h);
    case 'y=h':
      return horizontalLine(s.h);
    case 'mx+c':
      return slopeIntercept(s.m, s.c);
    case 'two-points':
      return throughPoints(s.p, s.q);
  }
};

/* ------------------------------------------------------------------ */
/* The transformations as affine maps                                  */
/* ------------------------------------------------------------------ */

/** Translation by the vector (a, b):  (x, y) → (x + a, y + b).  M = I, v = (a, b). */
export const translate = (a: number, b: number): Affine => ({ a: 1, b: 0, c: 0, d: 1, e: a, f: b });

/**
 * Rotation by θ degrees about the center C (positive θ = counterclockwise).
 *
 *   P′ = C + R(θ)·(P − C),   R(θ) = ⎡cos θ  −sin θ⎤
 *                                    ⎣sin θ   cos θ⎦
 *
 * Move C to the origin, turn about the origin, move back.
 * As an affine map: M = R(θ), v = C − R(θ)·C.
 */
export const rotate = (thetaDeg: number, center: Vec = ORIGIN): Affine => {
  const [c, s] = cosSinDeg(thetaDeg);
  return {
    a: c,
    b: -s,
    c: s,
    d: c,
    e: center.x - (c * center.x - s * center.y),
    f: center.y - (s * center.x + c * center.y),
  };
};

/**
 * Reflection in the line n·X = d.
 *
 *   P′ = P − 2(n·P − d)·n
 *
 * (n·P − d) is how far P is from the mirror, so we go twice that distance
 * straight across the mirror. As an affine map: M = I − 2·n·nᵀ, v = 2d·n.
 */
export const reflect = (line: Line): Affine => {
  const { x: nx, y: ny } = line.n;
  return {
    a: 1 - 2 * nx * nx,
    b: -2 * nx * ny,
    c: -2 * nx * ny,
    d: 1 - 2 * ny * ny,
    e: 2 * line.d * nx,
    f: 2 * line.d * ny,
  };
};

/**
 * Dilation (homothetic transformation) with center C and scale factor k.
 *
 *   P′ = C + k·(P − C)        so  CP′ = k · CP
 *
 * As an affine map: M = k·I, v = (1 − k)·C.
 */
export const dilate = (k: number, center: Vec = ORIGIN): Affine => ({
  a: k,
  b: 0,
  c: 0,
  d: k,
  e: (1 - k) * center.x,
  f: (1 - k) * center.y,
});

/* ------------------------------------------------------------------ */
/* Transformation specs: what the user chose in the interface          */
/* ------------------------------------------------------------------ */

export type Op = 'translate' | 'rotate' | 'reflect' | 'dilate';

export type TransformSpec =
  | { op: 'translate'; a: number; b: number }
  | { op: 'rotate'; angle: number; center: Vec }
  | { op: 'reflect'; line: LineSpec }
  | { op: 'dilate'; k: number; center: Vec };

/** The affine map of a spec. A reflection in an undefined line falls back to the identity. */
export const specToAffine = (s: TransformSpec): Affine => {
  switch (s.op) {
    case 'translate':
      return translate(s.a, s.b);
    case 'rotate':
      return rotate(s.angle, s.center);
    case 'reflect': {
      const l = lineFromSpec(s.line);
      return l ? reflect(l) : translate(0, 0);
    }
    case 'dilate':
      return dilate(s.k, s.center);
  }
};

/** Kind of a dilation, by the size of its scale factor (textbook §2.2). */
export const dilationType = (k: number): 'enlargement' | 'reduction' | 'congruence' | 'degenerate' => {
  const a = Math.abs(k);
  if (a < EPS) return 'degenerate';
  if (near(a, 1)) return 'congruence';
  return a > 1 ? 'enlargement' : 'reduction';
};

