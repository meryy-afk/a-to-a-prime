/** Highlighter marks in a figure: they light up an object when its word in the text is hovered. */
import type { Vec } from '../math/vec';
import { usePlane } from './Plane';
import { polygonPath } from './Polygon';
import f from './figure.module.css';

export function HighlightPoly({ pts, on, open }: { pts: Vec[]; on: boolean; open?: boolean }) {
  const { toScreen } = usePlane();
  if (!on || pts.length === 0) return null;
  let d = polygonPath(pts, toScreen);
  if (open) d = d.replace(/Z$/, '');
  return <path className={f.highlightStroke} d={d} aria-hidden="true" />;
}

export function HighlightPoint({ at, on, r = 14 }: { at: Vec; on: boolean; r?: number }) {
  const { toScreen } = usePlane();
  if (!on) return null;
  const s = toScreen(at);
  return <circle className={f.highlightHalo} cx={s.x} cy={s.y} r={r} aria-hidden="true" />;
}

export function HighlightSegments({ pairs, on }: { pairs: [Vec, Vec][]; on: boolean }) {
  const { toScreen } = usePlane();
  if (!on) return null;
  const d = pairs
    .map(([a, b]) => {
      const p = toScreen(a);
      const q = toScreen(b);
      return `M${p.x} ${p.y}L${q.x} ${q.y}`;
    })
    .join('');
  return <path className={f.highlightStroke} d={d} aria-hidden="true" />;
}
