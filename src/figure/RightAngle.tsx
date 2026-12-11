/** RightAngle: the small square that marks a 90° angle (8px). */
import type { Vec } from '../math/vec';
import { usePlane } from './Plane';
import f from './figure.module.css';

/** at: the corner; u and v: the two perpendicular directions (math coordinates). */
export function RightAngle({ at, u, v, size = 8 }: { at: Vec; u: Vec; v: Vec; size?: number }) {
  const { toScreen } = usePlane();
  const c = toScreen(at);
  const toDir = (d: Vec) => {
    const e = toScreen({ x: at.x + d.x, y: at.y + d.y });
    const L = Math.hypot(e.x - c.x, e.y - c.y) || 1;
    return { x: ((e.x - c.x) / L) * size, y: ((e.y - c.y) / L) * size };
  };
  const a = toDir(u);
  const b = toDir(v);
  return (
    <path
      className={f.pencilSolid}
      d={`M${c.x + a.x} ${c.y + a.y}L${c.x + a.x + b.x} ${c.y + a.y + b.y}L${c.x + b.x} ${c.y + b.y}`}
      aria-hidden="true"
    />
  );
}
