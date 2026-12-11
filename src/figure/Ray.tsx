/** Ray: a pencil line from a point through another point, continuing to the edge. */
import type { Vec } from '../math/vec';
import { usePlane } from './Plane';
import { clipLine, visibleBounds } from './worldToScreen';
import f from './figure.module.css';

export function Ray({ from, through, both = false }: { from: Vec; through: Vec; both?: boolean }) {
  const { vp, toScreen } = usePlane();
  const u = { x: through.x - from.x, y: through.y - from.y };
  if (Math.hypot(u.x, u.y) < 1e-9) return null;
  const seg = clipLine(from, u, visibleBounds(vp));
  if (!seg) return null;
  // seg[1] is the far end in the direction of u (t1 ≥ t0)
  const a = toScreen(both ? seg[0] : from);
  const b = toScreen(seg[1]);
  return <path className={f.pencil} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} aria-hidden="true" />;
}
