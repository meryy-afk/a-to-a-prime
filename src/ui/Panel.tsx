import { useId, useState, type ReactNode } from 'react';
import { Icon } from './icons';
import s from './ui.module.css';

/** A section with a heading button that opens and closes it. */
export function Panel({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <section className={s.panel}>
      <h3 style={{ fontSize: 'inherit', margin: 0 }}>
        <button type="button" className={s.panelHead} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          <span>{title}</span>
          <Icon name="chevron" size={18} />
        </button>
      </h3>
      <div id={id} className={s.panelBody} hidden={!open}>
        {children}
      </div>
    </section>
  );
}
