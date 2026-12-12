/**
 * HeroField: the rest of the hero's plane, around and behind the figure.
 *
 * The hero figure shows a triangle and one transformation at a time. This
 * canvas carries on the same plane across the whole width of the screen:
 * its dots are whole-number points of the SAME coordinates (same origin,
 * same unit), and at every moment they are moved by the SAME in-between map
 * as the red triangle. So while the triangle turns about O, every dot of
 * the page turns about O along its own arc: a transformation moves the
 * whole plane, not only the shape.
 *
 * Point at a dot (or tap it): its blue home P, its image P′ under the
 * current step and the path between them appear, with exact coordinates.
 */
import { useEffect, useRef, type MutableRefObject, type RefObject } from 'react';
import { apply, type Affine } from '../../math/affine';
import { frameAt } from '../../math/interpolate';
import { num } from '../../math/format';
import { lineFromSpec, specToAffine, type TransformSpec } from '../../math/transforms';
import type { Vec } from '../../math/vec';
import { latticeSubset, mulberry32 } from './fieldMath';
import { css, getBackgroundMotion, mix, readPens, type Pens } from './store';
import f from './field.module.css';

export interface HeroFieldState {
  spec: TransformSpec;
  /** Eased progress of the current step, 0 to 1. */
  e: number;
  /** 1 while the step is shown; falls to 0 just before the next step starts. */
  alpha: number;
  /** The step's name, for the readout. */
  name: string;
}

interface Props {
  state: MutableRefObject<HeroFieldState>;
  /** The full-width band the canvas fills. */
  band: RefObject<HTMLDivElement | null>;
  /** The hero figure's frame: it fixes where O is and how long a unit is. */
  frame: RefObject<HTMLDivElement | null>;
  /** The text column: dots behind it are drawn fainter, so the text stays easy to read. */
  text: RefObject<HTMLDivElement | null>;
  view: { cx: number; cy: number };
  baseUnits: number;
}

const TAU = Math.PI * 2;
const PICK = 34; // px: how close the pointer must be to a dot

export function HeroField({ state, band, frame, text, view, baseUnits }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    const bandEl = band.current;
    if (!canvas || !ctx || !bandEl) return;

    let pens: Pens = readPens();
    let pts: Vec[] = [];
    let looks: { r: number; a: number }[] = [];
    let seedKey = '';
    let drawKey = '';
    let pointer: Vec | null = null;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      const fr = frame.current;
      if (fr && fr.contains(e.target as Node)) {
        pointer = null; // the figure has its own handles
        return;
      }
      const r = bandEl.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onLeave = () => {
      pointer = null;
    };
    bandEl.addEventListener('pointermove', onMove);
    bandEl.addEventListener('pointerdown', onMove);
    bandEl.addEventListener('pointerleave', onLeave);

    const repaint = () => {
      pens = readPens();
      drawKey = '';
    };
    const mo = new MutationObserver(repaint);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const scheme = window.matchMedia('(prefers-color-scheme: dark)');
    scheme.addEventListener('change', repaint);

    const frameLoop = () => {
      raf = requestAnimationFrame(frameLoop);
      const br = bandEl.getBoundingClientRect();
      if (br.bottom < 0 || br.top > window.innerHeight) return; // off screen: nothing to do
      const fr = frame.current?.getBoundingClientRect();
      if (!fr || fr.width < 10) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.round(br.width);
      const Hh = Math.round(br.height);
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(Hh * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(Hh * dpr);
        drawKey = '';
      }

      // the same mapping as the hero's Plane (see worldToScreen.ts)
      const scale = Math.min(fr.width, fr.height) / baseUnits;
      const ox = fr.left - br.left + fr.width / 2 - view.cx * scale;
      const oy = fr.top - br.top + fr.height / 2 + view.cy * scale;
      const toScreen = (p: Vec): Vec => ({ x: ox + p.x * scale, y: oy - p.y * scale });

      // the dots: whole points in a disk around O large enough for every step of the loop
      const key = `${W}x${Hh}:${Math.round(scale * 10)}:${Math.round(ox)},${Math.round(oy)}`;
      if (key !== seedKey) {
        seedKey = key;
        const far = Math.max(Math.hypot(ox, oy), Math.hypot(W - ox, oy), Math.hypot(ox, Hh - oy), Math.hypot(W - ox, Hh - oy));
        const R = far / scale + 9;
        const density = Math.min(0.9, Math.max(0.05, (scale / 54) ** 2));
        const rng = mulberry32(1712);
        pts = latticeSubset(rng, { xmin: -R, xmax: R, ymin: -R, ymax: R }, density, (p) => Math.hypot(p.x, p.y) <= R);
        looks = pts.map(() => ({ r: 1 + rng() * 1.1, a: 0.4 + rng() * 0.6 }));
        drawKey = '';
      }

      const st = state.current;
      const moving = getBackgroundMotion();
      const e = moving ? st.e : 0;
      const alpha = moving ? st.alpha : 0;
      const k = `${seedKey}|${e.toFixed(4)}|${alpha.toFixed(3)}|${pointer ? `${Math.round(pointer.x)},${Math.round(pointer.y)}` : '-'}|${st.name}`;
      if (k === drawKey) return;
      drawKey = k;

      const T: Affine = frameAt(st.spec, e).T;
      // the center of a rotation, on the screen (the arcs are drawn about it)
      const pivot = st.spec.op === 'rotate' ? toScreen(st.spec.center) : { x: ox, y: oy };
      const tr = text.current?.getBoundingClientRect();
      const textBox = tr && {
        x0: tr.left - br.left - 16,
        x1: tr.right - br.left + 16,
        y0: tr.top - br.top - 16,
        y1: tr.bottom - br.top + 16,
      };
      const figBox = { x0: fr.left - br.left, x1: fr.right - br.left, y0: fr.top - br.top, y1: fr.bottom - br.top };
      const inBox = (s: Vec, b: { x0: number; x1: number; y0: number; y1: number } | undefined) =>
        !!b && s.x > b.x0 && s.x < b.x1 && s.y > b.y0 && s.y < b.y1;
      /** Fainter behind the text and near the bottom edge, hidden under the figure. */
      const weight = (s: Vec): number => {
        if (s.x < -4 || s.x > W + 4 || s.y < -4 || s.y > Hh + 4 || inBox(s, figBox)) return 0;
        const dim = inBox(s, textBox) ? 0.3 : 1;
        const edge = Math.min(1, (Hh - s.y) / 120);
        return dim * Math.max(0, edge);
      };

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, Hh);

      // 1. every dot at home, in blue: the preimage
      ctx.fillStyle = css(pens.pre);
      for (let i = 0; i < pts.length; i++) {
        const s = toScreen(pts[i]);
        const wgt = weight(s);
        if (wgt <= 0) continue;
        ctx.globalAlpha = looks[i].a * 0.42 * wgt;
        ctx.beginPath();
        ctx.arc(s.x, s.y, looks[i].r, 0, TAU);
        ctx.fill();
      }

      // 2. the mirror is the whole line, not only the part inside the figure
      if (st.spec.op === 'reflect' && alpha > 0) {
        const l = lineFromSpec(st.spec.line);
        if (l) {
          const p = { x: l.n.x * l.d, y: l.n.y * l.d };
          const u = { x: -l.n.y, y: l.n.x };
          const L = (W + Hh) / scale;
          const a = toScreen({ x: p.x - u.x * L, y: p.y - u.y * L });
          const b = toScreen({ x: p.x + u.x * L, y: p.y + u.y * L });
          ctx.save();
          ctx.globalAlpha = 0.45 * alpha;
          ctx.strokeStyle = css(pens.pencil);
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 3. while the step runs: honest paths for some dots, and every dot at its in-between place, in red
      if (e > 0.002 && alpha > 0) {
        ctx.strokeStyle = css(pens.pencil);
        ctx.lineWidth = 1;
        for (let i = 0; i < pts.length; i += 3) {
          const home = toScreen(pts[i]);
          const now = toScreen(apply(T, pts[i]));
          const wgt = Math.min(weight(home) || weight(now), 1);
          if (wgt <= 0) continue;
          ctx.globalAlpha = 0.2 * alpha * wgt;
          pathBetween(ctx, st.spec, e, home, pivot, now);
        }
        ctx.fillStyle = mix(pens.pre, pens.img, Math.min(1, e * 4));
        for (let i = 0; i < pts.length; i++) {
          const s = toScreen(apply(T, pts[i]));
          const wgt = weight(s);
          if (wgt <= 0) continue;
          ctx.globalAlpha = looks[i].a * 0.9 * alpha * wgt;
          ctx.beginPath();
          ctx.arc(s.x, s.y, looks[i].r + 0.2, 0, TAU);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // 4. the dot under the pointer: P, its image P′ and the path between them
      if (pointer) {
        let best = -1;
        let bestD = PICK;
        for (let i = 0; i < pts.length; i++) {
          const s = toScreen(pts[i]);
          if (inBox(s, figBox)) continue;
          const d = Math.hypot(s.x - pointer.x, s.y - pointer.y);
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        }
        if (best >= 0) readout(ctx, pens, st, pts[best], toScreen, pivot, pointer, W, Hh);
      }
    };
    raf = requestAnimationFrame(frameLoop);

    return () => {
      cancelAnimationFrame(raf);
      bandEl.removeEventListener('pointermove', onMove);
      bandEl.removeEventListener('pointerdown', onMove);
      bandEl.removeEventListener('pointerleave', onLeave);
      mo.disconnect();
      scheme.removeEventListener('change', repaint);
    };
  }, [state, band, frame, text, view.cx, view.cy, baseUnits]);

  return <canvas ref={ref} className={f.heroField} aria-hidden="true" data-noprint="" />;
}

/**
 * The path a point follows during the step, from its home to where it is at progress e:
 * an arc about the center for a rotation, a straight piece for the others.
 */
function pathBetween(ctx: CanvasRenderingContext2D, spec: TransformSpec, e: number, home: Vec, c: Vec, now: Vec) {
  ctx.beginPath();
  if (spec.op === 'rotate') {
    const r = Math.hypot(home.x - c.x, home.y - c.y);
    const a0 = Math.atan2(home.y - c.y, home.x - c.x);
    // counterclockwise in mathematics is clockwise on a screen whose y points down
    const a1 = a0 - (e * spec.angle * Math.PI) / 180;
    ctx.arc(c.x, c.y, r, a0, a1, spec.angle > 0);
  } else {
    ctx.moveTo(home.x, home.y);
    ctx.lineTo(now.x, now.y);
  }
  ctx.stroke();
}

/** The readout for one dot: rings at P and P′, the path, and the exact coordinates. */
function readout(
  ctx: CanvasRenderingContext2D,
  pens: Pens,
  st: HeroFieldState,
  P: Vec,
  toScreen: (p: Vec) => Vec,
  pivot: Vec,
  pointer: Vec,
  W: number,
  H: number,
) {
  const Q = apply(specToAffine(st.spec), P);
  const p = toScreen(P);
  const q = toScreen(Q);
  ctx.save();
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = css(pens.pencil);
  ctx.globalAlpha = 0.8;
  pathBetween(ctx, st.spec, 1, p, pivot, q);
  ctx.globalAlpha = 1;
  ctx.lineWidth = 2;
  ctx.strokeStyle = css(pens.pre);
  ctx.beginPath();
  ctx.arc(p.x, p.y, 6, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = css(pens.img);
  ctx.beginPath();
  ctx.arc(q.x, q.y, 6, 0, TAU);
  ctx.stroke();

  const line1 = `P(${num(P.x)}, ${num(P.y)}) → P′(${num(Q.x)}, ${num(Q.y)})`;
  const line2 = st.name;
  ctx.font = `13px ${pens.mono}`;
  const w1 = ctx.measureText(line1).width;
  ctx.font = `12px ${pens.mono}`;
  const w2 = ctx.measureText(line2).width;
  const bw = Math.max(w1, w2) + 20;
  const bh = 46;
  let x = pointer.x + 16;
  let y = pointer.y - bh - 12;
  if (x + bw > W - 8) x = pointer.x - bw - 16;
  if (y < 8) y = pointer.y + 18;
  if (y + bh > H - 8) y = H - bh - 8;
  x = Math.max(8, x);
  ctx.fillStyle = css(pens.paper);
  ctx.strokeStyle = css(pens.pencil);
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.96;
  ctx.beginPath();
  ctx.roundRect(x, y, bw, bh, 6);
  ctx.fill();
  ctx.globalAlpha = 0.6;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = css(pens.ink);
  ctx.font = `13px ${pens.mono}`;
  ctx.textBaseline = 'top';
  ctx.fillText(line1, x + 10, y + 8);
  ctx.globalAlpha = 0.75;
  ctx.font = `12px ${pens.mono}`;
  ctx.fillText(line2, x + 10, y + 27);
  ctx.restore();
}
