/**
 * Learn (Milestone 1 version). The full explorable article with its chapters
 * arrives in Milestones 2 and 3; for now this page points to the Lab.
 */
import p from './Page.module.css';

export default function Learn() {
  return (
    <div className={p.page}>
      <div className={p.column}>
        <p className={p.kicker}>Textbook chapter 2.1 and 2.2</p>
        <h1>Transformations on the coordinate plane</h1>
        <p className={p.lede}>
          Every shape on this site can be moved, turned, flipped or resized. A transformation sends each point A of
          the preimage to a point A′ of the image.
        </p>
        <p>
          The chapters of this guide are still being written. You can already try every transformation in the{' '}
          <a href="#/lab">Lab</a>: choose a translation, rotation, reflection or dilation, set its numbers, and watch
          the blue preimage become the red image.
        </p>
        <p>
          <a href="#/lab?shape=triangle&amp;op=rotate&amp;angle=90&amp;cx=0&amp;cy=0">Rotate a triangle by 90° about O</a>
          <br />
          <a href="#/lab?shape=F&amp;op=reflect&amp;line=y%3Dx">Reflect the letter F in the line y = x</a>
          <br />
          <a href="#/lab?shape=triangle&amp;op=dilate&amp;k=-1%2F2&amp;cx=0&amp;cy=0">Dilate a triangle with k = −1/2</a>
        </p>
      </div>
    </div>
  );
}
