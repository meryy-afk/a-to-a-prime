/**
 * Border ornaments (frieze patterns). One original ram's-horn motif is copied
 * along a strip by transformations. There are exactly seven ways to do it;
 * their names are J. H. Conway's.
 *
 * In every cell the motif is first placed, then moved by the cell's translation.
 * Letters show the four positions of the motif:
 *   b = the motif,  d = its reflection in a vertical line,
 *   p = its reflection in the horizontal center line,  q = a half-turn (d and p together).
 */
import { useMemo } from 'react';
import { applyAll, compose, IDENTITY, type Affine } from '../../math/affine';
import { reflect, rotate, translate, horizontalLine, verticalLine } from '../../math/transforms';
import type { Vec } from '../../math/vec';
import { SHAPES } from '../../content/shapes';
import { SenseCheck } from '../../sections/Notes';
import r from './reallife.module.css';

/** The ornament, scaled into the upper half of a cell: x from 0.1 to 0.9, y from 0.08 to 0.92. */
const MOTIF: Vec[] = (() => {
  const pts = SHAPES.ornament.pts;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const s = 0.84 / Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0);
  return pts.map((p) => ({ x: 0.1 + (p.x - x0) * s, y: 0.08 + (p.y - y0) * s }));
})();

const CENTER_LINE = horizontalLine(0);
const MID = verticalLine(0.5);
const POS: Record<'b' | 'd' | 'p' | 'q', Affine> = {
  b: IDENTITY,
  d: reflect(MID), // reflection in the vertical line through the middle of the cell
  p: reflect(CENTER_LINE), // reflection in the center line of the strip
  q: rotate(180, { x: 0.5, y: 0 }), // half-turn about the middle of the cell
};

interface Frieze {
  name: string;
  how: string;
  /** The motif positions in each cell, repeating. */
  cells: ('b' | 'd' | 'p' | 'q')[][];
}

const FRIEZES: Frieze[] = [
  { name: 'Hop', how: 'translation only', cells: [['b']] },
  { name: 'Step', how: 'glide reflection', cells: [['b'], ['p']] },
  { name: 'Sidle', how: 'reflections in vertical lines', cells: [['b'], ['d']] },
  { name: 'Spinning hop', how: 'half-turns', cells: [['b'], ['q']] },
  { name: 'Spinning sidle', how: 'vertical mirrors, half-turns and a glide reflection', cells: [['b'], ['d'], ['p'], ['q']] },
  { name: 'Jump', how: 'reflection in the horizontal center line', cells: [['b', 'p']] },
  { name: 'Spinning jump', how: 'horizontal and vertical mirrors, and half-turns', cells: [['b', 'p'], ['d', 'q']] },
];

const N = 10; // cells shown in each strip

export function FriezePatterns() {
  const rows = useMemo(
    () =>
      FRIEZES.map((fz) => {
        const polys: Vec[][] = [];
        for (let i = 0; i < N; i++) {
          for (const pos of fz.cells[i % fz.cells.length]) {
            // first put the motif in its position, then move it to cell i
            polys.push(applyAll(compose(POS[pos], translate(i, 0)), MOTIF));
          }
        }
        return { ...fz, polys };
      }),
    [],
  );
  const toSvg = (p: Vec) => `${(p.x * 60).toFixed(1)},${(-p.y * 60).toFixed(1)}`;
  return (
    <section id="frieze" className={r.demo} aria-labelledby="frieze-title">
      <div className={r.friezeHead}>
        <div>
          <p className={r.kicker}>Textbook, Art time</p>
          <h2 id="frieze-title">Border ornaments are made of transformations</h2>
        </div>
        <p>
          Kazakh ornaments often repeat a curl like the “қошқар мүйіз” (ram's horn) along a border. Here one original curl
          is copied along a strip. Translation alone gives the first border; adding a reflection, a half-turn or a glide
          reflection gives the others. There are exactly seven kinds of border, no more.
        </p>
      </div>
      <ol className={r.friezes}>
        {rows.map((row, k) => (
          <li key={row.name} className={r.friezeRow}>
            <div className={r.friezeName}>
              <span className={r.friezeNo}>{k + 1}</span>
              <strong>{row.name}</strong>
              <span>{row.how}</span>
            </div>
            <svg viewBox={`-6 -66 ${N * 60 + 12} 132`} className={r.friezeSvg} role="img" aria-label={`${row.name} border: ${row.how}.`}>
              <line x1={-6} y1={0} x2={N * 60 + 6} y2={0} stroke="var(--grid-major)" strokeWidth={1} strokeDasharray="4 3" />
              {row.polys.map((poly, i) => (
                <polygon
                  key={i}
                  points={poly.map(toSvg).join(' ')}
                  fill={i === 0 ? 'var(--pre-fill)' : 'var(--img-fill)'}
                  stroke={i === 0 ? 'var(--pre)' : 'var(--img)'}
                  strokeWidth={1.5}
                  strokeLinejoin="round"
                />
              ))}
            </svg>
          </li>
        ))}
      </ol>
      <p className={r.note}>The first curl of each border is blue (the preimage); every other curl is one of its images. Names by J. H. Conway.</p>
      <SenseCheck>
        <p>
          Why only seven? A border can only be mapped onto itself by moves that keep the strip in place: translations
          along it, reflections in the center line or in lines across it, half-turns about points on the center line, and
          glide reflections along it. Checking every way to combine these gives exactly seven patterns.
        </p>
      </SenseCheck>
    </section>
  );
}
