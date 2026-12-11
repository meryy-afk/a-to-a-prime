/**
 * Animation property tests (brief, section 15.2): the in-between frames are honest.
 */
import { describe, expect, it } from 'vitest';
import { apply } from './affine';
import { durationFor, easeInOutCubic, easeOutCubic, frameAt, retargetPath } from './interpolate';
import { dilate, footOnLine, lineFromSpec, rotate, specToAffine, type LineSpec, type TransformSpec } from './transforms';
import { cross, dist, dot, midpoint, sub, vec, type Vec } from './vec';

const pts: Vec[] = [vec(1, 1), vec(5, 2), vec(2, 4), vec(-3, 0.5)];
const ts = Array.from({ length: 41 }, (_, i) => i / 40);

describe('easing never overshoots', () => {
  it('easeInOutCubic stays in [0, 1], is monotone, and hits 0, ½, 1', () => {
    let prev = -1;
    for (const t of ts) {
      const e = easeInOutCubic(t);
      expect(e).toBeGreaterThanOrEqual(0);
      expect(e).toBeLessThanOrEqual(1);
      expect(e).toBeGreaterThanOrEqual(prev);
      prev = e;
    }
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5, 12);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(2)).toBe(1);
  });
});

describe('rotation: |P(t) − C| stays constant', () => {
  const spec: TransformSpec = { op: 'rotate', angle: 180, center: vec(2, -1) };
  it.each(pts.map((p) => [p]))('for %o', (p) => {
    const r0 = dist(p, spec.center);
    for (const t of ts) {
      const q = apply(frameAt(spec, easeInOutCubic(t)).T, p);
      expect(dist(q, spec.center)).toBeCloseTo(r0, 9);
    }
  });
  it('ends exactly at the image', () => {
    const q = apply(frameAt(spec, 1).T, vec(3, 4));
    const img = apply(rotate(180, spec.center), vec(3, 4));
    expect(dist(q, img)).toBeLessThan(1e-9);
  });
});

describe('dilation: P(t) stays on the line through C and P', () => {
  for (const k of [2, 0.25, -1 / 3, -2]) {
    it(`k = ${k}`, () => {
      const spec: TransformSpec = { op: 'dilate', k, center: vec(1, -2) };
      for (const p of pts) {
        for (const t of ts) {
          const q = apply(frameAt(spec, easeInOutCubic(t)).T, p);
          // collinear: (P − C) × (P(t) − C) = 0
          expect(cross(sub(p, spec.center), sub(q, spec.center))).toBeCloseTo(0, 9);
        }
        expect(dist(apply(frameAt(spec, 1).T, p), apply(dilate(k, spec.center), p))).toBeLessThan(1e-9);
      }
    });
  }
  it('composition mode for k < 0 also ends at the image', () => {
    const spec: TransformSpec = { op: 'dilate', k: -2, center: vec(1, 1) };
    const q = apply(frameAt(spec, 1, { dilateMode: 'composition' }).T, vec(3, 2));
    expect(dist(q, apply(dilate(-2, vec(1, 1)), vec(3, 2)))).toBeLessThan(1e-9);
  });
});

describe('translation: every vertex has the same displacement at every t', () => {
  const spec: TransformSpec = { op: 'translate', a: -5, b: 3 };
  it('displacements agree', () => {
    for (const t of ts) {
      const T = frameAt(spec, easeInOutCubic(t)).T;
      const d0 = sub(apply(T, pts[0]), pts[0]);
      for (const p of pts) {
        const d = sub(apply(T, p), p);
        expect(d.x).toBeCloseTo(d0.x, 12);
        expect(d.y).toBeCloseTo(d0.y, 12);
      }
    }
  });
});

describe('fold reflection', () => {
  const lines: LineSpec[] = [
    { kind: 'x-axis' },
    { kind: 'y=x' },
    { kind: 'mx+c', m: 0.5, c: 1 },
    { kind: 'two-points', p: vec(-2, 3), q: vec(1, -1) },
  ];
  for (const ls of lines) {
    it(`mirror ${JSON.stringify(ls)}`, () => {
      const spec: TransformSpec = { op: 'reflect', line: ls };
      const line = lineFromSpec(ls)!;
      const R = specToAffine(spec);
      for (const p of pts) {
        const img = apply(R, p);
        // the midpoint of P and P′ is on the mirror
        const m = midpoint(p, img);
        expect(dot(line.n, m) - line.d).toBeCloseTo(0, 9);
        const foot = footOnLine(line, p);
        for (const t of ts) {
          const q = apply(frameAt(spec, easeInOutCubic(t)).T, p);
          // P(t) stays on the perpendicular from P to the mirror
          expect(cross(sub(q, p), line.n)).toBeCloseTo(0, 9);
        }
        // every point reaches the mirror at e = ½
        const half = apply(frameAt(spec, 0.5).T, p);
        expect(dist(half, foot)).toBeLessThan(1e-9);
      }
    });
  }
  it('flip 3D shows the back face after the halfway point and ends at the image', () => {
    const spec: TransformSpec = { op: 'reflect', line: { kind: 'y-axis' } };
    expect(frameAt(spec, 0.3, { reflectMode: 'flip' }).backFace).toBe(false);
    expect(frameAt(spec, 0.7, { reflectMode: 'flip' }).backFace).toBe(true);
    const q = apply(frameAt(spec, 1, { reflectMode: 'flip' }).T, vec(3, 2));
    expect(dist(q, vec(-3, 2))).toBeLessThan(1e-9);
  });
});

describe('durations follow the brief', () => {
  it('translation 600 ms + 90 ms per unit, at most 2000', () => {
    expect(durationFor({ op: 'translate', a: 3, b: 4 })).toBe(600 + 450);
    expect(durationFor({ op: 'translate', a: 30, b: 40 })).toBe(2000);
  });
  it('rotation 500 ms + 6 ms per degree, at most 2600', () => {
    expect(durationFor({ op: 'rotate', angle: 90, center: vec(0, 0) })).toBe(1040);
    expect(durationFor({ op: 'rotate', angle: -720, center: vec(0, 0) })).toBe(2600);
  });
  it('dilation k < 0 is 1200 ms, reflection 1200 ms', () => {
    expect(durationFor({ op: 'dilate', k: -2, center: vec(0, 0) })).toBe(1200);
    expect(durationFor({ op: 'reflect', line: { kind: 'x-axis' } })).toBe(1200);
  });
});

describe('re-targeting moves are honest too', () => {
  it('rotation 90° → 180° about the same center turns about that center', () => {
    const A0 = rotate(90, vec(1, 1));
    const A1 = rotate(180, vec(1, 1));
    const path = retargetPath(A0, A1);
    const p = vec(4, 3);
    const r = dist(p, vec(1, 1));
    for (const t of ts) expect(dist(apply(path(t), p), vec(1, 1))).toBeCloseTo(r, 9);
    expect(dist(apply(path(1), p), apply(A1, p))).toBeLessThan(1e-9);
  });
});
