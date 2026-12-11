/**
 * classify.ts: "What single transformation is this?"
 *
 * Any composition of translations, rotations, reflections and dilations is
 * again an affine map P′ = M·P + v with M = s·(rotation or reflection matrix).
 * Reading M and v tells us which ONE transformation does the same job.
 *
 * Let s = √|det M| (how much lengths are multiplied).
 *   s = 1 → an isometry:
 *       det > 0 → identity, translation or rotation;
 *       det < 0 → reflection or glide reflection.
 *   s ≠ 1 → a similarity:
 *       M = s·I  → dilation with k = s;   M = −s·I → dilation with k = −s;
 *       other det > 0 → rotation and dilation (spiral similarity);
 *       det < 0 → reflection and dilation.
 */
import { det, fixedPoint, type Affine } from './affine';
import {
  centerName,
  fmtDeg,
  fmtPoint,
  fmtScale,
  lineName,
  lineThrough,
  translationSentence,
} from './format';
import type { Line } from './transforms';
import { near, radToDeg, scale, sub, dot, type Vec } from './vec';

export type Classification =
  | { kind: 'identity'; sentence: string }
  | { kind: 'translation'; vector: Vec; sentence: string }
  | { kind: 'rotation'; angle: number; center: Vec; sentence: string }
  | { kind: 'reflection'; line: Line; sentence: string }
  | { kind: 'glide-reflection'; line: Line; vector: Vec; sentence: string }
  | { kind: 'dilation'; k: number; center: Vec; sentence: string }
  | { kind: 'spiral-similarity'; angle: number; scale: number; center: Vec; sentence: string }
  | { kind: 'reflection-dilation'; scale: number; center: Vec; line: Line; sentence: string }
  | { kind: 'other'; sentence: string };

const TOL = 1e-9;

/** Round to a whole number of degrees when within the tolerance, and bring into (−180°, 180°]. */
const normalizeAngle = (deg: number): number => {
  let a = ((deg % 360) + 360) % 360;
  if (a > 180 + TOL) a -= 360;
  const r = Math.round(a);
  return near(a, r, 1e-7) ? (r === -180 ? 180 : r) : a;
};

const rotationSentence = (angle: number, center: Vec): string => {
  const where = `about ${centerName(center)}`;
  if (near(Math.abs(angle), 180)) {
    return `Rotation by 180° ${where} (a half-turn, the same as a dilation with scale factor −1)`;
  }
  const dir = angle > 0 ? 'counterclockwise' : 'clockwise';
  return `Rotation by ${fmtDeg(Math.abs(angle))} ${dir} ${where}`;
};

export const classify = (T: Affine): Classification => {
  const D = det(T);
  const s = Math.sqrt(Math.abs(D));
  const v: Vec = { x: T.e, y: T.f };

  if (s < TOL) return { kind: 'other', sentence: 'Every point is sent onto one line or one point (not a similarity).' };

  // Is M a similarity matrix? det > 0: M = s·[[cos, −sin], [sin, cos]]  →  a = d, b = −c.
  //                           det < 0: M = s·[[cos, sin], [sin, −cos]]  →  a = −d, b = c.
  const keepsOrientation = D > 0;
  const similar = keepsOrientation
    ? near(T.a, T.d, 1e-7) && near(T.b, -T.c, 1e-7)
    : near(T.a, -T.d, 1e-7) && near(T.b, T.c, 1e-7);
  if (!similar) return { kind: 'other', sentence: 'This map changes the shape (it is not a similarity transformation).' };

  if (near(s, 1, 1e-7)) {
    /* ---------------- isometries ---------------- */
    if (keepsOrientation) {
      const isIdentityMatrix = near(T.a, 1, TOL) && near(T.b, 0, TOL) && near(T.c, 0, TOL) && near(T.d, 1, TOL);
      if (isIdentityMatrix) {
        if (near(v.x, 0, TOL) && near(v.y, 0, TOL)) {
          return { kind: 'identity', sentence: 'The identity: every point stays where it is.' };
        }
        return {
          kind: 'translation',
          vector: v,
          sentence: `Translation by the vector ${fmtPoint(v)}: ${translationSentence(v.x, v.y)}`,
        };
      }
      // Rotation: angle from M = R(θ), center from (I − M)c = v.
      const angle = normalizeAngle(radToDeg(Math.atan2(T.c, T.a)));
      const center = fixedPoint(T) ?? { x: 0, y: 0 };
      return { kind: 'rotation', angle, center, sentence: rotationSentence(angle, center) };
    }

    // Orientation reversed: reflection or glide reflection.
    // M = [[cos α, sin α], [sin α, −cos α]] keeps the direction u = (cos α/2, sin α/2): that is the mirror direction.
    const alpha = Math.atan2(T.c, T.a);
    const u: Vec = { x: Math.cos(alpha / 2), y: Math.sin(alpha / 2) };
    const along = dot(v, u); // part of v along the mirror
    const vPar = scale(u, along);
    const vPerp = sub(v, vPar); // part of v across the mirror
    const line = lineThrough(scale(vPerp, 0.5), u);
    if (near(along, 0, 1e-9)) {
      return { kind: 'reflection', line, sentence: `Reflection in ${lineName(line)}` };
    }
    return {
      kind: 'glide-reflection',
      line,
      vector: vPar,
      sentence: `Glide reflection: reflection in ${lineName(line)} and a translation along it by ${fmtPoint(vPar)}`,
    };
  }

  /* ---------------- similarities that change size ---------------- */
  const center = fixedPoint(T) ?? { x: 0, y: 0 };
  if (keepsOrientation) {
    const angle = normalizeAngle(radToDeg(Math.atan2(T.c, T.a)));
    if (near(angle, 0, 1e-7)) {
      return {
        kind: 'dilation',
        k: s,
        center,
        sentence: `Dilation with center ${centerName(center)} and scale factor ${fmtScale(s)}`,
      };
    }
    if (near(Math.abs(angle), 180, 1e-7)) {
      return {
        kind: 'dilation',
        k: -s,
        center,
        sentence: `Dilation with center ${centerName(center)} and scale factor ${fmtScale(-s)}`,
      };
    }
    return {
      kind: 'spiral-similarity',
      angle,
      scale: s,
      center,
      sentence: `Rotation by ${fmtDeg(Math.abs(angle))} ${angle > 0 ? 'counterclockwise' : 'clockwise'} and dilation with scale factor ${fmtScale(s)}, both about ${centerName(center)} (a spiral similarity)`,
    };
  }
  const alpha = Math.atan2(T.c, T.a);
  const u: Vec = { x: Math.cos(alpha / 2), y: Math.sin(alpha / 2) };
  const line = lineThrough(center, u);
  return {
    kind: 'reflection-dilation',
    scale: s,
    center,
    line,
    sentence: `Reflection in ${lineName(line)} and dilation with center ${centerName(center)} and scale factor ${fmtScale(s)}`,
  };
};
