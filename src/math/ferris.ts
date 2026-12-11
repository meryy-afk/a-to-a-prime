/**
 * ferris.ts: the Ferris wheel model from the textbook (Example 5).
 *
 * The wheel turns at a constant rate: one full turn (360°) in `period` seconds.
 *   angle turned after t seconds:  angle = t / period · 360°
 *   radius from the circumference:  r = C / (2π)
 *   position of the cabin:          (r·cos θ, r·sin θ),  θ = start angle + angle turned
 *
 * The textbook starts the cabin at (r, 0), the right end of the horizontal diameter.
 * A real cabin is boarded at the bottom, (0, −r), which is a start angle of −90°.
 */
import { cosSinDeg } from './transforms';
import type { Vec } from './vec';

export interface FerrisOptions {
  circumference?: number; // metres
  period?: number; // seconds per full turn
  pi?: number; // the value of π used (the textbook uses 3.14)
  startDeg?: number; // where the cabin starts, as an angle from the positive x-axis
}

export const ferris = (t: number, o: FerrisOptions = {}): { angle: number; r: number; position: Vec } => {
  const { circumference = 204, period = 600, pi = Math.PI, startDeg = 0 } = o;
  const angle = (t / period) * 360;
  const r = circumference / (2 * pi);
  const [c, s] = cosSinDeg(startDeg + angle);
  return { angle, r, position: { x: r * c, y: r * s } };
};
