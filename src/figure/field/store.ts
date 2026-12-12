/**
 * store.ts: two small pieces of shared state for the moving background.
 *
 * 1. Whether the background moves. The reader can pause it with the button
 *    in the top bar (moving content must have a pause, WCAG 2.2.2). It is
 *    off at first when the system asks for reduced motion. The choice is kept.
 * 2. Which transformation the background repeats. The Learn page sets it to
 *    the chapter being read; other pages use a slow cycle of all four.
 *
 * Also: the colors of the pens, read from the CSS tokens, so the canvas
 * follows the light and dark themes.
 */
import { useSyncExternalStore } from 'react';
import type { AmbientMode } from './fieldMath';

const KEY = 'a-to-a-prime-motion';
const REDUCED = '(prefers-reduced-motion: reduce)';

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const readMotion = (): boolean => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'on') return true;
    if (saved === 'off') return false;
  } catch {
    /* storage can be blocked; fall back to the system setting */
  }
  return !(window.matchMedia?.(REDUCED).matches ?? false);
};

let motion = typeof window === 'undefined' ? false : readMotion();

if (typeof window !== 'undefined' && window.matchMedia) {
  window.matchMedia(REDUCED).addEventListener('change', () => {
    motion = readMotion();
    emit();
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const getBackgroundMotion = () => motion;

export function setBackgroundMotion(on: boolean) {
  motion = on;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* not kept, but still applied */
  }
  emit();
}

/** [is the background moving, toggle] */
export function useBackgroundMotion(): [boolean, () => void] {
  const on = useSyncExternalStore(subscribe, getBackgroundMotion, () => false);
  return [on, () => setBackgroundMotion(!on)];
}

/* ---------- which transformation the background repeats ---------- */

let mode: AmbientMode = 'cycle';
export const getAmbientMode = () => mode;
export const setAmbientMode = (m: AmbientMode) => {
  mode = m;
};

/* ---------- pen colors from the CSS tokens ---------- */

export type RGB = [number, number, number];

export interface Pens {
  pre: RGB;
  img: RGB;
  pencil: RGB;
  paper: RGB;
  ink: RGB;
  mono: string;
}

const parseColor = (s: string): RGB => {
  const t = s.trim();
  const hex = t.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const rgb = t.match(/rgba?\(([^)]+)\)/i);
  if (rgb) {
    const [r, g, b] = rgb[1].split(',').map((x) => parseFloat(x));
    return [r, g, b];
  }
  return [128, 128, 128];
};

export const readPens = (): Pens => {
  const cs = getComputedStyle(document.documentElement);
  return {
    pre: parseColor(cs.getPropertyValue('--pre')),
    img: parseColor(cs.getPropertyValue('--img')),
    pencil: parseColor(cs.getPropertyValue('--pencil')),
    paper: parseColor(cs.getPropertyValue('--paper')),
    ink: parseColor(cs.getPropertyValue('--ink')),
    mono: cs.getPropertyValue('--font-mono').trim() || 'monospace',
  };
};

/** The color a fraction s of the way from a to b, as a CSS string. */
export const mix = (a: RGB, b: RGB, s: number): string => {
  const c = (i: number) => Math.round(a[i] + (b[i] - a[i]) * s);
  return `rgb(${c(0)}, ${c(1)}, ${c(2)})`;
};

export const css = (c: RGB): string => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
