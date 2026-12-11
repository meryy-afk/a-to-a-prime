/**
 * print-pdf.ts: prints the Learn page to an A4 PDF (qa/learn-print.pdf),
 * the way a browser would with the print stylesheet, to check it on paper.
 * It serves the production build (run `npm run build` first).
 *
 * Run: npm run print-pdf
 */
import { mkdirSync } from 'node:fs';
import { chromium, type Browser } from 'playwright';
import { preview } from 'vite';

async function launch(): Promise<Browser> {
  try {
    return await chromium.launch({ channel: 'msedge' });
  } catch {
    return await chromium.launch();
  }
}

async function main() {
  mkdirSync('qa', { recursive: true });
  const server = await preview({ preview: { port: 4318, strictPort: true }, logLevel: 'error' });
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 }, reducedMotion: 'reduce' });
  await page.goto('http://localhost:4318/#/');
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  // what a browser does before printing: the page hears "beforeprint" and switches to print styles
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await page.emulateMedia({ media: 'print' });
  await page.waitForTimeout(500);
  await page.pdf({ path: 'qa/learn-print.pdf', format: 'A4', printBackground: true, preferCSSPageSize: true });
  await browser.close();
  server.httpServer.close();
  console.log('print-pdf: qa/learn-print.pdf');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
