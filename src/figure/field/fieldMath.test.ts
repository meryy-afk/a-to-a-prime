import { describe, expect, it } from 'vitest';
import { ambientSteps, applyStep, latticeSubset, mulberry32, wrap, type AmbientMode } from './fieldMath';

const MODES: AmbientMode[] = ['cycle', 'translate', 'rotate', 'reflect', 'compose', 'dilate'];
const H = 12;
const isWhole = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;

describe('the field behind the page', () => {
  it('keeps only whole points, inside the box', () => {
    const pts = latticeSubset(mulberry32(1), { xmin: -3.5, xmax: 3.5, ymin: -2, ymax: 2 }, 1);
    expect(pts).toHaveLength(7 * 5);
    expect(pts.every((p) => isWhole(p.x) && isWhole(p.y) && Math.abs(p.x) <= 3 && Math.abs(p.y) <= 2)).toBe(true);
  });

  it('wraps a point into the square from −H to H', () => {
    expect(wrap({ x: 13, y: -13 }, H)).toEqual({ x: -11, y: 11 });
    expect(wrap({ x: 12, y: 0 }, H)).toEqual({ x: -12, y: 0 });
    expect(wrap({ x: 3, y: -4 }, H)).toEqual({ x: 3, y: -4 });
  });

  it('every step sends whole points to whole points, and the dots stay in the square', () => {
    const start = latticeSubset(mulberry32(2), { xmin: -H, xmax: H - 1, ymin: -H, ymax: H - 1 }, 0.3);
    for (const mode of MODES) {
      let pts = start;
      for (let n = 0; n < 12; n++) {
        for (const step of ambientSteps(mode, n)) pts = applyStep(step, pts, H);
        expect(pts.every((p) => isWhole(p.x) && isWhole(p.y))).toBe(true);
        expect(pts.every((p) => p.x >= -H && p.x < H && p.y >= -H && p.y < H)).toBe(true);
      }
      // no two dots ever land on the same place: every step is one-to-one on the square
      expect(new Set(pts.map((p) => `${p.x},${p.y}`)).size).toBe(start.length);
    }
  });

  it('a dilation by 2 is always followed by 1/2, so the dots come back', () => {
    const start = [
      { x: 3, y: 1 },
      { x: -5, y: 4 },
    ];
    const steps = ambientSteps('dilate', 0);
    expect(steps.map((s) => (s.spec.op === 'dilate' ? s.spec.k : 0))).toEqual([2, 0.5]);
    let pts = start;
    for (const s of steps) pts = applyStep(s, pts, H);
    expect(pts).toEqual(start);
  });
});
