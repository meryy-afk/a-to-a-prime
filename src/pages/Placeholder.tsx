import p from './Page.module.css';

/** Pages that arrive in later milestones. */
export default function Placeholder({ title, known }: { title: string; known: boolean }) {
  return (
    <div className={p.page}>
      <div className={p.column}>
        <h1>{title}</h1>
        <p className={p.lede}>
          {known ? 'This page is not written yet. It comes in a later milestone.' : 'There is no page at this address.'}
        </p>
        <p>
          Meanwhile, every transformation can be tried in the <a href="#/lab">Lab</a>.
        </p>
      </div>
    </div>
  );
}
