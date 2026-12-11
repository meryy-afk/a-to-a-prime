/**
 * worldToScreen.ts: the ONE place where math coordinates become screen pixels.
 *
 * In mathematics y points UP. In SVG, y points DOWN.
 * So:   screen x = (width / 2)  + (x − cx) · scale
 *       screen y = (height / 2) − (y − cy) · scale     ← the minus sign flips y
 * where (cx, cy) is the math point shown in the middle of the figure and
 * scale is the number of pixels per unit.
 */
import type { Vec } from '../math/vec';

export interface Viewport {
  /** The math point shown at the center of the figure. */
  cx: number;
  cy: number;
  /** Pixels per unit. */
  scale: number;
  /** Size of the figure in pixels. */
  width: number;
  height: number;
}

export const worldToScreen = (vp: Viewport, p: Vec): Vec => ({
  x: vp.width / 2 + (p.x - vp.cx) * vp.scale,
  y: vp.height / 2 - (p.y - vp.cy) * vp.scale,
});

export const screenToWorld = (vp: Viewport, s: Vec): Vec => ({
  x: vp.cx + (s.x - vp.width / 2) / vp.scale,
  y: vp.cy - (s.y - vp.height / 2) / vp.scale,
});

/** The rectangle of math coordinates that is visible. */
export const visibleBounds = (vp: Viewport) => ({
  xmin: vp.cx - vp.width / 2 / vp.scale,
  xmax: vp.cx + vp.width / 2 / vp.scale,
  ymin: vp.cy - vp.height / 2 / vp.scale,
  ymax: vp.cy + vp.height / 2 / vp.scale,
});

/**
 * Clip an infinite line (through point p with direction u) to a rectangle.
 * Returns the two ends of the visible piece, or null if the line misses it.
 */
export const clipLine = (
  p: Vec,
  u: Vec,
  b: { xmin: number; xmax: number; ymin: number; ymax: number },
): [Vec, Vec] | null => {
  let t0 = -Infinity;
  let t1 = Infinity;
  const clipAxis = (pv: number, uv: number, lo: number, hi: number) => {
    if (Math.abs(uv) < 1e-12) return pv >= lo && pv <= hi;
    let a = (lo - pv) / uv;
    let c = (hi - pv) / uv;
    if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a);
    t1 = Math.min(t1, c);
    return t0 <= t1;
  };
  if (!clipAxis(p.x, u.x, b.xmin, b.xmax)) return null;
  if (!clipAxis(p.y, u.y, b.ymin, b.ymax)) return null;
  return [
    { x: p.x + t0 * u.x, y: p.y + t0 * u.y },
    { x: p.x + t1 * u.x, y: p.y + t1 * u.y },
  ];
};
