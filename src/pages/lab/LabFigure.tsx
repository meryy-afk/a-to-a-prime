/**
 * LabFigure: everything drawn on the Lab's coordinate plane.
 * The red figure is always   T(preimage)   where T is the map on screen right now
 * (it comes from useTimeline, which takes it from src/math/interpolate.ts).
 */
import { applyAll, type Affine } from '../../math/affine';
import { easeInOutCubic, frameAt } from '../../math/interpolate';
import { pointBody, primeLabel, vertexName, fmtDeg } from '../../math/format';
import { footOnLine, lineDirection, lineFromSpec, signedDistance, specToAffine, type TransformSpec } from '../../math/transforms';
import { radToDeg, sub, type Vec } from '../../math/vec';
import { Plane, usePlane, type PlaneView } from '../../figure/Plane';
import { Grid } from '../../figure/Grid';
import { Axes } from '../../figure/Axes';
import { Polygon } from '../../figure/Polygon';
import { VertexLabels, placeLabels, PointLabel } from '../../figure/Label';
import { Handle } from '../../figure/Handle';
import { Arrow } from '../../figure/Arrow';
import { Arc } from '../../figure/Arc';
import { RightAngle } from '../../figure/RightAngle';
import { TickMarks } from '../../figure/TickMarks';
import { MirrorLine } from '../../figure/MirrorLine';
import { Ray } from '../../figure/Ray';
import { MappingLines } from '../../figure/MappingLines';
import { Ghosts } from '../../figure/Ghosts';
import { Crosshair } from '../../figure/Crosshair';
import type { Action, LabState } from './labState';
import f from '../../figure/figure.module.css';
import type { Readout } from '../../figure/useTimeline';

interface Props {
  state: LabState;
  dispatch: (a: Action) => void;
  spec: TransformSpec;
  /** Preimage vertices as drawn (they settle onto grid points in 80 ms). */
  pts: Vec[];
  T: Affine;
  backFace: boolean;
  readout: Readout;
  t: number;
  retargeting: boolean;
  markInstant: () => void;
  hovered: number | null;
  setHovered: (i: number | null) => void;
  view: PlaneView;
  setView: (v: PlaneView) => void;
  labelScale: number;
  description: string;
}

const isO = (c: Vec) => c.x === 0 && c.y === 0;

export function LabFigure(props: Props) {
  const { state, dispatch, view, setView, labelScale, description } = props;
  return (
    <Plane
      view={view}
      onViewChange={setView}
      label={description}
      labelScale={labelScale}
      onBackgroundPointerDown={(w) => {
        if (!state.drawing) return false;
        dispatch({ type: 'draftAdd', p: { x: Math.round(w.x), y: Math.round(w.y) } });
        return true;
      }}
      onBackgroundDoubleClick={() => state.drawing && dispatch({ type: 'draftFinish' })}
    >
      <FigureContents {...props} />
    </Plane>
  );
}

function FigureContents({ state, dispatch, spec, pts, T, backFace, readout, t, retargeting, markInstant, hovered, setHovered }: Props) {
  const { toScreen, labelScale } = usePlane();
  const show = state.show;
  const img = applyAll(T, pts); // the red figure, where it is now
  const finalImg = applyAll(specToAffine(spec), pts);
  const line = spec.op === 'reflect' ? lineFromSpec(spec.line) : null;
  const n = pts.length;
  const letters = pts.map((_, i) => vertexName(i));
  const preNames = letters.map((l) => primeLabel(l, state.gen));
  const imgNames = letters.map((l) => primeLabel(l, state.gen + 1));
  // Dense shapes get one label only (at A), so that labels do not pile up.
  const labelAll = n <= 10;

  /* ---------- labels: preimage first, image labels keep out of their way ---------- */
  const preScreen = pts.map(toScreen);
  const prePos = placeLabels(preScreen, 15 * labelScale);
  const imgPos = placeLabels(img.map(toScreen), 15 * labelScale, prePos);
  const pick = <X,>(arr: X[]) => (labelAll ? arr : arr.slice(0, 1));

  /* ---------- ghost trail: 6 snapshots spread evenly along the path (e = 1/7, 2/7, …, 6/7),
     each shown once the moving figure has passed it ---------- */
  const ghosts: Vec[][] = [];
  if (show.trail && !retargeting) {
    const eNow = easeInOutCubic(t);
    for (let i = 1; i <= 6; i++) {
      const ei = i / 7;
      if (ei < eNow - 1e-6) {
        ghosts.push(applyAll(frameAt(spec, ei, { reflectMode: state.reflectMode, dilateMode: state.dilateMode }).T, pts));
      }
    }
  }

  /* ---------- the draggable parameter objects ---------- */
  const setInstant = (patch: Partial<LabState>) => {
    markInstant();
    dispatch({ type: 'set', patch });
  };

  const dragLine = (p: Vec) => {
    // Dragging a line moves it parallel to itself (it turns into "x = h", "y = h" or "y = mx + c").
    const kind = state.line;
    const round = (x: number) => Math.round(x);
    if (kind === 'x-axis' || kind === 'y=h') {
      const h = round(p.y);
      if (kind !== 'y=h' || h !== state.h) setInstant({ line: 'y=h', h });
    } else if (kind === 'y-axis' || kind === 'x=h') {
      const h = round(p.x);
      if (kind !== 'x=h' || h !== state.h) setInstant({ line: 'x=h', h });
    } else if (kind === 'y=x' || kind === 'y=-x' || kind === 'mx+c') {
      const m = kind === 'y=x' ? 1 : kind === 'y=-x' ? -1 : state.m;
      const c = round(p.y - m * p.x);
      if (kind !== 'mx+c' || c !== state.c || m !== state.m) setInstant({ line: 'mx+c', m, c });
    }
  };
  const nudgeLine = (dx: number, dy: number) => {
    const kind = state.line;
    if (kind === 'two-points') {
      dispatch({ type: 'set', patch: { p1: { x: state.p1.x + dx, y: state.p1.y + dy }, p2: { x: state.p2.x + dx, y: state.p2.y + dy } } });
      return;
    }
    if (kind === 'x-axis' || kind === 'y=h') dispatch({ type: 'set', patch: { line: 'y=h', h: (kind === 'y=h' ? state.h : 0) + dy } });
    else if (kind === 'y-axis' || kind === 'x=h') dispatch({ type: 'set', patch: { line: 'x=h', h: (kind === 'x=h' ? state.h : 0) + dx } });
    else {
      const m = kind === 'y=x' ? 1 : kind === 'y=-x' ? -1 : state.m;
      const c = (kind === 'mx+c' ? state.c : 0) + dy - m * dx;
      dispatch({ type: 'set', patch: { line: 'mx+c', m, c } });
    }
  };

  const showCenter = spec.op === 'rotate' || spec.op === 'dilate';
  const center = state.center;

  return (
    <>
      {show.grid && <Grid />}
      <Axes />

      {/* construction lines (pencil) */}
      {show.construction && spec.op === 'translate' &&
        pts.map((p, i) => <Arrow key={i} from={p} to={finalImg[i]} variant="pencil" />)}

      {show.construction && spec.op === 'rotate' && readout.op === 'rotate' && (
        <g>
          {pts.map((p, i) => {
            const d = sub(p, center);
            const r = Math.hypot(d.x, d.y);
            if (r < 1e-9) return null;
            const sweep = Math.max(-360, Math.min(360, readout.angle));
            return (
              <g key={i}>
                <path
                  className={f.pencil}
                  d={`M${toScreen(center).x} ${toScreen(center).y}L${toScreen(p).x} ${toScreen(p).y}M${toScreen(center).x} ${toScreen(center).y}L${toScreen(img[i]).x} ${toScreen(img[i]).y}`}
                />
                <Arc center={center} r={r} a0={radToDeg(Math.atan2(d.y, d.x))} sweep={sweep} label={i === 0 ? fmtDeg(sweep) : undefined} />
              </g>
            );
          })}
        </g>
      )}

      {show.construction && spec.op === 'reflect' && line &&
        pts.map((p, i) => {
          const dist = signedDistance(line, p);
          if (Math.abs(dist) < 1e-9) return null;
          const foot = footOnLine(line, p);
          const q = finalImg[i];
          const toP = { x: p.x - foot.x, y: p.y - foot.y };
          return (
            <g key={i}>
              <path className={f.pencil} d={`M${toScreen(p).x} ${toScreen(p).y}L${toScreen(q).x} ${toScreen(q).y}`} />
              <RightAngle at={foot} u={lineDirection(line)} v={toP} />
              <TickMarks a={p} b={foot} count={(i % 3) + 1} />
              <TickMarks a={foot} b={q} count={(i % 3) + 1} />
            </g>
          );
        })}

      {show.construction && spec.op === 'dilate' && pts.map((p, i) => <Ray key={i} from={center} through={p} both={state.k < 0} />)}

      {show.mapping && <MappingLines from={pts} to={img} />}

      {/* the parameter objects (always shown) */}
      {spec.op === 'reflect' && line && (
        <MirrorLine
          line={line}
          highlight={hovered === -2}
          onDragTo={state.line === 'two-points' ? undefined : dragLine}
          onNudge={nudgeLine}
        />
      )}

      {ghosts.length > 0 && <Ghosts snapshots={ghosts} />}

      {/* preimage (blue pen) */}
      <Polygon pts={pts} variant="pre" />

      {/* image (red pen); the back of the card is lighter and hatched during a 3D flip */}
      <g opacity={backFace ? 0.75 : 1}>
        <Polygon pts={img} variant="img" dots hatch={backFace ? 'back' : show.hatch ? 'img' : undefined} />
      </g>

      {show.labels && (
        <>
          <VertexLabels
            pts={pick(pts)}
            names={pick(preNames)}
            variant="pre"
            positions={pick(prePos)}
            coords={show.coords ? pick(pts.map(pointBody)) : undefined}
            highlight={hovered}
          />
          <VertexLabels
            pts={pick(img)}
            names={pick(imgNames)}
            variant="img"
            positions={pick(imgPos)}
            coords={show.coords ? pick(img.map(pointBody)) : undefined}
            highlight={hovered}
          />
        </>
      )}

      {spec.op === 'translate' && n > 0 && (
        <TranslationVector from={pts[0]} a={state.a} b={state.b} onMove={(v) => setInstant({ a: v.x, b: v.y })} />
      )}

      {spec.op === 'reflect' && state.line === 'two-points' && (
        <>
          <Handle at={state.p1} name="First point of the line" color="ink" onMove={(p) => setInstant({ p1: p })} />
          <Handle at={state.p2} name="Second point of the line" color="ink" onMove={(p) => setInstant({ p2: p })} />
        </>
      )}

      {showCenter && (
        <>
          <Handle
            at={center}
            name={spec.op === 'rotate' ? 'Center of rotation' : 'Center of dilation'}
            color="ink"
            onMove={(p) => setInstant({ center: p })}
            onHover={(on) => setHovered(on ? -1 : null)}
          >
            <Crosshair at={center} highlight={hovered === -1} />
          </Handle>
          {!isO(center) && (
            <PointLabel
              at={center}
              text="C"
              dx={-12}
              dy={14}
              anchor="end"
              avoid={[...preScreen, ...img.map(toScreen), ...(show.labels ? [...pick(prePos), ...pick(imgPos)] : [])]}
            />
          )}
        </>
      )}

      {/* draggable vertices of the preimage */}
      {!state.drawing &&
        pts.map((p, i) => (
          <Handle
            key={i}
            at={state.pts[i] ?? p}
            name={`Vertex ${preNames[i]}`}
            onMove={(q) => dispatch({ type: 'movePoint', index: i, p: q })}
            onHover={(on) => setHovered(on ? i : null)}
          >
            <circle cx={toScreen(p).x} cy={toScreen(p).y} r={5} fill="var(--paper)" stroke="var(--pre)" strokeWidth={2} />
          </Handle>
        ))}

      {state.drawing && <Draft pts={state.draft} />}

    </>
  );
}

/** The translation vector: tail at A, head at A + (a, b). Drag the head. */
function TranslationVector({ from, a, b, onMove }: { from: Vec; a: number; b: number; onMove: (v: Vec) => void }) {
  const head = { x: from.x + a, y: from.y + b };
  return (
    <g>
      <Arrow from={from} to={head} />
      <Handle at={head} name="Head of the translation vector" color="ink" onMove={(p) => onMove({ x: p.x - from.x, y: p.y - from.y })}>
        <g />
      </Handle>
    </g>
  );
}

/** The custom polygon while it is being drawn. */
function Draft({ pts }: { pts: Vec[] }) {
  const { toScreen } = usePlane();
  if (pts.length === 0) return null;
  return (
    <g>
      <Polygon pts={pts} variant="pre" open />
      {pts.map((p, i) => {
        const s = toScreen(p);
        return <circle key={i} cx={s.x} cy={s.y} r={i === 0 ? 6 : 4} fill={i === 0 ? 'var(--paper)' : 'var(--pre)'} stroke="var(--pre)" strokeWidth={2} />;
      })}
    </g>
  );
}

