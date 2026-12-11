import { describe, expect, it } from 'vitest';
import { fmt, fmtPoint, fmtScale, lineEquation, lineName, num, primeLabel, translationSentence } from './format';
import { parseScale } from './parse';
import { horizontalLine, slopeIntercept, verticalLine, xAxis, yAxis, yEqualsMinusX, yEqualsX } from './transforms';

describe('format', () => {
  it('uses the true minus sign and never shows −0', () => {
    expect(num(-3)).toBe('−3');
    expect(num(-1e-12)).toBe('0');
    expect(num(2.0000000000004)).toBe('2');
  });
  it('shows short decimals exactly and rounds the rest with ≈', () => {
    expect(fmt(0.5)).toBe('0.5');
    expect(fmt(Math.SQRT2)).toBe('≈ 1.41');
    expect(fmtPoint({ x: 2, y: -2 })).toBe('(2, −2)');
    expect(fmtPoint({ x: Math.SQRT2, y: 1 })).toBe('≈ (1.41, 1)');
  });
  it('writes fractions for scale factors like 1/3', () => {
    expect(fmtScale(1 / 3)).toBe('1/3');
    expect(fmtScale(-2 / 3)).toBe('−2/3');
    expect(fmtScale(0.75)).toBe('0.75');
  });
  it('uses the prime character', () => {
    expect(primeLabel('A', 1)).toBe('A′');
    expect(primeLabel('A', 2)).toBe('A″');
  });
  it('describes translations like the textbook', () => {
    expect(translationSentence(-5, -3)).toBe('5 units to the left and 3 units down');
    expect(translationSentence(1, 0)).toBe('1 unit to the right');
  });
  it('writes line equations', () => {
    expect(lineName(xAxis())).toBe('the x-axis');
    expect(lineName(yAxis())).toBe('the y-axis');
    expect(lineEquation(yEqualsX())).toBe('y = x');
    expect(lineEquation(yEqualsMinusX())).toBe('y = −x');
    expect(lineEquation(verticalLine(3))).toBe('x = 3');
    expect(lineEquation(horizontalLine(-2))).toBe('y = −2');
    expect(lineEquation(slopeIntercept(2, -1))).toBe('y = 2x − 1');
  });
});

describe('parseScale', () => {
  it.each([
    ['2', 2],
    ['-2', -2],
    ['−2/3', -2 / 3],
    ['1/3', 1 / 3],
    [' 1 / 4 ', 0.25],
    ['0.75', 0.75],
    ['.5', 0.5],
    ['1,5', 1.5],
  ])('%s → %d', (s, v) => expect(parseScale(s)).toBeCloseTo(v, 12));
  it.each(['', 'abc', '1/0', '1/2/3', '--2'])('rejects %s', (s) => expect(parseScale(s)).toBeNull());
});
