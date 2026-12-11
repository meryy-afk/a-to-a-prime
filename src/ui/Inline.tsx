/**
 * Reactive sentences (the "Tangle" idea): values inside a sentence that the
 * reader can change, and that update the figure next to it.
 *
 *   <Scrub>   a number: drag it left or right, or focus it and use the arrow keys.
 *   <Choice>  a word with alternatives: click it (or press Enter) to switch.
 *   <Term>    a word linked to an object in the figure: hovering one highlights the other.
 */
import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import s from './inline.module.css';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

interface ScrubProps {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  /** Step for Shift + arrow. */
  bigStep?: number;
  /** Pixels of drag per step. */
  pxPerStep?: number;
  format: (v: number) => string;
  /** Plain-language name for screen readers, e.g. "angle of rotation". */
  name: string;
}

export function Scrub({ value, onChange, min, max, step, bigStep, pxPerStep = 6, format, name }: ScrubProps) {
  const start = useRef<{ x: number; v: number } | null>(null);
  const [drag, setDrag] = useState(false);
  const snap = (v: number) => clamp(Math.round(v / step) * step, min, max);
  const clean = (v: number) => Math.round(v * 1e6) / 1e6;

  const down = (e: PointerEvent<HTMLSpanElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, v: value };
    setDrag(true);
  };
  const move = (e: PointerEvent<HTMLSpanElement>) => {
    if (!start.current) return;
    const steps = Math.round((e.clientX - start.current.x) / pxPerStep);
    const next = clean(snap(start.current.v + steps * step));
    if (next !== value) onChange(next);
  };
  const up = () => {
    start.current = null;
    setDrag(false);
  };
  const key = (e: KeyboardEvent<HTMLSpanElement>) => {
    const big = bigStep ?? step * 5;
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = value + (e.shiftKey ? big : step);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = value - (e.shiftKey ? big : step);
    if (e.key === 'Home') next = min;
    if (e.key === 'End') next = max;
    if (next === null) return;
    e.preventDefault();
    onChange(clean(snap(next)));
  };

  return (
    <span
      className={s.scrub}
      data-dragging={drag}
      role="slider"
      tabIndex={0}
      aria-label={name}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={format(value)}
      data-keys-own=""
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
      title="Drag left or right, or use the arrow keys"
    >
      {format(value)}
    </span>
  );
}

interface ChoiceProps<T extends string> {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  name: string;
}

/** A word that switches to the next option when clicked. */
export function Choice<T extends string>({ value, options, onChange, name }: ChoiceProps<T>) {
  const i = Math.max(0, options.findIndex((o) => o.value === value));
  const next = options[(i + 1) % options.length];
  return (
    <button
      type="button"
      className={s.choice}
      aria-label={`${name}: ${options[i].label}. Click for ${next.label}.`}
      onClick={() => onChange(next.value)}
    >
      {options[i].label}
    </button>
  );
}

interface TermProps {
  id: string;
  active: string | null;
  setActive: (id: string | null) => void;
  children: ReactNode;
}

/** A word that is linked to an object in the figure (yellow highlighter on hover or focus). */
export function Term({ id, active, setActive, children }: TermProps) {
  return (
    <span
      className={s.term}
      data-on={active === id}
      tabIndex={0}
      onPointerEnter={() => setActive(id)}
      onPointerLeave={() => setActive(null)}
      onFocus={() => setActive(id)}
      onBlur={() => setActive(null)}
    >
      {children}
    </span>
  );
}
