import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './icons';
import s from './ui.module.css';
import { Tip } from './Tip';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: IconName;
  /** Text label. For icon-only buttons it becomes the accessible name and the tooltip. */
  label: string;
  iconOnly?: boolean;
  quiet?: boolean;
  large?: boolean;
  /** Extra tooltip text (for example the keyboard shortcut). */
  hint?: string;
  tipBelow?: boolean;
  /** Align the tooltip with the right edge (for buttons near the right side). */
  tipEnd?: boolean;
  children?: ReactNode;
}

export function Button({ icon, label, iconOnly, quiet, large, hint, tipBelow, tipEnd, className, children, ...rest }: ButtonProps) {
  const cls = [s.button, iconOnly && s.iconOnly, quiet && s.quiet, large && s.large, className].filter(Boolean).join(' ');
  const btn = (
    <button type="button" className={cls} aria-label={iconOnly ? label : undefined} {...rest}>
      {icon && <Icon name={icon} size={large ? 22 : 20} />}
      {!iconOnly && <span>{label}</span>}
      {children}
    </button>
  );
  if (iconOnly || hint) {
    return (
      <Tip text={hint ? (iconOnly ? `${label} (${hint})` : hint) : label} below={tipBelow} end={tipEnd}>
        {btn}
      </Tip>
    );
  }
  return btn;
}
