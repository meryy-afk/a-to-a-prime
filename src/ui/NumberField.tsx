import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { parseNumber } from '../math/parse';
import s from './ui.module.css';

export interface NumberFieldProps {
  /** Short math symbol shown as the scrubbable label, e.g. "a", "θ", "k". */
  symbol: string;
  /** Plain-language name for screen readers, e.g. "horizontal shift a". */
  name: string;
  value: number;
  onChange: (v: number, text: string) => void;
  format: (v: number) => string;
  /** Change per 4px of horizontal drag on the label. */
  scrubStep: number;
  min?: number;
  max?: number;
  /** Return an error message to reject a value. */
  validate?: (v: number) => string | null;
  /** Unit shown after the field, e.g. "°". */
  unit?: string;
  isText?: boolean;
}

const clamp = (v: number, a = -Infinity, b = Infinity) => Math.min(b, Math.max(a, v));

/**
 * A number field: type a number or a fraction such as 1/3 or −2/3,
 * or drag the label left and right to scrub the value (as in design tools).
 */
export function NumberField({ symbol, name, value, onChange, format, scrubStep, min, max, validate, unit, isText }: NumberFieldProps) {
  const id = useId();
  const errId = useId();
  const [text, setText] = useState(format(value));
  const [error, setError] = useState<string | null>(null);
  const focused = useRef(false);
  const scrub = useRef<{ x: number; v: number } | null>(null);

  useEffect(() => {
    if (!focused.current) {
      setText(format(value));
      setError(null);
    }
  }, [value, format]);

  const commit = (raw: string) => {
    const v = parseNumber(raw);
    if (v === null) {
      setError('Type a number or a fraction, for example 2, −1.5 or 1/3.');
      return;
    }
    const c = clamp(v, min, max);
    const msg = validate?.(c) ?? null;
    if (msg) {
      setError(msg);
      return;
    }
    setError(null);
    onChange(c, raw);
  };

  const onScrubDown = (e: PointerEvent<HTMLSpanElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    scrub.current = { x: e.clientX, v: value };
  };
  const onScrubMove = (e: PointerEvent<HTMLSpanElement>) => {
    if (!scrub.current) return;
    const dx = e.clientX - scrub.current.x;
    const steps = Math.round(dx / 4);
    let v = clamp(scrub.current.v + steps * scrubStep, min, max);
    v = Number(v.toFixed(6));
    if (validate?.(v)) return;
    if (v !== value) onChange(v, String(v));
  };

  return (
    <div className={s.numberField}>
      <span
        className={s.scrubLabel}
        onPointerDown={onScrubDown}
        onPointerMove={onScrubMove}
        onPointerUp={() => (scrub.current = null)}
        onPointerCancel={() => (scrub.current = null)}
        aria-hidden="true"
        title="Drag left or right to change the value"
      >
        {isText ? <span className={s.scrubLabelText}>{symbol}</span> : symbol}
      </span>
      <label htmlFor={id} className="visually-hidden">
        {name}
      </label>
      <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--s-1)' }}>
        <input
          id={id}
          className={s.input}
          inputMode="text"
          autoComplete="off"
          spellCheck={false}
          value={text}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errId : undefined}
          onFocus={() => (focused.current = true)}
          onBlur={() => {
            focused.current = false;
            commit(text);
          }}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') commit(text);
            if (e.key === 'Escape') {
              setText(format(value));
              setError(null);
            }
          }}
        />
        {unit && <span className="num" aria-hidden="true">{unit}</span>}
      </span>
      {error && (
        <span id={errId} className={s.fieldError} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
