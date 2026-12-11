import p from './Page.module.css';

/** Shown for an address that has no page. */
export default function Placeholder({ title }: { title: string; known?: boolean }) {
  return (
    <div className={p.page}>
      <div className={p.column}>
        <h1>{title}</h1>
        <p className={p.lede}>There is no page at this address.</p>
        <p>
          Start from <a href="#/">Learn</a>, or try every transformation in the <a href="#/lab">Lab</a>.
        </p>
      </div>
    </div>
  );
}
