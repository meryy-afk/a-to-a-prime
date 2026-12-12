/**
 * screenshots.ts: Playwright screenshots of every route, at the brief's four
 * viewports, in light and dark mode. Saved to qa/ (git-ignored) for review.
 * It serves the production build (run `npm run build` first) and also checks
 * that no page writes errors to the console.
 *
 * Run: npm run shots            (all)
 *      npm run shots -- lab     (only routes whose name contains "lab")
 */
import { mkdirSync } from 'node:fs';
import { chromium, type Browser } from 'playwright';
import { preview } from 'vite';

/** [name, address, whole page?] */
const ROUTES: [string, string, boolean][] = [
  ['learn', '#/', true],
  ['learn-rotation', '#/?to=rotation', false],
  ['learn-reflection', '#/?to=reflection', false],
  ['learn-dilation', '#/?to=dilation', false],
  ['learn-invariants', '#/?to=invariants', false],
  ['learn-matrices', '#/?to=matrices', false],
  ['lab-flip', '#/lab?shape=F&op=reflect&line=x%3Dh&h=-1&mode=flip', false],
  ['lab-rotate', '#/lab', false],
  ['lab-translate', '#/lab?shape=triangle&op=translate&a=-5&b=-3', false],
  ['lab-reflect', '#/lab?shape=F&op=reflect&line=y%3Dx', false],
  ['lab-dilate', '#/lab?shape=flag&op=dilate&k=-1%2F2&cx=1&cy=1&show=grid.labels.construction.trail', false],
  ['compose', '#/compose', true],
  ['real-life', '#/real-life', true],
  ['challenge', '#/challenge', false],
  ['challenge-rule', '#/challenge?mode=rule', false],
  ['challenge-mistake', '#/challenge?mode=mistake', false],
  ['glossary', '#/glossary', true],
  ['about', '#/about', true],
];
const VIEWPORTS: [string, number, number][] = [
  ['phone', 375, 812],
  ['tablet', 768, 1024],
  ['laptop', 1366, 768],
  ['projector', 1920, 1080],
];
const THEMES = ['light', 'dark'] as const;

const filter = process.argv[2];

async function launch(): Promise<Browser> {
  try {
    return await chromium.launch({ channel: 'msedge' });
  } catch {
    return await chromium.launch();
  }
}

async function main() {
  mkdirSync('qa', { recursive: true });
  const server = await preview({ preview: { port: 4317, strictPort: true }, logLevel: 'error' });
  const base = 'http://localhost:4317/';
  const browser = await launch();
  const errors: string[] = [];
  let count = 0;
  for (const theme of THEMES) {
    for (const [vpName, width, height] of VIEWPORTS) {
      // reducedMotion: the figures show their final state at once, so the pictures are comparable
      const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: theme, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      page.on('console', (m) => {
        // only messages from the site itself (not from the browser's own pages)
        if (m.type() === 'error' && (m.location().url ?? '').startsWith(base)) errors.push(`${vpName}/${theme}: ${m.text()}`);
      });
      page.on('pageerror', (e) => errors.push(`${vpName}/${theme}: ${e.message}`));
      for (const [name, hash, whole] of ROUTES) {
        if (filter && !name.includes(filter)) continue;
        await page.goto('about:blank');
        await page.goto(base + hash);
        await page.waitForLoadState('networkidle');
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(400);
        const tall = whole ? await page.evaluate(() => document.documentElement.scrollHeight) : 0;
        if (tall > 12000) {
          // Chromium cannot capture one picture taller than about 16 000 px, so long pages are saved in parts.
          for (let y = 0, i = 1; y < tall; y += 6000, i++) {
            await page.evaluate((top) => window.scrollTo(0, top), y);
            await page.waitForTimeout(150);
            await page.screenshot({ path: `qa/${name}-part${i}_${vpName}_${theme}.png`, fullPage: true, clip: { x: 0, y, width, height: Math.min(6000, tall - y) } });
            count++;
          }
          continue;
        }
        await page.screenshot({ path: `qa/${name}_${vpName}_${theme}.png`, fullPage: whole });
        count++;
      }
      await ctx.close();
    }
  }
  await browser.close();
  server.httpServer.close();
  console.log(`screenshots: ${count} saved to qa/`);
  if (errors.length) {
    console.error(`console errors (${errors.length}):\n` + [...new Set(errors)].map((e) => `  - ${e}`).join('\n'));
    process.exit(1);
  }
  console.log('console: no errors');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
