/** Arrow: a vector from one point to another, with a filled arrowhead. */
import type { Vec } from '../math/vec';
import { usePlane } from './Plane';
import f from './figure.module.css';

interface Props {
  from: Vec;
  to: Vec;
  variant?: 'ink' | 'pencil';
  head?: number;
}

export function Arrow({ from, to, variant = 'ink', head }: Props) {
  const { toScreen } = usePlane();
  const a = toScreen(from);
  const b = toScreen(to);
  const L = Math.hypot(b.x - a.x, b.y - a.y);
  if (L < 1) return null;
  const h = Math.min(head ?? (variant === 'ink' ? 11 : 7), L * 0.6);
  const ux = (b.x - a.x) / L;
  const uy = (b.y - a.y) / L;
  // the shaft stops where the head starts, so the tip stays sharp
  const sx = b.x - ux * h * 0.8;
  const sy = b.y - uy * h * 0.8;
  const w = h * 0.42;
  const headPath = `M${b.x} ${b.y}L${b.x - ux * h - uy * w} ${b.y - uy * h + ux * w}L${b.x - ux * h + uy * w} ${b.y - uy * h - ux * w}Z`;
  return (
    <g aria-hidden="true">
      <path className={variant === 'ink' ? f.inkLine : f.pencilSolid} d={`M${a.x} ${a.y}L${sx} ${sy}`} />
      <path className={variant === 'ink' ? f.inkFill : f.pencilFill} d={headPath} />
    </g>
  );
}
