/**
 * Chapter: Reflection (2.1 C, textbook pp. 65 to 67).
 * Signature figure: a mirror line the reader can grab. Drag the line, or turn
 * it by its end handles. Each vertex is joined to its image by a pencil
 * segment with a right-angle mark and equal tick marks: the mirror is the
 * perpendicular bisector. A small circular arrow shows that the orientation
 * of A → B → C is reversed.
 * Layout: text and controls in a narrow column on the left, a large figure on the right;
 * then the y = x proof with its figure on the left; then the hands.
 */
import { useMemo, useRef, useState } from 'react';
import { applyAll } from '../math/affine';
import { fmtPoint, lineEquation, texNum } from '../math/format';
import { footOnLine, lineDirection, reflect, signedDistance, throughPoints, type Line, type TransformSpec } from '../math/transforms';
import { midpoint, signedArea, sub, type Vec } from '../math/vec';
import { Plane, usePlane } from '../figure/Plane';
import { Grid } from '../figure/Grid';
import { Axes } from '../figure/Axes';
import { Polygon } from '../figure/Polygon';
import { PairLabels } from '../figure/PairLabels';
import { MirrorLine } from '../figure/MirrorLine';
import { RightAngle } from '../figure/RightAngle';
import { TickMarks } from '../figure/TickMarks';
import { Handle } from '../figure/Handle';
import { PointLabel } from '../figure/Label';
import { OrientationArrow } from '../figure/OrientationArrow';
import { HighlightSegments } from '../figure/Highlight';
import { HitSegments, Hot } from '../figure/Hot';
import { useTimeline } from '../figure/useTimeline';
import { FlipSideView } from '../figure/FlipSideView';
import { useReducedMotion } from '../theme';
import { Segmented } from '../ui/Segmented';
import { Term } from '../ui/Inline';
import { Tex } from '../ui/Tex';
import { Transport } from '../ui/Transport';
import { Mistake, Sidenote, TermLine } from './Notes';
import c from './chapter.module.css';
import f from '../figure/figure.module.css';
import m from './reflection.module.css';

/** Textbook Example 6a: triangle MNP reflected in the y-axis. */
const MNP: Vec[] = [
  { x: 1, y: 2 },
  { x: 1, y: 4 },
  { x: 3, y: 3 },
];
const LETTERS = ['M', 'N', 'P'];

type Preset = 'x-axis' | 'y-axis' | 'y=x' | 'y=-x';
const PRESETS: Record<Preset, [Vec, Vec]> = {
  'x-axis': [{ x: -4, y: 0 }, { x: 4, y: 0 }],
  'y-axis': [{ x: 0, y: -4 }, { x: 0, y: 4 }],
  'y=x': [{ x: -3, y: -3 }, { x: 3, y: 3 }],
  'y=-x': [{ x: -3, y: 3 }, { x: 3, y: -3 }],
};

const same = (a: Vec, b: Vec) => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9;

export function Reflection() {
  const reducedMotion = useReducedMotion();
  const [pts, setPts] = useState<Vec[]>(MNP);
  const [ends, setEnds] = useState<[Vec, Vec]>(PRESETS['y-axis']);
  const [mode, setMode] = useState<'fold' | 'flip'>('fold');
  const [active, setActive] = useState<string | null>(null);
  const dragStart = useRef<[Vec, Vec] | null>(null);

  const line = throughPoints(ends[0], ends[1]);
  const spec: TransformSpec = useMemo(() => ({ op: 'reflect', line: { kind: 'two-points', p: ends[0], q: ends[1] } }), [ends]);
  const tl = useTimeline(spec, { reducedMotion, reflectMode: mode, initialT: 1 });
  const img = applyAll(tl.T, pts);
  const finalImg = line ? applyAll(reflect(line), pts) : pts;
  const preset = (Object.keys(PRESETS) as Preset[]).find((k) => same(PRESETS[k][0], ends[0]) && same(PRESETS[k][1], ends[1]));
  const onLine = line ? pts.map((p) => Math.abs(signedDistance(line, p)) < 1e-9) : pts.map(() => false);

  const setInstant = (next: [Vec, Vec]) => {
    if (same(next[0], next[1])) return;
    tl.markInstant();
    setEnds(next);
  };

  return (
    <section id="reflection" className={c.chapter} aria-labelledby="reflection-title">
      <div className={`${c.inner} ${m.layout}`}>
        <div className={m.textCol}>
          <p className={c.label}>2.1 C</p>
          <h2 id="reflection-title">A mirror is a perpendicular bisector</h2>
          <p>
            A reflection sends every point to the other side of a line, the{' '}
            <Term id="mirror" active={active} setActive={setActive}>
              line of reflection
            </Term>
            , at the same distance from it. Grab the line and move it, or turn it by its end points.
          </p>
          <Segmented
            label="Line of reflection"
            value={preset ?? ('custom' as Preset)}
            row
            options={[
              { value: 'x-axis', label: 'x-axis' },
              { value: 'y-axis', label: 'y-axis' },
              { value: 'y=x', label: 'y = x' },
              { value: 'y=-x', label: 'y = −x' },
            ]}
            onChange={(v) => setEnds(PRESETS[v])}
          />
          <p className={m.equation}>
            Line of reflection: <strong>{line ? lineEquation(line) : 'choose two different points'}</strong>
          </p>
          <p>
            Each corner is joined to its image by a pencil segment. The mirror meets it at a{' '}
            <Term id="bisector" active={active} setActive={setActive}>
              right angle, in the middle
            </Term>
            . So if <Tex tex="B" /> is not on the line <Tex tex="a" />, then <Tex tex="a" /> is the perpendicular bisector
            of <Tex tex="BB'" />.
          </p>
          <p>
            If <Tex tex="B" /> is on <Tex tex="a" />, then <Tex tex="B' = B" />. Drag a blue corner onto the mirror and
            watch its image merge with it.{' '}
            <span className={m.live}>
              {onLine.some(Boolean)
                ? `Now ${onLine.map((o, i) => (o ? `${LETTERS[i]} = ${LETTERS[i]}′` : '')).filter(Boolean).join(' and ')}: ${onLine.filter(Boolean).length === 1 ? 'an invariant point' : 'invariant points'}.`
                : 'No corner is on the mirror yet.'}
            </span>
          </p>
          <Sidenote title="Textbook, pp. 65 to 67" inline>
            <p>Example 6a reflects this triangle MNP in the y-axis.</p>
            <TermLine id="reflection" />
            <TermLine id="mirror-images" />
          </Sidenote>
        </div>

        <figure className={m.figure}>
          <div className={`${c.frame} ${m.frame}`}>
            <Plane view={{ cx: 0, cy: 2, zoom: 1 }} baseUnits={10.5} label="Triangle MNP, the line of reflection, and the image M′N′P′ with perpendicular segments, right-angle marks and equal tick marks.">
              <Grid />
              <Axes />
              {line && (
                <>
                  <HighlightSegments pairs={pts.map((p, i) => [p, finalImg[i]] as [Vec, Vec])} on={active === 'bisector'} />
                  <Construction line={line} pts={pts} img={finalImg} />
                  <Hot id="bisector" setActive={setActive}>
                    <HitSegments pairs={pts.map((p, i) => [p, finalImg[i]] as [Vec, Vec])} />
                  </Hot>
                  <Hot id="mirror" setActive={setActive}>
                  <MirrorLine
                    line={line}
                    highlight={active === 'mirror'}
                    onDragStart={() => (dragStart.current = ends)}
                    onDragTo={(p, start) => {
                      const s0 = dragStart.current ?? ends;
                      const d = { x: Math.round(p.x - start.x), y: Math.round(p.y - start.y) };
                      const next: [Vec, Vec] = [
                        { x: s0[0].x + d.x, y: s0[0].y + d.y },
                        { x: s0[1].x + d.x, y: s0[1].y + d.y },
                      ];
                      if (!same(next[0], ends[0]) || !same(next[1], ends[1])) setInstant(next);
                    }}
                    onNudge={(dx, dy) => setEnds([{ x: ends[0].x + dx, y: ends[0].y + dy }, { x: ends[1].x + dx, y: ends[1].y + dy }])}
                  />
                  </Hot>
                </>
              )}
              <Polygon pts={pts} variant="pre" dots />
              <OrientationArrow pts={pts} color="pre" />
              <g opacity={tl.backFace ? 0.75 : 1}>
                <Polygon pts={img} variant="img" dots hatch={tl.backFace ? 'back' : undefined} />
                <OrientationArrow pts={pts} T={tl.T} color="img" />
              </g>
              <PairLabels pre={pts} img={img} letters={LETTERS} />
              {pts.map((p, i) => (
                <Handle
                  key={i}
                  at={p}
                  name={`Vertex ${LETTERS[i]}`}
                  onStart={tl.markInstant}
                  onMove={(q) => {
                    tl.markInstant();
                    setPts(pts.map((r, j) => (j === i ? q : r)));
                  }}
                />
              ))}
              <Handle at={ends[0]} color="ink" name="First end of the mirror line" onStart={tl.markInstant} onMove={(q) => setInstant([q, ends[1]])} />
              <Handle at={ends[1]} color="ink" name="Second end of the mirror line" onStart={tl.markInstant} onMove={(q) => setInstant([ends[0], q])} />
            </Plane>
          </div>
          <div className={c.figControls}>
            <Segmented
              label="Animation"
              value={mode}
              row
              options={[
                { value: 'fold', label: 'Fold' },
                { value: 'flip', label: 'Flip 3D' },
              ]}
              onChange={setMode}
            />
            {mode === 'flip' && tl.readout.op === 'reflect' && <FlipSideView e={tl.readout.progress} />}
          </div>
          <Transport clock={tl} name="the reflection" />
          <figcaption className={c.caption}>
            {mode === 'fold'
              ? 'Fold: each point slides along its perpendicular and crosses the mirror at the midpoint. Halfway (t = 0.5) the whole figure lies flat on the line.'
              : 'Flip 3D: the figure turns over like a card about the mirror. The back of the card is lighter and hatched.'}
          </figcaption>
        </figure>
      </div>

      <div className={c.inner}>
        <div className={m.why}>
          <p className={m.whyLead}>
            <strong>Why the figure has to flatten.</strong> Look at the small circular arrows. In the preimage, M → N → P
            turns {signedArea(pts) > 0 ? 'counterclockwise' : 'clockwise'}; in the image it turns the other way. A
            reflection reverses orientation. Sliding or turning a rigid figure inside the plane never does that, so the
            fold has to pass through a flat moment. The 3D flip avoids it only by leaving the plane.
          </p>
        </div>

        <ProofYX />

        <h3 className={m.rulesTitle}>The rules</h3>
        <div className={m.rulesRow}>
          <table className={`${c.rules} ${m.rulesTable}`}>
            <tbody>
              {(
                [
                  ['x-axis', 'in the x-axis', '(x,\\ y) \\mapsto (x,\\ -y)'],
                  ['y-axis', 'in the y-axis', '(x,\\ y) \\mapsto (-x,\\ y)'],
                  ['y=x', 'in y = x', '(x,\\ y) \\mapsto (y,\\ x)'],
                  ['y=-x', 'in y = −x', '(x,\\ y) \\mapsto (-y,\\ -x)'],
                ] as const
              ).map(([k, label, tex]) => (
                <tr key={k} data-on={preset === k}>
                  <th scope="row">{label}</th>
                  <td>
                    <Tex tex={tex} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Mistake>
            <p>
              Reflection in the <strong>x-axis</strong> changes the sign of <strong>y</strong>, not of x. The point
              moves up or down across the x-axis, so only its height changes: <Tex tex="(2,\ 3) \mapsto (2,\ -3)" />.
            </p>
          </Mistake>
        </div>

        <Hands />
      </div>
    </section>
  );
}

/** Pencil segments BB′ with a right-angle mark at the mirror and equal ticks on both halves. */
function Construction({ line, pts, img }: { line: Line; pts: Vec[]; img: Vec[] }) {
  return (
    <g>
      {pts.map((p, i) => {
        if (Math.abs(signedDistance(line, p)) < 1e-9) return null;
        const foot = footOnLine(line, p);
        return (
          <g key={i}>
            <PencilSegment a={p} b={img[i]} />
            <RightAngle at={foot} u={lineDirection(line)} v={sub(p, foot)} />
            <TickMarks a={p} b={foot} count={i + 1} />
            <TickMarks a={foot} b={img[i]} count={i + 1} />
          </g>
        );
      })}
    </g>
  );
}

function PencilSegment({ a, b }: { a: Vec; b: Vec }) {
  return <PencilPath pts={[a, b]} />;
}

function PencilPath({ pts }: { pts: Vec[] }) {
  const { toScreen } = usePlane();
  const d = pts.map((p, i) => {
    const s = toScreen(p);
    return `${i ? 'L' : 'M'}${s.x} ${s.y}`;
  });
  return <path className={f.pencil} d={d.join('')} aria-hidden="true" />;
}

/**
 * Why reflection in y = x swaps the coordinates.
 * B(a, b) and B′(b, a): the midpoint has equal coordinates, so it is on y = x;
 * the segment BB′ has direction (b − a)(1, −1), perpendicular to the line's direction (1, 1).
 */
function ProofYX() {
  const [B, setB] = useState<Vec>({ x: 4, y: 1 });
  const B2 = { x: B.y, y: B.x };
  const M = midpoint(B, B2);
  const line = throughPoints({ x: -1, y: -1 }, { x: 1, y: 1 })!;
  const a = B.x;
  const b = B.y;
  return (
    <div className={m.proof}>
      <figure className={m.proofFigure}>
        <div className={`${c.frame} ${m.proofFrame}`}>
          <Plane view={{ cx: 2.5, cy: 2.5, zoom: 1 }} baseUnits={9} label="A point B(a, b), its image B′(b, a) in the line y = x, and the midpoint of BB′.">
            <Grid showNumbers={false} />
            <Axes />
            <MirrorLine line={line} />
            {a !== b && (
              <>
                <PencilSegment a={B} b={B2} />
                <RightAngle at={M} u={{ x: 1, y: 1 }} v={sub(B, M)} />
                <TickMarks a={B} b={M} />
                <TickMarks a={M} b={B2} />
              </>
            )}
            <MidDot at={M} />
            <PointLabel at={M} text="M" dx={-10} dy={-12} anchor="end" />
            <PointLabel at={B2} text="B′" dx={10} dy={-10} />
            <ImgDot at={B2} />
            <Handle at={B} name="Point B" onMove={setB} />
            <PointLabel at={B} text="B" dx={10} dy={12} />
          </Plane>
        </div>
        <figcaption className={c.caption}>Drag B. The numbers on the right follow it.</figcaption>
      </figure>
      <div className={m.proofText}>
        <h3>Why reflection in y = x swaps the coordinates</h3>
        <ol className={m.steps}>
          <li>
            Take <Tex tex={`B(a,\\ b) = (${texNum(a)},\\ ${texNum(b)})`} /> and{' '}
            <Tex tex={`B'(b,\\ a) = (${texNum(b)},\\ ${texNum(a)})`} />.
          </li>
          <li>
            The midpoint is <Tex tex="\left(\tfrac{a+b}{2},\ \tfrac{a+b}{2}\right)" /> ={' '}
            <span className="coord">{fmtPoint(M)}</span>. Its two coordinates are equal, so it lies on <Tex tex="y = x" />.
          </li>
          <li>
            The segment <Tex tex="BB'" /> has direction <Tex tex="(b - a,\ a - b) = (b - a)(1,\ -1)" />. The line has
            direction <Tex tex="(1,\ 1)" />, and <Tex tex="(1,\ -1)\cdot(1,\ 1) = 1 - 1 = 0" />: they are perpendicular.
          </li>
          <li>
            So <Tex tex="y = x" /> is the perpendicular bisector of <Tex tex="BB'" />, and the reflection sends{' '}
            <Tex tex="(a,\ b)" /> to <Tex tex="(b,\ a)" />.
          </li>
        </ol>
      </div>
    </div>
  );
}

function MidDot({ at }: { at: Vec }) {
  const { toScreen } = usePlane();
  const s = toScreen(at);
  return <circle cx={s.x} cy={s.y} r={3.5} fill="var(--ink)" aria-hidden="true" />;
}

function ImgDot({ at }: { at: Vec }) {
  const { toScreen } = usePlane();
  const s = toScreen(at);
  return <circle cx={s.x} cy={s.y} r={5} fill="var(--paper)" stroke="var(--img)" strokeWidth={2} aria-hidden="true" />;
}

/**
 * A simple outline of a left hand seen from the back (thumb on the right), in math
 * coordinates. It is drawn at x = 0 to 4 and moved left below.
 */
const LEFT_HAND_AT_0: Vec[] = [
  { x: 0.3, y: 0 },
  { x: 2.5, y: 0 },
  { x: 2.7, y: 1.5 },
  { x: 3.7, y: 2.3 },
  { x: 3.9, y: 2.9 },
  { x: 3.5, y: 3.1 },
  { x: 2.7, y: 2.6 },
  { x: 2.6, y: 5.2 },
  { x: 2.25, y: 5.5 },
  { x: 1.9, y: 5.2 },
  { x: 1.9, y: 3.7 },
  { x: 1.8, y: 5.6 },
  { x: 1.45, y: 5.9 },
  { x: 1.1, y: 5.6 },
  { x: 1.1, y: 3.7 },
  { x: 1.0, y: 5.3 },
  { x: 0.65, y: 5.6 },
  { x: 0.3, y: 5.3 },
  { x: 0.3, y: 3.6 },
  { x: 0.2, y: 4.6 },
  { x: -0.1, y: 4.85 },
  { x: -0.4, y: 4.55 },
  { x: -0.3, y: 2.6 },
];
const LEFT_HAND: Vec[] = LEFT_HAND_AT_0.map((p) => ({ x: p.x - 4.6, y: p.y }));

/** Left and right hands: mirror images that no turning can match (they are chiral). */
function Hands() {
  const mirror = throughPoints({ x: 0, y: 0 }, { x: 0, y: 1 })!;
  const right = applyAll(reflect(mirror), LEFT_HAND);
  return (
    <div className={m.hands}>
      <div className={m.handsText}>
        <h3>Left and right hands</h3>
        <p>
          Hold your hands up with their backs towards you. The right hand is the reflection of the left hand in a
          vertical mirror between them. Try to turn the left hand in the plane so that it covers the right one: it is impossible,
          because the orientation is reversed. A figure that cannot be turned onto its own mirror image is called{' '}
          <strong>chiral</strong>, from the Greek word for hand.
        </p>
        <p>
          Chemists use the same word: some molecules come in a left-handed and a right-handed form, like a pair of
          gloves.
        </p>
        <Sidenote title="Words from the textbook" inline>
          <TermLine id="chiral" />
          <TermLine id="symmetry" />
        </Sidenote>
      </div>
      <figure className={m.handsFigure}>
        <div className={`${c.frame} ${m.handsFrame}`}>
          <Plane view={{ cx: 0, cy: 3, zoom: 1 }} baseUnits={8.5} label="The outline of a left hand and its reflection, a right hand, in a vertical mirror line.">
            <MirrorLine line={mirror} />
            <Polygon pts={LEFT_HAND} variant="pre" />
            <OrientationArrow pts={LEFT_HAND.slice(0, 3).concat([LEFT_HAND[18]])} color="pre" />
            <Polygon pts={right} variant="img" />
            <OrientationArrow pts={LEFT_HAND.slice(0, 3).concat([LEFT_HAND[18]])} T={reflect(mirror)} color="img" />
            <FigText at={{ x: -3.2, y: -0.7 }} text="left hand" />
            <FigText at={{ x: 3.2, y: -0.7 }} text="right hand" />
          </Plane>
        </div>
      </figure>
    </div>
  );
}

/** A word inside a figure (sans serif, not math italic). */
function FigText({ at, text }: { at: Vec; text: string }) {
  const { toScreen } = usePlane();
  const p = toScreen(at);
  return (
    <text className={f.figText} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" aria-hidden="true">
      {text}
    </text>
  );
}
