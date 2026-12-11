/**
 * Moving the graph of a function by a vector (a, b) (textbook Example 3).
 *
 * The point (x₀, f(x₀)) moves to (x₀ + a, f(x₀) + b). For the new graph to have
 * that height at the new place, its input must be a smaller: so the new graph is
 *     y = f(x − a) + b.
 * That is why "3 units to the right" gives (x − 3), with a minus sign.
 */
import { texNum } from './format';
import { near } from './vec';

/** "x − 3", "x + 2", or "x" when a = 0. */
export const shiftedInput = (a: number): string => (near(a, 0) ? 'x' : a > 0 ? `x - ${texNum(a)}` : `x + ${texNum(-a)}`);

/** " + 2", " − 1", or "" when b = 0. */
export const shiftedOutput = (b: number): string => (near(b, 0) ? '' : b > 0 ? ` + ${texNum(b)}` : ` - ${texNum(-b)}`);

/** y = (x − a)^n + b as TeX, written without "+ 0" or "(x − 0)". */
export const translatedPowerTex = (a: number, b: number, n = 2): string => {
  const base = near(a, 0) ? 'x' : `(${shiftedInput(a)})`;
  return `y = ${base}^{${n}}${shiftedOutput(b)}`;
};
