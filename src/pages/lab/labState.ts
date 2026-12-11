/**
 * The Lab's state, its reducer, and how it is written into the URL
 * (so that a link opens exactly the same demo).
 *
 *   #/lab?shape=F&op=rotate&angle=90&cx=0&cy=0
 */
import { SHAPES, type ShapeId } from '../../content/shapes';
import { parseNumber } from '../../math/parse';
import type { LineSpec, Op, TransformSpec } from '../../math/transforms';
import type { ReflectMode, DilateMode } from '../../math/interpolate';
import type { Vec } from '../../math/vec';

export type LineKind = LineSpec['kind'];

export interface ShowState {
  grid: boolean;
  labels: boolean;
  coords: boolean;
  construction: boolean;
  trail: boolean;
  mapping: boolean;
  hatch: boolean;
}

export interface LabState {
  shape: ShapeId;
  pts: Vec[];
  /** How many primes the preimage labels carry (after "use image as new preimage"). */
  gen: number;
  op: Op;
  // translation vector (a, b)
  a: number;
  b: number;
  // rotation angle in degrees (+ = counterclockwise)
  angle: number;
  // center shared by rotation and dilation
  center: Vec;
  // line of reflection
  line: LineKind;
  h: number;
  m: number;
  c: number;
  p1: Vec;
  p2: Vec;
  reflectMode: ReflectMode;
  // dilation
  k: number;
  dilateMode: DilateMode;
  show: ShowState;
  // drawing a custom polygon
  drawing: boolean;
  draft: Vec[];
}

export const DEFAULT_SHOW: ShowState = {
  grid: true,
  labels: true,
  coords: false,
  construction: true,
  trail: false,
  mapping: false,
  hatch: false,
};

export const DEFAULT_STATE: LabState = {
  shape: 'triangle',
  pts: SHAPES.triangle.pts,
  gen: 0,
  op: 'rotate',
  a: 4,
  b: -3,
  angle: 90,
  center: { x: 0, y: 0 },
  line: 'y-axis',
  h: 2,
  m: 0.5,
  c: 1,
  p1: { x: -2, y: -3 },
  p2: { x: 3, y: 4 },
  reflectMode: 'fold',
  k: 2,
  dilateMode: 'direct',
  show: DEFAULT_SHOW,
  drawing: false,
  draft: [],
};

export const lineSpecOf = (s: LabState): LineSpec => {
  switch (s.line) {
    case 'x=h':
      return { kind: 'x=h', h: s.h };
    case 'y=h':
      return { kind: 'y=h', h: s.h };
    case 'mx+c':
      return { kind: 'mx+c', m: s.m, c: s.c };
    case 'two-points':
      return { kind: 'two-points', p: s.p1, q: s.p2 };
    default:
      return { kind: s.line } as LineSpec;
  }
};

/** The transformation the user has chosen. */
export const specOf = (s: LabState): TransformSpec => {
  switch (s.op) {
    case 'translate':
      return { op: 'translate', a: s.a, b: s.b };
    case 'rotate':
      return { op: 'rotate', angle: s.angle, center: s.center };
    case 'reflect':
      return { op: 'reflect', line: lineSpecOf(s) };
    case 'dilate':
      return { op: 'dilate', k: s.k, center: s.center };
  }
};

/** A key that changes exactly when the chosen transformation changes. */
export const specKey = (s: LabState): string => JSON.stringify(specOf(s));

export type Action =
  | { type: 'set'; patch: Partial<LabState> }
  | { type: 'shape'; shape: ShapeId }
  | { type: 'movePoint'; index: number; p: Vec }
  | { type: 'show'; key: keyof ShowState; value?: boolean }
  | { type: 'chain'; pts: Vec[] }
  | { type: 'draftAdd'; p: Vec }
  | { type: 'draftFinish' }
  | { type: 'draftCancel' };

export function reducer(s: LabState, a: Action): LabState {
  switch (a.type) {
    case 'set':
      return { ...s, ...a.patch };
    case 'shape':
      if (a.shape === 'custom') return { ...s, shape: 'custom', drawing: true, draft: [] };
      return { ...s, shape: a.shape, pts: SHAPES[a.shape].pts, gen: 0, drawing: false, draft: [] };
    case 'movePoint': {
      const pts = s.pts.slice();
      pts[a.index] = a.p;
      return { ...s, pts };
    }
    case 'show':
      return { ...s, show: { ...s.show, [a.key]: a.value ?? !s.show[a.key] } };
    case 'chain':
      return { ...s, pts: a.pts, gen: s.gen + 1 };
    case 'draftAdd': {
      const last = s.draft[s.draft.length - 1];
      if (last && last.x === a.p.x && last.y === a.p.y) return s; // a double-click adds the same point twice
      return { ...s, draft: [...s.draft, a.p] };
    }
    case 'draftFinish':
      if (s.draft.length < 3) return s;
      return { ...s, pts: s.draft, gen: 0, drawing: false, draft: [], shape: 'custom' };
    case 'draftCancel':
      return { ...s, drawing: false, draft: [], shape: s.shape === 'custom' && s.pts.length === 0 ? 'triangle' : s.shape };
  }
}

/* ------------------------------------------------------------------ */
/* URL encoding                                                        */
/* ------------------------------------------------------------------ */

const n = (x: number) => String(Math.round(x * 1e6) / 1e6);
const encPt = (p: Vec) => `${n(p.x)},${n(p.y)}`;
const decPt = (s: string | null): Vec | null => {
  if (!s) return null;
  const [x, y] = s.split(',').map((t) => parseNumber(t));
  return x === null || y === null || x === undefined || y === undefined ? null : { x, y };
};
const samePts = (a: Vec[], b: Vec[]) => a.length === b.length && a.every((p, i) => p.x === b[i].x && p.y === b[i].y);

const SHOW_KEYS: (keyof ShowState)[] = ['grid', 'labels', 'coords', 'construction', 'trail', 'mapping', 'hatch'];

export const toQuery = (s: LabState): URLSearchParams => {
  const q = new URLSearchParams();
  q.set('shape', s.shape);
  const isDefaultPts = s.shape !== 'custom' && samePts(s.pts, SHAPES[s.shape].pts);
  if (!isDefaultPts) q.set('pts', s.pts.map(encPt).join(';'));
  if (s.gen) q.set('gen', String(s.gen));
  q.set('op', s.op);
  switch (s.op) {
    case 'translate':
      q.set('a', n(s.a));
      q.set('b', n(s.b));
      break;
    case 'rotate':
      q.set('angle', n(s.angle));
      q.set('cx', n(s.center.x));
      q.set('cy', n(s.center.y));
      break;
    case 'reflect':
      q.set('line', s.line);
      if (s.line === 'x=h' || s.line === 'y=h') q.set('h', n(s.h));
      if (s.line === 'mx+c') {
        q.set('m', n(s.m));
        q.set('c', n(s.c));
      }
      if (s.line === 'two-points') {
        q.set('p1', encPt(s.p1));
        q.set('p2', encPt(s.p2));
      }
      if (s.reflectMode !== 'fold') q.set('mode', s.reflectMode);
      break;
    case 'dilate':
      q.set('k', n(s.k));
      q.set('cx', n(s.center.x));
      q.set('cy', n(s.center.y));
      if (s.dilateMode !== 'direct') q.set('mode', s.dilateMode);
      break;
  }
  const show = SHOW_KEYS.filter((k) => s.show[k]).join('.');
  if (show !== SHOW_KEYS.filter((k) => DEFAULT_SHOW[k]).join('.')) q.set('show', show || 'none');
  return q;
};

export const fromQuery = (q: URLSearchParams): LabState => {
  const s: LabState = { ...DEFAULT_STATE, show: { ...DEFAULT_SHOW } };
  const num = (key: string): number | null => {
    const v = q.get(key);
    return v === null ? null : parseNumber(v);
  };
  const shape = q.get('shape') as ShapeId | null;
  if (shape && (shape === 'custom' || shape in SHAPES)) {
    s.shape = shape;
    if (shape !== 'custom') s.pts = SHAPES[shape].pts;
  }
  const pts = q.get('pts');
  if (pts) {
    const list = pts.split(';').map(decPt);
    if (list.length >= 3 && list.every(Boolean)) s.pts = list as Vec[];
  } else if (s.shape === 'custom') {
    s.shape = 'triangle';
  }
  const gen = num('gen');
  if (gen !== null && gen >= 0 && gen < 10) s.gen = Math.round(gen);
  const op = q.get('op');
  if (op === 'translate' || op === 'rotate' || op === 'reflect' || op === 'dilate') s.op = op;
  const set = (key: string, f: (v: number) => void) => {
    const v = num(key);
    if (v !== null && Number.isFinite(v)) f(v);
  };
  set('a', (v) => (s.a = v));
  set('b', (v) => (s.b = v));
  set('angle', (v) => (s.angle = v));
  set('cx', (v) => (s.center = { ...s.center, x: v }));
  set('cy', (v) => (s.center = { ...s.center, y: v }));
  set('h', (v) => (s.h = v));
  set('m', (v) => (s.m = v));
  set('c', (v) => (s.c = v));
  set('k', (v) => {
    if (v !== 0) s.k = v;
  });
  const line = q.get('line') as LineKind | null;
  const kinds: LineKind[] = ['x-axis', 'y-axis', 'y=x', 'y=-x', 'x=h', 'y=h', 'mx+c', 'two-points'];
  if (line && kinds.includes(line)) s.line = line;
  const p1 = decPt(q.get('p1'));
  const p2 = decPt(q.get('p2'));
  if (p1) s.p1 = p1;
  if (p2) s.p2 = p2;
  const mode = q.get('mode');
  if (mode === 'flip') s.reflectMode = 'flip';
  if (mode === 'composition') s.dilateMode = 'composition';
  const show = q.get('show');
  if (show) {
    const on = new Set(show.split('.'));
    for (const k of SHOW_KEYS) s.show[k] = on.has(k);
  }
  return s;
};
