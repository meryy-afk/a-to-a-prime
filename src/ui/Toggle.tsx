import s from './ui.module.css';

interface Props {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  shortcut?: string;
}

/** An on/off switch. */
export function Toggle({ label, hint, checked, onChange, shortcut }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={s.toggle}
      onClick={() => onChange(!checked)}
      aria-keyshortcuts={shortcut}
    >
      <span className={s.toggleText}>
        <span>{label}</span>
        {hint && <span className={s.toggleHint}>{hint}</span>}
      </span>
      <span className={s.switch} aria-hidden="true" />
    </button>
  );
}
