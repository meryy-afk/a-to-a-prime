/**
 * StepEditor: the controls of one transformation (which kind, and its numbers).
 * Used by the Composition studio and by the Challenge.
 */
import { fmtScale, num } from '../../math/format';
import type { Op, TransformSpec } from '../../math/transforms';
import type { Vec } from '../../math/vec';
import { Icon, type IconName } from '../../ui/icons';
import { NumberField } from '../../ui/NumberField';
import { lineChoice, lineFromChoice, type LineChoice } from './composeState';
import s from './compose.module.css';

export const OPS: { op: Op; icon: IconName; label: string }[] = [
  { op: 'translate', icon: 'translate', label: 'Translate' },
  { op: 'rotate', icon: 'rotate', label: 'Rotate' },
  { op: 'reflect', icon: 'reflect', label: 'Reflect' },
  { op: 'dilate', icon: 'dilate', label: 'Dilate' },
];
export const LINES: { value: LineChoice; label: string }[] = [
  { value: 'x-axis', label: 'the x-axis' },
  { value: 'y-axis', label: 'the y-axis' },
  { value: 'y=x', label: 'y = x' },
  { value: 'y=-x', label: 'y = −x' },
  { value: 'x=h', label: 'x = h' },
  { value: 'y=h', label: 'y = h' },
  { value: 'mx+c', label: 'y = mx + c' },
];

export const fresh = (op: Op): TransformSpec => {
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

/** The controls of one step: which transformation, and its numbers. */
export function StepEditor({
  index,
  spec,
  onChange,
  labelled,
}: {
  index: number;
  spec: TransformSpec;
  onChange: (s: TransformSpec) => void;
  /** Show the name under each icon (where there is room, as in the Challenge). */
  labelled?: boolean;
}) {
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
            aria-label={labelled ? undefined : o.label}
            title={labelled ? undefined : o.label}
            className={s.op}
            data-labelled={labelled ? '' : undefined}
            onClick={() => spec.op !== o.op && onChange(fresh(o.op))}
          >
            <Icon name={o.icon} size={20} />
            {labelled && <span className={s.opName}>{o.label}</span>}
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
