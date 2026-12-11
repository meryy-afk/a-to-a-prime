/**
 * parse.ts: read numbers that the user types.
 *
 * Accepts:  2   -2   −2 (true minus)   0.75   .5   1/3   −2/3   1.5/2   "  1 / 4 "
 * Returns null for anything else, and for a division by zero.
 */

/** Replace the true minus (U+2212) and other dashes by an ASCII minus, and a decimal comma by a point. */
const normalizeInput = (s: string): string =>
  s
    .trim()
    .replace(/[−‒–—﹣－]/g, '-')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/\s+/g, '');

const DECIMAL = /^[+-]?(\d+\.?\d*|\.\d+)$/;

/**
 * Parse a number or a fraction "p/q". The sign may stand in front of the
 * whole fraction (−2/3) or in front of either part (2/−3).
 */
export const parseNumber = (input: string): number | null => {
  const s = normalizeInput(input);
  if (s === '') return null;
  const parts = s.split('/');
  if (parts.length === 1) {
    return DECIMAL.test(s) ? Number(s) : null;
  }
  if (parts.length !== 2) return null;
  const [p, q] = parts;
  if (!DECIMAL.test(p) || !DECIMAL.test(q)) return null;
  const den = Number(q);
  if (den === 0) return null;
  return Number(p) / den;
};

/** A scale factor k: any number or fraction (the caller decides whether k = 0 is allowed). */
export const parseScale = parseNumber;
