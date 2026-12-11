/**
 * Real life (#/real-life): six situations, each with its own layout, each
 * ending with "Does the answer make sense?" (criterion D).
 */
import { Ferris } from './reallife/Ferris';
import { Photocopier, Pinhole, Pupil } from './reallife/Optics';
import { FriezePatterns } from './reallife/Frieze';
import { CssTransforms } from './reallife/CssTransforms';
import r from './reallife/reallife.module.css';

export default function RealLife() {
  return (
    <div className={r.page}>
      <header className={r.intro}>
        <h1>Transformations in real life</h1>
        <p className={r.lede}>
          Each situation below is solved in four moves: find the transformation hidden in it, choose a strategy, compute
          with a sensible accuracy, and check that the answer makes sense.
        </p>
        <nav aria-label="Situations on this page" className={r.toc}>
          <a href="#/real-life?to=ferris">Ferris wheel</a>
          <a href="#/real-life?to=pinhole">Pinhole camera</a>
          <a href="#/real-life?to=photocopier">Photocopier</a>
          <a href="#/real-life?to=pupil">Pupil of the eye</a>
          <a href="#/real-life?to=frieze">Border ornaments</a>
          <a href="#/real-life?to=css">This website</a>
        </nav>
      </header>
      <Ferris />
      <Pinhole />
      <Photocopier />
      <Pupil />
      <FriezePatterns />
      <CssTransforms />
    </div>
  );
}
