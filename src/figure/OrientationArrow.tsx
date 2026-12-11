/**
 * OrientationArrow: a small circular arrow inside a polygon that turns the
 * same way as A → B → C (counterclockwise or clockwise).
 *
 * For the image we do not draw a new arrow: we transform the preimage's arrow
 * with the same map T. So a reflection really turns it around, and a rotation
 * or a dilation with negative k does not. The figure tells the truth by construction.
 */
import { apply, IDENTITY, type Affine } from '../math/affine';
import { signedArea, type Vec } from '../math/vec';
import { usePlane } from './Plane';

/** Center of the polygon (the average of its vertices) and a radius that fits inside it. */
const fit = (pts: Vec[]): { c: Vec; r: number } => {
  const n = pts.length;
  const c = { x: pts.reduce((s, p) => s + p.x, 0) / n, y: pts.reduce((s, p) => s + p.y, 0) / n };
  let d = Infinity;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const ab = { x: b.x - a.x, y: b.y - a.y };
    const L2 = ab.x * ab.x + ab.y * ab.y || 1;
    const s = Math.max(0, Math.min(1, ((c.x - a.x) * ab.x + (c.y - a.y) * ab.y) / L2));
    d = Math.min(d, Math.hypot(c.x - (a.x + s * ab.x), c.y - (a.y + s * ab.y)));
  }
  return { c, r: Math.max(0.15, d * 0.55) };
};

interface Props {
  pts: Vec[];
  T?: Affine;
  color: 'pre' | 'img' | 'mid';
  opacity?: number;
}

export function OrientationArrow({ pts, T = IDENTITY, color, opacity = 1 }: Props) {
  const { toScreen } = usePlane();
  if (pts.length < 3) return null;
  const { c, r } = fit(pts);
  const dir = Math.sign(signedArea(pts)) || 1; // +1: A → B → C turns counterclockwise
  const n = 28;
  const sweep = (dir * 270 * Math.PI) / 180;
  const start = Math.PI / 2;
  const screen: Vec[] = [];
  for (let i = 0; i <= n; i++) {
    const a = start + (sweep * i) / n;
    screen.push(toScreen(apply(T, { x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) })));
  }
  const rs = Math.hypot(screen[0].x - toScreen(apply(T, c)).x, screen[0].y - toScreen(apply(T, c)).y);
  if (rs < 5) return null;
  const d = screen.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join('');
  const end = screen[n];
  const prev = screen[n - 2];
  const L = Math.hypot(end.x - prev.x, end.y - prev.y) || 1;
  const ux = (end.x - prev.x) / L;
  const uy = (end.y - prev.y) / L;
  const h = Math.min(8, rs * 0.7);
  const w = h * 0.5;
  const head = `M${end.x + ux * h * 0.4} ${end.y + uy * h * 0.4}L${end.x - ux * h * 0.6 - uy * w} ${end.y - uy * h * 0.6 + ux * w}L${end.x - ux * h * 0.6 + uy * w} ${end.y - uy * h * 0.6 - ux * w}Z`;
  const stroke = color === 'pre' ? 'var(--pre)' : color === 'img' ? 'var(--img)' : 'var(--mid)';
  return (
    <g aria-hidden="true" opacity={opacity} style={{ pointerEvents: 'none' }}>
      <path d={d} fill="none" stroke={stroke} strokeWidth={1.5} strokeLinecap="round" />
      <path d={head} fill={stroke} />
    </g>
  );
}
