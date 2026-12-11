/**
 * Chapter: For the curious, transformations as matrices (brief, stretch goal).
 *
 * Every map on this site is P′ = M · P + v. For a rotation, a reflection or a
 * dilation about O, v = 0 and everything is in the 2 × 2 matrix M:
 *   the first column of M is where the arrow i = (1, 0) lands,
 *   the second column is where the arrow j = (0, 1) lands.
 * The figure shows the unit square, the arrows i and j and the whole grid
 * being carried along. The matrix next to it is read from the map that is on
 * screen at this moment, so its numbers change during the animation.
 *
 * Layout: the figure and a large matrix side by side, then the composition
 * of textbook Example 7 written as a product of matrices.
 */
import { useMemo, useState } from 'react';
import { apply, applyAll, compose, det, type Affine } from '../math/affine';
import { num } from '../math/format';
import { reflect, rotate, specToAffine, yAxis, type LineSpec, type TransformSpec } from '../math/transforms';
import type { Vec } from '../math/vec';
import { Plane, usePlane } from '../figure/Plane';
import { Grid } from '../figure/Grid';
import { Axes } from '../figure/Axes';
import { Polygon } from '../figure/Polygon';
import { Arrow } from '../figure/Arrow';
import { PointLabel } from '../figure/Label';
import { OrientationArrow } from '../figure/OrientationArrow';
import { Hot, HitSegments } from '../figure/Hot';
import { HighlightSegments } from '../figure/Highlight';
import { useTimeline } from '../figure/useTimeline';
import { useFitView } from '../figure/useFitView';
import { readDet, texMatrix } from '../content/matrices';
import { useReducedMotion } from '../theme';
import { Choice, Scrub, Term } from '../ui/Inline';
import { Tex } from '../ui/Tex';
import { Transport } from '../ui/Transport';
import c from './chapter.module.css';
import x from './matrices.module.css';

type Kind = 'rotation' | 'reflection' | 'dilation';
type Mirror = 'x-axis' | 'y-axis' | 'y=x' | 'y=-x';

const O: Vec = { x: 0, y: 0 };
const I: Vec = { x: 1, y: 0 };
const J: Vec = { x: 0, y: 1 };
/** The unit square O, (1, 0), (1, 1), (0, 1): it is built from the arrows i and j. */
const SQUARE: Vec[] = [O, I, { x: 1, y: 1 }, J];

const MIRRORS: { value: Mirror; label: string }[] = [
  { value: 'y=x', label: 'the line y = x' },
  { value: 'x-axis', label: 'the x-axis' },
  { value: 'y-axis', label: 'the y-axis' },
  { value: 'y=-x', label: 'the line y = −x' },
];

/** Example 7: first a rotation by 90° about O, then a reflection in the y-axis. */
const EX7: Affine[] = [rotate(90), reflect(yAxis())];

export function Matrices() {
  const reducedMotion = useReducedMotion();
  const [kind, setKind] = useState<Kind>('rotation');
  const [angle, setAngle] = useState(90);
  const [mirror, setMirror] = useState<Mirror>('y=x');
  const [k, setK] = useState(2);
  const [active, setActive] = useState<string | null>(null);

  const spec: TransformSpec = useMemo(() => {
    if (kind === 'rotation') return { op: 'rotate', angle, center: O };
    if (kind === 'reflection') return { op: 'reflect', line: { kind: mirror } as LineSpec };
    return { op: 'dilate', k, center: O };
  }, [kind, angle, mirror, k]);

  const tl = useTimeline(spec, { reducedMotion, initialT: 1 });
  const T = tl.T; // the map on screen right now
  const final = specToAffine(spec);
  const reading = readDet(final);

  const iImg = apply(T, I);
  const jImg = apply(T, J);
  const sq = applyAll(T, SQUARE);
  const view = useFitView([...SQUARE, ...applyAll(final, SQUARE), { x: -1, y: -1 }, { x: 1.5, y: 1.5 }], 1.35, 6, reducedMotion, 0.9);

  const ex7 = compose(...EX7);

  return (
    <section id="matrices" className={c.chapter} aria-labelledby="matrices-title">
      <div className={c.inner}>
        <p className={c.label}>For the curious</p>
        <h2 id="matrices-title">A matrix records where two arrows land</h2>
        <div className={`${c.text} ${x.lede}`}>
          <p>
            This part goes beyond the textbook. Every figure on this site is computed with one rule,{' '}
            <Tex tex="P' = M \cdot P + v" />. The vector <Tex tex="v" /> slides; the 2 × 2 matrix <Tex tex="M" /> turns,
            flips and resizes. For a transformation about O there is no sliding, and the whole transformation fits in four
            numbers.
          </p>
          <p>
            Watch two arrows from O: the arrow{' '}
            <Term id="i" active={active} setActive={setActive}>
              <Tex tex="i" /> to <span className="coord">(1, 0)</span>
            </Term>{' '}
            and the arrow{' '}
            <Term id="j" active={active} setActive={setActive}>
              <Tex tex="j" /> to <span className="coord">(0, 1)</span>
            </Term>
            . The first column of <Tex tex="M" /> is the image <Tex tex="i'" />, the second column is{' '}
            <span className="coord">
              <Tex tex="j'" />.
            </span>{' '}
            Every other point follows, because <Tex tex="(x,\ y)" /> is <Tex tex="x" /> steps of{' '}
            <Tex tex="i" /> and <Tex tex="y" /> steps of <Tex tex="j" />.
          </p>
        </div>

        <div className={x.stage}>
          <figure className={x.figure}>
            <div className={`${c.frame} ${x.frame}`}>
              <Plane view={view} baseUnits={6} label="The unit square with the arrows i and j, and their images under the chosen transformation. The pencil lines are the images of the grid lines.">
                <Grid showNumbers />
                <Warp T={T} />
                <Axes />
                <Polygon pts={SQUARE} variant="pre" />
                <Polygon pts={sq} variant="img" />
                <OrientationArrow pts={SQUARE} T={T} color="img" />
                <HighlightSegments pairs={[[O, iImg]]} on={active === 'i'} />
                <HighlightSegments pairs={[[O, jImg]]} on={active === 'j'} />
                <Hot id="i" setActive={setActive}>
                  <Arrow from={O} to={I} variant="pre" />
                  <Arrow from={O} to={iImg} variant="img" />
                  <HitSegments pairs={[[O, I], [O, iImg]]} />
                </Hot>
                <Hot id="j" setActive={setActive}>
                  <Arrow from={O} to={J} variant="pre" />
                  <Arrow from={O} to={jImg} variant="img" />
                  <HitSegments pairs={[[O, J], [O, jImg]]} />
                </Hot>
                <ArrowName at={I} text="i" variant="pre" />
                <ArrowName at={J} text="j" variant="pre" />
                <ArrowName at={iImg} text="i′" variant="img" />
                <ArrowName at={jImg} text="j′" variant="img" />
              </Plane>
            </div>
            <Transport clock={tl} name="the transformation" />
            <figcaption className={c.caption}>
              Blue: the unit square and the arrows <i>i</i>, <i>j</i>. Red: their images. The pencil lines are the images
              of the grid lines: the whole plane moves together.
            </figcaption>
          </figure>

          <div className={x.board}>
            <p className={x.sentence}>
              Take{' '}
              <Choice<Kind>
                name="Kind of transformation"
                value={kind}
                options={[
                  { value: 'rotation', label: 'a rotation' },
                  { value: 'reflection', label: 'a reflection' },
                  { value: 'dilation', label: 'a dilation' },
                ]}
                onChange={setKind}
              />{' '}
              {kind === 'rotation' && (
                <>
                  by{' '}
                  <Scrub name="angle of rotation" value={angle} min={-180} max={180} step={15} bigStep={45} format={(v) => `${num(v)}°`} onChange={setAngle} />{' '}
                  about O.
                </>
              )}
              {kind === 'reflection' && (
                <>
                  in <Choice<Mirror> name="Line of reflection" value={mirror} options={MIRRORS} onChange={setMirror} />.
                </>
              )}
              {kind === 'dilation' && (
                <>
                  with center O and{' '}
                  <Scrub
                    name="scale factor k"
                    value={k}
                    min={-3}
                    max={3}
                    step={0.5}
                    format={(v) => `k = ${num(v)}`}
                    // k = 0 is not a dilation: skip over it
                    onChange={(v) => setK(v === 0 ? (k > 0 ? -0.5 : 0.5) : v)}
                  />
                  .
                </>
              )}
            </p>

            <MatrixView T={T} active={active} setActive={setActive} />

            <p className={x.det}>
              <Tex tex={`\\det M = ad - bc = ${detTex(det(T))}`} />
            </p>
            <p className={x.reading}>
              For this transformation <Tex tex={`\\det M = ${reading.value.replace('≈ ', '\\approx ').replace('−', '-')}`} />:{' '}
              {reading.area}, and {reading.orientation}.
            </p>
            <p className={x.small}>
              Press Play during a reflection and watch <Tex tex="\det M" />: it slides from 1 to −1, so it has to pass 0.
              That is the moment the fold lies flat on the mirror.
            </p>
          </div>
        </div>

        <div className={x.product}>
          <div className={x.productText}>
            <h3>Doing one transformation after another multiplies the matrices</h3>
            <p>
              Textbook Example 7 rotates by 90° about O and then reflects in the y-axis. Write the matrix of each step and
              multiply them. The step done second is written first, as in <Tex tex="A \to A' \to A''" /> read from the
              right:
            </p>
          </div>
          <div className={x.equation}>
            <Tex block tex={`\\underbrace{${texMatrix(EX7[1])}}_{\\text{reflect in the y-axis}}\\ \\underbrace{${texMatrix(EX7[0])}}_{\\text{rotate by }90^\\circ} = ${texMatrix(ex7)}`} />
          </div>
          <div className={x.productText}>
            <p>
              The product sends <Tex tex="(x,\ y)" /> to <Tex tex="(y,\ x)" />: one reflection in the line{' '}
              <Tex tex="y = x" />, the same answer as in <a href="#/?to=compositions">the chapter on compositions</a>. In the
              other order the product is <Tex tex={texSmall(compose(EX7[1], EX7[0]))} />, a
              reflection in <Tex tex="y = -x" />, so the order matters. The{' '}
              <a href="#/compose">Composition studio</a> and the <a href="#/lab">Lab</a> show the matrix of whatever you
              build.
            </p>
            <p>
              A translation is the one move that the matrix cannot do: its matrix is <Tex tex="I" />, and all of the move
              is in <Tex tex="v" />. That is why the full rule needs the <Tex tex="+\,v" />.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** A matrix small enough to sit inside a line of text. */
const texSmall = (T: Affine) => texMatrix(T).replace('\\begin{pmatrix}', '\\left(\\begin{smallmatrix}').replace('\\end{pmatrix}', '\\end{smallmatrix}\\right)');

/** det M as TeX, rounded like every other number. */
const detTex = (D: number) => {
  const s = num(D).replace('−', '-');
  return Math.abs(D * 100 - Math.round(D * 100)) < 1e-7 ? s : `\\approx ${s}`;
};

/**
 * The matrix, drawn in HTML so each column can be pointed at:
 * hovering a column marks its arrow in the figure, and the reverse.
 */
function MatrixView({ T, active, setActive }: { T: Affine; active: string | null; setActive: (id: string | null) => void }) {
  const cols: { id: string; top: number; bottom: number; name: string }[] = [
    { id: 'i', top: T.a, bottom: T.c, name: "i′" },
    { id: 'j', top: T.b, bottom: T.d, name: "j′" },
  ];
  return (
    <div className={x.matrix} role="group" aria-label={`Matrix M: first column (${num(T.a)}, ${num(T.c)}), second column (${num(T.b)}, ${num(T.d)})`}>
      <span className={x.mName} aria-hidden="true">
        <Tex tex="M =" />
      </span>
      <div className={x.brackets} aria-hidden="true">
        {cols.map((col) => (
          <div
            key={col.id}
            className={x.col}
            data-on={active === col.id}
            onPointerEnter={() => setActive(col.id)}
            onPointerLeave={() => setActive(null)}
          >
            <span className={x.entry}>{num(col.top)}</span>
            <span className={x.entry}>{num(col.bottom)}</span>
          </div>
        ))}
      </div>
      <div className={x.colNames} aria-hidden="true">
        {cols.map((col) => (
          <span key={col.id} data-on={active === col.id}>
            <Tex tex={`${col.id}'`} />
          </span>
        ))}
      </div>
    </div>
  );
}

/** The images of the grid lines x = n and y = n: the grid is carried along with i and j. */
function Warp({ T }: { T: Affine }) {
  const { toScreen } = usePlane();
  const N = 8;
  let d = '';
  for (let n = -N; n <= N; n++) {
    for (const [p, q] of [
      [{ x: n, y: -N }, { x: n, y: N }],
      [{ x: -N, y: n }, { x: N, y: n }],
    ] as [Vec, Vec][]) {
      const a = toScreen(apply(T, p));
      const b = toScreen(apply(T, q));
      d += `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
    }
  }
  return <path className={x.warp} d={d} aria-hidden="true" />;
}

/**
 * The name of an arrow, placed just past its tip. Blue names sit a little to
 * the right of the arrow and red names a little to the left, so that when an
 * image lands on an original arrow (i′ = j after a quarter turn) both stay readable.
 */
function ArrowName({ at, text, variant }: { at: Vec; text: string; variant: 'pre' | 'img' }) {
  const L = Math.hypot(at.x, at.y) || 1;
  const { zoomPx } = usePlaneScale();
  const u = { x: at.x / L, y: at.y / L };
  const side = (variant === 'pre' ? -11 : 11) / zoomPx; // along the left-hand normal (−u.y, u.x)
  const push = 12 / zoomPx;
  const p = { x: at.x + u.x * push - u.y * side, y: at.y + u.y * push + u.x * side };
  return <PointLabel at={p} text={text} dx={0} dy={0} anchor="middle" variant={variant} />;
}

/** Pixels per unit of the current plane. */
function usePlaneScale() {
  const { toScreen } = usePlane();
  const a = toScreen({ x: 0, y: 0 });
  const b = toScreen({ x: 1, y: 0 });
  return { zoomPx: Math.max(1, Math.abs(b.x - a.x)) };
}
