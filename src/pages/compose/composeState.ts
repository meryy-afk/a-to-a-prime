/**
 * State of the Composition studio: a preimage and up to four transformations
 * done one after another. compose(T1, T2, T3) means "first T1, then T2, then T3".
 * The state is written into the link, so a composition can be shared.
 */
import { compose, IDENTITY, type Affine } from '../../math/affine';
import { specToAffine, type LineSpec, type TransformSpec } from '../../math/transforms';
import type { Vec } from '../../math/vec';

export const MAX_STEPS = 4;

export type LineChoice = 'x-axis' | 'y-axis' | 'y=x' | 'y=-x' | 'x=h' | 'y=h' | 'mx+c';

export interface ComposeState {
  pts: Vec[];
  steps: TransformSpec[];
}

export const TRIANGLE: Vec[] = [
  { x: 1, y: 1 },
  { x: 5, y: 2 },
  { x: 2, y: 4 },
];

export interface Preset {
  id: string;
  label: string;
  state: ComposeState;
}

const O: Vec = { x: 0, y: 0 };

export const PRESETS: Preset[] = [
  {
    id: 'example-7',
    label: 'Example 7',
    state: {
      pts: [
        { x: 1, y: 2 },
        { x: 1, y: 4 },
        { x: -3, y: 4 },
      ],
      steps: [
        { op: 'rotate', angle: 90, center: O },
        { op: 'reflect', line: { kind: 'y-axis' } },
      ],
    },
  },
  {
    id: 'crossing-mirrors',
    label: 'Two crossing mirrors',
    state: {
      pts: [
        { x: 3, y: 1 },
        { x: 5, y: 1.5 },
        { x: 3.5, y: 2.5 },
      ],
      steps: [
        { op: 'reflect', line: { kind: 'x-axis' } },
        { op: 'reflect', line: { kind: 'y=x' } },
      ],
    },
  },
  {
    id: 'parallel-mirrors',
    label: 'Two parallel mirrors',
    state: {
      pts: [
        { x: -3, y: 1 },
        { x: -1, y: 1.5 },
        { x: -2.5, y: 3 },
      ],
      steps: [
        { op: 'reflect', line: { kind: 'x=h', h: 1 } },
        { op: 'reflect', line: { kind: 'x=h', h: 4 } },
      ],
    },
  },
  {
    id: 'glide',
    label: 'Glide reflection',
    state: {
      pts: TRIANGLE,
      steps: [
        { op: 'translate', a: 5, b: 0 },
        { op: 'reflect', line: { kind: 'x-axis' } },
      ],
    },
  },
  {
    id: 'dilate-back',
    label: 'Dilation by 2, then by 1/2',
    state: {
      pts: TRIANGLE,
      steps: [
        { op: 'dilate', k: 2, center: O },
        { op: 'dilate', k: 0.5, center: O },
      ],
    },
  },
  {
    id: 'four-quarter-turns',
    label: 'Rotation by 90° four times',
    state: {
      pts: TRIANGLE,
      steps: [0, 1, 2, 3].map(() => ({ op: 'rotate', angle: 90, center: O }) as TransformSpec),
    },
  },
];

export const DEFAULT_STATE: ComposeState = PRESETS[0].state;

/** The whole composition as one affine map: first step 1, then step 2, and so on. */
export const totalAffine = (steps: TransformSpec[]): Affine => (steps.length ? compose(...steps.map(specToAffine)) : IDENTITY);

/** The maps after 0, 1, 2, … steps (the first one is the identity). */
export const prefixAffines = (steps: TransformSpec[]): Affine[] => {
  const out: Affine[] = [IDENTITY];
  steps.forEach((s, i) => out.push(compose(out[i], specToAffine(s))));
  return out;
};

export const lineChoice = (l: LineSpec): LineChoice => (l.kind === 'two-points' ? 'x-axis' : l.kind);

export const lineFromChoice = (c: LineChoice, prev: LineSpec): LineSpec => {
  const h = prev.kind === 'x=h' || prev.kind === 'y=h' ? prev.h : 2;
  switch (c) {
    case 'x=h':
      return { kind: 'x=h', h };
    case 'y=h':
      return { kind: 'y=h', h };
    case 'mx+c':
      return prev.kind === 'mx+c' ? prev : { kind: 'mx+c', m: 1, c: 1 };
    default:
      return { kind: c };
  }
};

/* ------------------------------------------------------------------ */
/* The link: #/compose?pts=1,2;1,4&s=r,90,0,0|f,y-axis                 */
/* ------------------------------------------------------------------ */

const n = (x: number) => String(Math.round(x * 1e6) / 1e6);

const encodeStep = (s: TransformSpec): string => {
  switch (s.op) {
    case 'translate':
      return `t,${n(s.a)},${n(s.b)}`;
    case 'rotate':
      return `r,${n(s.angle)},${n(s.center.x)},${n(s.center.y)}`;
    case 'dilate':
      return `d,${n(s.k)},${n(s.center.x)},${n(s.center.y)}`;
    case 'reflect': {
      const l = s.line;
      if (l.kind === 'x=h' || l.kind === 'y=h') return `f,${l.kind},${n(l.h)}`;
      if (l.kind === 'mx+c') return `f,mx+c,${n(l.m)},${n(l.c)}`;
      if (l.kind === 'two-points') return `f,x-axis`;
      return `f,${l.kind}`;
    }
  }
};

const num = (x: string | undefined, fallback: number) => {
  const v = Number(x);
  return Number.isFinite(v) ? v : fallback;
};

const decodeStep = (code: string): TransformSpec | null => {
  const [op, ...a] = code.split(',');
  switch (op) {
    case 't':
      return { op: 'translate', a: num(a[0], 0), b: num(a[1], 0) };
    case 'r':
      return { op: 'rotate', angle: num(a[0], 90), center: { x: num(a[1], 0), y: num(a[2], 0) } };
    case 'd': {
      const k = num(a[0], 2);
      return { op: 'dilate', k: k === 0 ? 2 : k, center: { x: num(a[1], 0), y: num(a[2], 0) } };
    }
    case 'f': {
      const kind = a[0];
      if (kind === 'x=h' || kind === 'y=h') return { op: 'reflect', line: { kind, h: num(a[1], 0) } };
      if (kind === 'mx+c') return { op: 'reflect', line: { kind: 'mx+c', m: num(a[1], 1), c: num(a[2], 0) } };
      if (kind === 'x-axis' || kind === 'y-axis' || kind === 'y=x' || kind === 'y=-x') return { op: 'reflect', line: { kind } };
      return null;
    }
    default:
      return null;
  }
};

export const toQuery = (s: ComposeState): URLSearchParams => {
  const q = new URLSearchParams();
  q.set('pts', s.pts.map((p) => `${n(p.x)},${n(p.y)}`).join(';'));
  q.set('s', s.steps.map(encodeStep).join('|'));
  return q;
};

export const fromQuery = (q: URLSearchParams): ComposeState => {
  const preset = PRESETS.find((p) => p.id === q.get('preset'));
  if (preset) return preset.state;
  const ptsRaw = q.get('pts');
  const sRaw = q.get('s');
  if (!ptsRaw || !sRaw) return DEFAULT_STATE;
  const pts = ptsRaw
    .split(';')
    .map((p) => p.split(',').map(Number))
    .filter((a) => a.length === 2 && a.every(Number.isFinite))
    .map(([x, y]) => ({ x, y }));
  const steps = sRaw
    .split('|')
    .map(decodeStep)
    .filter((s): s is TransformSpec => s !== null)
    .slice(0, MAX_STEPS);
  if (pts.length < 3 || steps.length === 0) return DEFAULT_STATE;
  return { pts, steps };
};
