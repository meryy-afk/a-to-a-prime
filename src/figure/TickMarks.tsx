/** TickMarks: short strokes across a segment that mark equal lengths. */
import type { Vec } from '../math/vec';
import { usePlane } from './Plane';
import f from './figure.module.css';

export function TickMarks({ a, b, count = 1 }: { a: Vec; b: Vec; count?: number }) {
  const { toScreen } = usePlane();
  const p = toScreen(a);
  const q = toScreen(b);
  const L = Math.hypot(q.x - p.x, q.y - p.y);
  if (L < 14) return null;
  const ux = (q.x - p.x) / L;
  const uy = (q.y - p.y) / L;
  const mx = (p.x + q.x) / 2;
  const my = (p.y + q.y) / 2;
  const half = 5;
  let d = '';
  for (let i = 0; i < count; i++) {
    const off = (i - (count - 1) / 2) * 4;
    const cx = mx + ux * off;
    const cy = my + uy * off;
    d += `M${cx - uy * half} ${cy + ux * half}L${cx + uy * half} ${cy - ux * half}`;
  }
  return <path className={f.pencilSolid} d={d} aria-hidden="true" />;
}
