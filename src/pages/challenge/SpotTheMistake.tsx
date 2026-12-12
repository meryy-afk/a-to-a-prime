/**
 * Spot the mistake: a worked solution with one wrong line. The figure shows
 * the triangle and where the solution sends it (dashed). The reader clicks
 * the first wrong line. Then the right image moves into place along its
 * honest path, and two short texts say why the line is wrong and how to
 * catch such a mistake yourself. After two wrong picks the answer is shown.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { applyAll, compose, IDENTITY } from '../../math/affine';
import { easeInOutCubic, frameAt } from '../../math/interpolate';
import { specToAffine } from '../../math/transforms';
import { Plane } from '../../figure/Plane';
import { Grid } from '../../figure/Grid';
import { Axes } from '../../figure/Axes';
import { Polygon } from '../../figure/Polygon';
import { PairLabels } from '../../figure/PairLabels';
import { useClock } from '../../figure/useClock';
import { useFitView } from '../../figure/useFitView';
import { useReducedMotion } from '../../theme';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/icons';
import { Tex } from '../../ui/Tex';
import { AnswerElements } from './AnswerElements';
import { MISTAKES, rightImage } from './practice';
import s from './challenge.module.css';

export function SpotTheMistake({ header }: { header: ReactNode }) {
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [misses, setMisses] = useState<number[]>([]);
  const [found, setFound] = useState(false);
  const [solved, setSolved] = useState<Set<string>>(() => new Set());
  const m = MISTAKES[index];
  const n = m.steps.length;
  const clock = useClock({ duration: 1700 * n, startAt: 0 });

  const right = useMemo(() => rightImage(m), [m]);
  const student = useMemo(() => m.pre.map((p, i) => m.student(p, i)), [m]);
  const wrongAt = m.lines.findIndex((l) => l.wrong);
  const revealed = found || misses.length >= 2;

  // the right image, moving step by step while the clock runs
  const u = clock.t * n;
  const i = Math.min(n - 1, Math.floor(u));
  const done = i === 0 ? IDENTITY : compose(...m.steps.slice(0, i).map(specToAffine));
  const moving = applyAll(compose(done, frameAt(m.steps[i], easeInOutCubic(u - i)).T), m.pre);

  const view = useFitView([...m.pre, ...student, ...right, { x: 0, y: 0 }], 1.4, 22, reducedMotion, 2);

  const play = () => (reducedMotion ? clock.seek(1) : clock.replay());
  const go = (to: number) => {
    setIndex((to + MISTAKES.length) % MISTAKES.length);
    setMisses([]);
    setFound(false);
    clock.seek(0);
  };
  const pick = (line: number) => {
    if (revealed) return;
    if (line === wrongAt) {
      setFound(true);
      setSolved((x) => new Set(x).add(m.id));
      play();
    } else {
      const next = [...misses, line];
      setMisses(next);
      if (next.length >= 2) play();
    }
  };

  return (
    <div className={s.page}>
      <div className={s.figureCol}>
        <div className={s.frame}>
          <Plane view={view} baseUnits={22} label="Triangle ABC, the image the solution found (dashed), and after the answer the right image.">
            <Grid />
            <Axes />
            {revealed && m.steps.map((st, k) => <AnswerElements key={k} spec={st} from={m.pre[0]} />)}
            <Polygon pts={m.pre} variant="pre" dots />
            <Polygon pts={student} variant="preGhost" />
            {revealed && <Polygon pts={clock.t < 1 ? moving : right} variant={clock.t < 1 ? 'mid' : 'img'} dots={clock.t >= 1} />}
            <PairLabels pre={m.pre} />
            <PairLabels img={revealed && clock.t >= 1 ? right : student} gen={n - 1} imgVariant={revealed && clock.t >= 1 ? 'img' : 'ink'} />
          </Plane>
        </div>
        <ul className={s.legend}>
          <li>
            <span className={s.swPre} /> triangle ABC
          </li>
          <li>
            <span className={s.swTried} /> where the solution sends it
          </li>
          {revealed && (
            <li>
              <span className={s.swImg} /> the right image
            </li>
          )}
        </ul>
      </div>

      <div className={s.side}>
        {header}
        <p className={s.score}>
          <span>
            Case {index + 1} of {MISTAKES.length}
          </span>
          <span>Found {solved.size}</span>
        </p>
        <h2 className={s.caseTitle}>{m.title}</h2>
        <p className={s.prompt}>{m.task}</p>
        <p className={s.wait}>A student wrote the solution below. Click the first line with a mistake.</p>
        <ol className={s.solution}>
          {m.lines.map((l, k) => {
            const state = revealed && k === wrongAt ? 'wrong' : misses.includes(k) ? 'fine' : undefined;
            return (
              <li key={k}>
                <button type="button" className={s.line} data-state={state} disabled={revealed} onClick={() => pick(k)}>
                  <span className={s.lineNo}>{k + 1}</span>
                  <Tex tex={l.tex} />
                </button>
              </li>
            );
          })}
        </ol>

        <div className={s.feedback} data-status={found ? 'right' : revealed ? 'wrong' : 'ask'} aria-live="polite">
          {!revealed && misses.length === 1 && (
            <p>
              Line {misses[0] + 1} is right: it follows from the task and the lines before it. Look again, one more try.
            </p>
          )}
          {revealed && (
            <>
              <p className={s.result}>
                <Icon name={found ? 'check' : 'cross'} size={20} />
                {found ? `Right: the mistake is in line ${wrongAt + 1}.` : `The mistake is in line ${wrongAt + 1}.`}
              </p>
              <p>{m.why}</p>
              <p>
                <strong>How to catch it yourself.</strong> {m.check}
              </p>
              <Button icon="replay" label="Move the triangle again" quiet onClick={play} />
            </>
          )}
        </div>
        <div className={s.buttons}>
          <Button icon="stepBack" label="Previous case" onClick={() => go(index - 1)} />
          <Button icon="stepForward" label="Next case" onClick={() => go(index + 1)} />
        </div>
      </div>
    </div>
  );
}

