import { describe, expect, it } from 'vitest';
import { apply, nearAffine } from '../../math/affine';
import { dilate, rotate, specToAffine, translate } from '../../math/transforms';
import { MACHINES, MISTAKES, optionsOf, plainRule, rightImage, texRule } from './practice';

/** The last point written in a line of TeX, such as "= A'(-2,\ 6)". */
const lastPoint = (tex: string) => {
  const m = tex.match(/\((-?[\d.]+),\\ (-?[\d.]+)\)\s*$/);
  return m ? { x: Number(m[1]), y: Number(m[2]) } : null;
};

describe('texRule writes a map the way the textbook does', () => {
  it('writes the common rules', () => {
    expect(texRule(rotate(90))).toBe('(x,\\ y) \\mapsto (-y,\\ x)');
    expect(texRule(rotate(-90))).toBe('(x,\\ y) \\mapsto (y,\\ -x)');
    expect(texRule(translate(3, -2))).toBe('(x,\\ y) \\mapsto (x + 3,\\ y - 2)');
    expect(texRule(dilate(-0.5))).toBe('(x,\\ y) \\mapsto (-\\tfrac{1}{2}x,\\ -\\tfrac{1}{2}y)');
    expect(plainRule(dilate(-0.5))).toBe('(x, y) ↦ (−½x, −½y)');
    expect(texRule(specToAffine({ op: 'reflect', line: { kind: 'x=h', h: 2 } }))).toBe('(x,\\ y) \\mapsto (-x + 4,\\ y)');
  });
});

describe('Find the rule', () => {
  it('every machine has four different rules and exactly one of them is right', () => {
    for (const m of MACHINES) {
      const opts = optionsOf(m);
      expect(opts).toHaveLength(4);
      expect(opts.filter((o) => o.right)).toHaveLength(1);
      for (let i = 0; i < 4; i++)
        for (let j = i + 1; j < 4; j++) {
          expect(nearAffine(opts[i].T, opts[j].T), `${m.id}: options ${i} and ${j}`).toBe(false);
          expect(texRule(opts[i].T)).not.toBe(texRule(opts[j].T));
        }
    }
  });

  it('the rotation about (1, 1) is (2 − y, x)', () => {
    const m = MACHINES.find((x) => x.id === 'rot90P')!;
    const right = optionsOf(m).find((o) => o.right)!;
    expect(texRule(right.T)).toBe('(x,\\ y) \\mapsto (-y + 2,\\ x)');
  });
});

describe('Spot the mistake', () => {
  it('every solution has exactly one wrong line, and the solution really ends somewhere else', () => {
    for (const m of MISTAKES) {
      expect(m.lines.filter((l) => l.wrong), m.id).toHaveLength(1);
      const right = rightImage(m);
      const student = m.pre.map((p, i) => m.student(p, i));
      expect(student.some((p, i) => Math.hypot(p.x - right[i].x, p.y - right[i].y) > 1e-9), m.id).toBe(true);
    }
  });

  it('the numbers written in the solution are the numbers drawn on the figure', () => {
    for (const m of MISTAKES) {
      // the last three point rows of a solution are the student's final image
      const pointRows = m.lines.filter((l) => /\\to/.test(l.tex));
      const last = pointRows.slice(-3).map((l) => lastPoint(l.tex));
      const student = m.pre.map((p, i) => m.student(p, i));
      last.forEach((q, i) => expect(q, `${m.id}, row ${i}`).toEqual({ x: student[i].x + 0, y: student[i].y + 0 }));
    }
  });

  it('a slip is in one row only: the other rows are right', () => {
    for (const id of ['sign', 'negative']) {
      const m = MISTAKES.find((x) => x.id === id)!;
      const right = rightImage(m);
      const pointRows = m.lines.filter((l) => /\\to/.test(l.tex));
      pointRows.forEach((l, i) => {
        if (l.wrong) expect(lastPoint(l.tex)).not.toEqual(right[i]);
        else expect(lastPoint(l.tex)).toEqual(right[i]);
      });
    }
  });

  it('the right answers quoted in the explanations are right', () => {
    const img = (id: string) => rightImage(MISTAKES.find((x) => x.id === id)!).map((p) => [p.x + 0, p.y + 0]);
    expect(img('clockwise')).toEqual([
      [-1, 2],
      [-1, 5],
      [-3, 2],
    ]);
    expect(img('center-dil')).toEqual([
      [5, 3],
      [9, 3],
      [5, 9],
    ]);
    expect(img('center-rot')).toEqual([
      [1, 4],
      [1, 6],
      [-1, 4],
    ]);
    expect(img('sign')[0]).toEqual([-2, 6]);
    expect(img('negative')[1]).toEqual([-6, -2]);
    expect(img('order')[0]).toEqual([0, -1]);
  });

  it('the checks quoted in the explanations are right', () => {
    expect(apply(rotate(-90), { x: 1, y: 0 })).toEqual({ x: expect.closeTo(0), y: expect.closeTo(-1) });
    expect(apply(dilate(2), { x: 1, y: 1 })).toEqual({ x: 2, y: 2 });
    expect(apply(rotate(90), { x: 1, y: 2 })).toEqual({ x: expect.closeTo(-2), y: expect.closeTo(1) });
  });
});
