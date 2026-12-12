/**
 * The site's own icon set: a 24 × 24 grid, 1.5px strokes, round caps and joins.
 * The four transformation icons show their transformation:
 * a small blue triangle (preimage) and its red image.
 */
import type { ReactNode, SVGProps } from 'react';

export type IconName =
  | 'translate'
  | 'rotate'
  | 'reflect'
  | 'dilate'
  | 'compose'
  | 'play'
  | 'pause'
  | 'stepBack'
  | 'stepForward'
  | 'replay'
  | 'speed'
  | 'center'
  | 'mirror'
  | 'vector'
  | 'grid'
  | 'labels'
  | 'trail'
  | 'theme'
  | 'present'
  | 'copyLink'
  | 'help'
  | 'chevron'
  | 'close'
  | 'check'
  | 'cross'
  | 'fit'
  | 'plus'
  | 'minus'
  | 'chain'
  | 'menu'
  | 'dots';

const PRE = 'var(--pre)';
const IMG = 'var(--img)';

const paths: Record<IconName, ReactNode> = {
  // A blue triangle and the same triangle slid to the upper right.
  translate: (
    <>
      <path d="M3 19h6l-5-6z" stroke={PRE} />
      <path d="M13 13h6l-5-6z" stroke={IMG} />
      <path d="M8.5 13.5l3-2.5" strokeDasharray="1.5 2" />
    </>
  ),
  // A blue triangle turned 90° counterclockwise about the dot.
  rotate: (
    <>
      <path d="M14 14h6l-5-5z" stroke={PRE} />
      <path d="M12 12V6l-5 5z" stroke={IMG} />
      <circle cx="12" cy="14" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  // A mirror line with a triangle on each side.
  reflect: (
    <>
      <path d="M12 3v18" strokeDasharray="2 2" />
      <path d="M3 18h6l-1-9z" stroke={PRE} />
      <path d="M21 18h-6l1-9z" stroke={IMG} />
    </>
  ),
  // A small blue triangle and its enlargement from the center dot.
  dilate: (
    <>
      <circle cx="4" cy="20" r="1" fill="currentColor" stroke="none" />
      <path d="M7 17h4l-3-3z" stroke={PRE} />
      <path d="M10 14h8l-6-6z" stroke={IMG} />
    </>
  ),
  compose: (
    <>
      <circle cx="4" cy="12" r="1.75" />
      <circle cx="12" cy="12" r="1.75" />
      <circle cx="20" cy="12" r="1.75" />
      <path d="M6.5 12h3M8 10.5 9.5 12 8 13.5M14.5 12h3M16 10.5l1.5 1.5-1.5 1.5" />
    </>
  ),
  play: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />,
  pause: <path d="M8.5 5.5v13M15.5 5.5v13" strokeWidth="2" />,
  stepBack: <path d="M6.5 6v12M18 6.5v11l-8-5.5z" />,
  stepForward: <path d="M17.5 6v12M6 6.5v11l8-5.5z" />,
  replay: (
    <>
      <path d="M5.5 12a6.5 6.5 0 1 0 2-4.7" />
      <path d="M5 4.5v3.5h3.5" />
    </>
  ),
  speed: (
    <>
      <path d="M4.5 17a8 8 0 1 1 15 0" />
      <path d="M12 15l4-5" />
    </>
  ),
  center: (
    <>
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 3v5M12 16v5M3 12h5M16 12h5" />
    </>
  ),
  mirror: <path d="M12 3v18M12 5l-3 3M12 10l-3 3M12 15l-3 3" />,
  vector: (
    <>
      <path d="M4 19 17 7" />
      <path d="M20 4l-1.8 6.2-4.4-4.4z" fill="currentColor" />
    </>
  ),
  grid: <path d="M4 4h16v16H4zM9.33 4v16M14.67 4v16M4 9.33h16M4 14.67h16" />,
  labels: <path d="M6 19 12 5l6 14M8.4 13.5h7.2" />,
  trail: (
    <>
      <path d="M3 17h5l-4-5z" opacity="0.4" />
      <path d="M8 15h5l-4-5z" opacity="0.7" />
      <path d="M14 13h6l-5-6z" />
    </>
  ),
  // Points of the plane, two of them turned about a center: the moving background.
  dots: (
    <>
      <circle cx="5" cy="6" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="19" cy="5" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="4" cy="18" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="18" cy="12" r="1.6" fill={PRE} stroke="none" />
      <circle cx="12" cy="18" r="1.6" fill={IMG} stroke="none" />
      <path d="M17.6 15.2a6 6 0 0 1-2.4 2.4" />
    </>
  ),
  theme: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
    </>
  ),
  present: <path d="M3.5 5h17v11h-17zM12 16v3.5M8 20h8" />,
  copyLink: (
    <>
      <path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" />
    </>
  ),
  chain: (
    <>
      <path d="M4 18h5l-4-5z" />
      <path d="M11 9l2-2M13 9V7h-2" />
      <path d="M14 18h6l-5-6z" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.6v.6" />
      <circle cx="12" cy="17" r=".6" fill="currentColor" />
    </>
  ),
  chevron: <path d="M6 9l6 6 6-6" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  cross: <path d="M7 7l10 10M17 7 7 17" />,
  fit: <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
};

export interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 20, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-icon={name}
      {...rest}
    >
      {paths[name]}
    </svg>
  );
}
