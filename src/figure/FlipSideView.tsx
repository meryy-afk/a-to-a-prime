/**
 * FlipSideView: the "Flip 3D" reflection seen from the side.
 *
 * The plane is seen edge-on as a line, and the mirror line end-on as a point
 * (the hinge). The figure is a card that turns about the hinge by 180° · e.
 * A point of the card at distance d from the mirror is then at height
 * d · sin(180° · e) and, seen from above, at distance d · cos(180° · e).
 * The dashed drop from the tip of the card to the table is exactly what the
 * main figure shows from above: that is the projection used by frameAt().
 */
import s from './flipside.module.css';

const W = 216;
const H = 92;
const Y0 = 66; // the table
const HX = W / 2; // the hinge
const L = 76; // the card, from the hinge to its far edge

export function FlipSideView({ e, className }: { e: number; className?: string }) {
  const phi = Math.PI * Math.min(1, Math.max(0, e)); // the angle turned, 0 to π
  const deg = Math.round(180 * Math.min(1, Math.max(0, e)));
  const tip = { x: HX + L * Math.cos(phi), y: Y0 - L * Math.sin(phi) };
  const back = Math.cos(phi) < 0; // past 90° we see the back of the card
  // the small angle arc at the hinge, from the start position to the card
  const r = 18;
  const arcEnd = { x: HX + r * Math.cos(phi), y: Y0 - r * Math.sin(phi) };
  const arc = deg > 0 ? `M${HX + r} ${Y0}A${r} ${r} 0 0 0 ${arcEnd.x} ${arcEnd.y}` : '';

  return (
    <figure className={`${s.side} ${className ?? ''}`}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width={W}
        height={H}
        role="img"
        aria-label={`Side view: the card has turned ${deg} degrees about the mirror.`}
      >
        {/* the plane, edge-on */}
        <path className={s.table} d={`M8 ${Y0}H${W - 8}`} />
        {/* where the card started (blue) and where it will lie (red, dashed) */}
        <path className={s.start} d={`M${HX} ${Y0}H${HX + L}`} />
        <path className={s.end} d={`M${HX} ${Y0}H${HX - L}`} />
        {/* the turning card; dashed and lighter when we see its back */}
        {arc && <path className={s.arc} d={arc} />}
        <path className={back ? s.cardBack : s.card} d={`M${HX} ${Y0}L${tip.x} ${tip.y}`} />
        {/* seen from above: drop the tip straight down onto the table */}
        {deg > 0 && deg < 180 && <path className={s.drop} d={`M${tip.x} ${tip.y}V${Y0}`} />}
        {deg > 0 && deg < 180 && <circle className={s.foot} cx={tip.x} cy={Y0} r={2.5} />}
        {/* the mirror line, seen end-on */}
        <circle className={s.hinge} cx={HX} cy={Y0} r={3.5} />
        <text className={s.text} x={HX} y={Y0 + 18} textAnchor="middle">
          mirror
        </text>
        {deg > 0 && (
          <text className={s.angle} x={HX + (deg < 90 ? 24 : -24)} y={Y0 - 22} textAnchor="middle">
            {deg}°
          </text>
        )}
      </svg>
      <figcaption className={s.caption}>
        Seen from the side. From above, a point at distance <i>d</i> from the mirror is seen at{' '}
        <span className={s.formula}>
          <i>d</i> · cos {deg}°
        </span>
        .
      </figcaption>
    </figure>
  );
}
