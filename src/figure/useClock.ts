/**
 * useClock: a plain animation clock for the figures in the chapters.
 *
 * t runs from 0 to 1 over `duration` milliseconds, driven by our own
 * requestAnimationFrame loop. Each figure turns t into positions with the
 * math engine, for example  position(t) = rotate(P, e(t)·θ, C).
 *
 * With reduced motion nothing plays by itself; Play, Step and the scrubber still work.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

export interface Clock {
  t: number;
  playing: boolean;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  replay: () => void;
  seek: (t: number) => void;
  /** Jump by quarter steps (or by `steps` equal parts). */
  step: (dir: 1 | -1) => void;
}

interface Options {
  duration: number;
  /** Start at t = 1 (the final state), for example under reduced motion or in print. */
  startAt?: number;
  /** Number of equal parts used by step(). */
  steps?: number;
  onEnd?: () => void;
}

export function useClock({ duration, startAt = 0, steps = 4, onEnd }: Options): Clock {
  const [t, setT] = useState(startAt);
  const [playing, setPlaying] = useState(false);
  const tRef = useRef(t);
  tRef.current = t;
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  const durRef = useRef(duration);
  durRef.current = duration;

  useEffect(() => {
    if (!playing) return;
    let last: number | null = null;
    let id = 0;
    const tick = (now: number) => {
      if (last === null) last = now;
      const dt = now - last;
      last = now;
      const next = Math.min(1, tRef.current + dt / Math.max(1, durRef.current));
      tRef.current = next;
      setT(next);
      if (next >= 1) {
        setPlaying(false);
        endRef.current?.();
        return;
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing]);

  const play = useCallback(() => {
    if (tRef.current >= 1) {
      tRef.current = 0;
      setT(0);
    }
    setPlaying(true);
  }, []);
  const pause = useCallback(() => setPlaying(false), []);
  const toggle = useCallback(() => (playing ? setPlaying(false) : play()), [playing, play]);
  const replay = useCallback(() => {
    tRef.current = 0;
    setT(0);
    setPlaying(true);
  }, []);
  const seek = useCallback((v: number) => {
    setPlaying(false);
    const c = Math.min(1, Math.max(0, v));
    tRef.current = c;
    setT(c);
  }, []);
  const step = useCallback(
    (dir: 1 | -1) => {
      setPlaying(false);
      const q = tRef.current * steps;
      const next = dir > 0 ? Math.floor(q + 1e-6) + 1 : Math.ceil(q - 1e-6) - 1;
      const c = Math.min(1, Math.max(0, next / steps));
      tRef.current = c;
      setT(c);
    },
    [steps],
  );

  return { t, playing, play, pause, toggle, replay, seek, step };
}

/** True while the page is being printed: figures then show their final state. */
export function usePrinting(): boolean {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const on = () => setPrinting(true);
    const off = () => setPrinting(false);
    window.addEventListener('beforeprint', on);
    window.addEventListener('afterprint', off);
    return () => {
      window.removeEventListener('beforeprint', on);
      window.removeEventListener('afterprint', off);
    };
  }, []);
  return printing;
}
