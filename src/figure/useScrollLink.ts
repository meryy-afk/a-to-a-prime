/**
 * Scroll-linked animation ("scrollytelling"), used in one place only: the
 * proof of the 90° rule (brief, section 9.8).
 *
 * Scrolling does not trigger anything; it IS the time t. While the middle of
 * the window passes through one element (the step "turn the triangle"), t
 * runs from 0 to 1:
 *
 *     t = (middle of the window − top of the element) / height of the element,
 *
 * clamped to [0, 1]. Above the element t = 0, below it t = 1. The figure keeps
 * its scrubber, so the same animation can be played or scrubbed instead.
 * There is no observer and no reveal effect: just one scroll listener,
 * throttled to one update per frame.
 */
import { useEffect, useRef, useState, type RefObject } from 'react';

export function useMediaQuery(query: string): boolean {
  const [match, setMatch] = useState(() => window.matchMedia?.(query).matches ?? false);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setMatch(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [query]);
  return match;
}

/**
 * Calls `onT(t)` while the page scrolls, with t measured on `ref` as above.
 * Does nothing while `enabled` is false.
 */
export function useScrollLink(ref: RefObject<HTMLElement | null>, enabled: boolean, onT: (t: number) => void): void {
  const cb = useRef(onT);
  cb.current = onT;

  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    let last = -1;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const middle = window.innerHeight / 2;
      const t = Math.min(1, Math.max(0, (middle - r.top) / Math.max(1, r.height)));
      // only report real changes, so a play started with the button is not stopped by a still page
      if (Math.abs(t - last) < 1e-4) return;
      last = t;
      cb.current(t);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [ref, enabled]);
}
