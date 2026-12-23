import { defineConfig, fontProviders } from 'astro/config';
import { rename, rmdir } from 'node:fs/promises';

// Browser floor: Chrome 111, Safari 16.4, Firefox 128 (lightningcss encodes major << 16 | minor << 8).
const targets = {
  chrome: 111 << 16,
  safari: (16 << 16) | (4 << 8),
  firefox: 128 << 16,
};

const localFont = (name, cssVariable, file, weights, overrides) => ({
  provider: fontProviders.local(),
  name,
  cssVariable,
  fallbacks: name === 'Karma' ? ['Georgia', 'serif'] : ['Arial', 'sans-serif'],
  ...overrides,
  options: {
    variants: weights.map((weight) => ({
      weight,
      style: 'normal',
      src: [`./src/assets/fonts/${file}-latin-${weight}-normal.woff2`],
    })),
  },
});

// Astro writes only the root 404 page as a flat file; this does the same for the English one.
const flatEnglish404 = {
  name: 'flat-english-404',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      await rename(new URL('en/404/index.html', dir), new URL('en/404.html', dir));
      await rmdir(new URL('en/404/', dir));
    },
  },
};

export default defineConfig({
  site: 'https://www.alexandersumma.de',
  output: 'static',
  integrations: [flatEnglish404],
  fonts: [
    // Its fallback faces are in global.css: Astro's synthesize weight 600 from a regular font,
    // which is too wide.
    localFont('Space Grotesk', '--font-display', 'space-grotesk', [500, 600], {
      optimizedFallbacks: false,
      fallbacks: ['Space Grotesk Fallback', 'Arial', 'sans-serif'],
    }),
    localFont('Karma', '--font-subline', 'karma', [500]),
    localFont('Roboto', '--font-body', 'roboto', [400, 500]),
  ],
  vite: {
    css: { transformer: 'lightningcss', lightningcss: { targets } },
    build: { cssMinify: 'lightningcss', cssTarget: ['chrome111', 'safari16.4', 'firefox128'] },
  },
});
