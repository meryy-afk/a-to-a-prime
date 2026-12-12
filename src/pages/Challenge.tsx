/**
 * Challenge (#/challenge): three kinds of practice.
 *
 * Name the move: a random preimage and image appear; the reader picks the
 * transformation and its numbers. Feedback is instant, with the correct rule
 * and an animation that replays the answer. A score and a streak; no confetti.
 * Find the rule (challenge/FindTheRule.tsx): move a point through a hidden
 * machine and find its coordinate rule.
 * Spot the mistake (challenge/SpotTheMistake.tsx): find the wrong line in a
 * worked solution.
 * #/challenge?mode=rule and ?mode=mistake open the other two directly.
 */
import { useCallback, useState, type ReactNode } from 'react';
import { applyAll } from '../math/affine';
import { classify } from '../math/classify';
import { durationFor, easeInOutCubic, frameAt } from '../math/interpolate';
import { fmtPoint, primeLabel, vertexName } from '../math/format';
import { specToAffine, type TransformSpec } from '../math/transforms';
import { ruleFor } from '../content/rules';
import { Plane } from '../figure/Plane';
import { Grid } from '../figure/Grid';
import { Axes } from '../figure/Axes';
import { Polygon } from '../figure/Polygon';
import { PairLabels } from '../figure/PairLabels';
import { useClock } from '../figure/useClock';
import { useReducedMotion } from '../theme';
import { Button } from '../ui/Button';
import { Icon } from '../ui/icons';
import { Segmented } from '../ui/Segmented';
import { Tex } from '../ui/Tex';
import { StepEditor, fresh } from './compose/StepEditor';
import { generate, isRight, type Level, type Puzzle } from './challenge/puzzles';
import { AnswerElements } from './challenge/AnswerElements';
import { FindTheRule } from './challenge/FindTheRule';
import { SpotTheMistake } from './challenge/SpotTheMistake';
import { replaceQuery } from '../router';
import s from './challenge/challenge.module.css';

const LEVELS: { value: `${Level}`; label: string; hint: string }[] = [
  { value: '1', label: 'Level 1', hint: 'Axes, and quarter turns about O' },
  { value: '2', label: 'Level 2', hint: 'Any center or line; k > 0' },
  { value: '3', label: 'Level 3', hint: 'Negative k; two transformations' },
];

type Status = 'ask' | 'right' | 'wrong';

type Mode = 'name' | 'rule' | 'mistake';
const MODES: { value: Mode; label: string }[] = [
  { value: 'name', label: 'Name the move' },
  { value: 'rule', label: 'Find the rule' },
  { value: 'mistake', label: 'Spot the mistake' },
];

export default function Challenge({ query }: { query?: URLSearchParams }) {
  const [mode, setMode] = useState<Mode>(() => {
    const m = query?.get('mode');
    return m === 'rule' || m === 'mistake' ? m : 'name';
  });
  const header = (
    <>
      <h1 className={s.title}>Challenge</h1>
      <Segmented
        label="Kind of challenge"
        value={mode}
        row
        options={MODES}
        onChange={(m) => {
          setMode(m);
          replaceQuery('/challenge', new URLSearchParams(m === 'name' ? {} : { mode: m }));
        }}
      />
    </>
  );
  if (mode === 'rule') return <FindTheRule header={header} />;
  if (mode === 'mistake') return <SpotTheMistake header={header} />;
  return <NameTheMove header={header} />;
}

function NameTheMove({ header }: { header: ReactNode }) {
  const reducedMotion = useReducedMotion();
  const [level, setLevel] = useState<Level>(1);
  const [puzzle, setPuzzle] = useState<Puzzle>(() => generate(1));
  const [answer, setAnswer] = useState<TransformSpec>(fresh('rotate'));
  const [status, setStatus] = useState<Status>('ask');
  const [tried, setTried] = useState<TransformSpec | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const clock = useClock({ duration: durationFor(puzzle.answer) * 1.2, startAt: 0 });

  const next = useCallback(
    (lv: Level = level) => {
      setPuzzle(generate(lv));
      setStatus('ask');
      setTried(null);
      clock.seek(0);
    },
    [level, clock],
  );

  const check = () => {
    const ok = isRight(puzzle, answer);
    setTried(answer);
    if (status === 'ask') {
      if (ok) {
        setScore((x) => x + puzzle.level);
        setStreak((x) => x + 1);
      } else setStreak(0);
    }
    setStatus(ok ? 'right' : 'wrong');
    // replay the correct transformation from the preimage to the image
    if (reducedMotion) clock.seek(1);
    else clock.replay();
  };

  const img = applyAll(puzzle.target, puzzle.pre);
  const shown = status !== 'ask';
  const moving = applyAll(frameAt(puzzle.answer, easeInOutCubic(clock.t)).T, puzzle.pre);
  const triedImg = tried && status === 'wrong' ? applyAll(specToAffine(tried), puzzle.pre) : null;
  const verdict = classify(puzzle.target);
  const rule = ruleFor(puzzle.answer, puzzle.pre, ['A', 'B', 'C'], 0);

  return (
    <div className={s.page}>
      <div className={s.figureCol}>
        <div className={s.frame}>
          <Plane view={{ cx: 0, cy: 0, zoom: 1 }} baseUnits={22} label="The blue triangle ABC and its red image A′B′C′ for this puzzle.">
            <Grid />
            <Axes />
            {shown && <AnswerElements spec={puzzle.answer} />}
            <Polygon pts={puzzle.pre} variant="pre" dots />
            <Polygon pts={img} variant="img" dots />
            {triedImg && <Polygon pts={triedImg} variant="preGhost" />}
            {shown && clock.t < 1 && <Polygon pts={moving} variant="mid" />}
            <PairLabels pre={puzzle.pre} img={img} />
          </Plane>
        </div>
        <ul className={s.legend}>
          <li>
            <span className={s.swPre} /> preimage ABC
          </li>
          <li>
            <span className={s.swImg} /> image A′B′C′
          </li>
          {triedImg && (
            <li>
              <span className={s.swTried} /> where your answer sends ABC
            </li>
          )}
        </ul>
      </div>

      <div className={s.side}>
        {header}
        <Segmented
          label="Level"
          value={`${level}` as `${Level}`}
          row
          options={LEVELS.map((l) => ({ value: l.value, label: l.label, hint: l.hint }))}
          onChange={(v) => {
            const lv = Number(v) as Level;
            setLevel(lv);
            next(lv);
          }}
        />
        <p className={s.levelHint}>{LEVELS[level - 1].hint}</p>
        <p className={s.score} aria-live="polite">
          <span>Score {score}</span>
          <span>Streak {streak}</span>
        </p>

        <p className={s.prompt}>{puzzle.prompt}</p>
        <table className={s.points}>
          <caption className="visually-hidden">The vertices and their images</caption>
          <tbody>
            {puzzle.pre.map((p, i) => (
              <tr key={i}>
                <td className={s.pre}>
                  {vertexName(i)}
                  <span className="coord">{fmtPoint(p)}</span>
                </td>
                <td aria-hidden="true">→</td>
                <td className={s.img}>
                  {primeLabel(vertexName(i), 1)}
                  <span className="coord">{fmtPoint(img[i])}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <form
          className={s.form}
          onSubmit={(e) => {
            e.preventDefault();
            check();
          }}
        >
          <StepEditor index={0} spec={answer} onChange={setAnswer} labelled />
          <div className={s.buttons}>
            <button type="submit" className={s.check}>
              <Icon name="check" size={18} />
              Check
            </button>
            <Button icon="stepForward" label="Next puzzle" onClick={() => next()} />
          </div>
        </form>

        <div className={s.feedback} data-status={status} aria-live="polite">
          {status === 'right' && (
            <>
              <p className={s.result}>
                <Icon name="check" size={20} /> Right.
              </p>
              <p>{verdict.sentence}.</p>
            </>
          )}
          {status === 'wrong' && (
            <>
              <p className={s.result}>
                <Icon name="cross" size={20} /> Not yet. The dashed blue figure shows where your answer sends ABC.
              </p>
              <p>The answer: {verdict.sentence}.</p>
            </>
          )}
          {shown && (
            <div className={s.rule}>
              <Tex tex={rule.general} />
              {rule.rows.slice(0, 1).map((row, i) => (
                <div key={i}>
                  <Tex tex={row.tex} />
                </div>
              ))}
            </div>
          )}
          {status === 'ask' && <p className={s.wait}>Choose a transformation, set its numbers, and press Check (or Enter).</p>}
        </div>
      </div>
    </div>
  );
}
