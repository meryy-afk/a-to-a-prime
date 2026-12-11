/**
 * Textbook fixtures (brief, section 15.1). Every one must pass.
 */
import { describe, expect, it } from 'vitest';
import { apply, applyAll, compose } from './affine';
import { classify } from './classify';
import { ferris } from './ferris';
import {
  dilate,
  reflect,
  rotate,
  slopeIntercept,
  throughPoints,
  translate,
  verticalLine,
  xAxis,
  yAxis,
  yEqualsMinusX,
  yEqualsX,
  horizontalLine,
} from './transforms';
import { signedArea, vec, type Vec } from './vec';

const P = (x: number, y: number): Vec => vec(x, y);

/** Expect a point to equal (x, y) within 1e-9. */
const expectPoint = (p: Vec, x: number, y: number) => {
  expect(p.x).toBeCloseTo(x, 9);
  expect(p.y).toBeCloseTo(y, 9);
};

describe('translation (x − 5, y − 3), textbook Example 2 (E corrected to (3, 1))', () => {
  const T = translate(-5, -3);
  it.each([
    [1, 2, -4, -1],
    [3, 1, -2, -2],
    [4, -1, -1, -4],
    [2, 0, -3, -3],
  ])('(%d, %d) → (%d, %d)', (x, y, ex, ey) => expectPoint(apply(T, P(x, y)), ex, ey));
});

describe('rotation 90° counterclockwise about O, textbook Example 4', () => {
  const T = rotate(90);
  it.each([
    [2, -2, 2, 2],
    [4, 1, -1, 4],
    [5, 1, -1, 5],
    [5, -1, 1, 5],
  ])('(%d, %d) → (%d, %d)', (x, y, ex, ey) => expectPoint(apply(T, P(x, y)), ex, ey));
});

describe('other rotations, Problems 19 to 21', () => {
  it('P(2, −2), 90° counterclockwise → (2, 2)', () => expectPoint(apply(rotate(90), P(2, -2)), 2, 2));
  it('B(−3, 2), 270° clockwise → (−2, −3)', () => expectPoint(apply(rotate(-270), P(-3, 2)), -2, -3));
  it('J(1, 6), 180° → (−1, −6)', () => expectPoint(apply(rotate(180), P(1, 6)), -1, -6));
  it('270° clockwise is the same as 90° counterclockwise', () => {
    const q = apply(rotate(90), P(3, 7));
    expectPoint(apply(rotate(-270), P(3, 7)), q.x, q.y);
  });
  it('rotation about a center that is not O: (3, 1) by 90° about (1, 1) → (1, 3)', () =>
    expectPoint(apply(rotate(90, P(1, 1)), P(3, 1)), 1, 3));
});

describe('reflection in the y-axis, Example 6a', () => {
  const T = reflect(yAxis());
  it.each([
    [1, 2, -1, 2],
    [1, 4, -1, 4],
    [3, 3, -3, 3],
  ])('(%d, %d) → (%d, %d)', (x, y, ex, ey) => expectPoint(apply(T, P(x, y)), ex, ey));
});

describe('reflection in the x-axis', () => {
  const T = reflect(xAxis());
  it('T(−5, 4) → (−5, −4)', () => expectPoint(apply(T, P(-5, 4)), -5, -4));
  it('B(6, 4) → (6, −4)', () => expectPoint(apply(T, P(6, 4)), 6, -4));
});

describe('reflection in y = x, Example 6b', () => {
  const T = reflect(yEqualsX());
  it.each([
    [2, 0, 0, 2],
    [2, 2, 2, 2],
    [5, 2, 2, 5],
    [5, 1, 1, 5],
  ])('(%d, %d) → (%d, %d)', (x, y, ex, ey) => expectPoint(apply(T, P(x, y)), ex, ey));
});

describe('other mirror lines', () => {
  it('y = −x: (2, 5) → (−5, −2)', () => expectPoint(apply(reflect(yEqualsMinusX()), P(2, 5)), -5, -2));
  it('x = 3: (1, 4) → (5, 4)', () => expectPoint(apply(reflect(verticalLine(3)), P(1, 4)), 5, 4));
  it('y = −1: (2, 3) → (2, −5)', () => expectPoint(apply(reflect(horizontalLine(-1)), P(2, 3)), 2, -5));
  it('y = 2x: (5, 0) → (−3, 4)', () => expectPoint(apply(reflect(slopeIntercept(2, 0)), P(5, 0)), -3, 4));
  it('through (0, 1) and (1, 2), i.e. y = x + 1: (3, 0) → (−1, 4)', () => {
    const l = throughPoints(P(0, 1), P(1, 2))!;
    expectPoint(apply(reflect(l), P(3, 0)), -1, 4);
  });
  it('a point on the mirror is its own image', () => expectPoint(apply(reflect(yEqualsX()), P(-4, -4)), -4, -4));
});

describe('composition: rotate 90° about O, then reflect in the y-axis (Example 7)', () => {
  const r = rotate(90);
  const m = reflect(yAxis());
  const T = compose(r, m);
  it.each([
    [1, 2, -2, 1, 2, 1],
    [1, 4, -4, 1, 4, 1],
    [-3, 4, -4, -3, 4, -3],
  ])('(%d, %d) → (%d, %d) → (%d, %d)', (x, y, x1, y1, x2, y2) => {
    expectPoint(apply(r, P(x, y)), x1, y1);
    expectPoint(apply(T, P(x, y)), x2, y2);
  });
  it('classify says: Reflection in the line y = x', () => {
    expect(classify(T).sentence).toBe('Reflection in the line y = x');
  });
});

describe('dilation with center O', () => {
  it.each([
    [2, 1, 1, 2, 2],
    [2, 4, 0, 8, 0],
    [2, 3, 5, 6, 10],
    [1 / 4, -4, 4, -1, 1],
    [1 / 4, 8, 4, 2, 1],
    [1 / 4, -8, -4, -2, -1],
    [5, 0, -2, 0, -10],
    [5, 0, 1, 0, 5],
    [5, -2, -1, -10, -5],
    [-1 / 3, 0, 3, 0, -1],
    [-1 / 3, 6, 0, -2, 0],
    [-1 / 3, 0, -3, 0, 1],
  ])('k = %d: (%d, %d) → (%d, %d)', (k, x, y, ex, ey) => expectPoint(apply(dilate(k), P(x, y)), ex, ey));
  it('center not O: k = 2 about (1, 1) sends (3, 2) to (5, 3)', () =>
    expectPoint(apply(dilate(2, P(1, 1)), P(3, 2)), 5, 3));
});

describe('classifier', () => {
  it('reflections in lines through O at 0° and 30° → rotation by 60° about O', () => {
    const l0 = throughPoints(P(0, 0), P(1, 0))!;
    const l30 = throughPoints(P(0, 0), P(Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)))!;
    const c = classify(compose(reflect(l0), reflect(l30)));
    expect(c.kind).toBe('rotation');
    if (c.kind === 'rotation') {
      expect(c.angle).toBeCloseTo(60, 9);
      expectPoint(c.center, 0, 0);
    }
    expect(c.sentence).toBe('Rotation by 60° counterclockwise about O');
  });
  it('reflections in x = 1, then x = 4 → translation by (6, 0)', () => {
    const c = classify(compose(reflect(verticalLine(1)), reflect(verticalLine(4))));
    expect(c.kind).toBe('translation');
    if (c.kind === 'translation') expectPoint(c.vector, 6, 0);
  });
  it('dilation by 2 then by 1/2, same center → identity', () => {
    const C = P(3, -1);
    expect(classify(compose(dilate(2, C), dilate(0.5, C))).kind).toBe('identity');
  });
  it('rotation 90° four times → identity', () => {
    const r = rotate(90, P(2, 1));
    expect(classify(compose(r, r, r, r)).kind).toBe('identity');
  });
  it('a reflection then a translation along the mirror → glide reflection', () => {
    const c = classify(compose(reflect(xAxis()), translate(4, 0)));
    expect(c.kind).toBe('glide-reflection');
    if (c.kind === 'glide-reflection') expectPoint(c.vector, 4, 0);
  });
  it('a dilation about (1, 2) is recognised with its center', () => {
    const c = classify(dilate(-2, P(1, 2)));
    expect(c.kind).toBe('dilation');
    if (c.kind === 'dilation') {
      expect(c.k).toBeCloseTo(-2, 9);
      expectPoint(c.center, 1, 2);
    }
  });
  it('rotation about (2, 3) is found again from its matrix', () => {
    const c = classify(rotate(-90, P(2, 3)));
    expect(c.kind).toBe('rotation');
    if (c.kind === 'rotation') {
      expect(c.angle).toBeCloseTo(-90, 9);
      expectPoint(c.center, 2, 3);
    }
  });
  it('a half-turn is named as a rotation by 180°', () => {
    expect(classify(dilate(-1)).kind).toBe('rotation');
  });
});

describe('Ferris wheel (π = 3.14), Example 5', () => {
  it('75 s → 45°, position ≈ (23, 23)', () => {
    const f = ferris(75, { pi: 3.14 });
    expect(f.angle).toBeCloseTo(45, 9);
    expect(Math.round(f.position.x)).toBe(23);
    expect(Math.round(f.position.y)).toBe(23);
  });
  it('realistic start at the bottom → ≈ (23, −23)', () => {
    const f = ferris(75, { pi: 3.14, startDeg: -90 });
    expect(Math.round(f.position.x)).toBe(23);
    expect(Math.round(f.position.y)).toBe(-23);
  });
  it('20 seats are 18° apart', () => expect(360 / 20).toBe(18));
});

describe('orientation (sign of the signed area)', () => {
  const tri = [P(1, 1), P(5, 2), P(2, 4)];
  const s0 = Math.sign(signedArea(tri));
  it('kept by a rotation', () => expect(Math.sign(signedArea(applyAll(rotate(73, P(2, -1)), tri)))).toBe(s0));
  it('kept by a dilation with k = −2', () => expect(Math.sign(signedArea(applyAll(dilate(-2, P(1, 0)), tri)))).toBe(s0));
  it('reversed by a reflection', () => expect(Math.sign(signedArea(applyAll(reflect(yEqualsX()), tri)))).toBe(-s0));
  it('area is multiplied by k² under a dilation', () =>
    expect(signedArea(applyAll(dilate(-3), tri))).toBeCloseTo(9 * signedArea(tri), 9));
});
