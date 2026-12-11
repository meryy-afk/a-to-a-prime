import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import s from './ui.module.css';

export interface SliderProps {
  label: string;
  min: number;
  max: number;
  step: number;
  /** Step for Shift + arrow and Page Up / Page Down. */
  bigStep: number;
  value: number;
  onChange: (v: number) => void;
  ticks?: { value: number; label?: string }[];
  format: (v: number) => string;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** A custom slider: ticks at meaningful values, the value label follows the thumb. */
export function Slider({ label, min, max, step, bigStep, value, onChange, ticks = [], format }: SliderProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const pct = (v: number) => ((clamp(v, min, max) - min) / (max - min)) * 100;
  const roundTo = (v: number, st: number) => Math.round(v / st) * st;

  const fromPointer = (e: PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const f = clamp((e.clientX - r.left) / r.width, 0, 1);
    const v = clamp(roundTo(min + f * (max - min), step), min, max);
    // Clean floating dust such as 0.30000000000000004
    onChange(Number(v.toFixed(6)));
  };

  const onKey = (e: KeyboardEvent) => {
    const big = e.shiftKey;
    let v: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') v = value + (big ? bigStep : step);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') v = value - (big ? bigStep : step);
    if (e.key === 'PageUp') v = value + bigStep;
    if (e.key === 'PageDown') v = value - bigStep;
    if (e.key === 'Home') v = min;
    if (e.key === 'End') v = max;
    if (v !== null) {
      e.preventDefault();
      e.stopPropagation();
      onChange(Number(clamp(v, min, max).toFixed(6)));
    }
  };

  const p = pct(value);
  const zero = pct(clamp(0, min, max));
  return (
    <div
      ref={ref}
      className={s.slider}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={format(value)}
      data-dragging={dragging}
      data-keys-own=""
      onKeyDown={onKey}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        fromPointer(e);
      }}
      onPointerMove={(e) => dragging && fromPointer(e)}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
    >
      <div className={s.sliderTrack} />
      <div className={s.sliderFill} style={{ left: `${Math.min(zero, p)}%`, width: `${Math.abs(p - zero)}%` }} />
      {ticks.map((t) => (
        <div key={t.value}>
          <div className={s.sliderTick} style={{ left: `${pct(t.value)}%` }} />
          {t.label && (
            <div className={s.sliderTickLabel} style={{ left: `${pct(t.value)}%` }}>
              {t.label}
            </div>
          )}
        </div>
      ))}
      <div className={s.sliderThumb} style={{ left: `${p}%` }} />
      <div className={s.sliderValue} style={{ left: `${p}%`, transform: `translateX(-${p}%)` }}>
        {format(value)}
      </div>
    </div>
  );
}
