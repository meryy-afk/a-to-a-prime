/**
 * Grid: graph paper. Minor lines every unit, major lines every 5 units,
 * and number labels along the axes.
 */
import { usePlane } from './Plane';
import { visibleBounds } from './worldToScreen';
import f from './figure.module.css';
import { num } from '../math/format';

/** Distance between number labels: the smallest of 1, 2, 5, 10, 20 that leaves room. */
const labelStep = (scale: number) => [1, 2, 5, 10, 20].find((s) => s * scale >= 34) ?? 50;

export function Grid({ showNumbers = true }: { showNumbers?: boolean }) {
  const { vp, toScreen } = usePlane();
  const b = visibleBounds(vp);
  const x0 = Math.floor(b.xmin);
  const x1 = Math.ceil(b.xmax);
  const y0 = Math.floor(b.ymin);
  const y1 = Math.ceil(b.ymax);

  let minor = '';
  let major = '';
  // Half-pixel offsets keep 1px lines sharp.
  for (let x = x0; x <= x1; x++) {
    const sx = Math.round(toScreen({ x, y: 0 }).x) + 0.5;
    const seg = `M${sx} 0V${vp.height}`;
    if (x % 5 === 0) major += seg;
    else if (vp.scale >= 8) minor += seg;
  }
  for (let y = y0; y <= y1; y++) {
    const sy = Math.round(toScreen({ x: 0, y }).y) + 0.5;
    const seg = `M0 ${sy}H${vp.width}`;
    if (y % 5 === 0) major += seg;
    else if (vp.scale >= 8) minor += seg;
  }

  const step = labelStep(vp.scale);
  const o = toScreen({ x: 0, y: 0 });
  // Keep the number labels on screen even when an axis is scrolled away.
  const ly = Math.min(Math.max(o.y + 15, 14), vp.height - 6);
  const lx = Math.min(Math.max(o.x - 6, 28), vp.width - 4);
  const xs: number[] = [];
  const ys: number[] = [];
  if (showNumbers) {
    for (let x = Math.ceil(b.xmin / step) * step; x <= b.xmax; x += step) if (x !== 0) xs.push(x);
    for (let y = Math.ceil(b.ymin / step) * step; y <= b.ymax; y += step) if (y !== 0) ys.push(y);
  }

  return (
    <g aria-hidden="true">
      <path className={f.gridMinor} d={minor} />
      <path className={f.gridMajor} d={major} />
      {xs.map((x) => (
        <text key={`x${x}`} className={f.tick} x={toScreen({ x, y: 0 }).x} y={ly} textAnchor="middle">
          {num(x)}
        </text>
      ))}
      {ys.map((y) => (
        <text key={`y${y}`} className={f.tick} x={lx} y={toScreen({ x: 0, y }).y + 4} textAnchor="end">
          {num(y)}
        </text>
      ))}
    </g>
  );
}
