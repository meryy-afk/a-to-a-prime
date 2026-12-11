/**
 * Chapter: Translation (2.1 A, textbook pp. 59 to 61).
 * Signature figure: "Every point gets the same arrow". Points all along the
 * edges carry identical, parallel pencil arrows; drag the head of the main
 * vector and every arrow changes together.
 * Second figure: moving the graph y = x² by a vector (a, b).
 * Layout: a wide figure first, then the text and rule, then graph and proof side by side.
 */
import { useMemo, useState } from 'react';
import { applyAll } from '../math/affine';
import { fmtPoint, num, texNum, translationSentence, MINUS } from '../math/format';
import { translatedPowerTex } from '../math/graphs';
import type { TransformSpec } from '../math/transforms';
import { add, sub, type Vec } from '../math/vec';
import { Plane } from '../figure/Plane';
import { Grid } from '../figure/Grid';
import { Axes } from '../figure/Axes';
import { Polygon } from '../figure/Polygon';
import { PairLabels } from '../figure/PairLabels';
import { Arrow } from '../figure/Arrow';
import { Handle } from '../figure/Handle';
import { Curve } from '../figure/Curve';
import { PointLabel } from '../figure/Label';
import { useTimeline } from '../figure/useTimeline';
import { useReducedMotion } from '../theme';
import { Scrub } from '../ui/Inline';
import { Tex } from '../ui/Tex';
import { Transport } from '../ui/Transport';
import { Mistake, Sidenote, TermLine } from './Notes';
import { Substitution } from './Substitution';
import c from './chapter.module.css';
import t from './translation.module.css';

/** Textbook Example 2 (with the corrected point E(3, 1)). */
const EXAMPLE: Vec[] = [
  { x: 1, y: 2 },
  { x: 3, y: 1 },
  { x: 4, y: -1 },
  { x: 2, y: 0 },
];
const LETTERS = ['D', 'E', 'F', 'G'];

const fmtSigned = (v: number) => (v < 0 ? `${MINUS}${num(-v)}` : num(v));

/** Points every half unit or so along the edges of a polygon. */
const samplesOnEdges = (pts: Vec[], spacing = 0.6): Vec[] => {
  const out: Vec[] = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const L = Math.hypot(q.x - p.x, q.y - p.y);
    const n = Math.max(1, Math.round(L / spacing));
    for (let j = 0; j < n; j++) out.push({ x: p.x + ((q.x - p.x) * j) / n, y: p.y + ((q.y - p.y) * j) / n });
  });
  return out;
};

export function Translation() {
  const reducedMotion = useReducedMotion();
  const [v, setV] = useState<Vec>({ x: -5, y: -3 });
  const spec: TransformSpec = useMemo(() => ({ op: 'translate', a: v.x, b: v.y }), [v.x, v.y]);
  const tl = useTimeline(spec, { reducedMotion, initialT: 1 });
  const img = applyAll(tl.T, EXAMPLE);
  const samples = useMemo(() => samplesOnEdges(EXAMPLE), []);
  const now = tl.readout.op === 'translate' ? tl.readout.v : v;
  const moving = tl.playing || tl.retargeting;

  return (
    <section id="translation" className={c.chapter} aria-labelledby="translation-title">
      <div className={c.inner}>
        <p className={c.label}>2.1 A</p>
        <h2 id="translation-title">Every point moves by the same arrow</h2>
        <div className={c.text}>
          <Sidenote title="Textbook, pp. 59 to 61">
            <p>Example 2 uses the points D, E, F, G shown here, with the corrected point E(3, 1).</p>
            <TermLine id="translation" />
            <TermLine id="slide" />
          </Sidenote>
          <p>
            A translation slides a figure without turning it. Every point moves the same distance in the same
            direction, so one arrow describes the whole move: the <strong>translation vector</strong>{' '}
            <Tex tex="(a,\ b)" />.
          </p>
        </div>

        <figure className={`${c.figure} ${t.wide}`}>
          <div className={`${c.frame} ${t.frame}`}>
            <Plane view={{ cx: 0, cy: -0.5, zoom: 1 }} baseUnits={12} label="Quadrilateral DEFG, its translated image D′E′F′G′, and a pencil arrow from many points of DEFG, all equal to the translation vector.">
              <Grid />
              <Axes />
              {samples.map((p, i) => (
                <Arrow key={i} from={p} to={add(p, v)} variant="pencil" head={6} />
              ))}
              <Polygon pts={EXAMPLE} variant="pre" dots />
              <Polygon pts={img} variant="img" dots />
              <PairLabels pre={EXAMPLE} img={img} letters={LETTERS} />
              <Arrow from={EXAMPLE[0]} to={add(EXAMPLE[0], v)} />
              <Handle
                at={add(EXAMPLE[0], v)}
                color="ink"
                name="Head of the translation vector"
                onStart={tl.markInstant}
                onMove={(p) => {
                  tl.markInstant();
                  setV(sub(p, EXAMPLE[0]));
                }}
              />
            </Plane>
            <p className={t.readout} aria-hidden="true">
              <span>{moving ? 'Vector so far' : 'Vector'}</span>
              <span className={c.readout}>{fmtPoint(now)}</span>
            </p>
          </div>
          <Transport clock={tl} name="the translation" />
          <figcaption className={c.caption}>
            Drag the black arrowhead. Every pencil arrow is a copy of the same vector, so every point of DEFG moves{' '}
            {translationSentence(v.x, v.y)}.
          </figcaption>
        </figure>

        <div className={t.after}>
          <div className={c.text}>
            <p className={t.sentence}>
              Translate DEFG by the vector (
              <Scrub value={v.x} onChange={(x) => setV({ x, y: v.y })} min={-8} max={8} step={1} format={fmtSigned} name="horizontal part a" />,{' '}
              <Scrub value={v.y} onChange={(y) => setV({ x: v.x, y })} min={-8} max={8} step={1} format={fmtSigned} name="vertical part b" />
              ): that is <strong>{translationSentence(v.x, v.y)}</strong>.
            </p>
            <p>
              The first number says how far to go right (positive) or left (negative). The second number says how far to
              go up or down. So we add <Tex tex="a" /> to every x-coordinate and <Tex tex="b" /> to every y-coordinate.
            </p>
          </div>
          <div className={t.ruleCol}>
            <Substitution spec={spec} pts={EXAMPLE} letters={LETTERS} title="Rule: (x, y) → (x + a, y + b)" active={moving} />
          </div>
        </div>

        <GraphPart />

        <div className={c.text}>
          <h3>Translations in real life</h3>
          <p>
            The textbook shows two: the needle of a sewing machine makes the same stitch again and again, each one a
            translation of the one before; and an aircraft in level flight moves every part of its body by the same
            vector at each moment.
          </p>
        </div>
      </div>
    </section>
  );
}

/** Second figure: moving the graph y = x² by a draggable vector (a, b). */
function GraphPart() {
  const [v, setV] = useState<Vec>({ x: 3, y: 2 });
  const [x0, setX0] = useState(-1);
  const P = { x: x0, y: x0 * x0 };
  const P2 = add(P, v);
  const tex = translatedPowerTex(v.x, v.y);

  return (
    <div className={t.graph}>
      <figure className={`${c.figure} ${t.graphFigure}`}>
        <div className={`${c.frame} ${t.graphFrame}`}>
          <Plane view={{ cx: 1.5, cy: 3.5, zoom: 1 }} baseUnits={12} label="The parabola y = x squared in blue and its translated image in red, with a point P and its image P′.">
            <Grid showNumbers={false} />
            <Axes />
            <Curve fn={(x) => x * x} variant="pre" />
            <Curve fn={(x) => (x - v.x) ** 2 + v.y} variant="img" />
            <Arrow from={P} to={P2} variant="pencil" />
            <Arrow from={{ x: 0, y: 0 }} to={v} />
            <PointLabel at={P} text="P" dx={-12} dy={0} anchor="end" />
            <PointLabel at={P2} text="P′" dx={10} dy={-10} />
            <Handle at={P} name="Point P on y = x²" snap={(p) => ({ x: Math.round(p.x * 2) / 2, y: (Math.round(p.x * 2) / 2) ** 2 })} onMove={(p) => setX0(p.x)} />
            <Handle at={v} color="ink" name="Head of the vector (a, b)" onMove={(p) => setV({ x: Math.max(-6, Math.min(6, p.x)), y: Math.max(-6, Math.min(8, p.y)) })} />
          </Plane>
        </div>
        <figcaption className={c.caption}>
          Drag the black arrowhead to move the graph, and drag P along the blue curve. The red graph is{' '}
          <Tex tex={tex} />.
        </figcaption>
      </figure>

      <div className={t.graphText}>
        <h3>Moving a graph</h3>
        <p className={t.equation}>
          <Tex tex={`y = x^2 \\quad\\longrightarrow\\quad ${tex}`} />
        </p>
        <p>
          <strong>Why the sign looks wrong.</strong> The point <Tex tex="P(x_0,\ x_0^2)" /> moves to{' '}
          <Tex tex="P'(x_0 + a,\ x_0^2 + b)" />. The new graph must have the same height at the new place, so its input
          must be <Tex tex="a" /> smaller: the new rule is <Tex tex="y = (x - a)^2 + b" />. That is why “right 3” gives{' '}
          <Tex tex="x - 3" />.
        </p>
        <p className={t.check}>
          Check with the figure: <Tex tex={`P(${texNum(x0)},\\ ${texNum(P.y)})`} /> moves to{' '}
          <span className="coord">{fmtPoint(P2)}</span>, and the red rule at <Tex tex={`x = ${texNum(P2.x)}`} /> gives{' '}
          <span className="coord">{num((P2.x - v.x) ** 2 + v.y)}</span>.
        </p>
        <p>
          The textbook does the same with a cube in Example 3: <Tex tex="y = x^3" /> moved by <Tex tex="(3,\ 0)" /> becomes{' '}
          <Tex tex="y = (x - 3)^3" />.
        </p>
        <Mistake>
          <p>
            Writing <Tex tex="y = (x + 3)^2" /> for a move 3 units to the <em>right</em>. The plus sign moves the graph
            3 units to the left.
          </p>
        </Mistake>
      </div>
    </div>
  );
}
