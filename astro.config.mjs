import { defineConfig, fontProviders } from 'astro/config';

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

export default defineConfig({
  site: 'https://www.alexandersumma.de',
  output: 'static',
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
