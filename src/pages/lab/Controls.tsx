/**
 * The parameter panel of the Lab (requirement R4): the translation vector,
 * the angle and center of rotation, the line of reflection, the scale factor.
 */
import { useCallback } from 'react';
import { SHAPE_ORDER, shapeLabel, type ShapeId } from '../../content/shapes';
import { fmtScale, lineEquation, num, translationSentence } from '../../math/format';
import { dilationType, lineFromSpec, type Op } from '../../math/transforms';
import { Button } from '../../ui/Button';
import { FlipSideView } from '../../figure/FlipSideView';
import { NumberField } from '../../ui/NumberField';
import { Segmented } from '../../ui/Segmented';
import { Slider } from '../../ui/Slider';
import { Tip } from '../../ui/Tip';
import { lineSpecOf, type Action, type LabState, type LineKind } from './labState';
import s from './Lab.module.css';

interface Props {
  state: LabState;
  dispatch: (a: Action) => void;
}

const fmtInt = (v: number) => num(v);
const fmtDegree = (v: number) => `${num(v)}°`;

export function ShapePicker({ state, dispatch }: Props) {
  return (
    <div className={s.group}>
      <h2 className={s.groupHead}>
        <span>Shape</span>
        <Tip end text="These shapes are asymmetric on purpose, so you can see when a transformation reverses the orientation.">
          <span tabIndex={0} className="label-small" style={{ textDecoration: 'underline dotted', textUnderlineOffset: 3 }}>
            Why these shapes?
          </span>
        </Tip>
      </h2>
      <Segmented<ShapeId>
        label="Shape"
        value={state.shape}
        row
        className="shape-grid"
        options={SHAPE_ORDER.map((id) => ({ value: id, label: id === 'F' ? 'F' : shapeLabel(id) }))}
        onChange={(shape) => dispatch({ type: 'shape', shape })}
      />
      {state.drawing && (
        <div className={s.params}>
          <p className={s.hint}>
            Click grid points on the plane to place the vertices. Double-click or press Enter to close the polygon, Escape
            to cancel. {state.draft.length} {state.draft.length === 1 ? 'point' : 'points'} so far.
          </p>
          <div className={s.actions}>
            <Button label="Close polygon" icon="check" disabled={state.draft.length < 3} onClick={() => dispatch({ type: 'draftFinish' })} />
            <Button label="Cancel" icon="close" quiet onClick={() => dispatch({ type: 'draftCancel' })} />
          </div>
        </div>
      )}
    </div>
  );
}

export function OpPicker({ state, dispatch }: Props) {
  return (
    <div className={s.group}>
      <h2 className={s.groupHead}>Transformation</h2>
      <Segmented<Op>
        label="Transformation"
        value={state.op}
        options={[
          { value: 'translate', label: 'Translate', icon: 'translate', hint: 'Translation (key 1)' },
          { value: 'rotate', label: 'Rotate', icon: 'rotate', hint: 'Rotation (key 2)' },
          { value: 'reflect', label: 'Reflect', icon: 'reflect', hint: 'Reflection (key 3)' },
          { value: 'dilate', label: 'Dilate', icon: 'dilate', hint: 'Dilation, a homothetic transformation: enlarge or reduce (key 4)' },
        ]}
        onChange={(op) => dispatch({ type: 'set', patch: { op } })}
      />
    </div>
  );
}

export function Params({ state, dispatch, flipProgress }: Props & { flipProgress?: number }) {
  const set = useCallback((patch: Partial<LabState>) => dispatch({ type: 'set', patch }), [dispatch]);
  switch (state.op) {
    case 'translate':
      return <TranslateParams state={state} set={set} />;
    case 'rotate':
      return <RotateParams state={state} set={set} />;
    case 'reflect':
      return <ReflectParams state={state} set={set} flipProgress={flipProgress} />;
    case 'dilate':
      return <DilateParams state={state} set={set} />;
  }
}

type SetFn = (patch: Partial<LabState>) => void;

function CenterFields({ state, set, what }: { state: LabState; set: SetFn; what: string }) {
  const atO = state.center.x === 0 && state.center.y === 0;
  return (
    <div className={s.params}>
      <h3 className={s.groupHead}>
        <span>Center of {what}</span>
        <span className="m">{atO ? 'O' : 'C'}</span>
      </h3>
      <div className={s.two}>
        <NumberField symbol="x" name={`x-coordinate of the center of ${what}`} value={state.center.x} format={fmtInt} scrubStep={1} min={-50} max={50} onChange={(x) => set({ center: { ...state.center, x } })} />
        <NumberField symbol="y" name={`y-coordinate of the center of ${what}`} value={state.center.y} format={fmtInt} scrubStep={1} min={-50} max={50} onChange={(y) => set({ center: { ...state.center, y } })} />
      </div>
      <div className={s.row}>
        <Button label="Use O" icon="center" disabled={atO} onClick={() => set({ center: { x: 0, y: 0 } })} />
        <p className={s.hint}>Or drag the center on the plane.</p>
      </div>
    </div>
  );
}

function TranslateParams({ state, set }: { state: LabState; set: SetFn }) {
  return (
    <div className={s.params}>
      <h2 className={s.groupHead}>Translation vector</h2>
      <NumberField symbol="a" name="Horizontal part a of the translation vector" value={state.a} format={fmtInt} scrubStep={1} min={-50} max={50} onChange={(a) => set({ a })} />
      <Slider label="Horizontal part a" min={-10} max={10} step={1} bigStep={5} value={Math.max(-10, Math.min(10, state.a))} format={fmtInt} onChange={(a) => set({ a })} ticks={[{ value: -10, label: '−10' }, { value: 0, label: '0' }, { value: 10, label: '10' }]} />
      <NumberField symbol="b" name="Vertical part b of the translation vector" value={state.b} format={fmtInt} scrubStep={1} min={-50} max={50} onChange={(b) => set({ b })} />
      <Slider label="Vertical part b" min={-10} max={10} step={1} bigStep={5} value={Math.max(-10, Math.min(10, state.b))} format={fmtInt} onChange={(b) => set({ b })} ticks={[{ value: -10, label: '−10' }, { value: 0, label: '0' }, { value: 10, label: '10' }]} />
      <p className={s.sentence}>
        Every point moves <strong>{translationSentence(state.a, state.b)}</strong>.
      </p>
      <p className={s.hint}>Drag the arrowhead on the plane to change the vector.</p>
    </div>
  );
}

function RotateParams({ state, set }: { state: LabState; set: SetFn }) {
  const dir = state.angle < 0 ? 'cw' : 'ccw';
  return (
    <div className={s.params}>
      <h2 className={s.groupHead}>Angle of rotation</h2>
      <NumberField symbol="θ" name="Angle of rotation in degrees" value={state.angle} format={fmtInt} scrubStep={1} min={-720} max={720} unit="°" onChange={(angle) => set({ angle })} />
      <Slider
        label="Angle of rotation"
        min={-360}
        max={360}
        step={1}
        bigStep={15}
        value={Math.max(-360, Math.min(360, state.angle))}
        format={fmtDegree}
        onChange={(angle) => set({ angle })}
        ticks={[-270, -180, -90, 0, 90, 180, 270].map((v) => ({ value: v, label: v === 0 ? '0' : Math.abs(v) === 180 ? `${num(v)}°` : undefined }))}
      />
      <div className={s.row}>
        {[90, 180, 270, -90].map((a) => (
          <Button key={a} label={`${num(a)}°`} aria-pressed={state.angle === a} onClick={() => set({ angle: a })} />
        ))}
      </div>
      <Segmented
        label="Direction"
        row
        value={dir}
        options={[
          { value: 'ccw', label: 'Counterclockwise' },
          { value: 'cw', label: 'Clockwise' },
        ]}
        onChange={(d) => {
          const mag = Math.abs(state.angle) || 90;
          set({ angle: d === 'cw' ? -mag : mag });
        }}
      />
      <p className={s.hint}>Counterclockwise is the positive direction. A negative angle turns clockwise.</p>
      <CenterFields state={state} set={set} what="rotation" />
    </div>
  );
}

const LINE_OPTIONS: { value: LineKind; label: string }[] = [
  { value: 'x-axis', label: 'x-axis' },
  { value: 'y-axis', label: 'y-axis' },
  { value: 'y=x', label: 'y = x' },
  { value: 'y=-x', label: 'y = −x' },
  { value: 'x=h', label: 'x = h' },
  { value: 'y=h', label: 'y = h' },
  { value: 'mx+c', label: 'y = mx + c' },
  { value: 'two-points', label: 'Two points' },
];

function ReflectParams({ state, set, flipProgress }: { state: LabState; set: SetFn; flipProgress?: number }) {
  const line = lineFromSpec(lineSpecOf(state));
  return (
    <div className={s.params}>
      <h2 className={s.groupHead}>Line of reflection</h2>
      <Segmented<LineKind> label="Line of reflection" row className="line-grid" value={state.line} options={LINE_OPTIONS} onChange={(line) => set({ line })} />
      {(state.line === 'x=h' || state.line === 'y=h') && (
        <NumberField symbol="h" name="The number h in the equation of the line" value={state.h} format={fmtInt} scrubStep={1} min={-50} max={50} onChange={(h) => set({ h })} />
      )}
      {state.line === 'mx+c' && (
        <div className={s.two}>
          <NumberField symbol="m" name="Slope m" value={state.m} format={(v) => fmtScale(v)} scrubStep={0.25} min={-20} max={20} onChange={(m) => set({ m })} />
          <NumberField symbol="c" name="y-intercept c" value={state.c} format={fmtInt} scrubStep={1} min={-50} max={50} onChange={(c) => set({ c })} />
        </div>
      )}
      {state.line === 'two-points' && (
        <>
          <div className={s.two}>
            <NumberField symbol="x₁" name="x-coordinate of the first point" value={state.p1.x} format={fmtInt} scrubStep={1} onChange={(x) => set({ p1: { ...state.p1, x } })} />
            <NumberField symbol="y₁" name="y-coordinate of the first point" value={state.p1.y} format={fmtInt} scrubStep={1} onChange={(y) => set({ p1: { ...state.p1, y } })} />
            <NumberField symbol="x₂" name="x-coordinate of the second point" value={state.p2.x} format={fmtInt} scrubStep={1} onChange={(x) => set({ p2: { ...state.p2, x } })} />
            <NumberField symbol="y₂" name="y-coordinate of the second point" value={state.p2.y} format={fmtInt} scrubStep={1} onChange={(y) => set({ p2: { ...state.p2, y } })} />
          </div>
          <p className={s.hint}>Or drag the two black points on the plane.</p>
        </>
      )}
      <p className={s.sentence}>
        {line ? (
          <>
            Line of reflection: <strong className="coord">{lineEquation(line)}</strong>
          </>
        ) : (
          'The two points must be different.'
        )}
      </p>
      {state.line !== 'two-points' && <p className={s.hint}>Drag the line on the plane to move it.</p>}
      <h3 className={s.groupHead}>Animation</h3>
      <Segmented
        label="Reflection animation"
        row
        value={state.reflectMode}
        options={[
          { value: 'fold', label: 'Fold' },
          { value: 'flip', label: 'Flip 3D' },
        ]}
        onChange={(reflectMode) => set({ reflectMode })}
      />
      <p className={s.hint}>
        {state.reflectMode === 'fold'
          ? 'Each point slides straight across the mirror. Halfway, the figure lies flat on the line: no sliding or turning inside the plane can reverse orientation.'
          : 'The plane turns over like a card about the mirror line. The hatched red is the back of the card.'}
      </p>
      {state.reflectMode === 'flip' && flipProgress !== undefined && <FlipSideView e={flipProgress} />}
    </div>
  );
}

const K_PRESETS = [2, 0.5, 1 / 3, -1 / 3, -2];

function DilateParams({ state, set }: { state: LabState; set: SetFn }) {
  const type = dilationType(state.k);
  const typeText =
    type === 'enlargement' ? 'Enlargement (|k| > 1)' : type === 'reduction' ? 'Reduction (0 < |k| < 1)' : 'Congruence transformation (|k| = 1)';
  return (
    <div className={s.params}>
      <h2 className={s.groupHead}>Scale factor</h2>
      <NumberField
        symbol="k"
        name="Scale factor k (fractions like 1/3 are allowed)"
        value={state.k}
        format={fmtScale}
        scrubStep={0.05}
        min={-10}
        max={10}
        validate={(v) => (Math.abs(v) < 1e-9 ? 'The scale factor cannot be 0: every point would go to the center.' : null)}
        onChange={(k) => set({ k })}
      />
      <Slider
        label="Scale factor k"
        min={-3}
        max={3}
        step={0.05}
        bigStep={0.25}
        value={Math.max(-3, Math.min(3, state.k))}
        format={fmtScale}
        onChange={(k) => {
          if (Math.abs(k) > 1e-9) set({ k });
        }}
        ticks={[
          { value: -3, label: '−3' },
          { value: -1, label: '−1' },
          { value: 0, label: '0' },
          { value: 1, label: '1' },
          { value: 3, label: '3' },
        ]}
      />
      <div className={s.row}>
        {K_PRESETS.map((k) => (
          <Button key={k} label={fmtScale(k)} aria-pressed={Math.abs(state.k - k) < 1e-9} onClick={() => set({ k })} />
        ))}
      </div>
      <p className={s.badge}>{typeText}</p>
      {state.k < 0 && (
        <p className={s.hint}>
          A negative k sends each point through the center to the other side. That is a half-turn about the center plus a
          dilation by |k|, not a mirror image: the orientation is kept.
        </p>
      )}
      <Segmented
        label="Dilation animation"
        row
        value={state.dilateMode}
        options={[
          { value: 'direct', label: 'Along the rays' },
          { value: 'composition', label: 'As |k| then 180°' },
        ]}
        onChange={(dilateMode) => set({ dilateMode })}
      />
      <CenterFields state={state} set={set} what="dilation" />
    </div>
  );
}
