/** The rule of a transformation, then every vertex with its numbers put in (as the textbook writes it). */
import { ruleFor } from '../content/rules';
import type { TransformSpec } from '../math/transforms';
import type { Vec } from '../math/vec';
import { Tex } from '../ui/Tex';
import { RuleBox } from './Notes';
import r from './substitution.module.css';

interface Props {
  spec: TransformSpec;
  pts: Vec[];
  letters: string[];
  title?: string;
  /** Highlight the rule (while the figure moves). */
  active?: boolean;
}

export function Substitution({ spec, pts, letters, title = 'Rule', active }: Props) {
  const rule = ruleFor(spec, pts, letters, 0);
  return (
    <RuleBox title={title}>
      <div className={r.general} data-active={active}>
        <Tex tex={rule.general} />
      </div>
      {rule.detail && (
        <div className={r.detail}>
          <Tex tex={rule.detail} />
        </div>
      )}
      <ul className={r.rows}>
        {rule.rows.map((row, i) => (
          <li key={i}>
            <Tex tex={row.tex} />
          </li>
        ))}
      </ul>
    </RuleBox>
  );
}
