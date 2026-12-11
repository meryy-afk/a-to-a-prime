/** Crosshair: the symbol for a center of rotation or dilation. */
import type { Vec } from '../math/vec';
import { usePlane } from './Plane';
import f from './figure.module.css';

export function Crosshair({ at, highlight }: { at: Vec; highlight?: boolean }) {
  const { toScreen } = usePlane();
  const s = toScreen(at);
  return (
    <g aria-hidden="true">
      {highlight && <circle className={f.highlightHalo} cx={s.x} cy={s.y} r={14} />}
      <circle cx={s.x} cy={s.y} r={5.5} fill="var(--paper)" stroke="var(--ink)" strokeWidth={1.5} />
      <path className={f.inkThin} d={`M${s.x - 10} ${s.y}H${s.x + 10}M${s.x} ${s.y - 10}V${s.y + 10}`} />
      <circle cx={s.x} cy={s.y} r={1.5} fill="var(--ink)" />
    </g>
  );
}
