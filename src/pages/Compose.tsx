/**
 * Composition studio (#/compose): chain up to four transformations.
 *
 * Play animates them in order, A → A′ → A″ → A‴, with a 300 ms hold between
 * steps. Each step's frame is the usual honest path (src/math/interpolate.ts)
 * applied after the steps before it:
 *     figure(τ) = frame_i(e) ∘ T_(i−1) ∘ … ∘ T_1  (preimage)
 * Then the classifier answers "What single transformation is this?" and draws
 * its center, line or vector.
 */
import { useEffect, useMemo, useState } from 'react';
import { applyAll, compose, type Affine } from '../math/affine';
import { classify, type Classification } from '../math/classify';
import { durationFor, easeInOutCubic, frameAt } from '../math/interpolate';
import { fmtPoint, fmtScale, lineName, num, primeLabel, vertexName } from '../math/format';
import { lineFromSpec, type Op, type TransformSpec } from '../math/transforms';
import type { Vec } from '../math/vec';
import { Plane } from '../figure/Plane';
import { Grid } from '../figure/Grid';
import { Axes } from '../figure/Axes';
import { Polygon } from '../figure/Polygon';
import { ChainLabels } from '../figure/ChainLabels';
import { MirrorLine } from '../figure/MirrorLine';
import { Crosshair } from '../figure/Crosshair';
import { Arrow } from '../figure/Arrow';
import { Handle } from '../figure/Handle';
import { CenterTag } from '../figure/CenterTag';
import { useClock } from '../figure/useClock';
import { useFitView } from '../figure/useFitView';
import { replaceQuery } from '../router';
import { useReducedMotion } from '../theme';
import { Button } from '../ui/Button';
import { Icon, type IconName } from '../ui/icons';
import { NumberField } from '../ui/NumberField';
import { Transport } from '../ui/Transport';
import {
  MAX_STEPS,
  PRESETS,
  fromQuery,
  lineChoice,
  lineFromChoice,
  prefixAffines,
  toQuery,
  totalAffine,
  type ComposeState,
  type LineChoice,
} from './compose/composeState';
import s from './compose/compose.module.css';

const HOLD = 300; // ms between steps
const OPS: { op: Op; icon: IconName; label: string }[] = [
  { op: 'translate', icon: 'translate', label: 'Translate' },
  { op: 'rotate', icon: 'rotate', label: 'Rotate' },
  { op: 'reflect', icon: 'reflect', label: 'Reflect' },
  { op: 'dilate', icon: 'dilate', label: 'Dilate' },
];
const LINES: { value: LineChoice; label: string }[] = [
  { value: 'x-axis', label: 'the x-axis' },
  { value: 'y-axis', label: 'the y-axis' },
  { value: 'y=x', label: 'y = x' },
  { value: 'y=-x', label: 'y = −x' },
  { value: 'x=h', label: 'x = h' },
  { value: 'y=h', label: 'y = h' },
  { value: 'mx+c', label: 'y = mx + c' },
];

const fresh = (op: Op): TransformSpec => {
  switch (op) {
    case 'translate':
      return { op, a: 3, b: 0 };
    case 'rotate':
      return { op, angle: 90, center: { x: 0, y: 0 } };
    case 'reflect':
      return { op, line: { kind: 'y-axis' } };
    case 'dilate':
      return { op, k: 2, center: { x: 0, y: 0 } };
  }
};

/** A short name for a step, e.g. "Rotate 90° about (0, 0)". */
const stepName = (st: TransformSpec): string => {
  switch (st.op) {
    case 'translate':
      return `Translate by ${fmtPoint({ x: st.a, y: st.b })}`;
    case 'rotate':
      return `Rotate ${num(st.angle)}° about ${fmtPoint(st.center)}`;
    case 'reflect': {
      const l = lineFromSpec(st.line);
      return `Reflect in ${l ? lineName(l) : 'a line'}`;
    }
    case 'dilate':
      return `Dilate, k = ${fmtScale(st.k)}, about ${fmtPoint(st.center)}`;
  }
};

export default function Compose({ query }: { query: URLSearchParams }) {
  const reducedMotion = useReducedMotion();
  const [state, setState] = useState<ComposeState>(() => fromQuery(query));
  const { pts, steps } = state;

  // durations of the steps, with a hold between them
  const durs = steps.map((st) => durationFor(st));
  const total = durs.reduce((a, b) => a + b, 0) + HOLD * Math.max(0, steps.length - 1);
  const clock = useClock({ duration: total, startAt: 1, steps: steps.length });

  useEffect(() => {
    const id = window.setTimeout(() => replaceQuery('/compose', toQuery(state)), 150);
    return () => window.clearTimeout(id);
  }, [state]);

  const prefixes = useMemo(() => prefixAffines(steps), [steps]);
  const whole = useMemo(() => totalAffine(steps), [steps]);
  const verdict = useMemo(() => classify(whole), [whole]);

  /* ---------- where are we in the sequence at time t? ---------- */
  const tau = clock.t * total;
  let stage = steps.length - 1;
  let e = 1;
  let acc = 0;
  for (let i = 0; i < steps.length; i++) {
    const end = acc + durs[i];
    if (tau <= end) {
      stage = i;
      e = durs[i] > 0 ? Math.max(0, (tau - acc) / durs[i]) : 1;
      break;
    }
    if (tau < end + HOLD) {
      stage = i;
      e = 1;
      break;
    }
    acc = end + HOLD;
  }
  const frame: Affine = compose(prefixes[stage], frameAt(steps[stage], easeInOutCubic(e)).T);
  const done = clock.t >= 1;
  // figures already reached: A′, A″, … up to the step before the current one
  const reached = prefixes.slice(1, stage + 1).map((T) => applyAll(T, pts));
  const moving = applyAll(frame, pts);
  const chain = [pts, ...reached, moving];
  const finalImg = applyAll(whole, pts);
  const view = useFitView([...pts, ...prefixes.slice(1).flatMap((T) => applyAll(T, pts)), { x: 0, y: 0 }], 1.4, 22, reducedMotion, 2);

  const update = (i: number, st: TransformSpec) => {
    setState({ pts, steps: steps.map((x, j) => (j === i ? st : x)) });
    clock.seek(1);
  };
  const load = (next: ComposeState) => {
    setState(next);
    if (reducedMotion) clock.seek(1);
    else clock.replay();
  };

  return (
    <div className={s.page}>
      <div className={s.head}>
        <h1 className={s.title}>Composition studio</h1>
        <p className={s.lede}>
          Chain up to four transformations. The image of each step is the preimage of the next. Then ask which single
          transformation does the same.
        </p>
        <div className={s.presets} role="group" aria-label="Examples">
          <span className={s.presetsLabel}>Try:</span>
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className={s.preset} onClick={() => load(p.state)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <ol className={s.steps} aria-label="The steps, in order">
        {steps.map((st, i) => (
          <li key={i} className={s.step} data-active={!done && stage === i}>
            <div className={s.stepHead}>
              <span className={s.stepNo}>
                {primeLabel('A', i)} → {primeLabel('A', i + 1)}
              </span>
              {steps.length > 1 && (
                <button
                  type="button"
                  className={s.remove}
                  aria-label={`Remove step ${i + 1}`}
                  onClick={() => setState({ pts, steps: steps.filter((_, j) => j !== i) })}
                >
                  <Icon name="close" size={16} />
                </button>
              )}
            </div>
            <StepEditor index={i} spec={st} onChange={(x) => update(i, x)} />
            <p className={s.stepName}>{stepName(st)}</p>
          </li>
        ))}
        {steps.length < MAX_STEPS && (
          <li className={s.addItem}>
            <Button icon="plus" label="Add a step" quiet onClick={() => setState({ pts, steps: [...steps, fresh('reflect')] })} />
          </li>
        )}
      </ol>

      <div className={s.main}>
        <figure className={s.figure}>
          <div className={s.frame}>
            <Plane view={view} baseUnits={22} label="The preimage, every intermediate image and the final image of the composition.">
              <Grid />
              <Axes />
              {done && <Elements c={verdict} pre={pts} img={finalImg} />}
              <Polygon pts={pts} variant="pre" opacity={0.35} />
              {reached.map((r, i) => (
                <Polygon key={i} pts={r} variant="mid" />
              ))}
              <Polygon pts={moving} variant={stage === steps.length - 1 ? 'img' : 'mid'} dots />
              <ChainLabels chain={chain} />
              {pts.map((p, i) => (
                <Handle
                  key={i}
                  at={p}
                  name={`Vertex ${vertexName(i)} of the preimage`}
                  onMove={(q) => {
                    setState({ steps, pts: pts.map((r, j) => (j === i ? q : r)) });
                    clock.seek(1);
                  }}
                />
              ))}
            </Plane>
          </div>
          <Transport clock={clock} name="the composition" stepWord="one step" ticks={stepTicks(durs, total)} />
        </figure>

        <aside className={s.side} aria-label="Result">
          <h2 className={s.sideTitle}>What single transformation is this?</h2>
          <p className={s.verdict} aria-live="polite">
            {verdict.sentence}.
          </p>
          <p className={s.note}>
            The math engine multiplies the steps into one map <span className="coord">P′ = M · P + v</span> and reads its
            kind from M: the sign of its determinant tells whether orientation is kept, and its size tells whether lengths
            are kept.
          </p>
          <table className={s.chain}>
            <caption className="visually-hidden">Every vertex through the steps</caption>
            <tbody>
              {pts.map((p, i) => (
                <tr key={i}>
                  {prefixes.map((T, k) => (
                    <td key={k} className={k === 0 ? s.cPre : k === prefixes.length - 1 ? s.cImg : s.cMid}>
                      {primeLabel(vertexName(i), k)}
                      <span className="coord">{fmtPoint(applyAll(T, [p])[0])}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </aside>
      </div>
    </div>
  );
}

/** Ticks on the scrubber where each step starts. */
const stepTicks = (durs: number[], total: number): number[] => {
  const out = [0];
  let acc = 0;
  durs.forEach((d, i) => {
    acc += d + (i < durs.length - 1 ? HOLD : 0);
    out.push(Math.min(1, acc / total));
  });
  return out;
};

/** Draw the elements of the single transformation: its center, its line, or its vector. */
function Elements({ c, pre, img }: { c: Classification; pre: Vec[]; img: Vec[] }) {
  switch (c.kind) {
    case 'rotation':
    case 'dilation':
    case 'spiral-similarity':
      return (
        <>
          <Crosshair at={c.center} />
          <CenterTag at={c.center} />
        </>
      );
    case 'reflection':
      return <MirrorLine line={c.line} highlight />;
    case 'glide-reflection':
      return (
        <>
          <MirrorLine line={c.line} highlight />
          <Arrow from={pre[0]} to={{ x: pre[0].x + c.vector.x, y: pre[0].y + c.vector.y }} variant="pencil" />
        </>
      );
    case 'translation':
      return <Arrow from={pre[0]} to={img[0]} />;
    default:
      return null;
  }
}

/** The controls of one step: which transformation, and its numbers. */
function StepEditor({ index, spec, onChange }: { index: number; spec: TransformSpec; onChange: (s: TransformSpec) => void }) {
  const fmt = (v: number) => num(v);
  return (
    <div className={s.editor}>
      <div className={s.ops} role="radiogroup" aria-label={`Transformation of step ${index + 1}`}>
        {OPS.map((o) => (
          <button
            key={o.op}
            type="button"
            role="radio"
            aria-checked={spec.op === o.op}
            aria-label={o.label}
            title={o.label}
            className={s.op}
            onClick={() => spec.op !== o.op && onChange(fresh(o.op))}
          >
            <Icon name={o.icon} size={20} />
          </button>
        ))}
      </div>
      <div className={s.fields} data-op={spec.op}>
        {spec.op === 'translate' && (
          <>
            <NumberField symbol="a" name="horizontal part a" value={spec.a} format={fmt} scrubStep={1} min={-20} max={20} onChange={(a) => onChange({ ...spec, a })} />
            <NumberField symbol="b" name="vertical part b" value={spec.b} format={fmt} scrubStep={1} min={-20} max={20} onChange={(b) => onChange({ ...spec, b })} />
          </>
        )}
        {spec.op === 'rotate' && (
          <>
            <NumberField symbol="θ" name="angle in degrees, positive is counterclockwise" value={spec.angle} unit="°" format={fmt} scrubStep={15} min={-360} max={360} onChange={(angle) => onChange({ ...spec, angle })} />
            <CenterFields spec={spec} onChange={onChange} />
          </>
        )}
        {spec.op === 'dilate' && (
          <>
            <NumberField symbol="k" name="scale factor" value={spec.k} format={(v) => fmtScale(v)} scrubStep={0.25} min={-10} max={10} validate={(v) => (v === 0 ? 'k cannot be 0.' : null)} onChange={(k) => onChange({ ...spec, k })} />
            <CenterFields spec={spec} onChange={onChange} />
          </>
        )}
        {spec.op === 'reflect' && (
          <>
            <label className={s.selectWrap}>
              <span className="visually-hidden">Line of reflection</span>
              <select
                className={s.select}
                value={lineChoice(spec.line)}
                onChange={(e) => onChange({ ...spec, line: lineFromChoice(e.target.value as LineChoice, spec.line) })}
              >
                {LINES.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
            {(spec.line.kind === 'x=h' || spec.line.kind === 'y=h') && (
              <NumberField symbol="h" name="h" value={spec.line.h} format={fmt} scrubStep={1} min={-20} max={20} onChange={(h) => onChange({ ...spec, line: { kind: (spec.line as { kind: 'x=h' | 'y=h' }).kind, h } })} />
            )}
            {spec.line.kind === 'mx+c' && (
              <>
                <NumberField symbol="m" name="slope m" value={spec.line.m} format={fmt} scrubStep={0.5} min={-20} max={20} onChange={(m) => onChange({ ...spec, line: { kind: 'mx+c', m, c: (spec.line as { c: number }).c } })} />
                <NumberField symbol="c" name="intercept c" value={spec.line.c} format={fmt} scrubStep={1} min={-20} max={20} onChange={(cc) => onChange({ ...spec, line: { kind: 'mx+c', m: (spec.line as { m: number }).m, c: cc } })} />
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function CenterFields({ spec, onChange }: { spec: Extract<TransformSpec, { center: Vec }>; onChange: (s: TransformSpec) => void }) {
  const fmt = (v: number) => num(v);
  return (
    <>
      <NumberField symbol="x" name="x of the center" value={spec.center.x} format={fmt} scrubStep={1} min={-20} max={20} onChange={(x) => onChange({ ...spec, center: { x, y: spec.center.y } })} />
      <NumberField symbol="y" name="y of the center" value={spec.center.y} format={fmt} scrubStep={1} min={-20} max={20} onChange={(y) => onChange({ ...spec, center: { x: spec.center.x, y } })} />
    </>
  );
}
