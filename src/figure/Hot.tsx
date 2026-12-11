/**
 * Linked highlighting, from the figure to the text: hovering an object in the
 * figure marks the word that names it (and the object itself), exactly as
 * hovering the word marks the object. Both directions share one `active` id.
 */
import type { ReactNode } from 'react';
import type { Vec } from '../math/vec';
import { usePlane } from './Plane';

interface HotProps {
  id: string;
  setActive: (id: string | null) => void;
  children: ReactNode;
}

/** A group that reports when the pointer is over it. */
export function Hot({ id, setActive, children }: HotProps) {
  return (
    <g onPointerEnter={() => setActive(id)} onPointerLeave={() => setActive(null)}>
      {children}
    </g>
  );
}

/** Invisible, wide strokes along thin lines (mapping lines, radii, segments), so they are easy to point at. */
export function HitSegments({ pairs }: { pairs: [Vec, Vec][] }) {
  const { toScreen } = usePlane();
  const d = pairs
    .map(([a, b]) => {
      const p = toScreen(a);
      const q = toScreen(b);
      return `M${p.x} ${p.y}L${q.x} ${q.y}`;
    })
    .join('');
  return <path d={d} stroke="transparent" strokeWidth={14} fill="none" style={{ pointerEvents: 'stroke' }} aria-hidden="true" />;
}
