import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRoute } from './router';
import { useTheme } from './theme';
import { Button } from './ui/Button';
import { Backdrop } from './figure/field/Backdrop';
import { setAmbientMode, useBackgroundMotion } from './figure/field/store';
import Lab from './pages/Lab';
import s from './App.module.css';

const Learn = lazy(() => import('./pages/Learn'));
const Placeholder = lazy(() => import('./pages/Placeholder'));
const About = lazy(() => import('./pages/About'));
const Compose = lazy(() => import('./pages/Compose'));
const RealLife = lazy(() => import('./pages/RealLife'));
const Challenge = lazy(() => import('./pages/Challenge'));
const Glossary = lazy(() => import('./pages/Glossary'));

const NAV = [
  { path: '/', label: 'Learn' },
  { path: '/lab', label: 'Lab' },
  { path: '/compose', label: 'Compose' },
  { path: '/real-life', label: 'Real life' },
  { path: '/challenge', label: 'Challenge' },
  { path: '/glossary', label: 'Glossary' },
  { path: '/about', label: 'About' },
];

/** The wordmark is the mapping notation itself: A → A′ (blue A, red A′). */
function Wordmark() {
  return (
    <a href="#/" className={s.wordmark} aria-label="A to A prime, home">
      <span className={s.preLetter}>A</span>
      <span className={s.arrow}>→</span>
      <span className={s.imgLetter}>
        A<span className={s.prime}>′</span>
      </span>
    </a>
  );
}

export default function App() {
  const route = useRoute();
  const [theme, toggleTheme] = useTheme();
  const [menu, setMenu] = useState(false);
  const [moving, toggleMoving] = useBackgroundMotion();

  useEffect(() => setMenu(false), [route.path]);
  // Pages other than Learn: the background repeats all four moves in turn (Learn sets its own).
  useEffect(() => setAmbientMode('cycle'), [route.path]);
  // On paper, print the full address after each link (see styles/print.css).
  useEffect(() => {
    const mark = () => document.querySelectorAll<HTMLAnchorElement>('main a[href]').forEach((a) => (a.dataset.printHref = a.href));
    window.addEventListener('beforeprint', mark);
    return () => window.removeEventListener('beforeprint', mark);
  }, []);
  // A link such as #/?to=rotation scrolls to that part of the page (hash routing cannot use #rotation);
  // any other new page starts at the top. Pages load lazily, so we wait for the element to appear.
  useEffect(() => {
    const to = route.query.get('to');
    if (!to) {
      window.scrollTo(0, 0);
      return;
    }
    let tries = 0;
    let id = 0;
    const go = () => {
      const el = document.getElementById(to);
      if (el) el.scrollIntoView({ block: 'start' });
      else if (tries++ < 90) id = requestAnimationFrame(go);
    };
    id = requestAnimationFrame(go);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.id]);
  useEffect(() => {
    const title = NAV.find((n) => n.path === route.path)?.label;
    document.title = route.path === '/' || !title ? 'A → A′ · Transformations on the coordinate plane' : `${title} · A → A′`;
  }, [route.path]);

  // the red underline of the current page is translated from link to link, not redrawn
  const linksRef = useRef<HTMLUListElement>(null);
  const [mark, setMark] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const ul = linksRef.current;
    if (!ul) return;
    const measure = () => {
      const a = ul.querySelector<HTMLElement>('a[aria-current="page"]');
      setMark(a ? { x: a.offsetLeft, w: a.offsetWidth } : null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(ul);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [route.path]);

  const links = NAV.map((n) => (
    <li key={n.path}>
      <a href={`#${n.path}`} className={s.link} aria-current={route.path === n.path ? 'page' : undefined}>
        {n.label}
      </a>
    </li>
  ));

  let page;
  switch (route.path) {
    case '/lab':
      page = <Lab key={route.id} query={route.query} />;
      break;
    case '/':
      page = <Learn />;
      break;
    case '/about':
      page = <About />;
      break;
    case '/real-life':
      page = <RealLife />;
      break;
    case '/challenge':
      page = <Challenge key={route.id} query={route.query} />;
      break;
    case '/glossary':
      page = <Glossary />;
      break;
    case '/compose':
      page = <Compose key={route.id} query={route.query} />;
      break;
    default: {
      const item = NAV.find((n) => n.path === route.path);
      page = <Placeholder title={item?.label ?? 'Page not found'} known={!!item} />;
    }
  }

  return (
    <>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
        Skip to content
      </a>
      <header className={s.topbar} data-noprint="">
        <Wordmark />
        <nav className={s.nav} aria-label="Main">
          <ul className={s.links} ref={linksRef}>
            {links}
            <li
              aria-hidden="true"
              className={s.navMark}
              style={mark ? { transform: `translateX(${mark.x}px)`, width: mark.w } : { opacity: 0 }}
            />
          </ul>
          {route.path !== '/lab' && (
            <Button
              icon="dots"
              label="Move the points behind the page"
              iconOnly
              quiet
              tipBelow
              tipEnd
              aria-pressed={moving}
              className={s.motionButton}
              onClick={toggleMoving}
            />
          )}
          <Button
            icon="theme"
            label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            iconOnly
            quiet
            tipBelow
            tipEnd
            onClick={toggleTheme}
          />
          <Button
            className={s.menuButton}
            icon={menu ? 'close' : 'menu'}
            label={menu ? 'Close menu' : 'Menu'}
            quiet
            aria-expanded={menu}
            aria-controls="sheet-menu"
            onClick={() => setMenu(!menu)}
          />
        </nav>
      </header>
      {menu && (
        <div id="sheet-menu" className={s.sheet}>
          <nav aria-label="Main (menu)">
            <ul>
              {NAV.map((n) => (
                <li key={n.path}>
                  <a href={`#${n.path}`} aria-current={route.path === n.path ? 'page' : undefined}>
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
      {route.path !== '/lab' && <Backdrop />}
      <main id="main" tabIndex={-1} className={s.main}>
        <Suspense fallback={null}>{page}</Suspense>
      </main>
      {route.path !== '/lab' && (
        <footer className={s.footer} data-noprint="">
          <p>
            <span className={s.footMark} aria-hidden="true">
              <span className={s.preLetter}>A</span>
              <span className={s.arrow}>→</span>
              <span className={s.imgLetter}>
                A<span className={s.prime}>′</span>
              </span>
            </span>
            A school project for Mathematics, Term 2, on textbook chapter 2: sections 2.1 and 2.2.
          </p>
          <p>
            <a href="#/about">About this project</a>
            <a href="#/glossary">Glossary</a>
          </p>
        </footer>
      )}
    </>
  );
}
