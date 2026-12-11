/** Axes: the x-axis and y-axis in ink with arrowheads, labelled x, y and O. */
import { usePlane } from './Plane';
import f from './figure.module.css';

export function Axes() {
  const { vp, toScreen, labelScale } = usePlane();
  const o = toScreen({ x: 0, y: 0 });
  const showX = o.y >= 0 && o.y <= vp.height;
  const showY = o.x >= 0 && o.x <= vp.width;
  const fs = 17 * labelScale;
  const head = 8;
  return (
    <g aria-hidden="true">
      {showX && (
        <>
          <path className={f.axis} d={`M0 ${o.y}H${vp.width - 2}`} />
          <path className={f.axisHead} d={`M${vp.width - 1} ${o.y}l-${head} -${head / 2}v${head}z`} />
          <text className={f.mathLabel} x={vp.width - 12} y={o.y - 10} fontSize={fs} textAnchor="end">
            x
          </text>
        </>
      )}
      {showY && (
        <>
          <path className={f.axis} d={`M${o.x} ${vp.height}V2`} />
          <path className={f.axisHead} d={`M${o.x} 1l-${head / 2} ${head}h${head}z`} />
          <text className={f.mathLabel} x={o.x + 10} y={16 * labelScale} fontSize={fs}>
            y
          </text>
        </>
      )}
      {showX && showY && (
        <text className={f.mathLabel} x={o.x - 7} y={o.y + 17} fontSize={fs * 0.9} textAnchor="end">
          O
        </text>
      )}
    </g>
  );
}
