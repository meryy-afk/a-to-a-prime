/**
 * Ghosts: a trail of earlier positions along the animation path,
 * like a stroboscope photo. Opacity fades from 0.35 (newest) to 0.08 (oldest).
 */
import type { Vec } from '../math/vec';
import { Polygon } from './Polygon';

export function Ghosts({ snapshots }: { snapshots: Vec[][] }) {
  const n = snapshots.length;
  return (
    <g aria-hidden="true">
      {snapshots.map((pts, i) => (
        <Polygon key={i} pts={pts} variant="ghost" opacity={n === 1 ? 0.35 : 0.08 + ((0.35 - 0.08) * i) / (n - 1)} />
      ))}
    </g>
  );
}
