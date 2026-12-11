/**
 * About this project. Part (b) is an EMPTY TEMPLATE on purpose: the student
 * writes it in his own words (brief, section 16).
 */
import p from './Page.module.css';

const REQUIREMENTS = [
  { id: 'R1', need: 'A visual site that explains topic 2.1 or 2.2', where: 'Learn: the chapters on 2.1 and 2.2', href: '#/?to=what-is' },
  { id: 'R2', need: 'Animations of moving, rotating or resizing shapes', where: 'A moving figure in every chapter, and the Lab', href: '#/?to=rotation' },
  { id: 'R3', need: 'The user chooses the transformation', where: 'Lab: Translate, Rotate, Reflect or Dilate', href: '#/lab?op=translate' },
  { id: 'R4', need: 'The user chooses the scale factor, angle, vector and line of reflection', where: 'Lab: the parameter panel', href: '#/lab?op=dilate&k=2' },
  { id: 'R5', need: 'All moves are animated', where: 'Lab: play, pause, step and the time scrubber', href: '#/lab?op=rotate&angle=90' },
  { id: 'R6', need: 'An explanation in English with correct vocabulary', where: 'The site text, and "How I built it" below', href: '#/about?to=how-i-built-it' },
];

const TEMPLATE = [
  'What each transformation is, and its rule',
  'How each animation is computed from t',
  'Checks on textbook examples, by hand',
  'My design decisions',
];

export default function About() {
  return (
    <div className={p.page}>
      <div className={p.column}>
        <h1>About this project</h1>
        <p className={p.lede}>
          A school project for Mathematics, Term 2: an explorable guide to transformations, based on chapter 2 of the
          textbook.
        </p>
      </div>

      <section className={p.section} aria-labelledby="meets">
        <h2 id="meets">How this site meets the task</h2>
        <table className={p.table}>
          <thead>
            <tr>
              <th scope="col">Requirement</th>
              <th scope="col">What it asks</th>
              <th scope="col">Where to see it</th>
            </tr>
          </thead>
          <tbody>
            {REQUIREMENTS.map((r) => (
              <tr key={r.id}>
                <td className="num">{r.id}</td>
                <td>{r.need}</td>
                <td>
                  <a href={r.href}>{r.where}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className={`${p.section} ${p.column}`} aria-labelledby="how-i-built-it">
        <h2 id="how-i-built-it">How I built it, and the mathematics behind the animations</h2>
        {TEMPLATE.map((h) => (
          <div key={h} className={p.template}>
            <h3>{h}</h3>
            <p className={p.empty}>To be written by the student.</p>
          </div>
        ))}
      </section>

      <section className={`${p.section} ${p.column}`} aria-labelledby="sources">
        <h2 id="sources">Sources</h2>
        <p>
          Textbook, chapter 2. Section 2.1, "Transformations and its properties", pages 58 to 73. Section 2.2,
          "Homothetic transformations and its properties", pages 76 to 80.
        </p>
      </section>

      <section className={`${p.section} ${p.column}`} aria-labelledby="credits">
        <h2 id="credits">Credits</h2>
        <p>
          Fonts: Source Serif 4, IBM Plex Sans and IBM Plex Mono (SIL Open Font License). Mathematics typeset with
          KaTeX. Every figure is drawn from the mathematics in the code. The names of the seven border patterns are
          J. H. Conway's. The ram's-horn curl is an original drawing inspired by the Kazakh “қошқар мүйіз” motif.
        </p>
        <p className={p.empty}>Acknowledgement of AI assistance, if the school requires it: to be written by the student.</p>
      </section>
    </div>
  );
}
