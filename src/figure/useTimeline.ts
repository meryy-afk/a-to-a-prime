/**
 * useTimeline: drives the animation of ONE transformation.
 *
 * Our own requestAnimationFrame loop moves t from 0 to 1. Every frame the
 * figure is recomputed from the math engine:
 *
 *     position(t) = frameAt(spec, e(t)) applied to P       (src/math/interpolate.ts)
 *
 * Re-targeting: if the user changes a value while the figure is moving (or
 * after it has arrived), the red figure moves from where it is NOW to the new
 * image, along an honest path (retargetPath), instead of jumping.
 */
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { specToAffine, translate, rotate, dilate, type TransformSpec } from '../math/transforms';
import {
  durationFor,
  easeInOutCubic,
  easeOutCubic,
  frameAt,
  retargetDuration,
  retargetPath,
  sameFamily,
  type FrameOptions,
} from '../math/interpolate';
import type { Affine } from '../math/affine';
import type { Vec } from '../math/vec';

/** The value a reader cares about at this moment: the angle so far, k so far, or the vector so far. */
export type Readout =
  | { op: 'translate'; v: Vec }
  | { op: 'rotate'; angle: number }
  | { op: 'dilate'; k: number }
  | { op: 'reflect'; progress: number };

/** The readout at eased progress e of the main animation. */
const readoutAt = (spec: TransformSpec, e: number): Readout => {
  switch (spec.op) {
    case 'translate':
      return { op: 'translate', v: { x: e * spec.a, y: e * spec.b } };
    case 'rotate':
      return { op: 'rotate', angle: e * spec.angle };
    case 'dilate':
      return { op: 'dilate', k: 1 + e * (spec.k - 1) };
    case 'reflect':
      return { op: 'reflect', progress: e };
  }
};

const fullReadout = (spec: TransformSpec): Readout => readoutAt(spec, 1);

interface Retarget {
  path: (e: number) => Affine;
  start: number;
  duration: number;
  from: Readout | null;
  to: Readout;
}

/** Mix two readouts of the same kind. */
const mixReadout = (a: Readout, b: Readout, e: number): Readout => {
  if (a.op === 'translate' && b.op === 'translate')
    return { op: 'translate', v: { x: a.v.x + e * (b.v.x - a.v.x), y: a.v.y + e * (b.v.y - a.v.y) } };
  if (a.op === 'rotate' && b.op === 'rotate') return { op: 'rotate', angle: a.angle + e * (b.angle - a.angle) };
  if (a.op === 'dilate' && b.op === 'dilate') return { op: 'dilate', k: a.k + e * (b.k - a.k) };
  return b;
};

/** The map that a readout describes (for a parameter sweep). */
const readoutAffine = (r: Readout, spec: TransformSpec): Affine | null => {
  if (r.op === 'translate') return translate(r.v.x, r.v.y);
  if (r.op === 'rotate' && spec.op === 'rotate') return rotate(r.angle, spec.center);
  if (r.op === 'dilate' && spec.op === 'dilate') return dilate(r.k, spec.center);
  return null;
};

export interface TimelineOptions extends FrameOptions {
  reducedMotion: boolean;
  /** Called once each time an animation arrives at the image. */
  onArrive?: () => void;
  /** Where t starts. The Lab starts at 0 and plays; figures in the chapters start at 1 (the image is shown). */
  initialT?: number;
}

export interface Timeline {
  t: number;
  playing: boolean;
  speed: number;
  /** The map currently on screen: the moving figure is T(preimage). */
  T: Affine;
  backFace: boolean;
  readout: Readout;
  retargeting: boolean;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  replay: () => void;
  seek: (t: number) => void;
  step: (dir: 1 | -1) => void;
  setSpeed: (s: number) => void;
  /** Call before a change that comes from dragging on the figure: it follows at once, without a move. */
  markInstant: () => void;
}

export function useTimeline(spec: TransformSpec, opts: TimelineOptions): Timeline {
  const { reducedMotion, reflectMode, dilateMode, onArrive } = opts;
  const frameOpts: FrameOptions = { reflectMode, dilateMode };

  const [t, setT] = useState(opts.initialT ?? (reducedMotion ? 1 : 0));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [, force] = useReducer((x: number) => x + 1, 0);

  const retarget = useRef<Retarget | null>(null);
  const instant = useRef(false);
  const prevSpec = useRef(spec);
  const prevOpts = useRef(`${reflectMode}|${dilateMode}`);
  const shown = useRef<{ T: Affine; readout: Readout | null }>({ T: specToAffine(spec), readout: null });
  const arriveRef = useRef(onArrive);
  arriveRef.current = onArrive;

  /* ---------- what is on screen right now ---------- */
  let T: Affine;
  let backFace = false;
  let readout: Readout;
  const r = retarget.current;
  if (r) {
    const tau = r.duration > 0 ? Math.min(1, (performance.now() - r.start) / r.duration) : 1;
    const e = easeOutCubic(tau);
    T = r.path(e);
    readout = r.from ? mixReadout(r.from, r.to, e) : r.to;
  } else {
    const e = easeInOutCubic(t);
    const fr = frameAt(spec, e, frameOpts);
    T = fr.T;
    backFace = fr.backFace;
    readout = readoutAt(spec, e);
  }

  /* ---------- react to a new spec: re-target instead of jumping ---------- */
  useLayoutEffect(() => {
    const optsKey = `${reflectMode}|${dilateMode}`;
    const old = prevSpec.current;
    const specChanged = old !== spec;
    const optsChanged = prevOpts.current !== optsKey;
    prevSpec.current = spec;
    prevOpts.current = optsKey;
    if (!specChanged && !optsChanged) return;

    if (optsChanged && !specChanged) {
      // A new animation style: show it from the start.
      retarget.current = null;
      if (!reducedMotion) {
        setT(0);
        setPlaying(true);
      }
      return;
    }

    if (instant.current) {
      // Dragging on the figure: the figure follows immediately at the same t.
      instant.current = false;
      retarget.current = null;
      force();
      return;
    }

    if (reducedMotion) {
      retarget.current = null;
      setPlaying(false);
      setT(1);
      return;
    }

    const wasAtStart = !retarget.current && t === 0 && !playing;
    if (wasAtStart) {
      setPlaying(true);
      return;
    }

    // Move from what is on screen to the new image.
    const A0 = shown.current.T;
    const A1 = specToAffine(spec);
    const fromReadout = shown.current.readout;
    let path: (e: number) => Affine;
    let from: Readout | null = null;
    const to = fullReadout(spec);
    if (fromReadout && sameFamily(old, spec) && fromReadout.op === spec.op) {
      // Same transformation, new value: sweep the value itself (angle, k or vector).
      from = fromReadout;
      path = (e) => readoutAffine(mixReadout(fromReadout, to, e), spec) ?? A1;
    } else {
      path = retargetPath(A0, A1);
    }
    let duration = retargetDuration(A0, A1);
    if (from && from.op === 'rotate' && to.op === 'rotate') duration = Math.min(900, 220 + 3 * Math.abs(to.angle - from.angle));
    retarget.current = { path, start: performance.now(), duration: duration / speed, from, to };
    setPlaying(false);
    setT(1);
    force();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec, reflectMode, dilateMode]);

  // Remember what was drawn, for the next re-target. (Runs after the effect above.)
  // The readout only describes the figure when no "other kind" of move is under way.
  useLayoutEffect(() => {
    const rr = retarget.current;
    shown.current = { T, readout: rr && !rr.from ? null : readout };
  });

  /* ---------- the animation loop ---------- */
  const loopRef = useRef<number | null>(null);
  const last = useRef<number | null>(null);
  const tRef = useRef(t);
  tRef.current = t;

  useEffect(() => {
    const running = playing || retarget.current !== null;
    if (!running) return;
    const dur = durationFor(spec) / speed;
    const tick = (now: number) => {
      if (retarget.current) {
        const rr = retarget.current;
        if (now - rr.start >= rr.duration) {
          retarget.current = null;
          last.current = null;
          force();
          arriveRef.current?.();
          return;
        }
        force();
        loopRef.current = requestAnimationFrame(tick);
        return;
      }
      if (last.current === null) last.current = now;
      const dt = now - last.current;
      last.current = now;
      const next = Math.min(1, tRef.current + dt / dur);
      tRef.current = next;
      setT(next);
      if (next >= 1) {
        setPlaying(false);
        last.current = null;
        arriveRef.current?.();
        return;
      }
      loopRef.current = requestAnimationFrame(tick);
    };
    loopRef.current = requestAnimationFrame(tick);
    return () => {
      if (loopRef.current !== null) cancelAnimationFrame(loopRef.current);
      last.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, speed, spec, retarget.current]);

  /* ---------- controls ---------- */
  const play = useCallback(() => {
    retarget.current = null;
    if (tRef.current >= 1) {
      tRef.current = 0;
      setT(0);
    }
    setPlaying(true);
  }, []);
  const pause = useCallback(() => setPlaying(false), []);
  const toggle = useCallback(() => {
    if (playing) setPlaying(false);
    else play();
  }, [playing, play]);
  const replay = useCallback(() => {
    retarget.current = null;
    tRef.current = 0;
    setT(0);
    setPlaying(true);
  }, []);
  const seek = useCallback((v: number) => {
    retarget.current = null;
    setPlaying(false);
    const c = Math.min(1, Math.max(0, v));
    tRef.current = c;
    setT(c);
  }, []);
  const step = useCallback((dir: 1 | -1) => {
    retarget.current = null;
    setPlaying(false);
    const q = tRef.current * 4;
    const next = dir > 0 ? Math.floor(q + 1e-6) + 1 : Math.ceil(q - 1e-6) - 1;
    const c = Math.min(1, Math.max(0, next / 4));
    tRef.current = c;
    setT(c);
  }, []);
  const markInstant = useCallback(() => {
    instant.current = true;
  }, []);

  return {
    t: retarget.current ? 1 : t,
    playing,
    speed,
    T,
    backFace,
    readout,
    retargeting: retarget.current !== null,
    play,
    pause,
    toggle,
    replay,
    seek,
    step,
    setSpeed,
    markInstant,
  };
}
