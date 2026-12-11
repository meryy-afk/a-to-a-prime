/**
 * Three dilations in real life: the pinhole camera (textbook Example 11),
 * the photocopier (Practice 11) and the pupil of the eye (Research time).
 * Each figure is drawn from the numbers, not from a picture.
 */
import { useState } from 'react';
import { Slider } from '../../ui/Slider';
import { Choice, Scrub } from '../../ui/Inline';
import { Tex } from '../../ui/Tex';
import { SenseCheck } from '../../sections/Notes';
import f from '../../figure/figure.module.css';
import r from './reallife.module.css';

/** At most 2 decimals, without trailing zeros, with a true minus sign: 2, 2.5, 9.33. */
const two = (x: number) => String(Math.round(x * 100) / 100).replace('-', '−');
/** −6.67 × 10⁻¹² written with superscript digits. */
const sci = (x: number) => {
  const e = Math.floor(Math.log10(Math.abs(x)));
  const m = x / 10 ** e;
  const sup = String(e)
    .replace('-', '⁻')
    .replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
  return `${m < 0 ? '−' : ''}${Math.abs(m).toFixed(2)} × 10${sup}`;
};

/* ------------------------------------------------------------------ */
/* Pinhole camera                                                      */
/* ------------------------------------------------------------------ */

const SUN_DIAMETER_KM = 1_400_000;
const SUN_DISTANCE_KM = 150_000_000;

export function Pinhole() {
  const [d, setD] = useState(1000); // screen distance behind the hole, mm
  // similar triangles: image / screen distance = Sun's diameter / Sun's distance
  const image = (SUN_DIAMETER_KM * d) / SUN_DISTANCE_KM; // mm
  const k = -d / (SUN_DISTANCE_KM * 1e6); // both in mm; negative: the image is on the other side of the hole

  // drawing (not to scale): the Sun on the left, the hole, the screen on the right
  const hole = { x: 560, y: 150 };
  const sunX = 90;
  const sunR = 62;
  const dPx = 60 + (d / 2000) * 330;
  const screenX = hole.x + dPx;
  const half = (sunR * dPx) / (hole.x - sunX); // similar triangles in the drawing
  const T = { x: sunX, y: hole.y - sunR };
  const B = { x: sunX, y: hole.y + sunR };
  const T2 = { x: screenX, y: hole.y + half };
  const B2 = { x: screenX, y: hole.y - half };

  return (
    <section id="pinhole" className={r.demo} aria-labelledby="pinhole-title">
      <p className={r.kicker}>Textbook, Example 11</p>
      <h2 id="pinhole-title">A pinhole camera is a dilation with a negative k</h2>
      <figure className={r.pinholeFigure}>
        <svg viewBox="0 0 1000 300" className={r.svg} role="img" aria-label={`Side view of a pinhole camera. Rays from the top and the bottom of the Sun cross at the hole, so the image on the screen is upside down. The image is about ${two(image)} millimetres across.`}>
          <circle cx={sunX} cy={hole.y} r={sunR} fill="var(--pre-fill)" stroke="var(--pre)" strokeWidth={2.5} />
          <line x1={T.x} y1={T.y} x2={B.x} y2={B.y} stroke="var(--pre)" strokeWidth={2.5} />
          {/* rays through the hole */}
          <path className={f.pencil} d={`M${T.x} ${T.y}L${T2.x} ${T2.y}M${B.x} ${B.y}L${B2.x} ${B2.y}`} />
          {/* the wall with the hole */}
          <line x1={hole.x} y1={20} x2={hole.x} y2={hole.y - 5} stroke="var(--ink)" strokeWidth={4} />
          <line x1={hole.x} y1={hole.y + 5} x2={hole.x} y2={280} stroke="var(--ink)" strokeWidth={4} />
          <circle cx={hole.x} cy={hole.y} r={3} fill="var(--ink)" />
          {/* the screen and the image */}
          <line x1={screenX} y1={40} x2={screenX} y2={260} stroke="var(--pencil)" strokeWidth={2} />
          <line x1={T2.x} y1={T2.y} x2={B2.x} y2={B2.y} stroke="var(--img)" strokeWidth={4} strokeLinecap="round" />
          <text className={`${f.label} ${f.labelPre}`} x={T.x - 14} y={T.y} fontSize={18} textAnchor="end">T</text>
          <text className={`${f.label} ${f.labelPre}`} x={B.x - 14} y={B.y + 6} fontSize={18} textAnchor="end">B</text>
          <text className={`${f.label} ${f.labelImg}`} x={T2.x + 12} y={T2.y + 6} fontSize={18}>
            T<tspan className={f.mathMain}>′</tspan>
          </text>
          <text className={`${f.label} ${f.labelImg}`} x={B2.x + 12} y={B2.y + 2} fontSize={18}>
            B<tspan className={f.mathMain}>′</tspan>
          </text>
          <text className={f.figText} x={hole.x} y={296} textAnchor="middle">pinhole: the center of dilation</text>
          <text className={f.figText} x={(sunX + hole.x) / 2} y={30} textAnchor="middle">to the Sun: 150 000 000 km (not to scale)</text>
          <text className={f.figText} x={(hole.x + screenX) / 2} y={30} textAnchor="middle">{d} mm</text>
        </svg>
      </figure>
      <div className={r.pinholeText}>
        <div>
          <p>
            Light from the top of the Sun, T, goes through the hole and lands at the bottom of the screen, T′; light from
            the bottom lands at the top. The hole is the center of a dilation, and the image is on the other side of the
            center, upside down. That is exactly what a negative scale factor does.
          </p>
          <div className={r.slider}>
            <Slider label="Distance from the hole to the screen in millimetres" min={100} max={2000} step={50} bigStep={250} value={d} onChange={setD} format={(v) => `${v} mm`} ticks={[{ value: 1000, label: '1000' }]} />
          </div>
        </div>
        <div>
          <p>The two triangles are similar, so</p>
          <p className={r.formula}>
            <Tex tex={`\\text{image} = 1\\,400\\,000\\ \\text{km} \\cdot \\dfrac{${d}\\ \\text{mm}}{150\\,000\\,000\\ \\text{km}}`} block />
            <Tex tex={`\\approx ${two(image)}\\ \\text{mm}`} block />
          </p>
          <p>
            The scale factor is <Tex tex="k = -\dfrac{\text{image distance}}{\text{object distance}}" /> ={' '}
            <span className="coord">{sci(k)}</span>. It is tiny because the Sun is very far away, and negative because the
            image is turned through the center. The textbook's solution does not mention k, but its sign is the reason
            the picture is upside down.
          </p>
        </div>
        <SenseCheck>
          <p>
            With the screen 1000 mm behind the hole the Sun's image is about 9.3 mm across: the size of a fingernail. That
            is what a pinhole viewer shows during an eclipse. Doubling the distance doubles the image, as a dilation should.
          </p>
        </SenseCheck>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Photocopier                                                         */
/* ------------------------------------------------------------------ */

export function Photocopier() {
  const [word, setWord] = useState<'to' | 'by'>('to');
  const [pct, setPct] = useState(75);
  // "reduced to 75 %" keeps 75 %: k = 0.75.  "reduced by 75 %" takes 75 % away: k = 0.25.
  const k = word === 'to' ? pct / 100 : 1 - pct / 100;
  const W = 297;
  const H = 420;
  const s = 0.55; // px per mm in the drawing
  const fmt = (x: number) => String(Math.round(x * 10000) / 10000);

  return (
    <section id="photocopier" className={r.demo} aria-labelledby="copier-title">
      <div className={r.copier}>
        <div>
          <p className={r.kicker}>Textbook, Practice 11</p>
          <h2 id="copier-title">“To 75 %” or “by 75 %”?</h2>
          <p className={r.sentence}>
            A 297 × 420 mm sheet is reduced{' '}
            <Choice
              value={word}
              name="reduced to or by"
              options={[
                { value: 'to', label: 'to' },
                { value: 'by', label: 'by' },
              ]}
              onChange={setWord}
            />{' '}
            <Scrub value={pct} onChange={setPct} min={5} max={95} step={5} format={(v) => `${v} %`} name="percentage" />.
          </p>
          <p>
            So the scale factor is <strong>k = {fmt(k)}</strong>, and the copy is{' '}
            <span className="coord">
              {fmt(W * k)} × {fmt(H * k)} mm
            </span>
            . Its area is multiplied by <Tex tex={`k^2 = ${fmt(k * k)}`} />, which is <strong>{fmt(k * k * 100)} %</strong> of
            the paper, not {word === 'to' ? pct : 100 - pct} %.
          </p>
          <p>
            “Reduced to 75 %” means the copy keeps 75 % of each length: k = 0.75, a copy of 222.75 × 315 mm with 56.25 % of
            the area. “Reduced by 75 %” means 75 % is taken away: k = 0.25. The mathematics is the same; reading the
            context decides which k is meant.
          </p>
          <SenseCheck>
            <p>
              The copy keeps the shape of the sheet: <Tex tex="222.75 : 315 = 297 : 420" />. Its area, 56.25 %, is less than
              75 % because both the width and the height shrink: three quarters of three quarters is nine sixteenths.
            </p>
          </SenseCheck>
        </div>
        <figure className={r.copierFigure}>
          <svg viewBox={`0 0 ${W * s + 40} ${H * s + 40}`} className={r.svg} role="img" aria-label={`A 297 by 420 millimetre sheet and its copy at scale factor ${fmt(k)}, drawn from the same corner.`}>
            <rect x={20} y={20} width={W * s} height={H * s} fill="var(--pre-fill)" stroke="var(--pre)" strokeWidth={2.5} />
            <rect x={20} y={20} width={W * k * s} height={H * k * s} fill="var(--img-fill)" stroke="var(--img)" strokeWidth={2.5} style={{ transition: 'width var(--dur-ui) var(--ease-ui), height var(--dur-ui) var(--ease-ui)' }} />
            <line className={f.pencil} x1={20} y1={20} x2={20 + W * s} y2={20 + H * s} />
            <text className={f.figText} x={20 + (W * s) / 2} y={14} textAnchor="middle">297 mm</text>
            <text className={f.figText} x={14 + W * k * s} y={8 + H * k * s} textAnchor="end">
              {fmt(W * k)} × {fmt(H * k)}
            </text>
          </svg>
          <figcaption className={r.caption}>The corner of the copier is the center of the dilation: the diagonal passes through both corners.</figcaption>
        </figure>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Pupil of the eye                                                    */
/* ------------------------------------------------------------------ */

export function Pupil() {
  const [k, setK] = useState(2);
  const r0 = 9; // px, the pupil on the left
  const extra = (k * k - 1) * 100;
  return (
    <section id="pupil" className={r.demo} aria-labelledby="pupil-title">
      <div className={r.pupil}>
        <p className={r.kicker}>Textbook, Research time</p>
        <h2 id="pupil-title">A pupil twice as wide lets in four times the light</h2>
        <figure className={r.eyes}>
          <svg viewBox="0 0 520 170" className={r.svg} role="img" aria-label={`Two eyes. The pupil on the right has ${two(k)} times the radius of the pupil on the left, so it lets in ${two(k * k)} times as much light.`}>
            <Eye cx={130} r={r0} label="radius r" />
            <Eye cx={390} r={r0 * k} label={`radius ${two(k)}r`} />
          </svg>
        </figure>
        <div className={r.slider}>
          <Slider label="Scale factor k of the pupil's radius" min={1} max={4} step={0.1} bigStep={0.5} value={k} onChange={(v) => setK(Math.round(v * 10) / 10)} format={(v) => `k = ${v.toFixed(1)}`} ticks={[{ value: 1, label: '1' }, { value: 2, label: '2' }, { value: 3, label: '3' }, { value: 4, label: '4' }]} />
        </div>
        <p className={r.centerText}>
          The pupil is a circle, and in the dark it dilates about its center. Its radius is multiplied by k, so the area
          that lets light in is multiplied by <Tex tex={`k^2 = ${two(k * k)}`} />: that is{' '}
          <strong>{extra.toFixed(0)} % more light</strong>.
        </p>
        <SenseCheck>
          <p>
            A pupil from 2 mm across in daylight to 8 mm in the dark is k = 4, so 16 times the light. A small change in
            radius gives a large change in area, which is why the eye can adapt so quickly to a dark room.
          </p>
        </SenseCheck>
      </div>
    </section>
  );
}

function Eye({ cx, r: pr, label }: { cx: number; r: number; label: string }) {
  const cy = 78;
  return (
    <g>
      <path d={`M${cx - 110} ${cy}Q${cx} ${cy - 78} ${cx + 110} ${cy}Q${cx} ${cy + 78} ${cx - 110} ${cy}Z`} fill="var(--paper)" stroke="var(--ink)" strokeWidth={2} />
      <circle cx={cx} cy={cy} r={38} fill="none" stroke="var(--pencil)" strokeWidth={1.5} />
      <circle cx={cx} cy={cy} r={pr} fill="var(--ink)" style={{ transition: 'r var(--dur-ui) var(--ease-ui)' }} />
      <text className={f.figText} x={cx} y={162} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}
