/**
 * ChapterMap: the whole chapter on one screen.
 *
 * Seven cards in two families. Each card shows one transformation on a small
 * letter F (asymmetric, so a reversed orientation is visible), what the
 * transformation needs, one rule in coordinates and what it keeps. Pointing
 * at a card (or focusing its link) plays the move along its honest path,
 * again and again; when the pointer leaves, the card shows the preimage and
 * the image side by side. The title of a card opens its chapter.
 *
 * The animation runs only while the reader asks for it, so nothing on this
 * map moves by itself.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { applyAll, compose, IDENTITY } from '../math/affine';
import { easeInOutCubic, frameAt } from '../math/interpolate';
import { specToAffine, type TransformSpec } from '../math/transforms';
import type { Vec } from '../math/vec';
import { SHAPES } from '../content/shapes';
import { useReducedMotion } from '../theme';
import { Icon } from '../ui/icons';
import { Tex } from '../ui/Tex';
import m from './chaptermap.module.css';

const at = (pts: Vec[], k: number, dx: number, dy: number): Vec[] => pts.map((p) => ({ x: p.x * k + dx, y: p.y * k + dy }));
const F = SHAPES.F.pts; // 3 wide, 5 tall, from (1, 0) to (4, 5)
const C_DIL: Vec = { x: -3.5, y: -2.5 };

interface Card {
  id: string;
  name: string;
  href: string;
  needs: string;
  rule: string;
  ruleNote: string;
  keeps: { label: string; value: string; changed?: boolean }[];
  pre: Vec[];
  steps: TransformSpec[];
  marks: 'vector' | 'center' | 'mirrorY' | 'mirrorX' | 'rays';
  center?: Vec;
}

const ISO = [
  { label: 'Lengths', value: 'kept' },
  { label: 'Orientation', value: 'kept' },
];
const ISO_REV = [
  { label: 'Lengths', value: 'kept' },
  { label: 'Orientation', value: 'reversed', changed: true },
];

const ISOMETRIES: Card[] = [
  {
    id: 'translation',
    name: 'Translation',
    href: '#/?to=translation',
    needs: 'a vector (a, b)',
    rule: '(x,\\ y) \\mapsto (x + a,\\ y + b)',
    ruleNote: 'here a = 4, b = 2',
    keeps: ISO,
    pre: at(F, 0.4, -3.5, -2.6),
    steps: [{ op: 'translate', a: 4, b: 2 }],
    marks: 'vector',
  },
  {
    id: 'rotation',
    name: 'Rotation',
    href: '#/?to=rotation',
    needs: 'a center and an angle',
    rule: '(x,\\ y) \\mapsto (-y,\\ x)',
    ruleNote: 'by 90° about O',
    keeps: ISO,
    pre: at(F, 0.4, 0.6, -2.2),
    steps: [{ op: 'rotate', angle: 90, center: { x: 0, y: 0 } }],
    marks: 'center',
    center: { x: 0, y: 0 },
  },
  {
    id: 'reflection',
    name: 'Reflection',
    href: '#/?to=reflection',
    needs: 'a mirror line',
    rule: '(x,\\ y) \\mapsto (-x,\\ y)',
    ruleNote: 'in the y-axis',
    keeps: ISO_REV,
    pre: at(F, 0.4, 0.8, -1),
    steps: [{ op: 'reflect', line: { kind: 'y-axis' } }],
    marks: 'mirrorY',
  },
  {
    id: 'glide',
    name: 'Glide reflection',
    href: '#/?to=compositions',
    needs: 'a mirror line and a vector along it',
    rule: '(x,\\ y) \\mapsto (x + 4,\\ -y)',
    ruleNote: 'in the x-axis, then 4 along it',
    keeps: ISO_REV,
    pre: at(F, 0.4, -3.4, 0.4),
    steps: [
      { op: 'reflect', line: { kind: 'x-axis' } },
      { op: 'translate', a: 4, b: 0 },
    ],
    marks: 'mirrorX',
  },
];

const DIL_KEEPS = (k: string) => [
  { label: 'Lengths', value: `× ${k}`, changed: true },
  { label: 'Angles', value: 'kept' },
];

const DILATIONS: Card[] = [
  {
    id: 'enlarge',
    name: 'Enlargement',
    href: '#/?to=dilation',
    needs: 'a center and a scale factor k > 1',
    rule: '(x,\\ y) \\mapsto (kx,\\ ky)',
    ruleNote: 'about O; here k = 2 about C',
    keeps: DIL_KEEPS('2'),
    pre: at(F, 0.4, -3.3, -2.2),
    steps: [{ op: 'dilate', k: 2, center: C_DIL }],
    marks: 'rays',
    center: C_DIL,
  },
  {
    id: 'reduce',
    name: 'Reduction',
    href: '#/?to=dilation',
    needs: 'a center and a scale factor 0 < k < 1',
    rule: '(x,\\ y) \\mapsto (kx,\\ ky)',
    ruleNote: 'about O; here k = 1/2 about C',
    keeps: DIL_KEEPS('1/2'),
    pre: at(F, 0.8, -3.5 + 2 * 0.2, -2.5 + 2 * 0.3),
    steps: [{ op: 'dilate', k: 0.5, center: C_DIL }],
    marks: 'rays',
    center: C_DIL,
  },
  {
    id: 'negative',
    name: 'Negative scale factor',
    href: '#/?to=dilation',
    needs: 'a center and k < 0',
    rule: '(x,\\ y) \\mapsto (kx,\\ ky)',
    ruleNote: 'k = −1/2 about O: through the center, upside down',
    keeps: DIL_KEEPS('1/2'),
    pre: at(F, 0.5, 0.5, -0.3),
    steps: [{ op: 'dilate', k: -0.5, center: { x: 0, y: 0 } }],
    marks: 'rays',
    center: { x: 0, y: 0 },
  },
];

export function ChapterMap() {
  return (
    <figure className={m.map} aria-labelledby="chapter-map-title">
      <h3 id="chapter-map-title" className={m.title}>
        The whole chapter on one map
      </h3>
      <p className={m.intro}>
        Point at a card to play its move on a small letter F. The letter has no line of symmetry, so you can see when a
        move turns it over. The name of a card opens its chapter.
      </p>
      <div className={m.family}>
        <div className={m.familyHead}>
          <p className={m.familyName}>Isometries, section 2.1</p>
          <p className={m.familyWhy}>Every length is kept, so the image is congruent to the preimage.</p>
        </div>
        <ul className={m.cards}>
          {ISOMETRIES.map((c) => (
            <MapCard key={c.id} card={c} />
          ))}
        </ul>
      </div>
      <div className={m.family}>
        <div className={m.familyHead}>
          <p className={m.familyName}>Dilations, section 2.2</p>
          <p className={m.familyWhy}>
            Every length is multiplied by |k| and every angle is kept, so the image is similar to the preimage.
          </p>
        </div>
        <ul className={m.cards}>
          {DILATIONS.map((c) => (
            <MapCard key={c.id} card={c} />
          ))}
        </ul>
      </div>
    </figure>
  );
}

function MapCard({ card }: { card: Card }) {
  const [playing, setPlaying] = useState(false);
  return (
    <li
      className={m.card}
      data-playing={playing}
      onPointerEnter={() => setPlaying(true)}
      onPointerLeave={() => setPlaying(false)}
      onFocus={() => setPlaying(true)}
      onBlur={() => setPlaying(false)}
    >
      <MiniMove card={card} playing={playing} />
      <a className={m.name} href={card.href}>
        {card.name}
      </a>
      <p className={m.needs}>
        <span className={m.key}>Needs</span> {card.needs}
      </p>
      <p className={m.rule}>
        <Tex tex={card.rule} />
        <span className={m.ruleNote}>{card.ruleNote}</span>
      </p>
      <dl className={m.keeps}>
        {card.keeps.map((k) => (
          <div key={k.label} data-changed={k.changed ? '' : undefined}>
            <dt>{k.label}</dt>
            <dd>
              <Icon name={k.changed ? 'cross' : 'check'} size={14} />
              {k.value}
            </dd>
          </div>
        ))}
      </dl>
    </li>
  );
}

const MOVE = 1500; // ms per step
const HOLD_START = 450;
const HOLD_END = 1100;
const pointsAttr = (pts: Vec[]) => pts.map((p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`).join(' ');

/** A small plane with the preimage, the image, and the moving copy while the card is played. */
function MiniMove({ card, playing }: { card: Card; playing: boolean }) {
  const reducedMotion = useReducedMotion();
  const moving = useRef<SVGPolygonElement>(null);
  const whole = compose(...card.steps.map(specToAffine));
  const img = applyAll(whole, card.pre);

  useEffect(() => {
    const el = moving.current;
    if (!el) return;
    if (!playing || reducedMotion) {
      el.setAttribute('points', pointsAttr(img));
      return;
    }
    const n = card.steps.length;
    const period = HOLD_START + n * MOVE + HOLD_END;
    const begin = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const local = (now - begin) % period;
      const u = Math.min(n, Math.max(0, (local - HOLD_START) / MOVE));
      const i = Math.min(n - 1, Math.floor(u));
      const e = easeInOutCubic(u - i);
      const done = i === 0 ? IDENTITY : compose(...card.steps.slice(0, i).map(specToAffine));
      const T = compose(done, frameAt(card.steps[i], e).T);
      el.setAttribute('points', pointsAttr(applyAll(T, card.pre)));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // the card's data never changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, reducedMotion]);

  return (
    <svg className={m.plane} viewBox="-4.5 -3 9 6" role="img" aria-label={`${card.name}: a small letter F and its image.`}>
      <g transform="scale(1 -1)">
        {Array.from({ length: 9 }, (_, i) => i - 4).map((x) => (
          <line key={`x${x}`} className={m.grid} x1={x} y1={-3} x2={x} y2={3} />
        ))}
        {Array.from({ length: 7 }, (_, i) => i - 3).map((y) => (
          <line key={`y${y}`} className={m.grid} x1={-4.5} y1={y} x2={4.5} y2={y} />
        ))}
        <Marks card={card} img={img} />
        <polygon className={m.pre} points={pointsAttr(card.pre)} />
        <polygon className={m.img} points={pointsAttr(img)} />
        <polygon ref={moving} className={m.moving} points={pointsAttr(img)} />
      </g>
    </svg>
  );
}

/** What the move needs, drawn in pencil: the vector, the center, the mirror or the rays. */
function Marks({ card, img }: { card: Card; img: Vec[] }): ReactNode {
  switch (card.marks) {
    case 'vector': {
      const s = card.steps[0];
      if (s.op !== 'translate') return null;
      const p = card.pre[0];
      return <Vector from={p} to={{ x: p.x + s.a, y: p.y + s.b }} />;
    }
    case 'center':
      return <Center at={card.center!} />;
    case 'mirrorY':
      return <line className={m.mirror} x1={0} y1={-3} x2={0} y2={3} />;
    case 'mirrorX':
      return (
        <>
          <line className={m.mirror} x1={-4.5} y1={0} x2={4.5} y2={0} />
          <Vector from={{ x: -1.6, y: -2.7 }} to={{ x: 2.4, y: -2.7 }} />
        </>
      );
    case 'rays': {
      const c = card.center!;
      const far = [0, 9].map((i) => {
        const a = card.pre[i];
        const b = img[i];
        // the ray from C through the vertex, long enough to pass both A and A′
        const t = Math.max(Math.hypot(a.x - c.x, a.y - c.y), Math.hypot(b.x - c.x, b.y - c.y));
        const d = Math.hypot(a.x - c.x, a.y - c.y) || 1;
        const sgn = (b.x - c.x) * (a.x - c.x) + (b.y - c.y) * (a.y - c.y) < 0 ? -1 : 1;
        return { a, end: { x: c.x + ((a.x - c.x) / d) * t * 1.08, y: c.y + ((a.y - c.y) / d) * t * 1.08 }, back: sgn < 0 ? b : null };
      });
      return (
        <>
          {far.map((r, i) => (
            <line key={i} className={m.ray} x1={r.back ? r.back.x : c.x} y1={r.back ? r.back.y : c.y} x2={r.end.x} y2={r.end.y} />
          ))}
          <Center at={c} />
        </>
      );
    }
  }
}

function Center({ at: c }: { at: Vec }) {
  return (
    <g className={m.center}>
      <line x1={c.x - 0.28} y1={c.y} x2={c.x + 0.28} y2={c.y} />
      <line x1={c.x} y1={c.y - 0.28} x2={c.x} y2={c.y + 0.28} />
      <circle cx={c.x} cy={c.y} r={0.09} />
    </g>
  );
}

function Vector({ from, to }: { from: Vec; to: Vec }) {
  const ang = Math.atan2(to.y - from.y, to.x - from.x);
  const h = 0.32;
  const head = [
    to,
    { x: to.x - h * Math.cos(ang - 0.42), y: to.y - h * Math.sin(ang - 0.42) },
    { x: to.x - h * Math.cos(ang + 0.42), y: to.y - h * Math.sin(ang + 0.42) },
  ];
  return (
    <g className={m.vector}>
      <line x1={from.x} y1={from.y} x2={to.x - 0.2 * Math.cos(ang)} y2={to.y - 0.2 * Math.sin(ang)} />
      <polygon points={pointsAttr(head)} />
    </g>
  );
}
