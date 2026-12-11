/** A compact set of animation controls for a figure inside a chapter: play, step, and a scrubber for t. */
import type { Clock } from '../figure/useClock';
import { Button } from './Button';
import { Slider } from './Slider';
import s from './transport.module.css';

interface Props {
  clock: Pick<Clock, 't' | 'playing' | 'toggle' | 'step' | 'seek'>;
  /** What the animation shows, for screen readers, e.g. "the rotation". */
  name: string;
  /** Step labels, e.g. "Step back a quarter". */
  stepWord?: string;
  ticks?: number[];
  /** How t is shown next to the scrubber. */
  format?: (t: number) => string;
}

export function Transport({ clock, name, stepWord = 'a quarter', ticks = [0, 0.25, 0.5, 0.75, 1], format }: Props) {
  return (
    <div className={s.transport} role="group" aria-label={`Animation controls for ${name}`} data-noprint="">
      <Button icon={clock.playing ? 'pause' : 'play'} label={clock.playing ? 'Pause' : 'Play'} iconOnly onClick={clock.toggle} />
      <Button icon="stepBack" label={`Step back ${stepWord}`} iconOnly onClick={() => clock.step(-1)} />
      <Button icon="stepForward" label={`Step forward ${stepWord}`} iconOnly onClick={() => clock.step(1)} />
      <div className={s.scrub}>
        <Slider
          label={`Time t of ${name}`}
          min={0}
          max={1}
          step={0.01}
          bigStep={0.25}
          value={clock.t}
          onChange={clock.seek}
          format={format ?? ((v) => `t = ${v.toFixed(2)}`)}
          ticks={ticks.map((value) => ({ value }))}
        />
      </div>
    </div>
  );
}
