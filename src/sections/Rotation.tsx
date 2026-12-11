/**
 * Chapter: Rotation (2.1 B, textbook pp. 62 to 65).
 * Signature figure: a dial around the center. Drag the center, or drag a red
 * vertex around it (1° steps, 15° with Shift), or change the angle in the
 * sentence. Pencil arcs run from each vertex to its image, all with the same
 * angle, and the radii from the center stay equal.
 * Proof: why the 90° rule is (−y, x), by turning a right triangle.
 * Layout: the figure stays in view on the left while the text scrolls on the right.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { applyAll, apply } from '../math/affine';
import { easeInOutCubic } from '../math/interpolate';
import { fmt, fmtDeg, fmtPoint, num, texNum, centerName } from '../math/format';
import { rotate, type TransformSpec } from '../math/transforms';
import { dist, midpoint, radToDeg, sub, type Vec } from '../math/vec';
import { Plane, usePlane } from '../figure/Plane';
import { Grid } from '../figure/Grid';
import { Axes } from '../figure/Axes';
import { Polygon } from '../figure/Polygon';
import { PairLabels } from '../figure/PairLabels';
import { Arc } from '../figure/Arc';
import { Handle } from '../figure/Handle';
import { Crosshair } from '../figure/Crosshair';
import { Protractor } from '../figure/Protractor';
import { PointLabel } from '../figure/Label';
import { CenterTag } from '../figure/CenterTag';
import { HighlightPoint, HighlightSegments } from '../figure/Highlight';
import { HitSegments, Hot } from '../figure/Hot';
import { useTimeline } from '../figure/useTimeline';
import { useClock, usePrinting } from '../figure/useClock';
import { useMediaQuery, useScrollLink } from '../figure/useScrollLink';
import { useReducedMotion } from '../theme';
import { Choice, Scrub, Term } from '../ui/Inline';
import { Tex } from '../ui/Tex';
import { Transport } from '../ui/Transport';
import { Mistake, Sidenote, TermLine } from './Notes';
import c from './chapter.module.css';
import f from '../figure/figure.module.css';
import r from './rotation.module.css';

/** Textbook Example 4: ABCD rotated by 90° counterclockwise about O. */
const ABCD: Vec[] = [
  { x: 2, y: -2 },
  { x: 4, y: 1 },
  { x: 5, y: 1 },
  { x: 5, y: -1 },
];
const O: Vec = { x: 0, y: 0 };
const isO = (p: Vec) => Math.abs(p.x) < 1e-9 && Math.abs(p.y) < 1e-9;

/** An angle difference brought into (−180°, 180°], so dragging past the back of the dial does not jump. */
const wrap = (d: number) => {
  let a = ((d % 360) + 360) % 360;
  if (a > 180) a -= 360;
  return a;
};

/** Which special rule applies (only for the center O). */
const ruleRow = (angle: number, center: Vec): 90 | 180 | 270 | null => {
  if (!isO(center)) return null;
  const a = ((Math.round(angle) % 360) + 360) % 360;
  if (Math.abs(angle - Math.round(angle)) > 1e-9) return null;
  return a === 90 ? 90 : a === 180 ? 180 : a === 270 ? 270 : null;
};

export function Rotation() {
  const reducedMotion = useReducedMotion();
  const [angle, setAngle] = useState(90);
  const [center, setCenter] = useState<Vec>(O);
  const [lastC, setLastC] = useState<Vec>({ x: 1, y: -1 });
  const [active, setActive] = useState<string | null>(null);
  const spec: TransformSpec = useMemo(() => ({ op: 'rotate', angle, center }), [angle, center]);
  const tl = useTimeline(spec, { reducedMotion, initialT: 1 });
  const img = applyAll(tl.T, ABCD);
  const sweep = tl.readout.op === 'rotate' ? tl.readout.angle : angle;

  // Shift turns on 15° snapping while a red vertex is dragged.
  const shift = useRef(false);
  useEffect(() => {
    const on = (e: KeyboardEvent) => (shift.current = e.shiftKey);
    window.addEventListener('keydown', on);
    window.addEventListener('keyup', on);
    return () => {
      window.removeEventListener('keydown', on);
      window.removeEventListener('keyup', on);
    };
  }, []);

  /** Dragging the image of vertex i to q: the angle is the turn from CP to Cq. */
  const dragImage = (i: number, q: Vec) => {
    const P = ABCD[i];
    if (dist(P, center) < 1e-9 || dist(q, center) < 0.2) return;
    const raw = radToDeg(Math.atan2(q.y - center.y, q.x - center.x) - Math.atan2(P.y - center.y, P.x - center.x));
    const step = shift.current ? 15 : 1;
    const next = Math.max(-360, Math.min(360, Math.round((angle + wrap(raw - angle)) / step) * step));
    tl.markInstant();
    setAngle(next);
  };

  const moveCenter = (p: Vec) => {
    tl.markInstant();
    setCenter(p);
    if (!isO(p)) setLastC(p);
  };

  const row = ruleRow(angle, center);
  const moving = tl.playing || tl.retargeting;

  return (
    <section id="rotation" className={c.chapter} aria-labelledby="rotation-title">
      <div className={`${c.inner} ${r.layout}`}>
        <div className={r.figureCol}>
          <figure className={r.figure}>
            <div className={`${c.frame} ${r.frame}`}>
              <Plane view={{ cx: 1.5, cy: 1, zoom: 1 }} baseUnits={14} label="Quadrilateral ABCD, its image A′B′C′D′ after a rotation, a protractor ring around the center, pencil arcs and radii.">
                <Grid />
                <Axes />
                <Protractor center={center} />
                <HighlightPoint at={center} on={active === 'center'} r={18} />
                <Radii center={center} pre={ABCD} img={img} highlight={active === 'radii'} />
                <Hot id="radii" setActive={setActive}>
                  <HitSegments pairs={ABCD.flatMap((p, i) => [[center, p] as [Vec, Vec], [center, img[i]] as [Vec, Vec]])} />
                </Hot>
                {ABCD.map((p, i) => {
                  const d = sub(p, center);
                  const rr = Math.hypot(d.x, d.y);
                  if (rr < 1e-9) return null;
                  return <Arc key={i} center={center} r={rr} a0={radToDeg(Math.atan2(d.y, d.x))} sweep={Math.max(-360, Math.min(360, sweep))} label={i === 0 ? fmtDeg(sweep) : undefined} />;
                })}
                <Polygon pts={ABCD} variant="pre" dots />
                <Polygon pts={img} variant="img" dots />
                <PairLabels pre={ABCD} img={img} />
                {img.map((q, i) => (
                  <Handle
                    key={i}
                    at={q}
                    color="img"
                    tooltip={false}
                    snap={(p) => p}
                    name={`Image vertex ${String.fromCharCode(65 + i)}′: drag it around the center to change the angle`}
                    onStart={tl.markInstant}
                    onMove={(p) => dragImage(i, p)}
                  />
                ))}
                <Handle at={center} color="ink" name="Center of rotation" onStart={tl.markInstant} onMove={moveCenter} onHover={(on) => setActive(on ? 'center' : null)}>
                  <Crosshair at={center} highlight={active === 'center'} />
                </Handle>
                {!isO(center) && <CenterTag at={center} />}
              </Plane>
              <p className={r.readout} aria-hidden="true">
                <span>{moving ? 'Angle so far' : 'Angle'}</span>
                <span className={c.readout}>{fmtDeg(sweep)}</span>
              </p>
            </div>
            <Transport clock={tl} name="the rotation" />
            <figcaption className={c.caption}>
              Drag a red corner around the center (hold Shift for 15° steps), or drag the center itself.
            </figcaption>
          </figure>
        </div>

        <div className={r.textCol}>
          <p className={c.label}>2.1 B</p>
          <h2 id="rotation-title">Turning about a point</h2>
          <p className={r.sentence}>
            Rotate ABCD by{' '}
            <Scrub value={Math.abs(angle)} onChange={(a) => setAngle(angle < 0 ? -a : a)} min={0} max={360} step={1} bigStep={15} format={(a) => `${num(a)}°`} name="angle of rotation" />{' '}
            <Choice
              value={angle < 0 ? 'cw' : 'ccw'}
              name="direction"
              options={[
                { value: 'ccw', label: 'counterclockwise' },
                { value: 'cw', label: 'clockwise' },
              ]}
              onChange={(d) => setAngle(d === 'cw' ? -Math.abs(angle) : Math.abs(angle))}
            />{' '}
            about{' '}
            <Choice
              value={isO(center) ? 'o' : 'c'}
              name="center of rotation"
              options={[
                { value: 'o', label: 'the origin' },
                { value: 'c', label: `the point ${isO(lastC) ? '(1, −1)' : centerName(isO(center) ? lastC : center)}` },
              ]}
              onChange={(v) => {
                tl.markInstant();
                setCenter(v === 'o' ? O : lastC);
              }}
            />
            .
          </p>
          <p>
            A rotation turns every point by the same angle about one fixed point, the{' '}
            <Term id="center" active={active} setActive={setActive}>
              center of rotation
            </Term>
            . The angle tells how far, and the direction tells which way.
          </p>
          <Sidenote title="Textbook, pp. 62 to 65" inline>
            <p>Example 4 rotates this ABCD by 90° counterclockwise about O.</p>
            <TermLine id="rotation" />
            <TermLine id="counterclockwise" />
          </Sidenote>
          <p>
            Watch the arcs: every corner turns through the same angle. The{' '}
            <Term id="radii" active={active} setActive={setActive}>
              radii
            </Term>{' '}
            from the center do not change length, so each point stays on its own circle: A and A′ are both{' '}
            <span className="coord">{fmt(dist(ABCD[0], center))}</span> from the center.
          </p>
          <p>
            <strong>Counterclockwise is the positive direction.</strong> A negative angle turns clockwise. So a turn of
            270° clockwise ends in the same place as 90° counterclockwise.{' '}
            <button type="button" className={r.inlineButton} onClick={() => setAngle(-270)}>
              Show 270° clockwise
            </button>{' '}
            <button type="button" className={r.inlineButton} onClick={() => setAngle(90)}>
              Show 90° counterclockwise
            </button>
          </p>

          <h3>The rules about the origin</h3>
          <table className={c.rules}>
            <tbody>
              <tr data-on={row === 90}>
                <th scope="row">90°</th>
                <td>
                  <Tex tex="(x,\ y) \mapsto (-y,\ x)" />
                </td>
              </tr>
              <tr data-on={row === 180}>
                <th scope="row">180°</th>
                <td>
                  <Tex tex="(x,\ y) \mapsto (-x,\ -y)" />
                </td>
              </tr>
              <tr data-on={row === 270}>
                <th scope="row">270°</th>
                <td>
                  <Tex tex="(x,\ y) \mapsto (y,\ -x)" />
                </td>
              </tr>
              <tr data-on={isO(center) && row === null}>
                <th scope="row">any θ</th>
                <td>
                  <Tex tex="(x,\ y) \mapsto (x\cos\theta - y\sin\theta,\ x\sin\theta + y\cos\theta)" />
                </td>
              </tr>
            </tbody>
          </table>
          <p className={r.small}>
            The rule that fits the figure is highlighted. With the center away from O, first move C to the origin, turn,
            and move back.
          </p>

          <Mistake>
            <p>
              Turning about the wrong point (for example about a vertex instead of O), or turning the wrong way.
              Check one point: after 90° counterclockwise about O, the point (1, 0) on the x-axis must land on (0, 1)
              on the y-axis.
            </p>
          </Mistake>

          <p>
            A Ferris wheel is a rotation you can ride: every cabin turns about the center of the wheel. The{' '}
            <a href="#/real-life?to=ferris">Ferris wheel in Real life</a> uses this to find where a cabin is after 75
            seconds.
          </p>
        </div>
      </div>

      <div className={c.inner}>
        <Proof90 />
      </div>
    </section>
  );
}

/** Radii from the center to A and to A′, with their lengths, plus faint radii to the other corners. */
function Radii({ center, pre, img, highlight }: { center: Vec; pre: Vec[]; img: Vec[]; highlight: boolean }) {
  const { toScreen } = usePlane();
  const cs = toScreen(center);
  let d = '';
  pre.forEach((p, i) => {
    const a = toScreen(p);
    const b = toScreen(img[i]);
    d += `M${cs.x} ${cs.y}L${a.x} ${a.y}M${cs.x} ${cs.y}L${b.x} ${b.y}`;
  });
  const L = fmt(dist(pre[0], center));
  const mA = toScreen(midpoint(center, pre[0]));
  const mB = toScreen(midpoint(center, img[0]));
  return (
    <g aria-hidden="true">
      <HighlightSegments pairs={pre.flatMap((p, i) => [[center, p] as [Vec, Vec], [center, img[i]] as [Vec, Vec]])} on={highlight} />
      <path className={f.pencil} d={d} />
      {dist(pre[0], center) > 1e-9 && (
        <>
          <text className={f.pencilText} x={mA.x + 6} y={mA.y - 6}>
            {L}
          </text>
          <text className={f.pencilText} x={mB.x + 6} y={mB.y - 6}>
            {L}
          </text>
        </>
      )}
    </g>
  );
}

/**
 * Why the 90° rule is (−y, x).
 * The right triangle O, Q(x, 0), P(x, y) turns by e·90° about O (e = eased t).
 * The leg OQ (length x) ends up pointing up; the leg QP (length y) ends up pointing left.
 */
function Proof90() {
  const reducedMotion = useReducedMotion();
  const printing = usePrinting();
  // Scrollytelling on wide screens: scrolling through step 2 turns the triangle.
  // Phones and reduced motion keep the plain figure with Play, Step and the scrubber.
  const wide = useMediaQuery('(min-width: 900px)');
  const scrolly = wide && !reducedMotion;
  const turnStep = useRef<HTMLLIElement>(null);
  const [P, setP] = useState<Vec>({ x: 4, y: 2 });
  const clock = useClock({ duration: 2400, startAt: reducedMotion ? 1 : 0, steps: 4 });
  useScrollLink(turnStep, scrolly && !printing, clock.seek);
  const t = printing ? 1 : clock.t;
  const e = easeInOutCubic(t);
  const R = rotate(90 * e);
  const Q = { x: P.x, y: 0 };
  const Qt = apply(R, Q);
  const Pt = apply(R, P);
  const done = t >= 1;
  const phase = t <= 0 ? 0 : done ? 2 : 1;

  return (
    <div className={r.proof} data-scroll={scrolly}>
      <div className={r.proofText}>
        <h3>Why the rule is (−y, x)</h3>
        {scrolly && <p className={r.small}>Scroll down through the steps: the triangle on the right turns as you read step 2.</p>}
        <ol className={r.steps}>
          <li>
            <div className={r.stepBody} data-on={phase === 0}>
              Take <Tex tex={`P(x,\\ y) = P(${texNum(P.x)},\\ ${texNum(P.y)})`} />. Draw the right triangle{' '}
              <Tex tex="O,\ Q(x,\ 0),\ P" />: a horizontal leg of length <Tex tex="x" /> and a vertical leg of length{' '}
              <Tex tex="y" />.
            </div>
          </li>
          <li ref={turnStep}>
            <div className={r.stepBody} data-on={phase === 1}>
              Turn the whole right triangle by 90° counterclockwise about O. The legs turn with it.
            </div>
          </li>
          <li>
            <div className={r.stepBody} data-on={phase === 2}>
              The horizontal leg now points up, and the vertical leg now points left. So <Tex tex="P'" /> is{' '}
              <Tex tex="y" /> units to the left and <Tex tex="x" /> units up:{' '}
              <Tex tex={`P'(-y,\\ x) = P'(${texNum(-P.y)},\\ ${texNum(P.x)})`} />.
            </div>
          </li>
        </ol>
        <p className={r.small}>Drag P to try other points. The argument works in every quadrant, because the signs travel with the legs.</p>
      </div>
      <figure className={r.proofFigure}>
        <div className={`${c.frame} ${r.proofFrame}`}>
          <Plane view={{ cx: 0, cy: 1.5, zoom: 1 }} baseUnits={11} label="A right triangle with legs x and y, turned by 90 degrees about the origin.">
            <Grid showNumbers={false} />
            <Axes />
            {/* where the triangle started */}
            <Polygon pts={[O, Q, P]} variant="preGhost" />
            {/* the turning triangle: hypotenuse in pencil, legs in pen */}
            <Leg from={O} to={Qt} label="x" />
            <Leg from={Qt} to={Pt} label="y" />
            <HypotenuseLine a={O} b={Pt} />
            <Arc center={O} r={Math.max(0.8, Math.hypot(P.x, P.y) * 0.35)} a0={0} sweep={90 * e} />
            <PointLabel at={Pt} text={done ? 'P′' : 'P'} dx={8} dy={-12} />
            {done && <PointLabel at={Qt} text="Q′" dx={8} dy={10} />}
            <Handle at={P} name="Point P" onStart={() => clock.seek(0)} onMove={(p) => { clock.seek(0); setP(p.x === 0 && p.y === 0 ? { x: 1, y: 1 } : p); }} />
          </Plane>
        </div>
        <Transport clock={clock} name="the proof" />
        <figcaption className={c.caption}>
          {done ? (
            <>
              <span className="coord">P′ = {fmtPoint(Pt)}</span>: y units left, x units up.
            </>
          ) : (
            'The dashed triangle shows where it started.'
          )}
        </figcaption>
      </figure>
    </div>
  );
}

/** One leg of the proof triangle, with its length name written beside it. */
function Leg({ from, to, label }: { from: Vec; to: Vec; label: string }) {
  const { toScreen } = usePlane();
  const a = toScreen(from);
  const b = toScreen(to);
  const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  // label on the outer side of the leg
  const nx = -(b.y - a.y) / L;
  const ny = (b.x - a.x) / L;
  const m = { x: (a.x + b.x) / 2 + nx * 14, y: (a.y + b.y) / 2 + ny * 14 };
  return (
    <g aria-hidden="true">
      <path d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke="var(--ink)" strokeWidth={2.5} strokeLinecap="round" />
      <text className={`${f.label} ${f.labelInk}`} x={m.x} y={m.y} fontSize={18} textAnchor="middle" dominantBaseline="central">
        {label}
      </text>
    </g>
  );
}

/** The hypotenuse OP of the proof triangle, in pencil. */
function HypotenuseLine({ a, b }: { a: Vec; b: Vec }) {
  const { toScreen } = usePlane();
  const p = toScreen(a);
  const q = toScreen(b);
  return <path className={f.pencil} d={`M${p.x} ${p.y}L${q.x} ${q.y}`} aria-hidden="true" />;
}
