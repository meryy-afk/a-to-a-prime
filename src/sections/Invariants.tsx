/**
 * Chapter: What stays the same (brief, sections 3.2 and 5.8).
 * "A transformation is described by what it keeps." The table is
 * interactive: pick a row, the figure runs that transformation, and every
 * property is measured on the figure with ✓ (kept) or ✗ (changed).
 * Layout: the table across the page, then the figure beside the measurements.
 */
import { useEffect, useRef, useState } from 'react';
import { applyAll, blend, compose, IDENTITY, type Affine } from '../math/affine';
import { classify } from '../math/classify';
import { easeInOutCubic } from '../math/interpolate';
import { fmt, fmtPoint, lineEquation } from '../math/format';
import { dilate, reflect, rotate, translate, verticalLine } from '../math/transforms';
import { angleAt, cross, dist, signedArea, sub, type Vec } from '../math/vec';
import { Plane } from '../figure/Plane';
import { Grid } from '../figure/Grid';
import { Axes } from '../figure/Axes';
import { Polygon } from '../figure/Polygon';
import { PairLabels } from '../figure/PairLabels';
import { MirrorLine } from '../figure/MirrorLine';
import { Crosshair } from '../figure/Crosshair';
import { OrientationArrow } from '../figure/OrientationArrow';
import { useClock, usePrinting } from '../figure/useClock';
import { useFitView } from '../figure/useFitView';
import { useReducedMotion } from '../theme';
import { Icon } from '../ui/icons';
import { Transport } from '../ui/Transport';
import c from './chapter.module.css';
import v from './invariants.module.css';

/** A parallelogram: AB ∥ DC, so we can watch parallel lines. */
const ABCD: Vec[] = [
  { x: 1, y: 1 },
  { x: 4, y: 1 },
  { x: 5, y: 3 },
  { x: 2, y: 3 },
];

type RowId = 'translation' | 'rotation' | 'reflection' | 'glide' | 'dilation';

interface Row {
  id: RowId;
  name: string;
  /** What the table says (brief, section 3.2). */
  table: [string, string, string, string, string, string];
  /** The transformation shown, and the honest path from the identity to it. */
  final: Affine;
  path: (e: number) => Affine;
  line?: ReturnType<typeof verticalLine>;
  center?: Vec;
}

const MIRROR = verticalLine(0);
const ROWS: Row[] = [
  {
    id: 'translation',
    name: 'Translation',
    table: ['kept', 'kept', 'kept', 'kept', 'kept', 'none (if the vector is not 0)'],
    final: translate(-6, 1),
    path: (e) => translate(-6 * e, e),
  },
  {
    id: 'rotation',
    name: 'Rotation',
    table: ['kept', 'kept', 'kept', 'kept', 'kept', 'the center only'],
    final: rotate(90),
    path: (e) => rotate(90 * e),
    center: { x: 0, y: 0 },
  },
  {
    id: 'reflection',
    name: 'Reflection',
    table: ['kept', 'kept', 'kept', 'reversed', 'kept', 'the whole mirror line'],
    final: reflect(MIRROR),
    path: (e) => blend(IDENTITY, reflect(MIRROR), e),
    line: MIRROR,
  },
  {
    id: 'glide',
    name: 'Glide reflection',
    table: ['kept', 'kept', 'kept', 'reversed', 'kept', 'none'],
    final: compose(translate(0, -4), reflect(MIRROR)),
    // slide down along the mirror in the first half, then fold across it
    path: (e) => (e <= 0.5 ? translate(0, -8 * e) : compose(translate(0, -4), blend(IDENTITY, reflect(MIRROR), 2 * e - 1))),
    line: MIRROR,
  },
  {
    id: 'dilation',
    name: 'Dilation (k ≠ ±1)',
    table: ['multiplied by |k|', 'kept', 'kept', 'kept, even for k < 0', 'multiplied by k²', 'the center only'],
    final: dilate(-1.5),
    path: (e) => dilate(1 + e * (-1.5 - 1)),
    center: { x: 0, y: 0 },
  },
];

const COLS = ['Distance', 'Angles', 'Parallel lines stay parallel', 'Orientation', 'Area', 'Invariant points'];

export function Invariants() {
  const reducedMotion = useReducedMotion();
  const printing = usePrinting();
  const [id, setId] = useState<RowId>('reflection');
  const row = ROWS.find((r) => r.id === id)!;
  const clock = useClock({ duration: 1800, startAt: 1 });
  const t = printing ? 1 : clock.t;
  const T = row.path(easeInOutCubic(t));
  const img = applyAll(T, ABCD);
  const fin = applyAll(row.final, ABCD);
  const view = useFitView([...ABCD, ...fin, { x: 0, y: 0 }], 1.3, 22, reducedMotion, 1.4);

  // Run the transformation each time a new row is picked.
  const shownId = useRef(id);
  useEffect(() => {
    if (shownId.current === id) return;
    shownId.current = id;
    if (reducedMotion) clock.seek(1);
    else clock.replay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const m = measure(row.final);

  return (
    <section id="invariants" className={c.chapter} aria-labelledby="invariants-title">
      <div className={c.inner}>
        <h2 id="invariants-title">What stays the same</h2>
        <div className={c.text}>
          <p>
            A transformation is described by what it keeps. Pick a row of the table: the figure runs that transformation,
            and every property is measured on the figure.
          </p>
        </div>

        <div className={v.tableWrap}>
          <table className={v.table}>
            <caption className="visually-hidden">What each transformation keeps. Pick a row to test it on the figure.</caption>
            <thead>
              <tr>
                <th scope="col">Transformation</th>
                {COLS.map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.id} data-on={r.id === id}>
                  <th scope="row">
                    <button type="button" className={v.pick} aria-pressed={r.id === id} onClick={() => setId(r.id)}>
                      {r.name}
                    </button>
                  </th>
                  {r.table.map((cell, i) => (
                    <td key={i} data-changed={/reversed|multiplied/.test(cell)}>
                      {cell.startsWith('reversed') ? <strong>{cell}</strong> : cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className={v.lab}>
          <figure className={v.figure}>
            <div className={`${c.frame} ${v.frame}`}>
              <Plane view={view} baseUnits={22} label={`Parallelogram ABCD and its image under a ${row.name.toLowerCase()}.`}>
                <Grid showNumbers={false} />
                <Axes />
                {row.line && <MirrorLine line={row.line} />}
                {row.center && <Crosshair at={row.center} />}
                <Polygon pts={ABCD} variant="pre" dots />
                <OrientationArrow pts={ABCD} color="pre" />
                <Polygon pts={img} variant="img" dots />
                <OrientationArrow pts={ABCD} T={T} color="img" />
                <PairLabels pre={ABCD} img={img} />
              </Plane>
            </div>
            <Transport clock={clock} name={`the ${row.name.toLowerCase()}`} />
          </figure>

          <div className={v.measures}>
            <h3>Measured on the figure: {row.name.replace(' (k ≠ ±1)', ', k = −1.5')}</h3>
            <ul className={c.checks}>
              <Check ok={m.distance.kept} label="Distance" detail={`AB ${is(m.distance.pre)}, A′B′ ${is(m.distance.img)}`} />
              <Check ok={m.angle.kept} label="Angles" detail={`∠A ${is(m.angle.pre)}°, ∠A′ ${is(m.angle.img)}°`} />
              <Check ok={m.parallel} label="Parallel lines" detail={m.parallel ? 'AB ∥ DC and A′B′ ∥ D′C′' : 'A′B′ is not parallel to D′C′'} />
              <Check ok={m.orientation.kept} label="Orientation" detail={`A → B → C → D turns ${m.orientation.pre}; A′ → B′ → C′ → D′ turns ${m.orientation.img}`} />
              <Check ok={m.area.kept} label="Area" detail={`${fmt(m.area.pre)} → ${fmt(m.area.img)}`} />
              <li>
                <span className={c.ok}>
                  <Icon name="center" size={18} />
                </span>
                <span>
                  <strong>Invariant points:</strong> {m.invariant}
                </span>
              </li>
            </ul>
            <p className={v.note}>✓ means the property is kept, ✗ means it changes.</p>
          </div>
        </div>

        <div className={`${c.text} ${v.closing}`}>
          <p>
            Read the table by columns and a pattern appears. Isometries keep distances, and with them every angle and
            every area. A dilation gives up distances and areas, but still keeps angles, parallel lines and orientation,
            so the image is similar. A reflection is the only kind that reverses orientation, and a glide reflection
            inherits that from it. Geometry can be organised by what transformations keep: two figures are congruent when
            an isometry maps one onto the other, and similar when a similarity transformation does.
          </p>
        </div>
      </div>
    </section>
  );
}

function Check({ ok, label, detail }: { ok: boolean; label: string; detail: string }) {
  return (
    <li>
      <span className={ok ? c.ok : c.no}>
        <Icon name={ok ? 'check' : 'cross'} size={18} />
        <span className="visually-hidden">{ok ? 'kept: ' : 'changed: '}</span>
      </span>
      <span>
        <strong>{label}:</strong> <span className={v.detail}>{detail}</span>
      </span>
    </li>
  );
}

/** "= 3" or "≈ 3.61": never "= ≈ 3.61". */
const is = (x: number) => (fmt(x).startsWith('≈') ? fmt(x) : `= ${fmt(x)}`);

const turn = (pts: Vec[]) => (signedArea(pts) > 0 ? 'counterclockwise' : 'clockwise');

/** Measure every property of the table for one transformation T of ABCD. */
function measure(T: Affine) {
  const img = applyAll(T, ABCD);
  const dPre = dist(ABCD[0], ABCD[1]);
  const dImg = dist(img[0], img[1]);
  const aPre = angleAt(ABCD, 0);
  const aImg = angleAt(img, 0);
  const ab = sub(img[1], img[0]);
  const dc = sub(img[2], img[3]);
  const parallel = Math.abs(cross(ab, dc)) < 1e-9 * Math.hypot(ab.x, ab.y) * Math.hypot(dc.x, dc.y) + 1e-12;
  const areaPre = Math.abs(signedArea(ABCD));
  const areaImg = Math.abs(signedArea(img));
  const k = classify(T);
  let invariant: string;
  switch (k.kind) {
    case 'translation':
    case 'glide-reflection':
      invariant = 'none: every point moves.';
      break;
    case 'rotation':
    case 'dilation':
      invariant = `only the center ${fmtPoint(k.center)}.`;
      break;
    case 'reflection':
      invariant = `every point of the mirror line ${lineEquation(k.line)}.`;
      break;
    case 'identity':
      invariant = 'every point.';
      break;
    default:
      invariant = 'one point.';
  }
  return {
    distance: { pre: dPre, img: dImg, kept: Math.abs(dPre - dImg) < 1e-9 },
    angle: { pre: aPre, img: aImg, kept: Math.abs(aPre - aImg) < 1e-9 },
    parallel,
    orientation: { pre: turn(ABCD), img: turn(img), kept: Math.sign(signedArea(ABCD)) === Math.sign(signedArea(img)) },
    area: { pre: areaPre, img: areaImg, kept: Math.abs(areaPre - areaImg) < 1e-9 },
    invariant,
  };
}
