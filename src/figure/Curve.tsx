/** Curve: the graph of y = f(x) across the visible part of the plane, drawn with the blue or red pen. */
import { usePlane } from './Plane';
import { visibleBounds } from './worldToScreen';
import f from './figure.module.css';

export function Curve({ fn, variant }: { fn: (x: number) => number; variant: 'pre' | 'img' }) {
  const { vp, toScreen } = usePlane();
  const b = visibleBounds(vp);
  const n = Math.max(80, Math.round(vp.width / 3));
  const ylim = (b.ymax - b.ymin) * 2;
  let d = '';
  let pen = false;
  for (let i = 0; i <= n; i++) {
    const x = b.xmin + ((b.xmax - b.xmin) * i) / n;
    const y = fn(x);
    // Lift the pen far outside the view, so steep parts do not draw long stray lines.
    if (!Number.isFinite(y) || y > b.ymax + ylim || y < b.ymin - ylim) {
      pen = false;
      continue;
    }
    const s = toScreen({ x, y });
    d += `${pen ? 'L' : 'M'}${s.x.toFixed(1)} ${s.y.toFixed(1)}`;
    pen = true;
  }
  return <path className={variant === 'pre' ? f.curvePre : f.curveImg} d={d} aria-hidden="true" />;
}
