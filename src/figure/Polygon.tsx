/** Polygon: a closed shape drawn through its vertices (given in math coordinates). */
import type { Vec } from '../math/vec';
import { usePlane } from './Plane';
import f from './figure.module.css';

export type PolyVariant = 'pre' | 'img' | 'mid' | 'ghost' | 'preGhost';

export const polygonPath = (pts: Vec[], toScreen: (p: Vec) => Vec): string =>
  pts.length === 0
    ? ''
    : pts
        .map((p, i) => {
          const s = toScreen(p);
          return `${i === 0 ? 'M' : 'L'}${s.x.toFixed(2)} ${s.y.toFixed(2)}`;
        })
        .join('') + 'Z';

interface Props {
  pts: Vec[];
  variant: PolyVariant;
  opacity?: number;
  /** Fill with hatching (the "high legibility" option, or the back face of a flip). */
  hatch?: 'img' | 'back';
  dots?: boolean;
  open?: boolean;
}

export function Polygon({ pts, variant, opacity, hatch, dots, open }: Props) {
  const { toScreen, ids } = usePlane();
  let d = polygonPath(pts, toScreen);
  if (open) d = d.replace(/Z$/, '');
  const fill = hatch === 'img' ? `url(#${ids.hatchImg})` : hatch === 'back' ? `url(#${ids.hatchBack})` : undefined;
  return (
    <g opacity={opacity} aria-hidden="true">
      <path className={f[variant]} d={d} style={fill ? { fill } : open ? { fill: 'none' } : undefined} />
      {dots &&
        pts.map((p, i) => {
          const s = toScreen(p);
          return <circle key={i} className={variant === 'img' ? f.dotImg : f.dotPre} cx={s.x} cy={s.y} r={2.5} />;
        })}
    </g>
  );
}
