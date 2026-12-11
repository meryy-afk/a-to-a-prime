/**
 * The y-axis of the screen points down. These tests check that the flip
 * happens in exactly one place and that the pictures turn the right way.
 */
import { describe, expect, it } from 'vitest';
import { apply } from '../math/affine';
import { reflect, rotate, xAxis } from '../math/transforms';
import { vec } from '../math/vec';
import { screenToWorld, worldToScreen, type Viewport } from './worldToScreen';

const vp: Viewport = { cx: 0, cy: 0, scale: 20, width: 400, height: 400 };

describe('worldToScreen', () => {
  it('puts the origin in the middle and flips y', () => {
    expect(worldToScreen(vp, vec(0, 0))).toEqual({ x: 200, y: 200 });
    expect(worldToScreen(vp, vec(1, 1))).toEqual({ x: 220, y: 180 });
  });
  it('round-trips', () => {
    const p = vec(3.5, -2.25);
    const q = screenToWorld(vp, worldToScreen(vp, p));
    expect(q.x).toBeCloseTo(p.x, 12);
    expect(q.y).toBeCloseTo(p.y, 12);
  });
  it('a +90° rotation visibly turns counterclockwise: a point to the right of O ends up ABOVE O on screen', () => {
    const P = worldToScreen(vp, vec(3, 0));
    const Pimg = worldToScreen(vp, apply(rotate(90), vec(3, 0)));
    const O = worldToScreen(vp, vec(0, 0));
    expect(P.x).toBeGreaterThan(O.x); // starts on the right
    expect(Pimg.y).toBeLessThan(O.y); // ends above (smaller screen y)
    expect(Pimg.x).toBeCloseTo(O.x, 9);
    // a small positive turn moves the point up the screen, i.e. counterclockwise
    const P10 = worldToScreen(vp, apply(rotate(10), vec(3, 0)));
    expect(P10.y).toBeLessThan(P.y);
  });
  it('reflection in the x-axis sends (1, 3) to (1, −3), drawn BELOW the x-axis', () => {
    const img = apply(reflect(xAxis()), vec(1, 3));
    expect(img.x).toBeCloseTo(1, 12);
    expect(img.y).toBeCloseTo(-3, 12);
    const s = worldToScreen(vp, img);
    expect(s.y).toBeGreaterThan(worldToScreen(vp, vec(0, 0)).y);
    expect(worldToScreen(vp, vec(1, 3)).y).toBeLessThan(200);
  });
});
