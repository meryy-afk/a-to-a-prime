/**
 * "This website is made of transformations": CSS has translate(), rotate() and
 * scale(), and the browser turns each of them into a matrix. The only twist is
 * that the screen's y-axis points DOWN, so a counterclockwise turn in math is
 * rotate(−θ) in CSS, and the math vector (a, b) is translate(a, −b).
 */
import { useState } from 'react';
import { specToAffine, type Op, type TransformSpec } from '../../math/transforms';
import { num } from '../../math/format';
import { Segmented } from '../../ui/Segmented';
import { Slider } from '../../ui/Slider';
import { Tex } from '../../ui/Tex';
import { SenseCheck } from '../../sections/Notes';
import r from './reallife.module.css';

const UNIT = 24; // px per unit on the stage

const clean = (x: number) => {
  const v = Math.round(x * 1000) / 1000;
  return Object.is(v, -0) ? 0 : v;
};

export function CssTransforms() {
  const [op, setOp] = useState<Op>('rotate');
  const [value, setValue] = useState(30);
  const v = op === 'rotate' ? value : op === 'translate' ? value : op === 'dilate' ? value : 0;
  const spec: TransformSpec =
    op === 'translate'
      ? { op, a: v, b: v / 2 }
      : op === 'rotate'
        ? { op, angle: v, center: { x: 0, y: 0 } }
        : op === 'reflect'
          ? { op, line: { kind: 'y-axis' } }
          : { op, k: v, center: { x: 0, y: 0 } };
  const M = specToAffine(spec);

  // The same map for the screen (y down): conjugate by the flip y → −y.
  // CSS is code, so its numbers use the ASCII hyphen-minus (a true minus sign would be invalid CSS).
  const c = (x: number) => String(clean(x));
  const css =
    op === 'translate'
      ? `translate(${c(v * UNIT)}px, ${c((-v / 2) * UNIT)}px)`
      : op === 'rotate'
        ? `rotate(${c(-v)}deg)`
        : op === 'reflect'
          ? 'scale(-1, 1)'
          : `scale(${c(v)})`;
  // CSS matrix(a, b, c, d, e, f) is [[a, c, e], [b, d, f]] in screen coordinates.
  const sm = { a: M.a, b: -M.c, c: -M.b, d: M.d, e: M.e * UNIT, f: -M.f * UNIT };
  const matrixText = `matrix(${[sm.a, sm.b, sm.c, sm.d, sm.e, sm.f].map((x) => c(Math.round(x * 100) / 100)).join(', ')})`;
  const tex = `\\begin{pmatrix} ${num(clean(M.a)).replace('−', '-')} & ${num(clean(M.b)).replace('−', '-')} \\\\ ${num(clean(M.c)).replace('−', '-')} & ${num(clean(M.d)).replace('−', '-')} \\end{pmatrix}`;

  const setOpReset = (o: Op) => {
    setOp(o);
    setValue(o === 'rotate' ? 30 : o === 'translate' ? 2 : o === 'dilate' ? 1.5 : 0);
  };

  return (
    <section id="css" className={r.demo} aria-labelledby="css-title">
      <p className={r.kicker}>This website</p>
      <h2 id="css-title">This website is made of transformations</h2>
      <div className={r.css}>
        <div className={r.cssControls}>
          <p>
            Web pages move things with CSS: <code>translate()</code>, <code>rotate()</code> and <code>scale()</code>. And{' '}
            <code>scale(-1, 1)</code> is literally a reflection in the y-axis.
          </p>
          <Segmented
            label="Transformation"
            value={op}
            options={[
              { value: 'translate', label: 'Translate', icon: 'translate' },
              { value: 'rotate', label: 'Rotate', icon: 'rotate' },
              { value: 'reflect', label: 'Reflect', icon: 'reflect' },
              { value: 'dilate', label: 'Dilate', icon: 'dilate' },
            ]}
            onChange={setOpReset}
          />
          {op !== 'reflect' && (
            <div className={r.slider}>
              <Slider
                label={op === 'rotate' ? 'Angle in degrees' : op === 'translate' ? 'Vector (a, a/2)' : 'Scale factor k'}
                min={op === 'rotate' ? -180 : op === 'translate' ? -4 : 0.25}
                max={op === 'rotate' ? 180 : op === 'translate' ? 4 : 2}
                step={op === 'rotate' ? 5 : op === 'translate' ? 0.5 : 0.25}
                bigStep={op === 'rotate' ? 45 : 1}
                value={value}
                onChange={setValue}
                format={(x) => (op === 'rotate' ? `θ = ${num(x)}°` : op === 'translate' ? `(${num(x)}, ${num(x / 2)})` : `k = ${num(x)}`)}
              />
            </div>
          )}
        </div>
        <div className={r.stage} aria-hidden="true">
          <svg viewBox="-90 -90 180 180" className={r.stageSvg}>
            <line x1={-90} y1={0} x2={90} y2={0} stroke="var(--grid-major)" />
            <line x1={0} y1={-90} x2={0} y2={90} stroke="var(--grid-major)" />
            <polygon points={`${UNIT},${-UNIT} ${5 * UNIT * 0.6},${-2 * UNIT * 0.6} ${2 * UNIT * 0.6},${-4 * UNIT * 0.6}`} fill="var(--pre-fill)" stroke="var(--pre)" strokeWidth={2} strokeDasharray="4 3" />
            {/* the same triangle, moved by the CSS transform below (the browser does the math) */}
            <g style={{ transform: css, transformOrigin: '0 0', transition: 'transform 400ms var(--ease-ui)' }}>
              <polygon points={`${UNIT},${-UNIT} ${5 * UNIT * 0.6},${-2 * UNIT * 0.6} ${2 * UNIT * 0.6},${-4 * UNIT * 0.6}`} fill="var(--img-fill)" stroke="var(--img)" strokeWidth={2.5} />
            </g>
          </svg>
        </div>
        <div className={r.code}>
          <p className={r.codeLabel}>CSS</p>
          <pre>
            <code>transform: {css};</code>
          </pre>
          <p className={r.codeLabel}>What the browser computes</p>
          <pre>
            <code>{matrixText}</code>
          </pre>
          <p className={r.codeLabel}>The same map in math (y up)</p>
          <Tex tex={`\\begin{pmatrix} x' \\\\ y' \\end{pmatrix} = ${tex} \\begin{pmatrix} x \\\\ y \\end{pmatrix}${op === 'translate' ? ` + \\begin{pmatrix} ${num(v).replace('−', '-')} \\\\ ${num(v / 2).replace('−', '-')} \\end{pmatrix}` : ''}`} block />
        </div>
      </div>
      <SenseCheck>
        <p>
          On a screen the y-axis points down, so the CSS rotation has the opposite sign: a counterclockwise turn by{' '}
          {num(Math.abs(op === 'rotate' ? value : 30))}° in math is <code>rotate({c(-Math.abs(op === 'rotate' ? value : 30))}deg)</code> in CSS. The
          matrices agree once the y-axis is flipped: the math matrix <Tex tex="M" /> becomes <Tex tex="FMF" /> with{' '}
          <Tex tex="F = \begin{pmatrix} 1 & 0 \\ 0 & -1 \end{pmatrix}" />.
        </p>
      </SenseCheck>
    </section>
  );
}
