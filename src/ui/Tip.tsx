import { useId, type ReactElement, cloneElement } from 'react';
import s from './ui.module.css';

/** A small tooltip shown on hover and on keyboard focus. */
export function Tip({ text, children, below, end }: { text: string; children: ReactElement<{ 'aria-describedby'?: string }>; below?: boolean; end?: boolean }) {
  const id = useId();
  return (
    <span className={[s.tipWrap, below && s.tipBelow, end && s.tipEnd].filter(Boolean).join(' ')}>
      {cloneElement(children, { 'aria-describedby': id })}
      <span role="tooltip" id={id} className={s.tip}>
        {text}
      </span>
    </span>
  );
}
