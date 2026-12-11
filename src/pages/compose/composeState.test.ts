import { describe, expect, it } from 'vitest';
import { applyAll } from '../../math/affine';
import { classify } from '../../math/classify';
import { PRESETS, fromQuery, prefixAffines, toQuery, totalAffine } from './composeState';

const preset = (id: string) => PRESETS.find((p) => p.id === id)!.state;

describe('Composition studio presets', () => {
  it('Example 7: R(1, 2) → R′(−2, 1) → R″(2, 1), one reflection in y = x', () => {
    const s = preset('example-7');
    const [, A1, A2] = prefixAffines(s.steps);
    const R1 = applyAll(A1, s.pts)[0];
    const R2 = applyAll(A2, s.pts)[0];
    expect(R1.x).toBeCloseTo(-2, 12);
    expect(R1.y).toBeCloseTo(1, 12);
    expect(R2.x).toBeCloseTo(2, 12);
    expect(R2.y).toBeCloseTo(1, 12);
    expect(classify(totalAffine(s.steps)).sentence).toBe('Reflection in the line y = x');
  });
  it('mirrors at 0° and 45° through O give a rotation by 90°', () => {
    const c = classify(totalAffine(preset('crossing-mirrors').steps));
    expect(c.kind).toBe('rotation');
    if (c.kind === 'rotation') expect(c.angle).toBe(90);
  });
  it('mirrors x = 1 then x = 4 give a translation by (6, 0)', () => {
    const c = classify(totalAffine(preset('parallel-mirrors').steps));
    expect(c.kind).toBe('translation');
    if (c.kind === 'translation') {
      expect(c.vector.x).toBeCloseTo(6, 12);
      expect(c.vector.y).toBeCloseTo(0, 12);
    }
  });
  it('a translation along the x-axis then a reflection in it is a glide reflection', () => {
    expect(classify(totalAffine(preset('glide').steps)).kind).toBe('glide-reflection');
  });
  it('dilation by 2 then by 1/2, and four quarter turns, give the identity', () => {
    expect(classify(totalAffine(preset('dilate-back').steps)).kind).toBe('identity');
    expect(classify(totalAffine(preset('four-quarter-turns').steps)).kind).toBe('identity');
  });
  it('the link keeps the composition', () => {
    for (const p of PRESETS) {
      const back = fromQuery(toQuery(p.state));
      expect(back.steps).toEqual(p.state.steps);
      expect(back.pts).toEqual(p.state.pts);
    }
  });
});
