/**
 * rules.ts: the coordinate rule of a transformation as TeX, and every vertex
 * with its numbers put into the rule, the way the textbook writes it:
 *     A(2, −2) → A′(−(−2), 2) = A′(2, 2)
 */
import { apply, type Affine } from '../math/affine';
import { isExact, lineEquation, texNum as tn, texScale } from '../math/format';
import { lineFromSpec, specToAffine, type TransformSpec } from '../math/transforms';
import { near, type Vec } from '../math/vec';

export interface RuleRow {
  tex: string;
}
export interface RuleView {
  general: string;
  /** An optional second line, e.g. the rule with the numbers of cos θ and sin θ. */
  detail?: string;
  rows: RuleRow[];
}

/** A number in parentheses if it is negative: (−2). */
const tp = (x: number) => (x < 0 ? `(${tn(x)})` : tn(x));
/** "−y" with a number put in for y: −1, −(−2), and 0 instead of −0. */
const neg = (x: number) => (near(x, 0) ? '0' : x > 0 ? `-${tn(x)}` : `-(${tn(x)})`);
/** "v − c" written nicely: x − 1, x + 2, or just x. */
const minus = (v: string, c: number) => (near(c, 0) ? v : c > 0 ? `${v} - ${tn(c)}` : `${v} + ${tn(-c)}`);
/** "v + c" written nicely. */
const plus = (v: string, c: number) => minus(v, -c);
const pt = (p: Vec) => `(${tn(p.x)},\\ ${tn(p.y)})`;
const rel = (p: Vec) => (isExact(p.x) && isExact(p.y) ? '=' : '\\approx');
/** a·x + b·y + e written without zero terms and with clean signs. */
const linear = (a: number, b: number, e: number) => {
  const terms: string[] = [];
  const add = (x: number, v: string) => {
    if (near(x, 0)) return;
    const mag = Math.abs(x);
    const body = v ? (near(mag, 1) ? v : `${tn(mag)}${v}`) : tn(mag);
    if (terms.length === 0) terms.push(x < 0 ? `-${body}` : body);
    else terms.push(x < 0 ? `- ${body}` : `+ ${body}`);
  };
  add(a, 'x');
  add(b, 'y');
  add(e, '');
  return terms.length ? terms.join(' ') : '0';
};

const name = (base: string, n: number) => base + "'".repeat(n);

export function ruleFor(spec: TransformSpec, pre: Vec[], letters: string[], gen: number): RuleView {
  const T: Affine = specToAffine(spec);
  const P = (i: number) => name(letters[i], gen);
  const Q = (i: number) => name(letters[i], gen + 1);
  const row = (i: number, middle: string | null) => {
    const img = apply(T, pre[i]);
    // Each point is wrapped in { } so KaTeX keeps it on one line: a long row may only break at the arrow or the equals sign.
    const left = `{${P(i)}${pt(pre[i])}} \\to `;
    if (middle === null) return { tex: `${left}{${Q(i)}\\ ${rel(img)}\\ ${pt(img)}}` };
    return { tex: `${left}{${Q(i)}(${middle})} ${rel(img)} {${Q(i)}${pt(img)}}` };
  };
  const rows = (f: (p: Vec) => string | null): RuleRow[] => pre.map((p, i) => row(i, f(p)));

  switch (spec.op) {
    case 'translate': {
      const { a, b } = spec;
      return {
        general: `(x,\\ y) \\mapsto (${plus('x', a)},\\ ${plus('y', b)})`,
        rows: rows((p) => `${plus(tn(p.x), a)},\\ ${plus(tn(p.y), b)}`),
      };
    }

    case 'rotate': {
      const { center: c, angle } = spec;
      const r = ((angle % 360) + 360) % 360;
      const atO = near(c.x, 0) && near(c.y, 0);
      const deg = `${tn(angle)}^\\circ`;
      if (near(r, 0) || near(r, 360)) {
        return { general: `(x,\\ y) \\mapsto (x,\\ y)`, detail: `\\text{whole turns: every point comes back}`, rows: rows((p) => `${tn(p.x)},\\ ${tn(p.y)}`) };
      }
      if (atO) {
        if (near(r, 90)) return { general: `(x,\\ y) \\mapsto (-y,\\ x)`, rows: rows((p) => `${neg(p.y)},\\ ${tn(p.x)}`) };
        if (near(r, 180)) return { general: `(x,\\ y) \\mapsto (-x,\\ -y)`, rows: rows((p) => `${neg(p.x)},\\ ${neg(p.y)}`) };
        if (near(r, 270)) return { general: `(x,\\ y) \\mapsto (y,\\ -x)`, rows: rows((p) => `${tn(p.y)},\\ ${neg(p.x)}`) };
        return {
          general: `(x,\\ y) \\mapsto (x\\cos ${deg} - y\\sin ${deg},\\ x\\sin ${deg} + y\\cos ${deg})`,
          detail: `(x,\\ y) \\mapsto ${[T.a, T.b, T.c, T.d].every(isExact) ? '' : '\\approx '}(${linear(T.a, T.b, 0)},\\ ${linear(T.c, T.d, 0)})`,
          rows: rows(() => null),
        };
      }
      // About C(p, q): move C to O, turn, move back.
      const X = minus('x', c.x);
      const Y = minus('y', c.y);
      const sub = (p: Vec) => [minus(tn(p.x), c.x), minus(tn(p.y), c.y)];
      const p0 = tn(c.x);
      const q0 = tn(c.y);
      if (near(r, 90))
        return {
          general: `(x,\\ y) \\mapsto (${p0} - (${Y}),\\ ${q0} + (${X}))`,
          rows: rows((p) => {
            const [dx, dy] = sub(p);
            return `${p0} - (${dy}),\\ ${q0} + (${dx})`;
          }),
        };
      if (near(r, 180))
        return {
          general: `(x,\\ y) \\mapsto (${p0} - (${X}),\\ ${q0} - (${Y}))`,
          rows: rows((p) => {
            const [dx, dy] = sub(p);
            return `${p0} - (${dx}),\\ ${q0} - (${dy})`;
          }),
        };
      if (near(r, 270))
        return {
          general: `(x,\\ y) \\mapsto (${p0} + (${Y}),\\ ${q0} - (${X}))`,
          rows: rows((p) => {
            const [dx, dy] = sub(p);
            return `${p0} + (${dy}),\\ ${q0} - (${dx})`;
          }),
        };
      return {
        general: `(x,\\ y) \\mapsto (${p0} + (${X})\\cos ${deg} - (${Y})\\sin ${deg},\\ ${q0} + (${X})\\sin ${deg} + (${Y})\\cos ${deg})`,
        detail: `(x,\\ y) \\mapsto ${[T.a, T.b, T.c, T.d, T.e, T.f].every(isExact) ? '' : '\\approx '}(${linear(T.a, T.b, T.e)},\\ ${linear(T.c, T.d, T.f)})`,
        rows: rows(() => null),
      };
    }

    case 'reflect': {
      const line = lineFromSpec(spec.line);
      if (!line) return { general: `\\text{Choose two different points for the line.}`, rows: [] };
      const eq = lineEquation(line);
      if (eq === 'y = 0') return { general: `(x,\\ y) \\mapsto (x,\\ -y)`, rows: rows((p) => `${tn(p.x)},\\ ${neg(p.y)}`) };
      if (eq === 'x = 0') return { general: `(x,\\ y) \\mapsto (-x,\\ y)`, rows: rows((p) => `${neg(p.x)},\\ ${tn(p.y)}`) };
      if (eq === 'y = x') return { general: `(x,\\ y) \\mapsto (y,\\ x)`, rows: rows((p) => `${tn(p.y)},\\ ${tn(p.x)}`) };
      if (eq === 'y = −x') return { general: `(x,\\ y) \\mapsto (-y,\\ -x)`, rows: rows((p) => `${neg(p.y)},\\ ${neg(p.x)}`) };
      const vert = /^x = /.exec(eq);
      const horiz = /^y = [^x]*$/.exec(eq);
      if (vert) {
        const h = line.d / line.n.x;
        return {
          general: `(x,\\ y) \\mapsto (2\\cdot${tp(h)} - x,\\ y) = (${tn(2 * h)} - x,\\ y)`,
          rows: rows((p) => `${tn(2 * h)} - ${tp(p.x)},\\ ${tn(p.y)}`),
        };
      }
      if (horiz) {
        const h = line.d / line.n.y;
        return {
          general: `(x,\\ y) \\mapsto (x,\\ 2\\cdot${tp(h)} - y) = (x,\\ ${tn(2 * h)} - y)`,
          rows: rows((p) => `${tn(p.x)},\\ ${tn(2 * h)} - ${tp(p.y)}`),
        };
      }
      const exact = [T.a, T.b, T.c, T.d, T.e, T.f].every(isExact);
      return {
        general: `P' = P - 2(\\mathbf{n}\\cdot P - d)\\,\\mathbf{n}`,
        detail: `(x,\\ y) \\mapsto ${exact ? '' : '\\approx '}(${linear(T.a, T.b, T.e)},\\ ${linear(T.c, T.d, T.f)})`,
        rows: rows(() => null),
      };
    }

    case 'dilate': {
      const { k, center: c } = spec;
      const sign = k < 0 ? '-' : '';
      // the size of k, left out when it is 1:  2,  \tfrac{1}{3},  or nothing
      const mag = near(Math.abs(k), 1) ? '' : texScale(Math.abs(k));
      /** k·v  where v is a letter (x) or a number (3). */
      const times = (v: string, isVar: boolean) => (isVar ? `${sign}${mag}${v}` : mag ? `${sign}${mag}\\cdot ${v}` : `${sign}${v}`);
      /** c + k(v − c), the coordinate rule about the center. */
      const part = (cv: number, v: string, isVar: boolean) => {
        if (near(cv, 0)) return times(isVar ? v : tp(Number(v)), isVar);
        return `${tn(cv)} ${k < 0 ? '-' : '+'} ${mag}(${minus(v, cv)})`;
      };
      const atO = near(c.x, 0) && near(c.y, 0);
      return {
        general: atO
          ? `(x,\\ y) \\mapsto (kx,\\ ky) = (${times('x', true)},\\ ${times('y', true)})`
          : `(x,\\ y) \\mapsto (${part(c.x, 'x', true)},\\ ${part(c.y, 'y', true)})`,
        rows: rows((p) => `${part(c.x, tn(p.x), false)},\\ ${part(c.y, tn(p.y), false)}`),
      };
    }
  }
}
