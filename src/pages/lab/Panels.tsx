/**
 * The Lab's panels: the rule (with each vertex substituted), the coordinate
 * table, and what stays the same (live measurements).
 */
import { ruleFor } from '../../content/rules';
import { APPROX, fmt, fmtPoint, isExact, num, primeLabel, vertexName } from '../../math/format';
import { specToAffine, type TransformSpec } from '../../math/transforms';
import { readDet, texAffineRule } from '../../content/matrices';
import { angleAt, dist, near, signedArea, type Vec } from '../../math/vec';
import { Tex } from '../../ui/Tex';
import { Icon } from '../../ui/icons';
import s from './Lab.module.css';

interface Common {
  hovered: number | null;
  setHovered: (i: number | null) => void;
}

const MAX_ROWS = 12;

export function RulePanel({ spec, pts, gen, active, hovered, setHovered }: Common & { spec: TransformSpec; pts: Vec[]; gen: number; active: boolean }) {
  const letters = pts.map((_, i) => vertexName(i));
  const rule = ruleFor(spec, pts, letters, gen);
  return (
    <div>
      <div className={s.ruleGeneral} data-active={active}>
        <Tex tex={rule.general} />
      </div>
      {rule.detail && (
        <div className={s.ruleGeneral} style={{ paddingTop: 0, fontSize: 15 }}>
          <Tex tex={rule.detail} />
        </div>
      )}
      <ul className={s.ruleRows}>
        {rule.rows.slice(0, MAX_ROWS).map((r, i) => (
          <li
            key={i}
            data-hot={hovered === i}
            onPointerEnter={() => setHovered(i)}
            onPointerLeave={() => setHovered(null)}
          >
            <Tex tex={r.tex} />
          </li>
        ))}
      </ul>
      {rule.rows.length > MAX_ROWS && <p className={s.hint}>The other {rule.rows.length - MAX_ROWS} vertices follow the same rule (see the table).</p>}
    </div>
  );
}

export function CoordTable({ pts, now, final, gen, t, hovered, setHovered }: Common & { pts: Vec[]; now: Vec[]; final: Vec[]; gen: number; t: number }) {
  const moving = t > 0 && t < 1;
  return (
    // The wrapper scrolls sideways if a narrow column cannot fit every coordinate.
    <div className={s.tableWrap}>
      <table className={s.table}>
        <caption className="visually-hidden">Coordinates of the preimage and the image</caption>
        <thead>
          <tr>
            <th scope="col">Vertex</th>
            <th scope="col">Preimage</th>
            <th scope="col">{moving ? 'Moving' : 'Now'}</th>
            <th scope="col">Image</th>
          </tr>
        </thead>
        <tbody>
          {pts.map((p, i) => (
            <tr key={i} data-hot={hovered === i} onPointerEnter={() => setHovered(i)} onPointerLeave={() => setHovered(null)}>
              <td className={s.v}>
                {primeLabel(vertexName(i), gen)}
              </td>
              <td className={s.colPre}>
                <span className="coord">{fmtPoint(p)}</span>
              </td>
              <td className={s.colNow}>
                <span className="coord">{fmtPoint(now[i])}</span>
              </td>
              <td className={s.colImg}>
                <span className="coord">
                  {primeLabel(vertexName(i), gen + 1)}{fmtPoint(final[i])}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** "= 2" or "≈ 1.41": never "= ≈ 1.41". */
const eq = (x: number) => (isExact(x) ? `= ${num(x)}` : `${APPROX} ${num(x)}`);

const Mark = ({ ok }: { ok: boolean }) => (
  <span className={`${s.mark} ${ok ? s.kept : s.changed}`}>
    <Icon name={ok ? 'check' : 'cross'} size={16} />
    <span className="visually-hidden">{ok ? 'kept: ' : 'changed: '}</span>
  </span>
);

/** Live measurements: compare the figure on screen now with the preimage. */
export function InvariantsPanel({ pts, now, gen }: { pts: Vec[]; now: Vec[]; gen: number }) {
  const n = pts.length;
  const ratios = pts.map((p, i) => {
    const d0 = dist(p, pts[(i + 1) % n]);
    return d0 < 1e-12 ? 1 : dist(now[i], now[(i + 1) % n]) / d0;
  });
  const rMin = Math.min(...ratios);
  const rMax = Math.max(...ratios);
  const sameRatio = near(rMin, rMax, 1e-6);
  const anglesKept = pts.every((_, i) => near(angleAt(pts, i), angleAt(now, i), 1e-6));
  const a0 = signedArea(pts);
  const a1 = signedArea(now);
  const areaRatio = Math.abs(a0) < 1e-12 ? 1 : Math.abs(a1) / Math.abs(a0);
  const o0 = Math.sign(a0);
  const o1 = Math.sign(near(a1, 0, 1e-9) ? 0 : a1);
  const orient = (o: number) => (o > 0 ? 'counterclockwise' : o < 0 ? 'clockwise' : 'flat (no orientation)');
  const A = vertexName(0);
  const B = vertexName(1);
  return (
    <dl className={s.inv}>
      <dt>Side ratio</dt>
      <dd>
        <Mark ok={sameRatio} />
        {primeLabel(A, gen + 1)}
        {primeLabel(B, gen + 1)} / {primeLabel(A, gen)}
        {primeLabel(B, gen)} {eq(ratios[0])}
        {sameRatio ? ', the same for every side' : `; other sides from ${fmt(rMin)} to ${fmt(rMax)}`}
      </dd>
      <dt>Angles</dt>
      <dd>
        <Mark ok={anglesKept} />
        {anglesKept ? `all equal (∠${primeLabel(A, gen + 1)} ${eq(angleAt(now, 0))}°)` : 'changed while moving'}
      </dd>
      <dt>Area</dt>
      <dd>
        <Mark ok={near(areaRatio, 1, 1e-6)} />
        {fmt(Math.abs(a0))} → {fmt(Math.abs(a1))}, ratio {fmt(areaRatio)}
        {sameRatio && !near(ratios[0], 1, 1e-6) ? `, that is (${num(ratios[0])})²` : ''}
      </dd>
      <dt>Orientation</dt>
      <dd>
        <Mark ok={o0 === o1} />
        {o0 === o1 ? `kept (${orient(o1)})` : `${orient(o0)} → ${orient(o1)}`}
      </dd>
    </dl>
  );
}

/**
 * For the curious: the same transformation as P′ = M · P + v, with numbers.
 * The columns of M are the images of (1, 0) and (0, 1); det M tells what
 * happens to areas and to orientation.
 */
export function MatrixPanel({ spec }: { spec: TransformSpec }) {
  const T = specToAffine(spec);
  const d = readDet(T);
  const slides = !(Math.abs(T.e) < 1e-9 && Math.abs(T.f) < 1e-9);
  return (
    <div>
      <div className={s.ruleGeneral} style={{ overflowX: 'auto' }}>
        <Tex tex={texAffineRule(T)} />
      </div>
      <p className={s.hint}>
        The first column of M is where (1, 0) goes and the second is where (0, 1) goes
        {slides ? '; the last vector is the slide v' : ''}. det M = {d.value}: {d.area}, and {d.orientation}.{' '}
        <a href="#/?to=matrices">How to read a matrix</a>
      </p>
    </div>
  );
}
