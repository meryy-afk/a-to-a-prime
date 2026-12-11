/** Arrow: a vector from one point to another, with a filled arrowhead. */
import type { Vec } from '../math/vec';
import { usePlane } from './Plane';
import f from './figure.module.css';

interface Props {
  from: Vec;
  to: Vec;
  /** ink: a vector; pencil: construction; pre / img: a blue or red pen arrow (preimage or image). */
  variant?: 'ink' | 'pencil' | 'pre' | 'img';
  head?: number;
}

const LINE = { ink: f.inkLine, pencil: f.pencilSolid, pre: f.preLine, img: f.imgLine };
const FILL = { ink: f.inkFill, pencil: f.pencilFill, pre: f.preArrowFill, img: f.imgArrowFill };

export function Arrow({ from, to, variant = 'ink', head }: Props) {
  const { toScreen } = usePlane();
  const a = toScreen(from);
  const b = toScreen(to);
  const L = Math.hypot(b.x - a.x, b.y - a.y);
  if (L < 1) return null;
  const h = Math.min(head ?? (variant === 'pencil' ? 7 : 11), L * 0.6);
  const ux = (b.x - a.x) / L;
  const uy = (b.y - a.y) / L;
  // the shaft stops where the head starts, so the tip stays sharp
  const sx = b.x - ux * h * 0.8;
  const sy = b.y - uy * h * 0.8;
  const w = h * 0.42;
  const headPath = `M${b.x} ${b.y}L${b.x - ux * h - uy * w} ${b.y - uy * h + ux * w}L${b.x - ux * h + uy * w} ${b.y - uy * h - ux * w}Z`;
  return (
    <g aria-hidden="true">
      <path className={LINE[variant]} d={`M${a.x} ${a.y}L${sx} ${sy}`} />
      <path className={FILL[variant]} d={headPath} />
    </g>
  );
}
