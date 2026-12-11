/**
 * Arc: part of a circle around a center, from angle a0 turning by `sweep`
 * degrees (positive = counterclockwise), with a small arrowhead that shows
 * the direction of turning. Drawn in pencil.
 */
import { cosSinDeg } from '../math/transforms';
import type { Vec } from '../math/vec';
import { usePlane } from './Plane';
import f from './figure.module.css';

interface Props {
  center: Vec;
  /** Radius in math units. */
  r: number;
  /** Start angle in degrees, measured counterclockwise from the positive x-direction. */
  a0: number;
  sweep: number;
  label?: string;
  arrow?: boolean;
}

export function Arc({ center, r, a0, sweep, label, arrow = true }: Props) {
  const { toScreen, vp } = usePlane();
  const rs = r * vp.scale;
  if (rs < 4 || Math.abs(sweep) < 0.5) return null;
  // Sample the arc (in math coordinates) and convert each point; this keeps y-flipping in one place.
  const n = Math.max(8, Math.ceil(Math.abs(sweep) / 4));
  const pts: Vec[] = [];
  for (let i = 0; i <= n; i++) {
    const [c, s] = cosSinDeg(a0 + (sweep * i) / n);
    pts.push(toScreen({ x: center.x + r * c, y: center.y + r * s }));
  }
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join('');
  const end = pts[pts.length - 1];
  const prev = pts[pts.length - 2];
  const L = Math.hypot(end.x - prev.x, end.y - prev.y) || 1;
  const ux = (end.x - prev.x) / L;
  const uy = (end.y - prev.y) / L;
  const h = 7;
  const w = 3;
  const head = `M${end.x} ${end.y}L${end.x - ux * h - uy * w} ${end.y - uy * h + ux * w}L${end.x - ux * h + uy * w} ${end.y - uy * h - ux * w}Z`;
  const mid = pts[Math.floor(pts.length / 2)];
  const c = toScreen(center);
  const ox = mid.x - c.x;
  const oy = mid.y - c.y;
  const ol = Math.hypot(ox, oy) || 1;
  return (
    <g aria-hidden="true">
      <path className={f.pencil} d={d} />
      {arrow && <path className={f.pencilFill} d={head} />}
      {label && (
        <text className={f.pencilText} x={mid.x + (ox / ol) * 12} y={mid.y + (oy / ol) * 12 + 4} textAnchor="middle">
          {label}
        </text>
      )}
    </g>
  );
}
