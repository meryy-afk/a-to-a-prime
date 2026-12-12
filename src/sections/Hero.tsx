/**
 * The hero is a live figure, not a banner (brief, section 5.1).
 *
 * Idle: the red image is drawn from the blue triangle by a translation, a
 * rotation, a reflection and a dilation, one after another, in a slow loop.
 * The first pointer-down or key press stops the loop; then the triangle
 * belongs to the reader: drag its corners and the image follows.
 * Reduced motion: a still figure with "Previous step" and "Next step".
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { applyAll } from '../math/affine';
import { easeInOutCubic, durationFor, frameAt } from '../math/interpolate';
import { vertexName } from '../math/format';
import { xAxis, type TransformSpec } from '../math/transforms';
import type { Vec } from '../math/vec';
import { Plane } from '../figure/Plane';
import { Grid } from '../figure/Grid';
import { Axes } from '../figure/Axes';
import { Polygon } from '../figure/Polygon';
import { PairLabels } from '../figure/PairLabels';
import { Handle } from '../figure/Handle';
import { Arrow } from '../figure/Arrow';
import { Crosshair } from '../figure/Crosshair';
import { MirrorLine } from '../figure/MirrorLine';
import { useClock, usePrinting } from '../figure/useClock';
import { useReducedMotion } from '../theme';
import { Tex } from '../ui/Tex';
import { Button } from '../ui/Button';
import { HeroField, type HeroFieldState } from '../figure/field/HeroField';
import h from './hero.module.css';

interface Step {
  spec: TransformSpec;
  name: string;
  rule: string;
}

const STEPS: Step[] = [
  { spec: { op: 'translate', a: -6, b: -5 }, name: 'Translation by the vector (−6, −5)', rule: '(x,\\ y) \\mapsto (x - 6,\\ y - 5)' },
  { spec: { op: 'rotate', angle: 90, center: { x: 0, y: 0 } }, name: 'Rotation by 90° counterclockwise about O', rule: '(x,\\ y) \\mapsto (-y,\\ x)' },
  { spec: { op: 'reflect', line: { kind: 'x-axis' } }, name: 'Reflection in the x-axis', rule: '(x,\\ y) \\mapsto (x,\\ -y)' },
  { spec: { op: 'dilate', k: 2, center: { x: 0, y: 0 } }, name: 'Dilation with center O and scale factor 2', rule: '(x,\\ y) \\mapsto (2x,\\ 2y)' },
];

const START: Vec[] = [
  { x: 1, y: 1 },
  { x: 5, y: 2 },
  { x: 2, y: 4 },
];

// Timing of one step of the loop, in milliseconds at 1× speed.
const HOLD_BEFORE = 700; // the red copy sits on the blue triangle
const HOLD_AFTER = 1800; // the image stays, so the caption can be read
const stepLength = (s: Step) => HOLD_BEFORE + durationFor(s.spec) * 1.4 + HOLD_AFTER;
const FIELD_FADE = 450; // the dots of the page fade out just before the next step starts

const VIEW = { cx: 1, cy: 1.5, zoom: 1 };
const BASE_UNITS = 23;

export function Hero() {
  const reducedMotion = useReducedMotion();
  const printing = usePrinting();
  const [pts, setPts] = useState<Vec[]>(START);
  const [step, setStep] = useState(0);
  const [looping, setLooping] = useState(!reducedMotion);
  const [loopT, setLoopT] = useState(0);
  const stopRequested = useRef(false);
  const clock = useClock({ duration: durationFor(STEPS[step].spec), startAt: 1 });
  const bandRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  /** What the dots around the figure do right now (read by HeroField on every frame). */
  const field = useRef<HeroFieldState>({ spec: STEPS[step].spec, e: 1, alpha: 1, name: STEPS[step].name });

  /* ---------- the idle loop ---------- */
  useEffect(() => {
    if (!looping) return;
    let id = 0;
    let begin: number | null = null;
    let index = step;
    const tick = (now: number) => {
      if (begin === null) begin = now;
      const s = STEPS[index];
      const anim = durationFor(s.spec) * 1.4; // a little slower than in the Lab: this is the idle state
      const local = now - begin;
      const t = Math.min(1, Math.max(0, (local - HOLD_BEFORE) / anim));
      setLoopT(t);
      field.current = {
        spec: s.spec,
        e: easeInOutCubic(t),
        alpha: Math.min(1, Math.max(0, (stepLength(s) - local) / FIELD_FADE)),
        name: s.name,
      };
      if (stopRequested.current && t >= 1) {
        // The reader has taken over: stay on this image.
        setLooping(false);
        clock.seek(1);
        return;
      }
      if (local >= stepLength(s)) {
        index = (index + 1) % STEPS.length;
        begin = now;
        setStep(index);
        setLoopT(0);
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [looping]);

  useEffect(() => {
    if (reducedMotion) setLooping(false);
  }, [reducedMotion]);

  /** The first pointer-down or key press stops the loop (the current move still finishes). */
  const takeOver = useCallback(() => {
    stopRequested.current = true;
  }, []);
  useEffect(() => {
    if (!looping) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;
      takeOver();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [looping, takeOver]);

  const go = (dir: 1 | -1) => {
    const next = (step + dir + STEPS.length) % STEPS.length;
    setStep(next);
    if (reducedMotion) clock.seek(1);
    else clock.replay();
  };

  /* ---------- the figure at this moment ---------- */
  const s = STEPS[step];
  const t = printing ? 1 : looping ? loopT : clock.t;
  const frame = frameAt(s.spec, easeInOutCubic(t));
  const img = applyAll(frame.T, pts);
  if (!looping) field.current = { spec: s.spec, e: easeInOutCubic(t), alpha: 1, name: s.name };

  return (
    <div ref={bandRef} className={h.band}>
      <HeroField state={field} band={bandRef} frame={frameRef} text={textRef} view={VIEW} baseUnits={BASE_UNITS} />
    <section className={h.hero} aria-labelledby="hero-title">
      <div ref={textRef} className={h.text}>
        <p className={h.mark} aria-hidden="true">
          <span className={h.pre}>A</span> <span className={h.to}>→</span>{' '}
          <span className={h.img}>
            A<span className={h.prime}>′</span>
          </span>
        </p>
        <h1 id="hero-title">Transformations on the coordinate plane</h1>
        <p className={h.lede}>
          Every shape on this page can be moved, turned, flipped or resized. Drag the blue triangle to start.
        </p>
        <p className={h.fieldNote}>
          The dots behind the page are points of the same plane, and they move with the triangle: a transformation
          moves every point of the plane. Point at a dot to see where it goes.
        </p>
        <p className={h.start}>
          <a href="#/?to=translation">Start with translation ↓</a>
        </p>
      </div>

      <figure className={h.figure}>
        <div ref={frameRef} className={h.frame} onPointerDownCapture={takeOver}>
          <HeroPlane pts={pts} setPts={setPts} img={img} spec={s.spec} backFace={frame.backFace} />
        </div>
        <figcaption className={h.caption} aria-live="off">
          <span className={h.stepNo}>
            Step {step + 1} of {STEPS.length}
          </span>
          <span className={h.stepName}>{s.name}</span>
          <Tex tex={s.rule} className={h.rule} />
        </figcaption>
        {!looping && (
          <div className={h.controls}>
            <Button icon="stepBack" label="Previous step" quiet onClick={() => go(-1)} />
            <Button icon="stepForward" label="Next step" quiet onClick={() => go(1)} />
            <span className={h.hint}>Drag a blue corner: the red image follows.</span>
          </div>
        )}
      </figure>
    </section>
    </div>
  );
}

interface PlaneProps {
  pts: Vec[];
  setPts: (p: Vec[]) => void;
  img: Vec[];
  spec: TransformSpec;
  backFace: boolean;
}

function HeroPlane({ pts, setPts, img, spec, backFace }: PlaneProps) {
  return (
    <Plane
      view={VIEW}
      baseUnits={BASE_UNITS}
      label="A blue triangle ABC and its red image A′B′C′ on the coordinate plane. The image is drawn by a translation, a rotation, a reflection and a dilation in turn."
    >
      <Grid />
      <Axes />
      {spec.op === 'reflect' && <MirrorLine line={xAxis()} />}
      {spec.op === 'translate' && <Arrow from={pts[0]} to={{ x: pts[0].x + spec.a, y: pts[0].y + spec.b }} variant="pencil" />}
      {(spec.op === 'rotate' || spec.op === 'dilate') && <Crosshair at={spec.center} />}
      <Polygon pts={pts} variant="pre" />
      <g opacity={backFace ? 0.75 : 1}>
        <Polygon pts={img} variant="img" dots />
      </g>
      <PairLabels pre={pts} img={img} />
      {pts.map((p, i) => (
        <Handle
          key={i}
          at={p}
          name={`Vertex ${vertexName(i)} of the triangle`}
          onMove={(q) => setPts(pts.map((r, j) => (j === i ? q : r)))}
        />
      ))}
    </Plane>
  );
}
