/**
 * Backdrop: the points of the plane behind every page except the Lab.
 *
 * A fixed canvas behind the text. Its dots are whole-number points of a
 * plane whose origin is the middle of the screen. Every few seconds the
 * whole field makes one move of chapter 2 along the same honest paths as
 * the figures (arcs for a rotation, straight lines across the mirror for a
 * reflection, rays from the center for a dilation). While they move the
 * dots are red, the image; when they stop they turn blue again, because the
 * image becomes the preimage of the next move.
 *
 * On the Learn page the move is the one of the chapter being read (see
 * store.ts). The reader can pause it in the top bar; it starts paused when
 * the system asks for reduced motion. Figures and panels have a paper
 * background, so the dots never mix with the points of a figure.
 */
import { useEffect, useRef } from 'react';
import { IDENTITY, type Affine } from '../../math/affine';
import { easeInOutCubic, frameAt } from '../../math/interpolate';
import { lineFromSpec, type TransformSpec } from '../../math/transforms';
import type { Vec } from '../../math/vec';
import { ambientSteps, applyStep, latticeSubset, mulberry32, type AmbientStep } from './fieldMath';
import { css, getAmbientMode, getBackgroundMotion, mix, readPens } from './store';
import f from './field.module.css';

const U = 42; // pixels per unit
const DENSITY = 0.2; // share of the whole points that carry a dot
const STRENGTH = 0.55; // the background stays quiet behind the text
const MAX_SIDE = 4096; // CSS pixels
const MOVE = 2600; // ms for one move
const REST = 3400; // ms between moves
const REST_SHORT = 700; // between the two halves of a pair (dilation by 2, then by 1/2)
const TAU = Math.PI * 2;

export function Backdrop() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const rng = mulberry32(20261217);
    let w = 0;
    let h = 0;
    let dpr = 1;
    let H = 0;
    let pts: Vec[] = [];
    let looks: { r: number; a: number }[] = [];
    let pens = readPens();

    let n = 0;
    let queue: AmbientStep[] = [];
    let step: AmbientStep | null = null;
    let phase: 'move' | 'rest' = 'rest';
    let vt = 0; // time that runs only while the background is allowed to move
    let t0 = -REST + 1500; // the first move starts 1.5 s after the page opens
    let last = performance.now();
    let dirty = true;
    let raf = 0;

    const seed = () => {
      pts = latticeSubset(rng, { xmin: -H, xmax: H - 1, ymin: -H, ymax: H - 1 }, DENSITY);
      looks = pts.map(() => ({ r: 0.8 + rng() * 1.1, a: 0.35 + rng() * 0.6 }));
    };

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      // No screen is larger than this. A taller window is a full-page capture (or print),
      // where the whole page is laid out at once: there the background stays empty.
      if (w > MAX_SIDE || h > MAX_SIDE) w = h = 0;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      // the square of dots must cover the screen in every position of a quarter turn,
      // plus the longest translation
      const need = Math.ceil(Math.hypot(w, h) / 2 / U) + 5;
      if (need > H) {
        H = need;
        seed();
      }
      dirty = true;
    };

    const toScreen = (x: number, y: number): Vec => ({ x: w / 2 + x * U, y: h / 2 - y * U });

    /** Faint marks that show what the move needs: its mirror, its center or its vector. */
    const drawElements = (spec: TransformSpec, strength: number) => {
      if (strength <= 0.01) return;
      ctx.save();
      ctx.strokeStyle = css(pens.pencil);
      ctx.fillStyle = css(pens.pencil);
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.5 * strength;
      const c = toScreen(0, 0);
      if (spec.op === 'reflect') {
        const l = lineFromSpec(spec.line);
        if (l) {
          const p = { x: l.n.x * l.d, y: l.n.y * l.d };
          const u = { x: -l.n.y, y: l.n.x };
          const L = Math.hypot(w, h);
          const a = toScreen(p.x - u.x * L, p.y - u.y * L);
          const b = toScreen(p.x + u.x * L, p.y + u.y * L);
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      } else if (spec.op === 'rotate' || spec.op === 'dilate') {
        ctx.beginPath();
        ctx.moveTo(c.x - 7, c.y);
        ctx.lineTo(c.x + 7, c.y);
        ctx.moveTo(c.x, c.y - 7);
        ctx.lineTo(c.x, c.y + 7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(c.x, c.y, 2.5, 0, TAU);
        ctx.fill();
      } else {
        const tip = toScreen(spec.a, spec.b);
        const ang = Math.atan2(tip.y - c.y, tip.x - c.x);
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(tip.x, tip.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(tip.x, tip.y);
        ctx.lineTo(tip.x - 9 * Math.cos(ang - 0.4), tip.y - 9 * Math.sin(ang - 0.4));
        ctx.lineTo(tip.x - 9 * Math.cos(ang + 0.4), tip.y - 9 * Math.sin(ang + 0.4));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };

    /** Draw every dot at T(P); s mixes the pen from blue (0) to red (1). */
    const draw = (T: Affine, s: number, spec: TransformSpec | null, strength: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = mix(pens.pre, pens.img, s);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const sx = w / 2 + (T.a * p.x + T.b * p.y + T.e) * U;
        const sy = h / 2 - (T.c * p.x + T.d * p.y + T.f) * U;
        if (sx < -4 || sx > w + 4 || sy < -4 || sy > h + 4) continue;
        ctx.globalAlpha = looks[i].a * STRENGTH;
        ctx.beginPath();
        ctx.arc(sx, sy, looks[i].r, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (spec) drawElements(spec, strength);
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(100, now - last);
      last = now;
      if (getBackgroundMotion()) vt += dt;

      if (phase === 'rest' && vt - t0 >= (queue.length ? REST_SHORT : REST)) {
        if (!queue.length) queue = ambientSteps(getAmbientMode(), n++);
        step = queue.shift() ?? null;
        phase = 'move';
        t0 = vt;
        pens = readPens();
      }

      if (phase === 'move' && step) {
        const t = (vt - t0) / MOVE;
        if (t >= 1) {
          pts = applyStep(step, pts, H);
          phase = 'rest';
          t0 = vt;
          draw(IDENTITY, 1, null, 0);
          return;
        }
        const e = easeInOutCubic(t);
        draw(frameAt(step.spec, e).T, e, step.spec, Math.sin(Math.PI * t));
        return;
      }

      // resting: the red dots turn blue again (the image becomes the next preimage)
      const s = Math.max(0, 1 - (vt - t0) / 900);
      if (s > 0 || dirty) {
        draw(IDENTITY, s, null, 0);
        dirty = false;
      }
    };

    resize();
    window.addEventListener('resize', resize);
    // follow the theme: the pens are read again when it changes
    const repaint = () => {
      pens = readPens();
      dirty = true;
    };
    const mo = new MutationObserver(repaint);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const scheme = window.matchMedia('(prefers-color-scheme: dark)');
    scheme.addEventListener('change', repaint);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      mo.disconnect();
      scheme.removeEventListener('change', repaint);
    };
  }, []);

  return <canvas ref={ref} className={f.backdrop} aria-hidden="true" data-noprint="" />;
}
