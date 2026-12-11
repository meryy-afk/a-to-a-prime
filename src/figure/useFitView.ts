/**
 * useFitView: a view (center and zoom) that keeps a set of points in the figure.
 * When the points move far (for example k goes from 2 to −3), the view glides
 * to the new frame instead of jumping. This is camera movement, not mathematics,
 * so it is short and, with reduced motion, instant.
 */
import { useEffect, useRef, useState } from 'react';
import type { Vec } from '../math/vec';
import type { PlaneView } from './Plane';

interface Box {
  xmin: number;
  xmax: number;
  ymin: number;
  ymax: number;
}

const boxOf = (pts: Vec[], pad: number): Box => ({
  xmin: Math.min(...pts.map((p) => p.x)) - pad,
  xmax: Math.max(...pts.map((p) => p.x)) + pad,
  ymin: Math.min(...pts.map((p) => p.y)) - pad,
  ymax: Math.max(...pts.map((p) => p.y)) + pad,
});

/**
 * @param pts      points that must be visible
 * @param aspect   width / height of the figure
 * @param baseUnits units across the shorter side at zoom 1 (as in <Plane>)
 */
export function useFitView(pts: Vec[], aspect: number, baseUnits: number, reducedMotion: boolean, pad = 1.5): PlaneView {
  const b = boxOf(pts, pad);
  const w = b.xmax - b.xmin;
  const h = b.ymax - b.ymin;
  // units visible across the shorter side must cover the box in both directions
  const short = aspect >= 1 ? Math.max(h, w / aspect) : Math.max(w, h * aspect);
  const target: PlaneView = { cx: (b.xmin + b.xmax) / 2, cy: (b.ymin + b.ymax) / 2, zoom: Math.min(2, baseUnits / Math.max(1, short)) };
  const key = `${target.cx.toFixed(2)}|${target.cy.toFixed(2)}|${target.zoom.toFixed(3)}`;
  const [view, setView] = useState<PlaneView>(target);
  const viewRef = useRef(view);
  viewRef.current = view;

  useEffect(() => {
    if (reducedMotion) {
      setView(target);
      return;
    }
    const from = viewRef.current;
    const start = performance.now();
    const dur = 320;
    let id = 0;
    const tick = (now: number) => {
      const s = Math.min(1, (now - start) / dur);
      const e = 1 - (1 - s) ** 3; // ease-out: the camera settles without overshoot
      setView({
        cx: from.cx + (target.cx - from.cx) * e,
        cy: from.cy + (target.cy - from.cy) * e,
        zoom: from.zoom * Math.pow(target.zoom / from.zoom, e),
      });
      if (s < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reducedMotion]);

  return view;
}
