/** MappingLines: faint pencil lines from each vertex to its image (A to A′, B to B′, …). */
import type { Vec } from '../math/vec';
import { usePlane } from './Plane';
import f from './figure.module.css';

export function MappingLines({ from, to }: { from: Vec[]; to: Vec[] }) {
  const { toScreen } = usePlane();
  let d = '';
  from.forEach((p, i) => {
    const q = to[i];
    if (!q) return;
    const a = toScreen(p);
    const b = toScreen(q);
    if (Math.hypot(a.x - b.x, a.y - b.y) > 1) d += `M${a.x} ${a.y}L${b.x} ${b.y}`;
  });
  return <path className={f.mapping} d={d} aria-hidden="true" />;
}
