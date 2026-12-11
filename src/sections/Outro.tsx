/**
 * The end of Learn: where to go next. One short paragraph with plain links,
 * not a row of cards.
 */
import c from './chapter.module.css';
import o from './outro.module.css';

export function Outro() {
  return (
    <section id="next" className={`${c.chapter} ${o.outro}`} aria-labelledby="next-title">
      <div className={c.inner}>
        <h2 id="next-title">Now move a shape yourself</h2>
        <div className={c.text}>
          <p>
            The <a href="#/lab">Lab</a> does every transformation from this page with numbers you choose: the translation
            vector, the angle and the center of rotation, the line of reflection, the scale factor. The{' '}
            <a href="#/compose">Composition studio</a> chains up to four of them and names the single transformation that
            does the same. <a href="#/real-life">Real life</a> uses them to answer questions from the textbook, and the{' '}
            <a href="#/challenge">Challenge</a> checks whether you can name a transformation from its picture.
          </p>
        </div>
      </div>
    </section>
  );
}
