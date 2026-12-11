/**
 * Handle: a point the reader can drag with a pointer or move with the arrow keys.
 * 10px visual, 44px hit area, a ring that grows on hover, a coordinate tooltip
 * while dragging. Arrow keys move it 1 unit, Shift + arrow 5 units.
 */
import { useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { pointBody } from '../math/format';
import type { Vec } from '../math/vec';
import { usePlane } from './Plane';
import f from './figure.module.css';

const snapInt = (p: Vec): Vec => ({ x: Math.round(p.x), y: Math.round(p.y) });

interface Props {
  at: Vec;
  onMove: (p: Vec) => void;
  onStart?: () => void;
  onEnd?: () => void;
  /** Accessible name, e.g. "Vertex A". */
  name: string;
  color?: 'pre' | 'ink' | 'img';
  snap?: (p: Vec) => Vec;
  /** Custom look (for example a crosshair); default is a dot. */
  children?: ReactNode;
  /** Keep the handle's own focus ring hidden when a custom look draws one. */
  onHover?: (on: boolean) => void;
  tooltip?: boolean;
}

export function Handle({ at, onMove, onStart, onEnd, name, color = 'pre', snap = snapInt, children, onHover, tooltip = true }: Props) {
  const { toScreen, clientToWorld } = usePlane();
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const s = toScreen(at);
  const stroke = color === 'pre' ? 'var(--pre)' : color === 'img' ? 'var(--img)' : 'var(--ink)';

  const down = (e: PointerEvent<SVGGElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    // remember where inside the handle it was grabbed, so it does not jump
    const w = clientToWorld(e.clientX, e.clientY);
    setDrag({ dx: at.x - w.x, dy: at.y - w.y });
    onStart?.();
  };
  const move = (e: PointerEvent<SVGGElement>) => {
    if (!drag) return;
    const w = clientToWorld(e.clientX, e.clientY);
    const p = snap({ x: w.x + drag.dx, y: w.y + drag.dy });
    if (p.x !== at.x || p.y !== at.y) onMove(p);
  };
  const up = () => {
    if (drag) onEnd?.();
    setDrag(null);
  };
  const key = (e: KeyboardEvent<SVGGElement>) => {
    const d = e.shiftKey ? 5 : 1;
    const moves: Record<string, Vec> = {
      ArrowLeft: { x: -d, y: 0 },
      ArrowRight: { x: d, y: 0 },
      ArrowUp: { x: 0, y: d },
      ArrowDown: { x: 0, y: -d },
    };
    const m = moves[e.key];
    if (m) {
      e.preventDefault();
      e.stopPropagation();
      onMove(snap({ x: at.x + m.x, y: at.y + m.y }));
    }
  };

  const tip = pointBody(at);
  const tipW = tip.length * 6.8 + 10;
  return (
    <g
      className={f.handle}
      data-dragging={drag ? 'true' : 'false'}
      data-keys-own=""
      tabIndex={0}
      role="button"
      aria-roledescription="draggable point"
      aria-label={`${name} at ${tip}. Drag it, or use the arrow keys to move it.`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
      onPointerEnter={() => onHover?.(true)}
      onPointerLeave={() => onHover?.(false)}
      onFocus={() => onHover?.(true)}
      onBlur={() => onHover?.(false)}
    >
      <circle className={f.handleHit} cx={s.x} cy={s.y} r={22} />
      <circle className={f.handleFocus} cx={s.x} cy={s.y} r={11} />
      <circle className={f.handleRing} cx={s.x} cy={s.y} r={7.5} stroke={stroke} />
      <g className={f.handleVisual}>
        {children ?? (
          <circle
            className={f.handleDot}
            cx={s.x}
            cy={s.y}
            r={5}
            fill={drag ? stroke : 'var(--paper)'}
            stroke={stroke}
          />
        )}
      </g>
      {drag && tooltip && (
        <g aria-hidden="true">
          <rect className={f.tooltipBox} x={s.x + 12} y={s.y - 30} width={tipW} height={18} rx={4} />
          <text className={f.tooltipText} x={s.x + 17} y={s.y - 17}>
            {tip}
          </text>
        </g>
      )}
    </g>
  );
}
