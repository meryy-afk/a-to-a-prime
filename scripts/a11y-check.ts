/**
 * a11y-check.ts: quick accessibility and layout checks on every page of the built site.
 *
 *   npm run build && npm run a11y
 *
 * For each page it checks:
 *  - every button, link, slider, switch and form field has a name a screen reader can say;
 *  - there is exactly one h1 and no id is used twice;
 *  - nothing makes the page scroll sideways on a 375px phone or at 200 % zoom (683 × 384);
 *  - the Lab fits the window (the page itself must not scroll there).
 * Uses the installed Microsoft Edge, like the screenshot script.
 */
import { chromium, type Browser, type Page } from 'playwright';
import { preview } from 'vite';

const ROUTES = ['#/', '#/lab', '#/compose', '#/real-life', '#/challenge', '#/challenge?mode=rule', '#/challenge?mode=mistake', '#/glossary', '#/about'];
const SIZES: [string, number, number][] = [
  ['laptop', 1366, 768],
  ['phone', 375, 812],
  ['zoom 200 %', 683, 384],
];

async function launch(): Promise<Browser> {
  try {
    return await chromium.launch({ channel: 'msedge' });
  } catch {
    return await chromium.launch();
  }
}

/**
 * Problems found on the page that is open now. The check runs inside the page,
 * so it is passed as plain text (tsx would otherwise add helpers the page does not have).
 */
const CHECK = String.raw`(() => {
  const out = [];
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && (r.width > 0 || r.height > 0);
  };
  const nameOf = (el) => {
    const label = el.getAttribute('aria-label');
    if (label) return label;
    const by = el.getAttribute('aria-labelledby');
    if (by) return by.split(' ').map((id) => (document.getElementById(id) || {}).textContent || '').join(' ');
    const id = el.getAttribute('id');
    if (id) {
      const l = document.querySelector('label[for="' + id + '"]');
      if (l && l.textContent.trim()) return l.textContent;
    }
    const wrap = el.closest('label');
    if (wrap && wrap.textContent.trim()) return wrap.textContent;
    return (el.textContent || '').trim() || el.getAttribute('title') || '';
  };
  document.querySelectorAll('button, a[href], input, select, textarea, [role="slider"], [role="switch"], [role="radio"]').forEach((el) => {
    if (!visible(el)) return;
    if (!nameOf(el).trim()) out.push('no name: <' + el.tagName.toLowerCase() + ' class="' + (el.getAttribute('class') || '') + '">');
  });
  const h1 = document.querySelectorAll('h1').length;
  if (h1 !== 1) out.push(h1 + ' h1 elements');
  const ids = new Map();
  document.querySelectorAll('[id]').forEach((el) => ids.set(el.id, (ids.get(el.id) || 0) + 1));
  ids.forEach((n, id) => { if (n > 1) out.push('id "' + id + '" is used ' + n + ' times'); });
  const doc = document.documentElement;
  if (doc.scrollWidth > window.innerWidth + 1) out.push('scrolls sideways: ' + doc.scrollWidth + 'px wide in a ' + window.innerWidth + 'px window');
  if (location.hash.startsWith('#/lab') && doc.scrollHeight > window.innerHeight + 1)
    out.push('the Lab page scrolls: ' + doc.scrollHeight + 'px tall in a ' + window.innerHeight + 'px window');
  return out;
})()`;
const inspect = (page: Page): Promise<string[]> => page.evaluate(CHECK) as Promise<string[]>;

async function main() {
  const server = await preview({ preview: { port: 4318, strictPort: true }, logLevel: 'error' });
  const base = 'http://localhost:4318/';
  const browser = await launch();
  let problems = 0;
  for (const [size, width, height] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    for (const route of ROUTES) {
      await page.goto('about:blank');
      await page.goto(base + route);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(300);
      const found = await inspect(page);
      problems += found.length;
      console.log(`${found.length ? 'FAIL' : 'ok  '}  ${size.padEnd(10)} ${route}`);
      found.slice(0, 8).forEach((f) => console.log(`        ${f}`));
    }
    await ctx.close();
  }
  await browser.close();
  server.httpServer.close();
  if (problems) {
    console.error(`a11y-check: ${problems} problem(s)`);
    process.exit(1);
  }
  console.log('a11y-check: OK');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
