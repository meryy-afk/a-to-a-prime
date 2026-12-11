/**
 * Chapter: Compositions and glide reflection (2.1 D, textbook pp. 68 to 71).
 * Signature figure: two mirrors. Reflect in one, then in the other. When the
 * mirrors cross at an angle α, the result is a rotation by 2α about the
 * crossing point; when they are parallel, a translation by twice the distance.
 * Discovery: textbook Example 7. Glide reflection: footprints.
 * Layout: two figures side by side, then a full-width strip of footprints.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { applyAll, blend, compose, IDENTITY, type Affine } from '../math/affine';
import { classify } from '../math/classify';
import { easeInOutCubic } from '../math/interpolate';
import { fmtDeg, fmtPoint, num } from '../math/format';
import { cosSinDeg, reflect, rotate, throughPoints, translate, verticalLine, xAxis, yAxis, yEqualsX, type Line } from '../math/transforms';
import { radToDeg, type Vec } from '../math/vec';
import { Plane, usePlane } from '../figure/Plane';
import { Grid } from '../figure/Grid';
import { Axes } from '../figure/Axes';
import { Polygon } from '../figure/Polygon';
import { ChainLabels } from '../figure/ChainLabels';
import { MirrorLine } from '../figure/MirrorLine';
import { Arc } from '../figure/Arc';
import { Arrow } from '../figure/Arrow';
import { Handle } from '../figure/Handle';
import { Crosshair } from '../figure/Crosshair';
import { PointLabel } from '../figure/Label';
import { OrientationArrow } from '../figure/OrientationArrow';
import { useClock, usePrinting } from '../figure/useClock';
import { useReducedMotion } from '../theme';
import { Segmented } from '../ui/Segmented';
import { Tex } from '../ui/Tex';
import { Transport } from '../ui/Transport';
import { Sidenote, TermLine } from './Notes';
import c from './chapter.module.css';
import f from '../figure/figure.module.css';
import k from './compositions.module.css';

/**
 * Two moves one after the other, animated by one clock:
 * first half of t: the first move (a fold for a reflection); second half: the second move.
 */
const twoStep = (first: (e: number) => Affine, second: (e: number) => Affine, t: number): { T: Affine; stage: 0 | 1 } => {
  if (t <= 0.5) return { T: first(easeInOutCubic(t * 2)), stage: 0 };
  return { T: compose(first(1), second(easeInOutCubic(t * 2 - 1))), stage: 1 };
};

/** A fold onto the mirror: every point slides straight to its image (the "Fold" animation). */
const fold = (line: Line) => (e: number) => blend(IDENTITY, reflect(line), e);

export function Compositions() {
  return (
    <section id="compositions" className={c.chapter} aria-labelledby="compositions-title">
      <div className={c.inner}>
        <p className={c.label}>2.1 D</p>
        <h2 id="compositions-title">One transformation after another</h2>
        <div className={c.text}>
          <Sidenote title="Textbook, pp. 68 to 71">
            <TermLine id="composition" />
            <TermLine id="glide-reflection" />
            <TermLine id="isometry" />
          </Sidenote>
          <p>
            A <strong>composition of transformations</strong> is one transformation followed by another: the image of
            the first becomes the preimage of the second. We write <Tex tex="A \to A' \to A''" />. The first image is
            drawn dashed in purple. Every composition of isometries is again an isometry, and often it is a simpler one.
          </p>
        </div>
        <div className={k.pair}>
          <TwoMirrors />
          <Example7 />
        </div>
      </div>
      <Footprints />
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Two mirrors                                                         */
/* ------------------------------------------------------------------ */

const TRI: Vec[] = [
  { x: 3, y: 0.8 },
  { x: 5.2, y: 1.4 },
  { x: 3.6, y: 2.6 },
];
const TRI_PAR: Vec[] = [
  { x: -4, y: 1 },
  { x: -1.8, y: 1.6 },
  { x: -3.4, y: 2.8 },
];

function TwoMirrors() {
  const reducedMotion = useReducedMotion();
  const printing = usePrinting();
  const [mode, setMode] = useState<'cross' | 'parallel'>('cross');
  const [alpha, setAlpha] = useState(40);
  const [d, setD] = useState(2);
  const clock = useClock({ duration: 2600, startAt: 1 });
  const t = printing ? 1 : clock.t;

  const X: Vec = { x: 0, y: 0 };
  const [ca, sa] = cosSinDeg(alpha);
  const m1: Line = mode === 'cross' ? xAxis() : verticalLine(0);
  const m2: Line = mode === 'cross' ? throughPoints(X, { x: ca, y: sa })! : verticalLine(d);
  const pre = mode === 'cross' ? TRI : TRI_PAR;

  const R1 = reflect(m1);
  const R2 = reflect(m2);
  const total = compose(R1, R2); // first R1, then R2
  const verdict = classify(total);
  const { T, stage } = twoStep(fold(m1), fold(m2), t);
  const mid = applyAll(R1, pre);
  const fin = applyAll(total, pre);
  const moving = applyAll(T, pre);
  const showMid = t >= 0.5;

  // Restart the animation when the kind of mirrors changes, so the two reflections can be watched again.
  const shownMode = useRef(mode);
  useEffect(() => {
    if (shownMode.current === mode) return;
    shownMode.current = mode;
    if (!reducedMotion) clock.replay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const handle = mode === 'cross' ? { x: 4.5 * ca, y: 4.5 * sa } : { x: d, y: 4 };

  return (
    <figure className={k.card}>
      <div className={`${c.frame} ${k.frame}`}>
        <Plane view={{ cx: mode === 'cross' ? 1 : 0.5, cy: 2, zoom: 1 }} baseUnits={12} label="A triangle reflected in one mirror line and then in a second one.">
          <Grid showNumbers={false} />
          <Axes />
          <MirrorLine line={m1} />
          <MirrorLine line={m2} />
          {mode === 'cross' && (
            <>
              <Arc center={X} r={1.4} a0={0} sweep={alpha} label={`α = ${fmtDeg(alpha)}`} arrow={false} />
              <Arc center={X} r={Math.hypot(pre[0].x, pre[0].y)} a0={radToDeg(Math.atan2(pre[0].y, pre[0].x))} sweep={2 * alpha} label={t >= 1 ? `2α = ${fmtDeg(2 * alpha)}` : undefined} />
              <Crosshair at={X} />
            </>
          )}
          {mode === 'parallel' && t >= 1 && <Arrow from={pre[0]} to={fin[0]} variant="pencil" />}
          <Polygon pts={pre} variant="pre" />
          {showMid && <Polygon pts={mid} variant="mid" />}
          {stage === 0 ? <Polygon pts={moving} variant="mid" /> : <Polygon pts={moving} variant="img" dots />}
          <ChainLabels chain={showMid ? [pre, mid, moving] : [pre, moving]} />
          <OrientationArrow pts={pre} color="pre" />
          <OrientationArrow pts={pre} T={T} color={stage === 0 ? 'mid' : 'img'} />
          <Handle
            at={handle}
            color="ink"
            tooltip={false}
            snap={(p) => p}
            name={mode === 'cross' ? 'Turn the second mirror' : 'Move the second mirror'}
            onMove={(p) => {
              if (mode === 'cross') {
                const a = Math.round(radToDeg(Math.atan2(p.y, p.x)));
                setAlpha(Math.max(5, Math.min(175, a)));
              } else {
                setD(Math.max(0.5, Math.min(6, Math.round(p.x * 2) / 2)));
              }
              clock.seek(1);
            }}
          />
        </Plane>
      </div>
      <div className={c.figControls}>
        <Segmented
          label="Mirrors"
          value={mode}
          row
          options={[
            { value: 'cross', label: 'Crossing mirrors' },
            { value: 'parallel', label: 'Parallel mirrors' },
          ]}
          onChange={setMode}
        />
      </div>
      <Transport clock={clock} name="the two reflections" stepWord="a quarter" />
      <figcaption className={k.verdict}>
        {mode === 'cross' ? (
          <>
            This is a <strong>rotation by 2α</strong> about the crossing point: 2 × {fmtDeg(alpha)} ={' '}
            {fmtDeg(2 * alpha)}.
          </>
        ) : (
          <>
            This is a <strong>translation by twice the distance</strong> between the mirrors: 2 × {num(d)} ={' '}
            {num(2 * d)} units.
          </>
        )}
        <span className={k.engine}>The math engine says: {verdict.sentence}.</span>
      </figcaption>
      <p className={k.text}>
        {mode === 'cross'
          ? 'Drag the black handle to turn the second mirror. Whatever the triangle does, the result is a turn about the point where the mirrors cross, by twice the angle between them.'
          : 'Drag the black handle to move the second mirror. The two flips undo each other’s mirror image, and what is left is a slide across both mirrors.'}
      </p>
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* Example 7: rotate 90° about O, then reflect in the y-axis            */
/* ------------------------------------------------------------------ */

const RST: Vec[] = [
  { x: 1, y: 2 },
  { x: 1, y: 4 },
  { x: -3, y: 4 },
];
const RST_LETTERS = ['R', 'S', 'T'];

function Example7() {
  const printing = usePrinting();
  const clock = useClock({ duration: 3000, startAt: 1 });
  const t = printing ? 1 : clock.t;
  const [single, setSingle] = useState(false);
  const R90 = rotate(90);
  const Ry = reflect(yAxis());
  const total = compose(R90, Ry);
  const verdict = useMemo(() => classify(total), [total]);
  const { T, stage } = twoStep((e) => rotate(90 * e), fold(yAxis()), t);
  const mid = applyAll(R90, RST);
  const fin = applyAll(total, RST);
  const moving = applyAll(T, RST);
  const showMid = t >= 0.5;

  return (
    <figure className={k.card}>
      <div className={`${c.frame} ${k.frame}`}>
        <Plane view={{ cx: 0, cy: 1.5, zoom: 1 }} baseUnits={12} label="Textbook Example 7: triangle RST rotated by 90 degrees about O, then reflected in the y-axis.">
          <Grid showNumbers={false} />
          <Axes />
          {single && <MirrorLine line={yEqualsX()} highlight />}
          {single && RST.map((p, i) => <SegmentPencil key={i} a={p} b={fin[i]} />)}
          <Polygon pts={RST} variant="pre" />
          {showMid && <Polygon pts={mid} variant="mid" />}
          {stage === 0 ? <Polygon pts={moving} variant="mid" /> : <Polygon pts={moving} variant="img" dots />}
          <ChainLabels chain={showMid ? [RST, mid, moving] : [RST, moving]} letters={RST_LETTERS} />
          <PointLabel at={{ x: 0, y: 0 }} text="O" dx={-10} dy={12} anchor="end" />
        </Plane>
      </div>
      <Transport clock={clock} name="Example 7" />
      <div className={c.figControls}>
        <button type="button" className={k.reveal} aria-pressed={single} onClick={() => setSingle(!single)}>
          {single ? 'Hide the single transformation' : 'What single transformation is this?'}
        </button>
      </div>
      <figcaption className={k.verdict}>
        {single ? (
          <>
            One transformation does the same: <strong>{verdict.sentence}</strong>. Each pencil segment from a blue corner
            to its red image is cut in half at a right angle by <Tex tex="y = x" />.
          </>
        ) : (
          <>First a rotation by 90° counterclockwise about O (purple), then a reflection in the y-axis (red).</>
        )}
      </figcaption>
      <table className={k.points}>
        <caption className="visually-hidden">Example 7, point by point</caption>
        <tbody>
          {RST.map((p, i) => (
            <tr key={i}>
              <td className={k.pre}>
                {RST_LETTERS[i]}
                <span className="coord">{fmtPoint(p)}</span>
              </td>
              <td aria-hidden="true">→</td>
              <td className={k.mid}>
                {RST_LETTERS[i]}′<span className="coord">{fmtPoint(mid[i])}</span>
              </td>
              <td aria-hidden="true">→</td>
              <td className={k.img}>
                {RST_LETTERS[i]}″<span className="coord">{fmtPoint(fin[i])}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={k.text}>
        Textbook Example 7. Check R: the rotation gives <Tex tex="R'(-2,\ 1)" />, the reflection changes the sign of x and
        gives <Tex tex="R''(2,\ 1)" />. The coordinates of R are simply swapped, which is exactly the rule for a reflection
        in <Tex tex="y = x" />.
      </p>
    </figure>
  );
}

function SegmentPencil({ a, b }: { a: Vec; b: Vec }) {
  const { toScreen } = usePlane();
  const p = toScreen(a);
  const q = toScreen(b);
  return <path className={f.pencil} d={`M${p.x} ${p.y}L${q.x} ${q.y}`} aria-hidden="true" />;
}

/* ------------------------------------------------------------------ */
/* Glide reflection: footprints                                        */
/* ------------------------------------------------------------------ */

/** A polygon approximating a circle (for the toes). */
const circle = (cx: number, cy: number, r: number, n = 12): Vec[] =>
  Array.from({ length: n }, (_, i) => ({ x: cx + r * Math.cos((2 * Math.PI * i) / n), y: cy + r * Math.sin((2 * Math.PI * i) / n) }));

/**
 * A left footprint: a sole and five toes, toes towards +x. The big toe is on
 * the inner side (−y), so a left print and a right print really are mirror images.
 * It sits at y = +0.75, to the left of the walking line (the x-axis).
 */
const FOOT: Vec[][] = [
  [
    { x: 0, y: 0 },
    { x: 0.1, y: 0.25 },
    { x: 0.45, y: 0.33 },
    { x: 0.95, y: 0.28 },
    { x: 1.45, y: 0.38 },
    { x: 1.75, y: 0.32 },
    { x: 1.85, y: 0.05 },
    { x: 1.8, y: -0.22 },
    { x: 1.6, y: -0.36 },
    { x: 1.2, y: -0.3 },
    { x: 0.8, y: -0.18 },
    { x: 0.4, y: -0.24 },
    { x: 0.1, y: -0.2 },
  ],
  circle(2.08, -0.24, 0.15),
  circle(2.14, 0.0, 0.09),
  circle(2.1, 0.15, 0.08),
  circle(2.02, 0.29, 0.075),
  circle(1.9, 0.41, 0.065),
].map((poly) => poly.map((p) => ({ x: p.x * 0.85, y: p.y * 0.85 + 0.75 })));

const STRIDE = 1.6;
const STEPS = 7;
/** One step of walking: slide forward by the stride, then reflect in the walking line (the x-axis). */
const GLIDE = compose(translate(STRIDE, 0), reflect(xAxis()));

function Footprints() {
  const reducedMotion = useReducedMotion();
  const printing = usePrinting();
  const clock = useClock({ duration: STEPS * 1100, startAt: reducedMotion ? 1 : 1, steps: STEPS - 1 });
  const t = printing ? 1 : clock.t;

  // footprint k is GLIDE applied k times to the first one
  const prints = useMemo(() => {
    const out: Vec[][][] = [FOOT];
    for (let i = 1; i < STEPS; i++) out.push(out[i - 1].map((poly) => applyAll(GLIDE, poly)));
    return out;
  }, []);

  const p = t * (STEPS - 1);
  const done = Math.min(STEPS - 1, Math.floor(p + 1e-9));
  const s = p - done;
  // the footprint that is being made: slide (first half), then fold across the line (second half)
  let current: Vec[][] | null = null;
  if (done < STEPS - 1 && s > 0) {
    const M = s <= 0.5 ? translate(STRIDE * easeInOutCubic(s * 2), 0) : compose(translate(STRIDE, 0), blend(IDENTITY, reflect(xAxis()), easeInOutCubic(s * 2 - 1)));
    current = prints[done].map((poly) => applyAll(M, poly));
  }

  return (
    <div className={k.strip}>
      <div className={k.stripInner}>
        <div className={k.stripText}>
          <h3>Glide reflection: walking</h3>
          <p>
            A <strong>glide reflection</strong> is a translation followed by a reflection in a line parallel to the
            translation. Footprints on a beach do exactly this: each print is the previous one slid forward and then
            flipped across the line you walk along.
          </p>
          <p className={k.text}>
            A glide reflection reverses orientation, like a reflection, but no point stays where it is: it has no
            invariant points. Here the glide vector is <Tex tex={`(${num(STRIDE)},\\ 0)`} /> and the line is the x-axis.
          </p>
        </div>
        <figure className={k.stripFigure}>
          <div className={`${c.frame} ${k.stripFrame}`}>
            <Plane view={{ cx: 5.3, cy: 0, zoom: 1 }} baseUnits={4.6} label="Footprints along a line. Each footprint is the glide reflection of the one before it.">
              <WalkLine />
              {prints.slice(0, done + 1).map((foot, i) =>
                foot.map((pts, j) => <Polygon key={`${i}-${j}`} pts={pts} variant={i === 0 ? 'pre' : 'img'} opacity={i === 0 || i === done ? 1 : 0.55} />),
              )}
              {current && current.map((pts, j) => <Polygon key={`c-${j}`} pts={pts} variant="img" />)}
              <Arrow from={{ x: 0.2, y: -1.55 }} to={{ x: 0.2 + STRIDE, y: -1.55 }} variant="pencil" />
            </Plane>
          </div>
          <Transport clock={clock} name="the walk" stepWord="one footprint" ticks={[0, 1]} />
          <figcaption className={c.caption}>
            Blue: the first footprint. Red: each next one. The pencil arrow is the glide vector.
          </figcaption>
        </figure>
      </div>
    </div>
  );
}

/** The walking line (the line of the glide reflection), drawn like a mirror. */
function WalkLine() {
  return <MirrorLine line={xAxis()} />;
}
