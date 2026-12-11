/**
 * Protractor: a thin ring of degree ticks around a center of rotation.
 * Ticks every 5°, longer every 15°, longest every 90° (with a label).
 * Angles are measured counterclockwise from the positive x-direction, as in math.
 */
import { cosSinDeg } from '../math/transforms';
import type { Vec } from '../math/vec';
import { usePlane } from './Plane';
import f from './figure.module.css';

export function Protractor({ center, radiusPx = 64 }: { center: Vec; radiusPx?: number }) {
  const { toScreen } = usePlane();
  const c = toScreen(center);
  let minor = '';
  let major = '';
  const labels: { x: number; y: number; text: string }[] = [];
  for (let a = 0; a < 360; a += 5) {
    const [cs, sn] = cosSinDeg(a);
    const len = a % 90 === 0 ? 10 : a % 15 === 0 ? 6 : 3;
    // screen y points down, so the sine is subtracted
    const x1 = c.x + radiusPx * cs;
    const y1 = c.y - radiusPx * sn;
    const x2 = c.x + (radiusPx - len) * cs;
    const y2 = c.y - (radiusPx - len) * sn;
    const seg = `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
    if (a % 15 === 0) major += seg;
    else minor += seg;
    if (a % 90 === 0) {
      labels.push({ x: c.x + (radiusPx + 12) * cs, y: c.y - (radiusPx + 12) * sn, text: `${a}°` });
    }
  }
  return (
    <g aria-hidden="true">
      <circle className={f.dial} cx={c.x} cy={c.y} r={radiusPx} />
      <path className={f.dial} d={minor} />
      <path className={f.dialMajor} d={major} />
      {labels.map((l) => (
        <text key={l.text} className={f.pencilText} x={l.x} y={l.y} textAnchor="middle" dominantBaseline="central">
          {l.text}
        </text>
      ))}
    </g>
  );
}
