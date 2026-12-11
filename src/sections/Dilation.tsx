/**
 * Chapter: Dilation (2.2, textbook pp. 76 to 80).
 * Signature figure: rays from the center. Pencil rays run from the center
 * through every vertex; during the animation each point slides along its own
 * ray (k(t) = 1 + e·(k − 1)), which makes "center, point and image are
 * collinear" visible. A checklist of properties is measured live.
 * Layout: the text on the left, the figure stays in view on the right
 * (the mirror image of the rotation chapter).
 */
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { applyAll, IDENTITY } from '../math/affine';
import { fmt, fmtDeg, fmtScale, num, pointBody } from '../math/format';
import { dilate, dilationType, reflect, yAxis, type TransformSpec } from '../math/transforms';
import { angleAt, cross, dist, signedArea, sub, type Vec } from '../math/vec';
import { Plane, usePlane } from '../figure/Plane';
import { Grid } from '../figure/Grid';
import { Axes } from '../figure/Axes';
import { Polygon } from '../figure/Polygon';
import { PairLabels } from '../figure/PairLabels';
import { Ray } from '../figure/Ray';
import { Handle } from '../figure/Handle';
import { Crosshair } from '../figure/Crosshair';
import { CenterTag } from '../figure/CenterTag';
import { MirrorLine } from '../figure/MirrorLine';
import { OrientationArrow } from '../figure/OrientationArrow';
import { HighlightPoint } from '../figure/Highlight';
import { useTimeline } from '../figure/useTimeline';
import { useFitView } from '../figure/useFitView';
import { useReducedMotion } from '../theme';
import { Icon } from '../ui/icons';
import { Scrub, Term } from '../ui/Inline';
import { Slider } from '../ui/Slider';
import { Tex } from '../ui/Tex';
import { Transport } from '../ui/Transport';
import { Mistake, Sidenote, TermLine } from './Notes';
import { Substitution } from './Substitution';
import c from './chapter.module.css';
import f from '../figure/figure.module.css';
import d from './dilation.module.css';

/** Textbook Example 12: triangle ABC dilated with center O and k = 2. */
const ABC: Vec[] = [
  { x: 1, y: 1 },
  { x: 4, y: 0 },
  { x: 3, y: 5 },
];
const O: Vec = { x: 0, y: 0 };
const isO = (p: Vec) => Math.abs(p.x) < 1e-9 && Math.abs(p.y) < 1e-9;
const TYPE_NAME = { enlargement: 'Enlargement', reduction: 'Reduction', congruence: 'Congruence transformation', degenerate: 'Not allowed' } as const;

/** k is never 0: a dilation with k = 0 would send every point to the center. */
const nonZero = (k: number, prev: number) => (Math.abs(k) < 0.05 ? (prev < 0 ? -0.05 : 0.05) : k);

function useAspect() {
  const ref = useRef<HTMLDivElement>(null);
  const [aspect, setAspect] = useState(1.2);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      if (r.height > 0) setAspect(r.width / r.height);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, aspect] as const;
}

export function Dilation() {
  const reducedMotion = useReducedMotion();
  const [k, setK] = useState(2);
  const [center, setCenter] = useState<Vec>(O);
  const [active, setActive] = useState<string | null>(null);
  const spec: TransformSpec = useMemo(() => ({ op: 'dilate', k, center }), [k, center]);
  const tl = useTimeline(spec, { reducedMotion, initialT: 1 });
  const img = applyAll(tl.T, ABC);
  const final = applyAll(dilate(k, center), ABC);
  const kNow = tl.readout.op === 'dilate' ? tl.readout.k : k;
  const moving = tl.playing || tl.retargeting;
  const [frameRef, aspect] = useAspect();
  const view = useFitView([...ABC, ...final, center, O], aspect, 22, reducedMotion, 1.6);
  const type = dilationType(k);

  const setKAnimated = (v: number) => setK((prev) => nonZero(Math.round(v * 100) / 100, prev));

  return (
    <section id="dilation" className={c.chapter} aria-labelledby="dilation-title">
      <div className={`${c.inner} ${d.layout}`}>
        <div className={d.textCol}>
          <p className={c.label}>2.2</p>
          <h2 id="dilation-title">Every point slides along its own ray</h2>
          <p className={d.sentence}>
            Dilate ABC with center {isO(center) ? 'O' : <span className="coord">{pointBody(center)}</span>} and scale
            factor <Scrub value={k} onChange={setKAnimated} min={-3} max={3} step={0.25} bigStep={1} format={(v) => `k = ${fmtScale(v)}`} name="scale factor k" />.
          </p>
          <p>
            A <strong>dilation</strong> (a homothetic transformation) has a{' '}
            <Term id="center" active={active} setActive={setActive}>
              center of dilation
            </Term>{' '}
            and a <strong>scale factor</strong> <Tex tex="k \neq 0" />. Each point moves along the ray from the center,
            and its distance from the center is multiplied by |k|. With the center O this reads{' '}
            <Tex tex="\overrightarrow{OA'} = k \cdot \overrightarrow{OA}" />. In the figure, A is{' '}
            <span className="coord">{fmt(dist(center, ABC[0]))}</span> from the center and A′ is{' '}
            <span className="coord">{fmt(dist(center, final[0]))}</span>, which is {fmtScale(Math.abs(k))} times as far.
          </p>
          <Sidenote title="Textbook, pp. 76 to 80" inline>
            <p>Example 12 dilates this triangle ABC with center O and k = 2.</p>
            <TermLine id="scale-factor" />
            <TermLine id="enlargement" />
            <TermLine id="reduction" />
          </Sidenote>
          <ul className={d.types}>
            <li data-on={type === 'enlargement'}>
              <Tex tex="|k| > 1" />: enlargement, the image is bigger.
            </li>
            <li data-on={type === 'reduction'}>
              <Tex tex="0 < |k| < 1" />: reduction, the image is smaller.
            </li>
            <li data-on={type === 'congruence'}>
              <Tex tex="|k| = 1" />: congruence transformation, the image is congruent.
            </li>
          </ul>
          <p>
            About the origin the coordinate rule is simple: multiply both coordinates by k,{' '}
            <Tex tex="(x,\ y) \mapsto (kx,\ ky)" />.
          </p>
          <Substitution spec={spec} pts={ABC} letters={['A', 'B', 'C']} title={isO(center) ? 'Rule about O' : 'Rule about this center'} active={moving} />

          <h3>What the figure measures</h3>
          <Checklist pre={ABC} now={img} center={center} k={kNow} moving={moving} />
        </div>

        <div className={d.figureCol}>
          <figure className={d.figure}>
            <div ref={frameRef} className={`${c.frame} ${d.frame}`}>
              <Plane view={view} baseUnits={22} label="Triangle ABC, its image after a dilation, and pencil rays from the center through every vertex.">
                <Grid />
                <Axes />
                {ABC.map((p, i) => (
                  <Ray key={i} from={center} through={p} both={k < 0} />
                ))}
                <HighlightPoint at={center} on={active === 'center'} r={18} />
                <Polygon pts={ABC} variant="pre" dots />
                <OrientationArrow pts={ABC} color="pre" />
                <Polygon pts={img} variant="img" dots />
                <OrientationArrow pts={ABC} T={tl.T} color="img" />
                <PairLabels pre={ABC} img={img} />
                <Handle at={center} color="ink" name="Center of dilation" onStart={tl.markInstant} onMove={(p) => { tl.markInstant(); setCenter(p); }} onHover={(on) => setActive(on ? 'center' : null)}>
                  <Crosshair at={center} highlight={active === 'center'} />
                </Handle>
                {!isO(center) && <CenterTag at={center} />}
              </Plane>
              <p className={d.readout} aria-hidden="true">
                <span>{moving ? 'Scale factor so far' : 'Scale factor'}</span>
                <span className={c.readout}>k = {fmtScale(Math.round(kNow * 1000) / 1000)}</span>
              </p>
            </div>
            <div className={d.kControl}>
              <Slider
                label="Scale factor k"
                min={-3}
                max={3}
                step={0.05}
                bigStep={0.25}
                value={k}
                onChange={setKAnimated}
                format={(v) => `k = ${fmtScale(v)}`}
                ticks={[{ value: -1, label: '−1' }, { value: 0, label: '0' }, { value: 1, label: '1' }]}
              />
              <div className={d.zones} aria-hidden="true">
                <span>enlargement</span>
                <span>reduction</span>
                <span>enlargement</span>
              </div>
              <p className={d.zoneNote}>
                At k = 1 and k = −1: congruence. Now: <strong>{TYPE_NAME[type]}</strong>
                {k < 0 ? ', and the figure comes out on the other side of the center' : ''}.
              </p>
            </div>
            <Transport clock={tl} name="the dilation" />
          </figure>
        </div>
      </div>

      <div className={c.inner}>
        <HalfTurn />
        <AreaGrid />
        <div className={`${c.text} ${d.real}`}>
          <h3>Dilations in real life</h3>
          <p>
            Resizing a picture on a screen keeps its shape: the corner you drag is the image of the old corner, and the
            opposite corner is the center. A <a href="#/real-life?to=photocopier">photocopier</a> set to 75 % is a
            dilation with k = 0.75. A <a href="#/real-life?to=pinhole">pinhole camera</a> is a dilation with a negative k,
            which is why its picture is upside down. The <a href="#/real-life?to=pupil">pupil of the eye</a> changes its
            radius by a factor k, so the light it lets in changes by k².
          </p>
        </div>
      </div>
    </section>
  );
}

/** Properties of a dilation, measured on the figure as it is drawn right now. */
function Checklist({ pre, now, center, k, moving }: { pre: Vec[]; now: Vec[]; center: Vec; k: number; moving: boolean }) {
  // center, point and image on one line: the cross product of CP and CP′ is 0
  const collinear = pre.every((p, i) => {
    const a = sub(p, center);
    const b = sub(now[i], center);
    const s = Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y);
    return s < 1e-9 || Math.abs(cross(a, b)) / s < 1e-6;
  });
  const angles = pre.every((_, i) => Math.abs(angleAt(pre, i) - angleAt(now, i)) < 1e-6);
  const sideRatio = dist(now[0], now[1]) / dist(pre[0], pre[1]);
  const areaRatio = Math.abs(signedArea(now)) / Math.abs(signedArea(pre));
  const ab = sub(pre[1], pre[0]);
  const ab2 = sub(now[1], now[0]);
  const parallel = Math.abs(cross(ab, ab2)) < 1e-6 * Math.hypot(ab.x, ab.y) * Math.hypot(ab2.x, ab2.y);
  const ok = (b: boolean) => (
    <span className={b ? c.ok : c.no}>
      <Icon name={b ? 'check' : 'cross'} size={18} />
      <span className="visually-hidden">{b ? 'true: ' : 'false: '}</span>
    </span>
  );
  const two = (x: number) => x.toFixed(2).replace('-', '−');
  return (
    <ul className={`${c.checks} ${d.checks}`} data-moving={moving}>
      <li>
        {ok(collinear)} center, point and image are collinear
      </li>
      <li>
        {ok(angles)} angles are equal: <span className="coord">∠A = ∠A′ {fmtDeg(angleAt(pre, 0)).startsWith('≈') ? '' : '= '}{fmtDeg(angleAt(pre, 0))}</span>
      </li>
      <li>
        {ok(Math.abs(sideRatio - Math.abs(k)) < 1e-6)} sides are multiplied by |k|:{' '}
        <span className="coord">A′B′ / AB = {two(sideRatio)}</span>
      </li>
      <li>
        {ok(Math.abs(areaRatio - k * k) < 1e-6)} area is multiplied by k²: <span className="coord">{two(areaRatio)} = {two(k)}²</span>
      </li>
      <li>
        {ok(parallel)} the image of a line is a parallel line: <span className="coord">A′B′ ∥ AB</span>
      </li>
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Negative k is a half-turn, not a mirror                              */
/* ------------------------------------------------------------------ */

const SMALL: Vec[] = [
  { x: 1, y: 0.5 },
  { x: 3, y: 1 },
  { x: 1.6, y: 2.4 },
];

function HalfTurn() {
  const mirror = reflect(yAxis());
  const half = dilate(-1, O);
  return (
    <div className={d.half}>
      <div className={d.halfText}>
        <h3>Negative k is a half-turn, not a mirror</h3>
        <p>
          With <Tex tex="k < 0" /> the figure passes through the center and comes out upside down. It is tempting to call
          that a mirror image, but it is not. Look at the small circular arrows: a reflection turns A → B → C around the
          other way, while a dilation with <Tex tex="k = -1" /> keeps it. A dilation with <Tex tex="k = -1" /> is a
          rotation by 180° about the center.
        </p>
        <p className={d.small}>
          The reason: <Tex tex="(x,\ y) \mapsto (kx,\ ky)" /> multiplies areas by <Tex tex="k^2" />, which is positive
          for every k, so the orientation never flips.
        </p>
        <Mistake>
          <p>Calling the image for a negative k a reflection. It is a half-turn, then a dilation by |k|.</p>
        </Mistake>
      </div>
      <figure className={d.halfFigure}>
        <SmallPlane title="Reflection in the y-axis" T={mirror} line />
        <SmallPlane title="Dilation with k = −1 about O" T={half} />
      </figure>
    </div>
  );
}

function SmallPlane({ title, T, line }: { title: string; T: typeof IDENTITY; line?: boolean }) {
  const img = applyAll(T, SMALL);
  return (
    <div className={d.smallCard}>
      <div className={`${c.frame} ${d.smallFrame}`}>
        <Plane view={{ cx: 0, cy: 0, zoom: 1 }} baseUnits={7.5} label={`${title}: the orientation arrow of the image.`}>
          <Grid showNumbers={false} />
          <Axes />
          {line && <MirrorLine line={yAxis()} />}
          {!line && <Crosshair at={O} />}
          <Polygon pts={SMALL} variant="pre" />
          <OrientationArrow pts={SMALL} color="pre" />
          <Polygon pts={img} variant="img" />
          <OrientationArrow pts={SMALL} T={T} color="img" />
          <PairLabels pre={SMALL} img={img} />
        </Plane>
      </div>
      <p className={d.smallTitle}>{title}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Why area is multiplied by k²                                         */
/* ------------------------------------------------------------------ */

const RECT: Vec[] = [
  { x: 0, y: 0 },
  { x: 3, y: 0 },
  { x: 3, y: 2 },
  { x: 0, y: 2 },
];

function AreaGrid() {
  const [k, setK] = useState(2);
  const img = applyAll(dilate(k, O), RECT);
  return (
    <div className={d.area}>
      <figure className={d.areaFigure}>
        <div className={`${c.frame} ${d.areaFrame}`}>
          <Plane view={{ cx: 4.2, cy: 2.8, zoom: 1 }} baseUnits={8} label="A 3 by 2 rectangle filled with unit squares, and its image after a dilation about O, with every square dilated too.">
            <Grid showNumbers={false} />
            <Axes />
            <UnitSquares k={k} />
            <Polygon pts={RECT} variant="pre" />
            <Polygon pts={img} variant="img" />
          </Plane>
        </div>
      </figure>
      <div className={d.areaText}>
        <h3>Why the area is multiplied by k²</h3>
        <p>
          Fill the rectangle with unit squares and dilate the squares together with it, with scale factor{' '}
          <Scrub value={k} onChange={(v) => setK(Math.max(0.5, v))} min={0.5} max={3} step={0.5} format={(v) => `k = ${num(v)}`} name="scale factor for the area figure" />.
          Each <Tex tex="1 \times 1" /> square becomes a <Tex tex={`${num(k)} \\times ${num(k)}`} /> square, of area{' '}
          <Tex tex={`${num(k)}^2 = ${num(k * k)}`} />.
        </p>
        <p>
          The rectangle has 6 squares, so its image has area <Tex tex={`6 \\cdot ${num(k * k)} = ${num(6 * k * k)}`} />: the
          area is multiplied by <Tex tex="k^2" />, not by k. The same works for any figure, because any figure can be
          filled with smaller and smaller squares.
        </p>
      </div>
    </div>
  );
}

/** The unit squares of the rectangle (pencil) and their images (red, thin). */
function UnitSquares({ k }: { k: number }) {
  const { toScreen } = usePlane();
  let pre = '';
  let im = '';
  const seg = (a: Vec, b: Vec) => {
    const p = toScreen(a);
    const q = toScreen(b);
    return `M${p.x} ${p.y}L${q.x} ${q.y}`;
  };
  for (let x = 1; x < 3; x++) {
    pre += seg({ x, y: 0 }, { x, y: 2 });
    im += seg({ x: k * x, y: 0 }, { x: k * x, y: 2 * k });
  }
  for (let y = 1; y < 2; y++) {
    pre += seg({ x: 0, y }, { x: 3, y });
    im += seg({ x: 0, y: k * y }, { x: 3 * k, y: k * y });
  }
  return (
    <g aria-hidden="true">
      <path d={im} stroke="var(--img)" strokeWidth={1} opacity={0.7} fill="none" />
      <path className={f.pencilSolid} d={pre} />
    </g>
  );
}
