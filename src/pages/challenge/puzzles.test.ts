import { describe, expect, it } from 'vitest';
import { generate, isRight, type Level } from './puzzles';

/** A small seeded random generator, so the test is repeatable. */
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

describe('Challenge puzzles', () => {
  it('every generated puzzle accepts its own answer', () => {
    const rng = seeded(7);
    for (const level of [1, 2, 3] as Level[]) {
      for (let i = 0; i < 150; i++) {
        const p = generate(level, rng);
        expect(isRight(p, p.answer)).toBe(true);
        for (const v of p.pre) expect(Number.isInteger(v.x) && Number.isInteger(v.y)).toBe(true);
      }
    }
  });
  it('an equivalent answer is accepted: 270° clockwise is 90° counterclockwise', () => {
    const p = { ...generate(1, seeded(1)) };
    const target = { op: 'rotate' as const, angle: 90, center: { x: 0, y: 0 } };
    const puzzle = { ...p, steps: [target], answer: target, target: { a: 0, b: -1, c: 1, d: 0, e: 0, f: 0 } };
    expect(isRight(puzzle, { op: 'rotate', angle: -270, center: { x: 0, y: 0 } })).toBe(true);
    expect(isRight(puzzle, { op: 'rotate', angle: -90, center: { x: 0, y: 0 } })).toBe(false);
  });
  it('a half-turn can be answered as a dilation with k = −1', () => {
    const half = { a: -1, b: 0, c: 0, d: -1, e: 0, f: 0 };
    const p = { ...generate(1, seeded(2)), target: half };
    expect(isRight(p, { op: 'dilate', k: -1, center: { x: 0, y: 0 } })).toBe(true);
  });
});
