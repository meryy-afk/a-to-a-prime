/** The elements of a transformation, drawn on a plane: its center, its mirror line or its vector. */
import { lineFromSpec, type TransformSpec } from '../../math/transforms';
import type { Vec } from '../../math/vec';
import { MirrorLine } from '../../figure/MirrorLine';
import { Crosshair } from '../../figure/Crosshair';
import { Arrow } from '../../figure/Arrow';

export function AnswerElements({ spec, from = { x: 0, y: 0 } }: { spec: TransformSpec; from?: Vec }) {
  switch (spec.op) {
    case 'rotate':
    case 'dilate':
      return <Crosshair at={spec.center} />;
    case 'reflect': {
      const l = lineFromSpec(spec.line);
      return l ? <MirrorLine line={l} /> : null;
    }
    case 'translate':
      return <Arrow from={from} to={{ x: from.x + spec.a, y: from.y + spec.b }} variant="pencil" />;
  }
}
