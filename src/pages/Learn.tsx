/**
 * Learn: one long explorable article in chapters, starting with the hero.
 * A thin rail at the left edge shows how far the reader is, with ticks at
 * the start of 2.1 and 2.2.
 * Links such as #/?to=rotation scroll to a chapter (hash routing cannot use #rotation).
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Hero } from '../sections/Hero';
import { WhatIs } from '../sections/WhatIs';
import { Translation } from '../sections/Translation';
import { Rotation } from '../sections/Rotation';
import { Reflection } from '../sections/Reflection';
// import { Compositions } from '../sections/Compositions';
// import { Dilation } from '../sections/Dilation';
// import { Invariants } from '../sections/Invariants';
import s from './learn.module.css';

const TICKS = [
  { id: 'what-is', label: '2.1' },
  { id: 'dilation', label: '2.2' },
];

export default function Learn({ to, navId }: { to: string | null; navId: number }) {
  // Scroll to the chapter named in the link (after the page has rendered).
  useEffect(() => {
    if (!to) {
      window.scrollTo(0, 0);
      return;
    }
    let tries = 0;
    let id = 0;
    const go = () => {
      const el = document.getElementById(to);
      if (el) el.scrollIntoView({ block: 'start' });
      else if (tries++ < 60) id = requestAnimationFrame(go);
    };
    id = requestAnimationFrame(go);
    return () => cancelAnimationFrame(id);
  }, [to, navId]);

  return (
    <div className={s.learn}>
      <ProgressRail />
      <Hero />
      <WhatIs />
      <Translation />
      <Rotation />
      <Reflection />
      {/* <Compositions /> */}
      {/* <Dilation /> */}
      {/* <Invariants /> */}
    </div>
  );
}

/** The reading progress, with ticks where 2.1 and 2.2 begin. */
function ProgressRail() {
  const [progress, setProgress] = useState(0);
  const [ticks, setTicks] = useState<{ label: string; at: number }[]>([]);
  const frame = useRef(0);

  useLayoutEffect(() => {
    const measure = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
      setTicks(
        TICKS.flatMap((t) => {
          const el = document.getElementById(t.id);
          if (!el || max <= 0) return [];
          const top = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3;
          return [{ label: t.label, at: Math.min(1, Math.max(0, top / max)) }];
        }),
      );
    };
    const onScroll = () => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    const ro = new ResizeObserver(onScroll);
    ro.observe(document.body);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      ro.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, []);

  return (
    <div className={s.rail} aria-hidden="true">
      <div className={s.fill} style={{ transform: `scaleY(${progress})` }} />
      {ticks.map((t) => (
        <div key={t.label} className={s.tick} style={{ top: `${t.at * 100}%` }} data-passed={progress >= t.at}>
          <span>{t.label}</span>
        </div>
      ))}
    </div>
  );
}
