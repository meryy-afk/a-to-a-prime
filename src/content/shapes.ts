/**
 * The shapes in the Lab. All are ASYMMETRIC on purpose: a shape with a
 * line of symmetry can look unchanged after a reflection, which would hide
 * the fact that the reflection reversed its orientation.
 */
import type { Vec } from '../math/vec';

export type ShapeId = 'triangle' | 'F' | 'flag' | 'arrow' | 'ornament' | 'custom';

const v = (x: number, y: number): Vec => ({ x, y });

/**
 * An original curl motif, inspired by the "қошқар мүйіз" (ram's horn) curl of
 * Kazakh ornaments. A stem rises and turns into a spiral band: the outer edge
 * and the inner edge are both spirals whose radius shrinks as they turn.
 */
const ornament = (): Vec[] => {
  const c = v(3, 4); // center of the curl
  const round = (x: number) => Math.round(x * 100) / 100;
  const at = (deg: number, r: number) => v(round(c.x + r * Math.cos((deg * Math.PI) / 180)), round(c.y + r * Math.sin((deg * Math.PI) / 180)));
  const outerR = (i: number) => 2.4 - 0.19 * i;
  const width = (i: number) => 0.9 - 0.075 * i;
  const inner: Vec[] = [];
  const outer: Vec[] = [];
  for (let i = 0; i <= 7; i++) {
    const deg = 180 - 45 * i; // turning clockwise over the top
    outer.push(at(deg, outerR(i)));
    inner.push(at(deg, outerR(i) - width(i)));
  }
  const tip = at(-180, outerR(8) - width(8) / 2);
  // stem bottom → up the inner edge → tip → back along the outer edge → down the stem
  return [v(0.6, 0), v(1.5, 0), ...inner, tip, ...outer.reverse()];
};

export const SHAPES: Record<Exclude<ShapeId, 'custom'>, { label: string; pts: Vec[] }> = {
  // A scalene triangle: three different side lengths (√17, √13, √10), no right angle.
  triangle: { label: 'Triangle', pts: [v(1, 1), v(5, 2), v(2, 4)] },
  F: {
    label: 'Letter F',
    pts: [v(1, 0), v(2, 0), v(2, 2), v(3, 2), v(3, 3), v(2, 3), v(2, 4), v(4, 4), v(4, 5), v(1, 5)],
  },
  flag: { label: 'Flag', pts: [v(1, 0), v(2, 0), v(2, 4), v(5, 5), v(2, 6), v(1, 6)] },
  // A harpoon arrow: the barb is on one side only, so it is not symmetric.
  arrow: { label: 'Arrow', pts: [v(1, 1), v(6, 1), v(4, 3), v(4, 2), v(1, 2)] },
  ornament: { label: 'Ornament', pts: ornament() },
};

export const SHAPE_ORDER: ShapeId[] = ['triangle', 'F', 'flag', 'arrow', 'ornament', 'custom'];

export const shapeLabel = (id: ShapeId): string => (id === 'custom' ? 'Custom' : SHAPES[id].label);
