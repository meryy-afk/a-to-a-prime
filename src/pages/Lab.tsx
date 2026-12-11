/**
 * Lab: the full-screen tool (requirements R3, R4 and R5).
 *   R3: choose the transformation (Translate, Rotate, Reflect, Dilate).
 *   R4: choose its numbers (vector, angle and center, line, scale factor).
 *   R5: every move is animated, can be paused, stepped and scrubbed.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { applyAll } from '../math/affine';
import { fmt, fmtPoint, fmtScale, primeLabel, vertexName, MINUS, num } from '../math/format';
import { specToAffine } from '../math/transforms';
import type { Vec } from '../math/vec';
import { useTimeline, type Readout } from '../figure/useTimeline';
import type { PlaneView } from '../figure/Plane';
import { replaceQuery } from '../router';
import { useReducedMotion } from '../theme';
import { Button } from '../ui/Button';
import { Panel } from '../ui/Panel';
import { Segmented } from '../ui/Segmented';
import { Slider } from '../ui/Slider';
import { Toggle } from '../ui/Toggle';
import { Icon } from '../ui/icons';
import { LabFigure } from './lab/LabFigure';
import { OpPicker, Params, ShapePicker } from './lab/Controls';
import { CoordTable, InvariantsPanel, MatrixPanel, RulePanel } from './lab/Panels';
import { fromQuery, reducer, specOf, specKey, toQuery, type LabState } from './lab/labState';
import s from './lab/Lab.module.css';

/**
 * useSettled: when a vertex snaps to a grid point, slide it there in 80 ms
 * instead of jumping. Only the drawing uses this; the numbers are exact.
 */
function useSettled(pts: Vec[], ms = 80): Vec[] {
  const [shown, setShown] = useState(pts);
  const from = useRef(pts);
  const shownRef = useRef(pts);
  shownRef.current = shown;
  useEffect(() => {
    if (pts.length !== shownRef.current.length) {
      setShown(pts);
      return;
    }
    from.current = shownRef.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const u = Math.min(1, (now - start) / ms);
      const e = 1 - (1 - u) * (1 - u);
      setShown(pts.map((p, i) => ({ x: from.current[i].x + e * (p.x - from.current[i].x), y: from.current[i].y + e * (p.y - from.current[i].y) })));
      if (u < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pts, ms]);
  return shown;
}

const readoutText = (r: Readout, reflectMode: 'fold' | 'flip'): { name: string; value: string } => {
  switch (r.op) {
    case 'translate':
      return { name: 'Vector so far', value: fmtPoint(r.v) };
    case 'rotate':
      return { name: 'Angle so far', value: `${fmt(r.angle)}°` };
    case 'dilate':
      return { name: 'Scale factor so far', value: `k = ${fmtScale(Math.round(r.k * 1000) / 1000)}` };
    case 'reflect':
      // Fold: how far each point has slid towards its image. Flip: how far the "card" has turned (180° at the end).
      return reflectMode === 'flip'
        ? { name: 'Card turned', value: `${Math.round(r.progress * 180)}°` }
        : { name: 'Way across the mirror', value: `${Math.round(r.progress * 100)}%` };
  }
};

const isTypingTarget = (el: EventTarget | null) => {
  const e = el as HTMLElement | null;
  if (!e) return false;
  return e.tagName === 'INPUT' || e.tagName === 'TEXTAREA' || e.tagName === 'SELECT' || e.isContentEditable;
};

export default function Lab({ query }: { query: URLSearchParams }) {
  const [state, dispatch] = useReducer(reducer, query, fromQuery);
  const reducedMotion = useReducedMotion();
  const [view, setView] = useState<PlaneView>({ cx: 0, cy: 0, zoom: 1 });
  const [hovered, setHovered] = useState<number | null>(null);
  const [present, setPresent] = useState(false);
  const [help, setHelp] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const [announce, setAnnounce] = useState('');
  const planeRef = useRef<HTMLDivElement>(null);

  // The spec object only changes when the transformation really changes.
  const key = specKey(state);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const spec = useMemo(() => specOf(state), [key]);

  const stateRef = useRef<LabState>(state);
  stateRef.current = state;
  const specRef = useRef(spec);
  specRef.current = spec;

  const onArrive = useCallback(() => {
    const st = stateRef.current;
    const img = applyAll(specToAffine(specRef.current), st.pts);
    const parts = img.slice(0, 6).map((p, i) => `${primeLabel(vertexName(i), st.gen + 1)} is at ${fmtPoint(p)}`);
    setAnnounce(parts.join(', ') + (img.length > 6 ? `, and ${img.length - 6} more vertices` : '') + '.');
  }, []);

  const tl = useTimeline(spec, {
    reducedMotion,
    reflectMode: state.reflectMode,
    dilateMode: state.dilateMode,
    onArrive,
  });

  // Play once when the Lab opens (unless the reader prefers reduced motion).
  useEffect(() => {
    if (reducedMotion) return;
    const id = window.setTimeout(() => tl.play(), 450);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mirror the state into the URL so the link can be copied.
  useEffect(() => {
    const id = window.setTimeout(() => replaceQuery('/lab', toQuery(state)), 150);
    return () => window.clearTimeout(id);
  }, [state]);

  const shownPts = useSettled(state.pts);
  const now = applyAll(tl.T, state.pts);
  const final = applyAll(specToAffine(spec), state.pts);

  /* ---------- actions ---------- */
  const chain = useCallback(() => {
    const st = stateRef.current;
    const img = applyAll(specToAffine(specRef.current), st.pts).map((p) => ({
      x: Math.abs(p.x - Math.round(p.x)) < 1e-9 ? Math.round(p.x) : p.x,
      y: Math.abs(p.y - Math.round(p.y)) < 1e-9 ? Math.round(p.y) : p.y,
    }));
    tl.markInstant();
    dispatch({ type: 'chain', pts: img });
    tl.seek(0);
  }, [tl]);

  /*
   * Frame the preimage, the image and the centre in the plane, with 2.5 units of margin.
   * When the Lab first opens we also keep the origin in view (so the axes and O are visible)
   * and never show less than 12 units across, so the grid does not look blown up.
   */
  const fit = useCallback(
    (opts: { withOrigin?: boolean; minSpan?: number } = {}) => {
      const el = planeRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      const all = [...state.pts, ...final];
      if (spec.op === 'rotate' || spec.op === 'dilate') all.push(state.center);
      if (opts.withOrigin) all.push({ x: 0, y: 0 });
      const xs = all.map((p) => p.x);
      const ys = all.map((p) => p.y);
      const xmin = Math.min(...xs);
      const xmax = Math.max(...xs);
      const ymin = Math.min(...ys);
      const ymax = Math.max(...ys);
      const pad = 2.5;
      const minSpan = opts.minSpan ?? 0;
      const w = Math.max(minSpan, xmax - xmin + 2 * pad);
      const h = Math.max(minSpan, ymax - ymin + 2 * pad);
      const scale = Math.min(r.width / w, r.height / h);
      const zoom = Math.min(6, Math.max(0.25, scale / (Math.min(r.width, r.height) / 22)));
      setView({ cx: (xmin + xmax) / 2, cy: (ymin + ymax) / 2, zoom });
    },
    [state.pts, state.center, final, spec.op],
  );

  // When the Lab opens, frame the figure once.
  useLayoutEffect(() => {
    fit({ withOrigin: true, minSpan: 12 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copyLink = useCallback(async () => {
    replaceQuery('/lab', toQuery(stateRef.current));
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt('Copy this link:', window.location.href);
    }
  }, []);

  const togglePresent = useCallback(() => {
    setPresent((p) => {
      const next = !p;
      if (next) document.documentElement.requestFullscreen?.().catch(() => undefined);
      else if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
      return next;
    });
  }, []);

  useEffect(() => {
    if (present) document.documentElement.dataset.present = 'true';
    else delete document.documentElement.dataset.present;
    return () => {
      delete document.documentElement.dataset.present;
    };
  }, [present]);

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement) setPresent(false);
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  /* ---------- keyboard shortcuts ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;
      const owned = (e.target as HTMLElement | null)?.closest?.('[data-keys-own]');
      const k = e.key;
      if (k === 'Escape') {
        if (help) setHelp(false);
        else if (stateRef.current.drawing) dispatch({ type: 'draftCancel' });
        else if (present) togglePresent();
        return;
      }
      if (help) return;
      if (k === 'Enter' && stateRef.current.drawing) {
        e.preventDefault();
        dispatch({ type: 'draftFinish' });
        return;
      }
      if (k === ' ' || k === 'Spacebar') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || owned) return;
        e.preventDefault();
        tl.toggle();
      } else if (k === 'ArrowRight' || k === 'ArrowLeft') {
        if (owned) return;
        e.preventDefault();
        tl.step(k === 'ArrowRight' ? 1 : -1);
      } else if (k === 'r' || k === 'R') tl.replay();
      else if (k === '1') dispatch({ type: 'set', patch: { op: 'translate' } });
      else if (k === '2') dispatch({ type: 'set', patch: { op: 'rotate' } });
      else if (k === '3') dispatch({ type: 'set', patch: { op: 'reflect' } });
      else if (k === '4') dispatch({ type: 'set', patch: { op: 'dilate' } });
      else if (k === 'g' || k === 'G') dispatch({ type: 'show', key: 'grid' });
      else if (k === 'l' || k === 'L') dispatch({ type: 'show', key: 'labels' });
      else if (k === 'f' || k === 'F') togglePresent();
      else if (k === '?') setHelp(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tl, help, present, togglePresent]);

  /* ---------- text ---------- */
  const ro = readoutText(tl.readout, state.reflectMode);
  const consHint = {
    translate: 'vectors from each vertex to its image',
    rotate: 'arcs and radii from the center',
    reflect: 'perpendiculars, right angles, equal halves',
    dilate: 'rays from the center',
  }[state.op];
  const description = `Coordinate plane. Blue preimage with ${state.pts.length} vertices, red image. ${
    {
      translate: `Translation by the vector (${num(state.a)}, ${num(state.b)}).`,
      rotate: `Rotation by ${num(state.angle)} degrees about ${fmtPoint(state.center)}.`,
      reflect: 'Reflection in the chosen line.',
      dilate: `Dilation with scale factor ${fmtScale(state.k)} about ${fmtPoint(state.center)}.`,
    }[state.op]
  } The coordinate table lists every vertex.`;

  const playLabel = tl.playing ? 'Pause' : tl.t >= 1 ? 'Play again' : 'Play';

  return (
    <div className={s.lab} data-sheet={sheetOpen ? 'open' : 'closed'}>
      <h1 className="visually-hidden">Lab: transformations on the coordinate plane</h1>
      <div className={s.stage}>
        <div className={s.planeArea} ref={planeRef}>
          <LabFigure
            state={state}
            dispatch={dispatch}
            spec={spec}
            pts={shownPts}
            T={tl.T}
            backFace={tl.backFace}
            readout={tl.readout}
            t={tl.t}
            retargeting={tl.retargeting}
            markInstant={tl.markInstant}
            hovered={hovered}
            setHovered={setHovered}
            view={view}
            setView={setView}
            labelScale={present ? 1.4 : 1}
            description={description}
          />
          <div className={s.readout} aria-hidden="true">
            <span className={s.readoutName}>{ro.name}</span>
            <span>{ro.value.replace('-', MINUS)}</span>
          </div>
          <div className={s.planeTools}>
            <Button icon="plus" label="Zoom in" iconOnly quiet tipBelow tipEnd onClick={() => setView({ ...view, zoom: Math.min(6, view.zoom * 1.25) })} />
            <Button icon="minus" label="Zoom out" iconOnly quiet tipBelow tipEnd onClick={() => setView({ ...view, zoom: Math.max(0.25, view.zoom / 1.25) })} />
            <Button icon="fit" label="Fit the figure into view" iconOnly quiet tipBelow tipEnd onClick={() => fit()} />
            <Button className={s.presentExit} icon="close" label="Leave present mode" iconOnly quiet tipBelow tipEnd hint="F" onClick={togglePresent} />
          </div>
          {state.drawing && (
            <div className={s.drawHint}>
              Click grid points to add vertices. Double-click or Enter closes the polygon.
            </div>
          )}
        </div>

        <div className={s.transport} role="group" aria-label="Animation controls">
          <Button icon={tl.playing ? 'pause' : 'play'} label={playLabel} iconOnly large hint="Space" onClick={tl.toggle} />
          <Button icon="replay" label="Replay" iconOnly hint="R" onClick={tl.replay} />
          <Button icon="stepBack" label="Step back a quarter" iconOnly hint="←" onClick={() => tl.step(-1)} />
          <Button icon="stepForward" label="Step forward a quarter" iconOnly hint="→" onClick={() => tl.step(1)} />
          <div className={s.scrubber}>
            <Slider
              label="Time t of the animation"
              min={0}
              max={1}
              step={0.01}
              bigStep={0.25}
              value={tl.t}
              onChange={tl.seek}
              format={(v) => `t = ${v.toFixed(2)}`}
              ticks={[{ value: 0 }, { value: 0.25 }, { value: 0.5 }, { value: 0.75 }, { value: 1 }]}
            />
          </div>
          <Segmented
            className={s.speed}
            label="Speed"
            row
            value={String(tl.speed)}
            options={[
              { value: '0.5', label: '0.5×' },
              { value: '1', label: '1×' },
              { value: '2', label: '2×' },
            ]}
            onChange={(v) => tl.setSpeed(Number(v))}
          />
        </div>
      </div>

      <aside className={s.controls} aria-label="Lab controls">
        <button type="button" className={s.sheetToggle} aria-expanded={sheetOpen} onClick={() => setSheetOpen(!sheetOpen)}>
          <span>{sheetOpen ? 'Hide controls' : 'Show controls'}</span>
          <Icon name="chevron" size={18} />
        </button>
        <div className={s.controlsBody}>
          <OpPicker state={state} dispatch={dispatch} />
          <Params state={state} dispatch={dispatch} flipProgress={tl.readout.op === 'reflect' ? tl.readout.progress : undefined} />

          <div className={s.actions}>
            <Button icon="chain" label="Use image as new preimage" onClick={chain} />
          </div>

          <Panel title="Rule">
            <RulePanel spec={spec} pts={state.pts} gen={state.gen} active={tl.playing || tl.retargeting} hovered={hovered} setHovered={setHovered} />
          </Panel>
          <Panel title="Coordinates">
            <CoordTable pts={state.pts} now={now} final={final} gen={state.gen} t={tl.t} hovered={hovered} setHovered={setHovered} />
          </Panel>
          <Panel title="What stays the same">
            <InvariantsPanel pts={state.pts} now={now} gen={state.gen} />
            <p className={s.hint} style={{ marginTop: 'var(--s-3)' }}>
              Measured live: the red figure on screen compared with the blue preimage.
            </p>
          </Panel>
          <Panel title="Matrix, for the curious" defaultOpen={false}>
            <MatrixPanel spec={spec} />
          </Panel>

          <ShapePicker state={state} dispatch={dispatch} />

          <Panel title="Display" defaultOpen={false}>
            <Toggle label="Grid" hint="Key G" checked={state.show.grid} onChange={(v) => dispatch({ type: 'show', key: 'grid', value: v })} />
            <Toggle label="Labels" hint="Key L" checked={state.show.labels} onChange={(v) => dispatch({ type: 'show', key: 'labels', value: v })} />
            <Toggle label="Coordinates on the figure" checked={state.show.coords} onChange={(v) => dispatch({ type: 'show', key: 'coords', value: v })} />
            <Toggle label="Construction lines" hint={consHint} checked={state.show.construction} onChange={(v) => dispatch({ type: 'show', key: 'construction', value: v })} />
            <Toggle label="Ghost trail" hint="Six snapshots along the path" checked={state.show.trail} onChange={(v) => dispatch({ type: 'show', key: 'trail', value: v })} />
            <Toggle label="Mapping lines" hint="From each vertex to its image" checked={state.show.mapping} onChange={(v) => dispatch({ type: 'show', key: 'mapping', value: v })} />
            <Toggle label="Hatched image" hint="Shows the image without relying on color" checked={state.show.hatch} onChange={(v) => dispatch({ type: 'show', key: 'hatch', value: v })} />
          </Panel>

          <div className={s.actions}>
            <Button icon="copyLink" label={copied ? 'Link copied' : 'Copy link'} onClick={copyLink} />
            <Button icon="present" label="Present" hint="Key F" onClick={togglePresent} />
            <Button icon="help" label="Shortcuts" hint="Key ?" onClick={() => setHelp(true)} />
          </div>
        </div>
      </aside>

      <div className="visually-hidden" aria-live="polite">
        {announce}
      </div>

      {help && <ShortcutDialog onClose={() => setHelp(false)} />}
    </div>
  );
}

function ShortcutDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => prev?.focus();
  }, []);
  const keys: [string, string][] = [
    ['Space', 'Play or pause'],
    ['← →', 'Step back or forward a quarter'],
    ['R', 'Replay from the start'],
    ['1 2 3 4', 'Translate, Rotate, Reflect, Dilate'],
    ['G', 'Grid on or off'],
    ['L', 'Labels on or off'],
    ['F', 'Present mode'],
    ['?', 'This list'],
    ['Esc', 'Close, or leave present mode'],
  ];
  return (
    <div className={s.overlay} onClick={onClose}>
      <div
        ref={ref}
        className={s.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="shortcuts-title">Keyboard shortcuts</h2>
        <dl className={s.keys}>
          {keys.map(([k, v]) => (
            <div key={k} style={{ display: 'contents' }}>
              <dt>
                {k.split(' ').map((p) => (
                  <kbd key={p} style={{ marginRight: 4 }}>
                    {p}
                  </kbd>
                ))}
              </dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className={s.hint} style={{ marginBottom: 'var(--s-4)' }}>
          On the plane: Tab to a point or a line, then move it with the arrow keys (Shift for 5 units).
        </p>
        <Button label="Close" icon="close" onClick={onClose} />
      </div>
    </div>
  );
}
