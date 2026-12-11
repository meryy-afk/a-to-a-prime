/**
 * CenterTag: the coordinates of a center that is not the origin, in small mono type.
 * (The letter C is often taken by a vertex of the figure, so the center is named by its coordinates.)
 */
import { pointBody } from '../math/format';
import type { Vec } from '../math/vec';
import { usePlane } from './Plane';
import f from './figure.module.css';

export function CenterTag({ at }: { at: Vec }) {
  const { toScreen } = usePlane();
  const s = toScreen(at);
  return (
    <text className={f.centerTag} x={s.x - 12} y={s.y + 18} textAnchor="end" aria-hidden="true">
      {pointBody(at)}
    </text>
  );
}
