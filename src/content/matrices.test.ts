import { describe, expect, it } from 'vitest';
import { compose } from '../math/affine';
import { dilate, reflect, rotate, translate, yAxis, yEqualsMinusX, yEqualsX } from '../math/transforms';
import { readDet, texAffineRule, texMatrix, texProduct } from './matrices';

const strip = (s: string) => s.replace(/\s+/g, ' ').trim();

describe('matrices for the curious', () => {
  it('writes the matrix of a 90° rotation: columns are the images of (1, 0) and (0, 1)', () => {
    expect(strip(texMatrix(rotate(90)))).toBe('\\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}');
  });

  it('writes the matrix of a reflection in y = x', () => {
    expect(strip(texMatrix(reflect(yEqualsX())))).toBe('\\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}');
  });

  it('marks rounded entries with ≈', () => {
    expect(texAffineRule(rotate(30))).toContain('\\approx');
    expect(texAffineRule(rotate(90))).not.toContain('\\approx');
  });

  it('adds + v only when the map slides', () => {
    expect(texAffineRule(dilate(2))).not.toContain('+');
    expect(texAffineRule(translate(3, -1))).toContain('+');
    expect(texAffineRule(rotate(90, { x: 1, y: 1 }))).toContain('+');
  });

  it('Example 7 as matrices: reflect(y-axis) · rotate(90°) = reflection in y = x', () => {
    const steps = [rotate(90), reflect(yAxis())];
    const whole = compose(...steps);
    expect(strip(texMatrix(whole))).toBe(strip(texMatrix(reflect(yEqualsX()))));
    // the second step is written first
    expect(strip(texProduct(steps, whole))).toBe(
      '\\begin{pmatrix} -1 & 0 \\\\ 0 & 1 \\end{pmatrix} \\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix} = \\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}',
    );
  });

  it('the other order gives a reflection in y = −x', () => {
    const whole = compose(reflect(yAxis()), rotate(90));
    expect(strip(texMatrix(whole))).toBe(strip(texMatrix(reflect(yEqualsMinusX()))));
  });

  it('reads the determinant: area factor and orientation', () => {
    expect(readDet(rotate(37))).toEqual({ value: '1', area: 'areas are kept', orientation: 'orientation is kept' });
    expect(readDet(reflect(yAxis()))).toEqual({ value: '−1', area: 'areas are kept', orientation: 'orientation is reversed' });
    // k = −2: det = k² = 4 > 0, so a negative k keeps orientation
    expect(readDet(dilate(-2))).toEqual({ value: '4', area: 'areas are multiplied by 4', orientation: 'orientation is kept' });
    expect(readDet(dilate(0.5)).area).toBe('areas are multiplied by 0.25');
  });
});
