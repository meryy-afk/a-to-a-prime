import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Preload the fonts that are visible on first paint (Latin subsets only),
 * so the text does not reflow when the web fonts arrive.
 */
function preloadFonts(): Plugin {
  const wanted = [
    /source-serif-4-latin-opsz-normal.*\.woff2$/,
    /ibm-plex-sans-latin-400-normal.*\.woff2$/,
    /ibm-plex-sans-latin-600-normal.*\.woff2$/,
    /ibm-plex-mono-latin-400-normal.*\.woff2$/,
  ];
  return {
    name: 'preload-fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const files = Object.keys(ctx.bundle).filter((f) => wanted.some((re) => re.test(f)));
        const links = files
          .map((f) => `<link rel="preload" href="./${f}" as="font" type="font/woff2" crossorigin>`)
          .join('\n    ');
        return html.replace('</title>', `</title>\n    ${links}`);
      },
    },
  };
}

export default defineConfig({
  // Relative base: the built site works from any folder, including a GitHub Pages project path.
  base: './',
  plugins: [react(), preloadFonts()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
