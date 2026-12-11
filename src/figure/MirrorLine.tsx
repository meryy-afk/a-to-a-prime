/**
 * MirrorLine: the line of reflection, in ink, with short hatch marks on one
 * side like a mirror in a physics diagram. Optionally draggable.
 */
import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { lineDirection, linePoint, type Line } from '../math/transforms';
import type { Vec } from '../math/vec';
import { usePlane } from './Plane';
import { clipLine, visibleBounds } from './worldToScreen';
import f from './figure.module.css';

interface Props {
  line: Line;
  /** Called with the pointer position (math coordinates) while the line is dragged. */
  onDragTo?: (p: Vec, start: Vec) => void;
  onDragStart?: () => void;
  /** Called with a unit step from the arrow keys. */
  onNudge?: (dx: number, dy: number) => void;
  name?: string;
  highlight?: boolean;
}

export function MirrorLine({ line, onDragTo, onDragStart, onNudge, name = 'Line of reflection', highlight }: Props) {
  const { vp, toScreen, clientToWorld } = usePlane();
  const [start, setStart] = useState<Vec | null>(null);
  const b = visibleBounds(vp);
  const pad = 2 / vp.scale;
  const seg = clipLine(linePoint(line), lineDirection(line), {
    xmin: b.xmin - pad,
    xmax: b.xmax + pad,
    ymin: b.ymin - pad,
    ymax: b.ymax + pad,
  });
  if (!seg) return null;
  const p = toScreen(seg[0]);
  const q = toScreen(seg[1]);
  const L = Math.hypot(q.x - p.x, q.y - p.y);
  const ux = (q.x - p.x) / (L || 1);
  const uy = (q.y - p.y) / (L || 1);
  // the side the normal n points to, in screen space
  const n0 = toScreen(linePoint(line));
  const n1 = toScreen({ x: linePoint(line).x + line.n.x, y: linePoint(line).y + line.n.y });
  let nx = n1.x - n0.x;
  let ny = n1.y - n0.y;
  const nl = Math.hypot(nx, ny) || 1;
  nx /= nl;
  ny /= nl;
  let hatch = '';
  for (let s = 6; s < L; s += 11) {
    const x = p.x + ux * s;
    const y = p.y + uy * s;
    hatch += `M${x} ${y}l${(nx - ux) * 4.5} ${(ny - uy) * 4.5}`;
  }
  const d = `M${p.x} ${p.y}L${q.x} ${q.y}`;

  const down = (e: PointerEvent<SVGPathElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const w = clientToWorld(e.clientX, e.clientY);
    setStart(w);
    onDragStart?.();
  };
  const move = (e: PointerEvent<SVGPathElement>) => {
    if (!start) return;
    onDragTo?.(clientToWorld(e.clientX, e.clientY), start);
  };
  const key = (e: KeyboardEvent<SVGPathElement>) => {
    const d = e.shiftKey ? 5 : 1;
    const m: Record<string, [number, number]> = {
      ArrowLeft: [-d, 0],
      ArrowRight: [d, 0],
      ArrowUp: [0, d],
      ArrowDown: [0, -d],
    };
    if (m[e.key] && onNudge) {
      e.preventDefault();
      e.stopPropagation();
      onNudge(...m[e.key]);
    }
  };

  return (
    <g>
      {highlight && <path className={f.highlightStroke} d={d} />}
      <path className={f.pencilSolid} d={hatch} aria-hidden="true" />
      <path className={f.inkLine} d={d} aria-hidden="true" />
      {(onDragTo || onNudge) && (
        <path
          className={f.lineHit}
          d={d}
          tabIndex={0}
          role="button"
          aria-roledescription="draggable line"
          aria-label={`${name}. Drag it, or use the arrow keys to move it.`}
          data-keys-own=""
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={() => setStart(null)}
          onPointerCancel={() => setStart(null)}
          onKeyDown={key}
        />
      )}
    </g>
  );
}
