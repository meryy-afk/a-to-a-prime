/**
 * Recurring pieces of a chapter. They look the same everywhere, but each
 * chapter places them where they belong in its own story.
 *
 *   <Sidenote>   in the right margin from 1100px; a small expandable note on narrower screens
 *   <TermLine>   a term in English, Russian and Kazakh (from the textbook's lists only)
 *   <RuleBox>    a rule, typeset with KaTeX
 *   <Mistake>    a "Common mistake" note
 *   <Why>        the start of a "why it works" proof
 */
import { useId, useState, type ReactNode } from 'react';
import { termById } from '../content/terms';
import { Icon } from '../ui/icons';
import c from './chapter.module.css';

/**
 * A margin note. `inline` keeps it in the text column (for chapters whose
 * right margin is taken by a figure); it is then always shown on wide screens.
 */
export function Sidenote({ title, children, inline }: { title: string; children?: ReactNode; inline?: boolean }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <aside className={`${c.sidenote} ${inline ? c.snInline : ''}`} data-open={open} aria-label={title}>
      <button type="button" className={c.snToggle} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <Icon name="chevron" size={16} />
        {title}
      </button>
      <p className={c.snTitle}>{title}</p>
      {children && (
        <div id={id} className={c.snBody}>
          {children}
        </div>
      )}
    </aside>
  );
}

/** "rotation: поворот (Russian), бұру (Kazakh)". Words not in the textbook's list are not shown. */
export function TermLine({ id }: { id: string }) {
  const t = termById(id);
  if (!t) return null;
  return (
    <p className={c.termLine}>
      <span className={c.termEn}>{t.en}</span>
      {t.ru && (
        <>
          {' '}
          <span lang="ru">{t.ru}</span> <span className={c.termLang}>ru</span>
        </>
      )}
      {t.kk && !t.check && (
        <>
          {' '}
          <span lang="kk">{t.kk}</span> <span className={c.termLang}>kk</span>
        </>
      )}
      {t.check && <span className={c.termLang}> (Kazakh: check in the textbook)</span>}
    </p>
  );
}

export function RuleBox({ title = 'Rule', children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <div className={[c.rule, className].filter(Boolean).join(' ')}>
      <p className={c.ruleTitle}>{title}</p>
      {children}
    </div>
  );
}

export function Mistake({ children }: { children: ReactNode }) {
  return (
    <div className={c.mistake}>
      <p className={c.mistakeTitle}>
        <Icon name="cross" size={16} />
        Common mistake
      </p>
      {children}
    </div>
  );
}

export function SenseCheck({ children }: { children: ReactNode }) {
  return (
    <div className={c.sense}>
      <p className={c.mistakeTitle}>
        <Icon name="check" size={16} />
        Does the answer make sense?
      </p>
      {children}
    </div>
  );
}
