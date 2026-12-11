/**
 * Matrices "for the curious" (brief, stretch goal).
 *
 * Every transformation on this site is P′ = M · P + v (see math/affine.ts).
 * These helpers write M and v in KaTeX and say in plain words what the
 * determinant of M tells us. Entries are rounded like every other number on
 * the site: whole numbers exactly, others to 2 decimals with "≈".
 */
import { det, type Affine } from '../math/affine';
import { isExact, num, texNum } from '../math/format';

/** True when every entry of M (and of v, if asked) is shown exactly. */
export const isExactMatrix = (T: Affine, withV = false): boolean =>
  [T.a, T.b, T.c, T.d, ...(withV ? [T.e, T.f] : [])].every(isExact);

/** The 2 × 2 part M as a KaTeX matrix:  ( a  b )
 *                                         ( c  d ) */
export const texMatrix = (T: Affine): string =>
  `\\begin{pmatrix} ${texNum(T.a)} & ${texNum(T.b)} \\\\ ${texNum(T.c)} & ${texNum(T.d)} \\end{pmatrix}`;

/** A column vector in KaTeX. */
export const texColumn = (x: string | number, y: string | number): string =>
  `\\begin{pmatrix} ${typeof x === 'number' ? texNum(x) : x} \\\\ ${typeof y === 'number' ? texNum(y) : y} \\end{pmatrix}`;

/** True when the map has no sliding part (v = 0). */
const noShift = (T: Affine) => num(T.e) === '0' && num(T.f) === '0';

/**
 * The whole rule with numbers:
 *   (x′, y′) = M (x, y) + v
 * The "+ v" is left out when v = 0.
 */
export const texAffineRule = (T: Affine): string => {
  const eq = isExactMatrix(T, true) ? '=' : '\\approx';
  const shift = noShift(T) ? '' : ` + ${texColumn(T.e, T.f)}`;
  return `${texColumn("x'", "y'")} ${eq} ${texMatrix(T)} ${texColumn('x', 'y')}${shift}`;
};

/** The product of the 2 × 2 parts, last step written first: M = Mₙ ⋯ M₂ · M₁. */
export const texProduct = (steps: Affine[], whole: Affine): string => {
  const factors = [...steps].reverse().map(texMatrix).join(' ');
  const eq = [...steps, whole].every((T) => isExactMatrix(T)) ? '=' : '\\approx';
  return `${factors} ${eq} ${texMatrix(whole)}`;
};

export interface DetReading {
  /** det M, rounded for display ("1", "−1", "≈ 0.25" ...). */
  value: string;
  /** What it means for areas. */
  area: string;
  /** What it means for orientation. */
  orientation: string;
}

/**
 * Reading the determinant det M = ad − bc:
 *  - |det M| is the factor that multiplies every area;
 *  - its sign says whether orientation is kept (+) or reversed (−).
 */
export const readDet = (T: Affine): DetReading => {
  const D = det(T);
  const shown = isExact(D) ? num(D) : `≈ ${num(D)}`;
  const size = Math.abs(D);
  const area =
    num(size) === '0'
      ? 'every figure is squashed flat, so areas become 0'
      : num(size) === '1'
        ? 'areas are kept'
        : `areas are multiplied by ${isExact(size) ? num(size) : `about ${num(size)}`}`;
  const orientation =
    num(size) === '0' ? 'orientation is lost' : D > 0 ? 'orientation is kept' : 'orientation is reversed';
  return { value: shown, area, orientation };
};
