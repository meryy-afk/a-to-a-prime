/**
 * Find the rule: a hidden machine sends every point P to P′. The reader moves
 * P, watches P′, and chooses the machine's rule from four. A wrong choice is
 * answered with a point where the chosen rule and the machine disagree, so
 * every mistake teaches something. A right choice plays the machine on a
 * triangle, along its honest path.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { apply, applyAll, nearAffine, type Affine } from '../../math/affine';
import { durationFor, easeInOutCubic, frameAt } from '../../math/interpolate';
import { fmtPoint } from '../../math/format';
import { specToAffine } from '../../math/transforms';
import type { Vec } from '../../math/vec';
import { Plane, usePlane } from '../../figure/Plane';
import { Grid } from '../../figure/Grid';
import { Axes } from '../../figure/Axes';
import { Polygon } from '../../figure/Polygon';
import { Handle } from '../../figure/Handle';
import { MappingLines } from '../../figure/MappingLines';
import { PointLabel } from '../../figure/Label';
import { useClock } from '../../figure/useClock';
import { useReducedMotion } from '../../theme';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/icons';
import { Tex } from '../../ui/Tex';
import { AnswerElements } from './AnswerElements';
import { MACHINES, optionsOf, plainRule, texRule } from './practice';
import s from './challenge.module.css';

type Status = 'ask' | 'right' | 'wrong' | 'shown';
const QUICK: Vec[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: 0 },
  { x: 2, y: 2 },
  { x: 3, y: -1 },
];
const TRIANGLE: Vec[] = [
  { x: 2, y: 1 },
  { x: 5, y: 1 },
  { x: 2, y: 3 },
];
const same = (p: Vec, q: Vec) => Math.abs(p.x - q.x) < 1e-9 && Math.abs(p.y - q.y) < 1e-9;
const pick = (avoid: number) => {
  const i = Math.floor(Math.random() * (MACHINES.length - 1));
  return i >= avoid ? i + 1 : i;
};

export function FindTheRule({ header }: { header: ReactNode }) {
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(() => Math.floor(Math.random() * MACHINES.length));
  const machine = MACHINES[index];
  const T = useMemo(() => specToAffine(machine.spec), [machine]);
  const options = useMemo(() => optionsOf(machine), [machine]);
  const [P, setP] = useState<Vec>({ x: 3, y: 2 }); // off the axes, so its label stays clear of the numbers
  const [tried, setTried] = useState<Vec[]>([]);
  const [choice, setChoice] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>('ask');
  const [message, setMessage] = useState<string>('');
  const [hint, setHint] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const clock = useClock({ duration: durationFor(machine.spec) * 1.2, startAt: 0 });

  // a point counts as tried once it stays in place for a moment
  const latest = useRef(P);
  latest.current = P;
  useEffect(() => {
    const id = window.setTimeout(() => {
      setTried((t) => [latest.current, ...t.filter((q) => !same(q, latest.current))].slice(0, 6));
    }, 450);
    return () => window.clearTimeout(id);
  }, [P]);

  const next = () => {
    setIndex((i) => pick(i));
    setChoice(null);
    setStatus('ask');
    setMessage('');
    setHint(false);
    setTried([]);
    clock.seek(0);
  };

  const play = () => (reducedMotion ? clock.seek(1) : clock.replay());

  const check = () => {
    if (choice === null) {
      setMessage('Choose one of the four rules first.');
      return;
    }
    const chosen = options[choice];
    if (chosen.right) {
      if (status === 'ask') {
        setScore((x) => x + 1);
        setStreak((x) => x + 1);
      }
      setStatus('right');
      setMessage('');
      play();
      return;
    }
    if (status === 'ask') setStreak(0);
    setStatus('wrong');
    setMessage(counterexample(chosen.T, T, [P, ...tried]));
  };

  const Pimg = apply(T, P);
  const solved = status === 'right' || status === 'shown';
  const moving = applyAll(frameAt(machine.spec, easeInOutCubic(clock.t)).T, TRIANGLE);
  const history = tried.filter((q) => !same(q, P));

  return (
    <div className={s.page}>
      <div className={s.figureCol}>
        <div className={s.frame}>
          <Plane view={{ cx: 0, cy: 0, zoom: 1 }} baseUnits={22} label="A point P that you can move, and its image P′ under the hidden machine.">
            <Grid />
            <Axes />
            {solved && <AnswerElements spec={machine.spec} from={TRIANGLE[0]} />}
            {solved && (
              <>
                <Polygon pts={TRIANGLE} variant="pre" />
                <Polygon pts={moving} variant={clock.t < 1 ? 'mid' : 'img'} />
              </>
            )}
            <MappingLines from={history} to={history.map((q) => apply(T, q))} />
            {history.map((q, i) => (
              <g key={i} opacity={0.5}>
                <Dot at={q} pen="pre" r={4} />
                <Dot at={apply(T, q)} pen="img" r={4} />
              </g>
            ))}
            <MappingLines from={[P]} to={[Pimg]} />
            <Dot at={Pimg} pen="img" r={6.5} />
            <PointLabel at={Pimg} text={`P′${fmtPoint(Pimg)}`} variant="img" />
            <PointLabel at={P} text={`P${fmtPoint(P)}`} variant="pre" dx={10} dy={18} />
            <Handle at={P} name="Point P" onMove={setP} />
          </Plane>
        </div>
        <ul className={s.legend}>
          <li>
            <span className={s.swPre} /> P, which you move
          </li>
          <li>
            <span className={s.swImg} /> P′, where the machine sends it
          </li>
        </ul>
      </div>

      <div className={s.side}>
        {header}
        <p className={s.score} aria-live="polite">
          <span>Score {score}</span>
          <span>Streak {streak}</span>
        </p>
        <p className={s.prompt}>
          A machine sends every point P to a point P′. Drag P (or focus it and use the arrow keys) and watch P′. Which rule
          is the machine?
        </p>
        <div className={s.quick}>
          <span>Try</span>
          {QUICK.map((q) => (
            <button key={`${q.x},${q.y}`} type="button" className={s.chip} onClick={() => setP(q)}>
              {fmtPoint(q)}
            </button>
          ))}
        </div>
        {tried.length > 0 && (
          <table className={s.points}>
            <caption className="visually-hidden">Points you tried and where the machine sent them</caption>
            <tbody>
              {tried.map((q) => (
                <tr key={`${q.x},${q.y}`}>
                  <td className={s.pre}>
                    P<span className="coord">{fmtPoint(q)}</span>
                  </td>
                  <td aria-hidden="true">→</td>
                  <td className={s.img}>
                    P′<span className="coord">{fmtPoint(apply(T, q))}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <form
          className={s.form}
          onSubmit={(e) => {
            e.preventDefault();
            check();
          }}
        >
          <fieldset className={s.options}>
            <legend>Which rule is it?</legend>
            {options.map((o, i) => (
              <label key={i} className={s.option} data-chosen={choice === i}>
                <input
                  type="radio"
                  name="rule"
                  aria-label={plainRule(o.T)}
                  checked={choice === i}
                  onChange={() => {
                    setChoice(i);
                    if (status === 'wrong') setStatus('ask');
                  }}
                />
                <Tex tex={texRule(o.T)} />
              </label>
            ))}
          </fieldset>
          <div className={s.buttons}>
            <button type="submit" className={s.check}>
              <Icon name="check" size={18} />
              Check
            </button>
            <Button icon="help" label="Hint" onClick={() => setHint(true)} />
            <Button icon="stepForward" label="Next machine" onClick={next} />
          </div>
        </form>

        <div className={s.feedback} data-status={status === 'shown' ? 'right' : status} aria-live="polite">
          {hint && status === 'ask' && <p className={s.wait}>{machine.hint}</p>}
          {status === 'ask' && !hint && <p className={s.wait}>{message || 'Try at least three points before you choose.'}</p>}
          {status === 'wrong' && (
            <>
              <p className={s.result}>
                <Icon name="cross" size={20} /> Not this one.
              </p>
              <p>{message}</p>
              <Button
                icon="play"
                label="Show the answer"
                quiet
                onClick={() => {
                  setStatus('shown');
                  setChoice(options.findIndex((o) => o.right));
                  play();
                }}
              />
            </>
          )}
          {solved && (
            <>
              <p className={s.result}>
                <Icon name="check" size={20} /> {status === 'right' ? 'Right.' : 'The answer.'} The machine is {machine.name}.
              </p>
              <div className={s.rule}>
                <Tex tex={texRule(T)} />
              </div>
              <Button icon="replay" label="Play it on a triangle again" quiet onClick={play} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** A round dot at a point of the plane. */
function Dot({ at, pen, r }: { at: Vec; pen: 'pre' | 'img'; r: number }) {
  const { toScreen } = usePlane();
  const c = toScreen(at);
  return <circle cx={c.x} cy={c.y} r={r} fill={`var(--${pen})`} aria-hidden="true" />;
}

/** A point where the chosen rule and the machine disagree, as a sentence. */
function counterexample(chosen: Affine, machine: Affine, tried: Vec[]): string {
  if (nearAffine(chosen, machine)) return '';
  const candidates = [...tried, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 2, y: 3 }, { x: 0, y: 0 }, { x: 3, y: -2 }];
  const q = candidates.find((p) => !same(apply(chosen, p), apply(machine, p))) ?? { x: 2, y: 3 };
  return `This rule sends P${fmtPoint(q)} to ${fmtPoint(apply(chosen, q))}, but the machine sends it to ${fmtPoint(apply(machine, q))}.`;
}
