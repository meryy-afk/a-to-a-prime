/**
 * About this project. Part (b) is an EMPTY TEMPLATE on purpose: the student
 * writes it in his own words (brief, section 16).
 */
import p from './Page.module.css';

/**
 * The task, in the teacher's words (summative for Term 2, option 1 for
 * criterion D, plus criterion C), and where the site meets each part.
 */
const REQUIREMENTS = [
  { id: 'R1', crit: 'D', need: 'A visual site that explains topic 2.1 or 2.2', where: 'Learn: the chapters on 2.1 and 2.2', href: '#/?to=what-is' },
  { id: 'R2', crit: 'D', need: 'Explaining animations of moving triangles, rotating shapes and shapes changing in size', where: 'A moving figure in every chapter, and the Lab', href: '#/?to=rotation' },
  { id: 'R3', crit: 'D', need: 'The user chooses the exact transformation: rotation, translation, reflection, or homothety (enlarging or reducing)', where: 'Lab: Translate, Rotate, Reflect or Dilate', href: '#/lab?op=translate' },
  { id: 'R4', crit: 'D', need: 'The user chooses the scale factor, the rotation in degrees, the vector of translation and the exact line of reflection', where: 'Lab: the parameter panel', href: '#/lab?op=dilate&k=2' },
  { id: 'R5', crit: 'D', need: 'All moves are animated', where: 'Lab: play, pause, step and the time scrubber', href: '#/lab?op=rotate&angle=90' },
  { id: 'R6', crit: 'C', need: 'The steps are explained in English with appropriate mathematical words', where: 'The site text, and "How I built it" below', href: '#/about?to=how-i-built-it' },
];

/** Exact demos: each link opens the Lab with the numbers already set. */
const DEMOS = [
  { what: 'Translation by the vector (−5, −3)', href: '#/lab?shape=triangle&op=translate&a=-5&b=-3' },
  { what: 'Rotation by 90° counterclockwise about the origin', href: '#/lab?shape=triangle&op=rotate&angle=90&cx=0&cy=0' },
  { what: 'Rotation by 45° clockwise about the point (2, 1)', href: '#/lab?shape=flag&op=rotate&angle=-45&cx=2&cy=1' },
  { what: 'Reflection in the x-axis', href: '#/lab?shape=F&op=reflect&line=x-axis' },
  { what: 'Reflection in the line x = 2', href: '#/lab?shape=F&op=reflect&line=x%3Dh&h=2' },
  { what: 'Reflection in the line y = 2x − 1', href: '#/lab?shape=triangle&op=reflect&line=mx%2Bc&m=2&c=-1' },
  { what: 'Enlargement: dilation with center O and k = 2', href: '#/lab?shape=triangle&op=dilate&k=2&cx=0&cy=0' },
  { what: 'Reduction: dilation with center (1, 1) and k = 1/2', href: '#/lab?shape=arrow&op=dilate&k=1%2F2&cx=1&cy=1' },
  { what: 'Dilation with a negative scale factor, k = −1/3', href: '#/lab?shape=triangle&op=dilate&k=-1%2F3&cx=0&cy=0' },
];

const TEMPLATE = [
  'The steps I took, from the task to the finished site',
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
        <p className={p.column}>
          The task is the Term 2 summative, option 1 for criterion D (a visual site on topic 2.1 or 2.2), together with
          criterion C (communicating in English with correct mathematical words).
        </p>
        <table className={p.table}>
          <thead>
            <tr>
              <th scope="col">Requirement</th>
              <th scope="col">Criterion</th>
              <th scope="col">What it asks</th>
              <th scope="col">Where to see it</th>
            </tr>
          </thead>
          <tbody>
            {REQUIREMENTS.map((r) => (
              <tr key={r.id}>
                <td className="num">{r.id}</td>
                <td>{r.crit}</td>
                <td>{r.need}</td>
                <td>
                  <a href={r.href}>{r.where}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className={`${p.section} ${p.column}`} aria-labelledby="demos">
        <h2 id="demos">Exact demos, one click each</h2>
        <p>
          Each link opens the Lab with the transformation and its numbers already chosen. The move plays at once; press
          Space or Replay to see it again, and drag the time scrubber to stop at any moment.
        </p>
        <ul className={p.demos}>
          {DEMOS.map((d) => (
            <li key={d.href}>
              <a href={d.href}>{d.what}</a>
            </li>
          ))}
        </ul>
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
