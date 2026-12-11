import { describe, expect, it } from 'vitest';
import { translatedPowerTex } from './graphs';

describe('moving a graph by a vector (a, b)', () => {
  it('textbook Example 3: y = x³ moved by (3, 0) gives y = (x − 3)³', () => {
    expect(translatedPowerTex(3, 0, 3)).toBe('y = (x - 3)^{3}');
  });
  it('moving 2 to the left and 1 down gives y = (x + 2)² − 1', () => {
    expect(translatedPowerTex(-2, -1)).toBe('y = (x + 2)^{2} - 1');
  });
  it('no horizontal move keeps x², a move up adds a constant', () => {
    expect(translatedPowerTex(0, 4)).toBe('y = x^{2} + 4');
    expect(translatedPowerTex(0, 0)).toBe('y = x^{2}');
  });
  it('the moved point lies on the moved graph', () => {
    const a = 3;
    const b = 2;
    const g = (x: number) => (x - a) ** 2 + b;
    for (const x0 of [-2, -0.5, 0, 1, 4]) {
      expect(g(x0 + a)).toBeCloseTo(x0 ** 2 + b, 12);
    }
  });
});
