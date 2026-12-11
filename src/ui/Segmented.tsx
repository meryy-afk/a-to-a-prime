import { useRef, type KeyboardEvent } from 'react';
import { Icon, type IconName } from './icons';
import s from './ui.module.css';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
  hint?: string;
}

interface Props<T extends string> {
  label: string;
  value: T;
  options: SegmentOption<T>[];
  onChange: (v: T) => void;
  row?: boolean;
  className?: string;
}

/** A row of mutually exclusive choices (a radio group), operable with arrow keys. */
export function Segmented<T extends string>({ label, value, options, onChange, row, className }: Props<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    let j = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % options.length;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + options.length) % options.length;
    if (e.key === 'Home') j = 0;
    if (e.key === 'End') j = options.length - 1;
    if (j >= 0) {
      e.preventDefault();
      e.stopPropagation();
      onChange(options[j].value);
      refs.current[j]?.focus();
    }
  };
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={[s.segmented, row && s.segmentedRow, className].filter(Boolean).join(' ')}
      data-keys-own=""
    >
      {options.map((o, i) => {
        const checked = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            className={s.segment}
            title={o.hint}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {o.icon && <Icon name={o.icon} size={22} />}
            <span>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
