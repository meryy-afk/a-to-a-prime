/**
 * Ferris wheel (textbook Example 5): circumference 204 m, one turn in 600 s.
 *   angle = t / 600 · 360°,   r = 204 / (2π),   position = (r cos θ, r sin θ)
 * The textbook starts the cabin at (r, 0); a real cabin is boarded at the bottom, (0, −r).
 */
import { useState } from 'react';
import { ferris } from '../../math/ferris';
import { cosSinDeg } from '../../math/transforms';
import type { Vec } from '../../math/vec';
import { Plane, usePlane } from '../../figure/Plane';
import { Axes } from '../../figure/Axes';
import { Arc } from '../../figure/Arc';
import { useClock } from '../../figure/useClock';
import { Segmented } from '../../ui/Segmented';
import { Slider } from '../../ui/Slider';
import { Toggle } from '../../ui/Toggle';
import { Tex } from '../../ui/Tex';
import { Button } from '../../ui/Button';
import { SenseCheck } from '../../sections/Notes';
import f from '../../figure/figure.module.css';
import r from './reallife.module.css';

const PERIOD = 600;
const CABINS = 20;

const two = (x: number) => x.toFixed(2).replace('-', '−');
/** Whole numbers without decimals (45), others with two (22.97). */
const texTwo = (x: number) => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : x.toFixed(2));

export function Ferris() {
  const [t, setT] = useState(75);
  const [realistic, setRealistic] = useState(false);
  const [piMode, setPiMode] = useState<'3.14' | 'exact'>('3.14');
  const pi = piMode === '3.14' ? 3.14 : Math.PI;
  const start = realistic ? -90 : 0;
  // the clock plays one full turn in 12 seconds
  const clock = useClock({ duration: 12000, startAt: t / PERIOD, onEnd: () => setT(PERIOD) });
  const time = clock.playing ? clock.t * PERIOD : t;
  const now = ferris(time, { pi, startDeg: start });
  const exact = ferris(time, { startDeg: start });

  return (
    <section id="ferris" className={r.demo} aria-labelledby="ferris-title">
      <div className={r.ferris}>
        <figure className={r.ferrisFigure}>
          <div className={r.frameSquare}>
            <Plane view={{ cx: 0, cy: 0, zoom: 1 }} baseUnits={82} label={`A Ferris wheel with 20 cabins. The red cabin has turned ${two(now.angle)} degrees.`}>
              <Axes />
              <Wheel r={now.r} turned={now.angle} start={start} />
              <Arc center={{ x: 0, y: 0 }} r={now.r * 0.35} a0={start} sweep={now.angle} label={`${texTwo(now.angle).replace('-', '−')}°`} />
            </Plane>
          </div>
          <div className={r.row}>
            <Button
              icon={clock.playing ? 'pause' : 'play'}
              label={clock.playing ? 'Pause' : 'Play one turn'}
              onClick={() => {
                if (clock.playing) {
                  setT(Math.round(clock.t * PERIOD));
                  clock.pause();
                } else {
                  clock.seek(t / PERIOD >= 1 ? 0 : t / PERIOD);
                  clock.play();
                }
              }}
            />
            <div className={r.grow}>
              <Slider
                label="Time t in seconds"
                min={0}
                max={PERIOD}
                step={1}
                bigStep={75}
                value={Math.round(time)}
                onChange={(v) => {
                  clock.pause();
                  setT(v);
                }}
                format={(v) => `t = ${v} s`}
                ticks={[0, 75, 150, 300, 450, 600].map((v) => ({ value: v, label: String(v) }))}
              />
            </div>
          </div>
          <div className={r.row}>
            <Toggle label="Realistic start" hint="Board at the bottom, at (0, −r)" checked={realistic} onChange={setRealistic} />
            <Segmented
              label="Value of π"
              row
              value={piMode}
              options={[
                { value: '3.14', label: 'π = 3.14' },
                { value: 'exact', label: 'exact π' },
              ]}
              onChange={setPiMode}
            />
          </div>
        </figure>

        <div className={r.ferrisText}>
          <p className={r.kicker}>Textbook, Example 5</p>
          <h2 id="ferris-title">Where is the cabin after 75 seconds?</h2>
          <p>
            A Ferris wheel has a circumference of 204 m and makes one full turn in 600 s. Every cabin turns about the center
            of the wheel: this is a rotation. Put the origin at the center.
          </p>
          <ol className={r.steps}>
            <li>
              Angle turned: <Tex tex={`\\dfrac{t}{600}\\cdot 360^\\circ = \\dfrac{${Math.round(time)}}{600}\\cdot 360^\\circ = ${texTwo(now.angle)}^\\circ`} />
            </li>
            <li>
              Radius: <Tex tex={`r = \\dfrac{204}{2\\pi} = \\dfrac{204}{2 \\cdot ${piMode === '3.14' ? '3.14' : '\\pi'}} \\approx ${texTwo(now.r)}\\ \\text{m}`} />
            </li>
            <li>
              Position, starting {realistic ? 'at the bottom (θ starts at −90°)' : 'at (r, 0)'}:{' '}
              <Tex tex={`(r\\cos\\theta,\\ r\\sin\\theta) \\approx (${texTwo(now.position.x)},\\ ${texTwo(now.position.y)})`} />
            </li>
          </ol>
          <p>
            The textbook answer for 75 s is 45° and the point <strong>≈ (23, 23)</strong>. With a realistic start the
            same 45° of turning ends at <strong>≈ (23, −23)</strong>: the starting point of the model changes the answer.
          </p>
          <h3>How accurate is it?</h3>
          <p>
            With π = 3.14 the position is <span className="coord">({two(ferris(time, { pi: 3.14, startDeg: start }).position.x)}, {two(ferris(time, { pi: 3.14, startDeg: start }).position.y)})</span>; with the exact π it is{' '}
            <span className="coord">({two(exact.position.x)}, {two(exact.position.y)})</span>. The difference is about{' '}
            {Math.max(0.1, Math.abs(ferris(time, { pi: 3.14, startDeg: start }).position.x - exact.position.x) * 100).toFixed(1)} cm, far smaller than a
            cabin, so rounding to whole metres with ≈ is honest. Giving more decimals would claim an accuracy that the
            data (204 m, 600 s) does not have.
          </p>
          <p>
            Practice 5 in the textbook: with 20 seats, neighbouring seats are <Tex tex="360^\circ / 20 = 18^\circ" /> apart.
          </p>
          <SenseCheck>
            <p>
              The cabin must stay about 32.5 m from the center, and{' '}
              <Tex tex="\sqrt{23^2 + 23^2} \approx 32.5" />. After 75 s, an eighth of a turn, it should be halfway between
              the start and the top: exactly 45°. Both checks agree.
            </p>
          </SenseCheck>
        </div>
      </div>
    </section>
  );
}

/** The wheel: rim, spokes and 20 cabins; the tracked cabin is red, its start is marked in blue. */
function Wheel({ r, turned, start }: { r: number; turned: number; start: number }) {
  const { toScreen, vp } = usePlane();
  const o = toScreen({ x: 0, y: 0 });
  const rs = r * vp.scale;
  const at = (deg: number): Vec => {
    const [c, s] = cosSinDeg(deg);
    return toScreen({ x: r * c, y: r * s });
  };
  const size = Math.max(6, rs * 0.09);
  return (
    <g aria-hidden="true">
      <circle cx={o.x} cy={o.y} r={rs} fill="none" stroke="var(--ink)" strokeWidth={2} />
      {Array.from({ length: CABINS }, (_, i) => {
        const p = at(start + turned + (360 / CABINS) * i);
        return (
          <g key={i}>
            <path className={f.mapping} d={`M${o.x} ${o.y}L${p.x} ${p.y}`} />
            {i > 0 && <rect x={p.x - size / 2} y={p.y - size / 2} width={size} height={size} rx={2} fill="var(--paper)" stroke="var(--pencil)" strokeWidth={1.25} />}
          </g>
        );
      })}
      {/* where the tracked cabin started, and where it is now */}
      <circle cx={at(start).x} cy={at(start).y} r={size * 0.6} fill="none" stroke="var(--pre)" strokeWidth={2} strokeDasharray="3 2" />
      <rect x={at(start + turned).x - size * 0.65} y={at(start + turned).y - size * 0.65} width={size * 1.3} height={size * 1.3} rx={2} fill="var(--img-fill)" stroke="var(--img)" strokeWidth={2.5} />
      <circle cx={o.x} cy={o.y} r={4} fill="var(--ink)" />
    </g>
  );
}
