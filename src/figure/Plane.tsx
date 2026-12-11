/**
 * Plane: an SVG coordinate plane. It measures its own size, converts between
 * math coordinates and pixels (see worldToScreen.ts), and optionally lets the
 * reader pan (drag an empty area) and zoom (mouse wheel or pinch).
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as RPointerEvent,
  type ReactNode,
} from 'react';
import type { Vec } from '../math/vec';
import { screenToWorld, worldToScreen, type Viewport } from './worldToScreen';
import f from './figure.module.css';

export interface PlaneView {
  /** Math point at the center of the figure. */
  cx: number;
  cy: number;
  /** 1 = the default range (about −11 to 11 across the shorter side). */
  zoom: number;
}

interface PlaneContextValue {
  vp: Viewport;
  toScreen: (p: Vec) => Vec;
  toWorld: (s: Vec) => Vec;
  clientToWorld: (clientX: number, clientY: number) => Vec;
  ids: { hatchImg: string; hatchBack: string };
  /** Scale factor for labels in present mode. */
  labelScale: number;
}

const PlaneContext = createContext<PlaneContextValue | null>(null);

export const usePlane = (): PlaneContextValue => {
  const c = useContext(PlaneContext);
  if (!c) throw new Error('usePlane must be used inside <Plane>');
  return c;
};

interface PlaneProps {
  view: PlaneView;
  onViewChange?: (v: PlaneView) => void;
  /** Units across the shorter side at zoom 1. */
  baseUnits?: number;
  /** Called on a pointer-down on an empty area. Return true to stop panning (e.g. when adding a point). */
  onBackgroundPointerDown?: (world: Vec) => boolean;
  onBackgroundDoubleClick?: (world: Vec) => void;
  label: string;
  labelScale?: number;
  className?: string;
  children: ReactNode;
}

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 6;

export function Plane({
  view,
  onViewChange,
  baseUnits = 22,
  onBackgroundPointerDown,
  onBackgroundDoubleClick,
  label,
  labelScale = 1,
  className,
  children,
}: PlaneProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 600, height: 400 });
  const uid = useId().replace(/:/g, '');

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setSize({ width: Math.max(1, Math.round(r.width)), height: Math.max(1, Math.round(r.height)) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const vp: Viewport = useMemo(
    () => ({
      cx: view.cx,
      cy: view.cy,
      scale: (Math.min(size.width, size.height) / baseUnits) * view.zoom,
      width: size.width,
      height: size.height,
    }),
    [view.cx, view.cy, view.zoom, size.width, size.height, baseUnits],
  );

  const clientToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const r = svgRef.current!.getBoundingClientRect();
      return screenToWorld(vp, { x: clientX - r.left, y: clientY - r.top });
    },
    [vp],
  );

  const ctx: PlaneContextValue = useMemo(
    () => ({
      vp,
      toScreen: (p) => worldToScreen(vp, p),
      toWorld: (s) => screenToWorld(vp, s),
      clientToWorld,
      ids: { hatchImg: `hatch-img-${uid}`, hatchBack: `hatch-back-${uid}` },
      labelScale,
    }),
    [vp, clientToWorld, uid, labelScale],
  );

  /* ---------- zoom with the wheel, about the pointer ---------- */
  const viewRef = useRef(view);
  viewRef.current = view;
  const vpRef = useRef(vp);
  vpRef.current = vp;

  const zoomAbout = useCallback(
    (clientX: number, clientY: number, factor: number) => {
      if (!onViewChange) return;
      const v = viewRef.current;
      const cur = vpRef.current;
      const r = svgRef.current!.getBoundingClientRect();
      const s = { x: clientX - r.left, y: clientY - r.top };
      const before = screenToWorld(cur, s);
      const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.zoom * factor));
      const scale = (cur.scale / v.zoom) * zoom;
      // keep the math point under the pointer in place
      const cx = before.x - (s.x - cur.width / 2) / scale;
      const cy = before.y + (s.y - cur.height / 2) / scale;
      onViewChange({ cx, cy, zoom });
    },
    [onViewChange],
  );

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !onViewChange) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomAbout(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, [onViewChange, zoomAbout]);

  /* ---------- pan by dragging the background; pinch with two fingers ---------- */
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pan = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);
  const pinch = useRef<{ d: number } | null>(null);

  const onPointerDown = (e: RPointerEvent<SVGRectElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const w = clientToWorld(e.clientX, e.clientY);
    if (onBackgroundPointerDown?.(w)) return;
    if (!onViewChange) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) {
      pan.current = { x: e.clientX, y: e.clientY, cx: view.cx, cy: view.cy };
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y) };
      pan.current = null;
    }
  };

  const onPointerMove = (e: RPointerEvent<SVGRectElement>) => {
    if (!pointers.current.has(e.pointerId) || !onViewChange) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.current.d > 0) zoomAbout((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinch.current.d);
      pinch.current.d = d;
      return;
    }
    if (pan.current) {
      const dx = (e.clientX - pan.current.x) / vp.scale;
      const dy = (e.clientY - pan.current.y) / vp.scale;
      onViewChange({ cx: pan.current.cx - dx, cy: pan.current.cy + dy, zoom: view.zoom });
    }
  };

  const endPointer = (e: RPointerEvent<SVGRectElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) pan.current = null;
  };

  return (
    <div ref={wrapRef} className={[f.planeWrap, className].filter(Boolean).join(' ')}>
      <svg
        ref={svgRef}
        className={f.plane}
        width={size.width}
        height={size.height}
        viewBox={`0 0 ${size.width} ${size.height}`}
        role="group"
        aria-label={label}
      >
        <defs>
          <pattern id={ctx.ids.hatchImg} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--img)" strokeWidth="1" opacity="0.55" />
          </pattern>
          <pattern id={ctx.ids.hatchBack} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <rect width="5" height="5" fill="var(--img-fill)" />
            <line x1="0" y1="0" x2="0" y2="5" stroke="var(--img)" strokeWidth="1.2" opacity="0.6" />
          </pattern>
        </defs>
        <rect
          className={onViewChange ? f.bgPannable : f.bg}
          x={0}
          y={0}
          width={size.width}
          height={size.height}
          data-bg=""
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
          onDoubleClick={(e) => onBackgroundDoubleClick?.(clientToWorld(e.clientX, e.clientY))}
        />
        <PlaneContext.Provider value={ctx}>{children}</PlaneContext.Provider>
      </svg>
    </div>
  );
}
