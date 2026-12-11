/**
 * Label: vertex names in KaTeX's italic math font (A, B, C, A′, …).
 * Each label sits outside the polygon, along the external angle bisector
 * at its vertex, 12px from the vertex. Labels move out of the way of
 * labels that are already placed when they would overlap.
 */
import type { Vec } from '../math/vec';
import { signedArea } from '../math/vec';
import { usePlane } from './Plane';
import f from './figure.module.css';

export interface PlacedLabel {
  x: number;
  y: number;
}

const unit = (x: number, y: number) => {
  const l = Math.hypot(x, y) || 1;
  return { x: x / l, y: y / l };
};

/** Screen positions for the labels of a polygon's vertices. */
export const placeLabels = (screen: Vec[], offset: number, avoid: PlacedLabel[] = [], minGap = 18): PlacedLabel[] => {
  const n = screen.length;
  if (n === 0) return [];
  if (n === 1) return [{ x: screen[0].x + offset, y: screen[0].y - offset }];
  // Orientation on screen (y points down, so the sign is flipped compared with math).
  const orient = Math.sign(signedArea(screen)) || 1;
  const placed: PlacedLabel[] = [];
  for (let i = 0; i < n; i++) {
    const p = screen[i];
    const a = unit(screen[(i - 1 + n) % n].x - p.x, screen[(i - 1 + n) % n].y - p.y);
    const b = unit(screen[(i + 1) % n].x - p.x, screen[(i + 1) % n].y - p.y);
    let dir = unit(-(a.x + b.x), -(a.y + b.y)); // away from both sides
    if (Math.hypot(a.x + b.x, a.y + b.y) < 1e-6) dir = unit(-b.y * orient, b.x * orient); // straight angle
    // At a reflex vertex the outside is the other way.
    const turn = a.x * b.y - a.y * b.x;
    if (n >= 3 && Math.sign(turn) === orient) dir = { x: -dir.x, y: -dir.y };
    const others = [...avoid, ...placed];
    const free = (q: Vec) => others.every((o) => Math.hypot(o.x - q.x, o.y - q.y) >= minGap);
    // First try turning the label around its own vertex, so it stays next to its point;
    // only if every nearby side is taken, push it further out.
    let pos: Vec | undefined;
    for (const deg of [0, 35, -35, 70, -70]) {
      const r = (deg * Math.PI) / 180;
      const d = { x: dir.x * Math.cos(r) - dir.y * Math.sin(r), y: dir.x * Math.sin(r) + dir.y * Math.cos(r) };
      const q = { x: p.x + d.x * offset, y: p.y + d.y * offset };
      if (free(q)) {
        pos = q;
        break;
      }
    }
    if (!pos) {
      pos = { x: p.x + dir.x * offset, y: p.y + dir.y * offset };
      for (let k = 0; k < 3 && !free(pos); k++) {
        pos = { x: pos.x + dir.x * minGap * 0.8, y: pos.y + dir.y * minGap * 0.8 };
      }
    }
    placed.push(pos);
  }
  return placed;
};

interface LabelsProps {
  pts: Vec[];
  names: string[];
  variant: 'pre' | 'img' | 'ink' | 'mid';
  positions?: PlacedLabel[];
  coords?: string[];
  highlight?: number | null;
}

/** Split "A′" into the italic letter and the upright prime marks. */
const splitName = (name: string) => {
  const m = name.match(/^([A-Za-z])(.*)$/);
  return m ? { letter: m[1], rest: m[2] } : { letter: name, rest: '' };
};

export function VertexLabels({ pts, names, variant, positions, coords, highlight }: LabelsProps) {
  const { toScreen, labelScale } = usePlane();
  const screen = pts.map(toScreen);
  const pos = positions ?? placeLabels(screen, 15 * labelScale);
  const fs = 17 * labelScale;
  const cls = `${f.label} ${variant === 'pre' ? f.labelPre : variant === 'img' ? f.labelImg : variant === 'mid' ? f.labelMid : f.labelInk}`;
  return (
    <g aria-hidden="true">
      {pos.map((q, i) => {
        const { letter, rest } = splitName(names[i] ?? '');
        return (
          <g key={i}>
            {highlight === i && <circle className={f.highlightHalo} cx={q.x} cy={q.y} r={13 * labelScale} />}
            <text className={cls} x={q.x} y={q.y} fontSize={fs} textAnchor="middle" dominantBaseline="central">
              <tspan>{letter}</tspan>
              {rest && <tspan className={f.mathMain}>{rest}</tspan>}
              {coords?.[i] && (
                <tspan className={f.labelCoord} fontSize={11 * labelScale} dx={3}>
                  {coords[i]}
                </tspan>
              )}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** A single math label at a point (e.g. "C" next to a center). */
export function PointLabel({
  at,
  text,
  dx = 10,
  dy = -10,
  anchor = 'start',
  avoid,
  variant = 'ink',
}: {
  at: Vec;
  text: string;
  dx?: number;
  dy?: number;
  anchor?: 'start' | 'middle' | 'end';
  /** Screen points (other labels, vertices) to keep away from. When given, the label picks the freest of 8 directions. */
  avoid?: Vec[];
  /** Pen colour of the label: ink (default), blue for the preimage, red for the image. */
  variant?: 'ink' | 'pre' | 'img';
}) {
  const { toScreen, labelScale } = usePlane();
  const s = toScreen(at);
  const { letter, rest } = splitName(text);
  let x = s.x + dx;
  let y = s.y + dy;
  let textAnchor = anchor;
  if (avoid && avoid.length > 0) {
    const r = 16 * labelScale;
    // Start at lower left (the usual place) and go round; keep the direction whose nearest neighbour is farthest.
    let best = -1;
    for (let k = 0; k < 8; k++) {
      const a = (225 + 45 * k) * (Math.PI / 180);
      const c = { x: s.x + r * Math.cos(a), y: s.y - r * Math.sin(a) };
      const free = Math.min(...avoid.map((q) => Math.hypot(q.x - c.x, q.y - c.y)));
      if (free > best + 0.5) {
        best = free;
        x = c.x;
        y = c.y;
        textAnchor = 'middle';
      }
    }
  }
  return (
    <text
      className={`${f.label} ${variant === 'pre' ? f.labelPre : variant === 'img' ? f.labelImg : f.labelInk}`}
      x={x}
      y={y}
      fontSize={16 * labelScale}
      textAnchor={textAnchor}
      dominantBaseline="central"
      aria-hidden="true"
    >
      <tspan>{letter}</tspan>
      {rest && <tspan className={f.mathMain}>{rest}</tspan>}
    </text>
  );
}
