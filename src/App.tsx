import { lazy, Suspense, useEffect, useState } from 'react';
import { useRoute } from './router';
import { useTheme } from './theme';
import { Button } from './ui/Button';
import Lab from './pages/Lab';
import s from './App.module.css';

const Learn = lazy(() => import('./pages/Learn'));
const Placeholder = lazy(() => import('./pages/Placeholder'));
const About = lazy(() => import('./pages/About'));
const Compose = lazy(() => import('./pages/Compose'));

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

  useEffect(() => setMenu(false), [route.path]);
  // A new page starts at the top (Learn scrolls to its own chapters).
  useEffect(() => {
    if (route.path !== '/') window.scrollTo(0, 0);
  }, [route.path]);
  useEffect(() => {
    const title = NAV.find((n) => n.path === route.path)?.label;
    document.title = route.path === '/' || !title ? 'A → A′ · Transformations on the coordinate plane' : `${title} · A → A′`;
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
      page = <Learn to={route.query.get('to')} navId={route.id} />;
      break;
    case '/about':
      page = <About />;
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
      <header className={s.topbar}>
        <Wordmark />
        <nav className={s.nav} aria-label="Main">
          <ul className={s.links}>{links}</ul>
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
      <main id="main" tabIndex={-1} className={s.main}>
        <Suspense fallback={null}>{page}</Suspense>
      </main>
    </>
  );
}
