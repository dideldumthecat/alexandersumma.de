import { defineConfig, fontProviders } from 'astro/config';

// Browser floor: Chrome 111, Safari 16.4, Firefox 128 (lightningcss encodes major << 16 | minor << 8).
const targets = {
  chrome: 111 << 16,
  safari: (16 << 16) | (4 << 8),
  firefox: 128 << 16,
};

const localFont = (name, cssVariable, file, weights) => ({
  provider: fontProviders.local(),
  name,
  cssVariable,
  fallbacks: name === 'Karma' ? ['Georgia', 'serif'] : ['Arial', 'sans-serif'],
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
    localFont('Space Grotesk', '--font-display', 'space-grotesk', [500, 600]),
    localFont('Karma', '--font-subline', 'karma', [500]),
    localFont('Roboto', '--font-body', 'roboto', [400, 500]),
  ],
  vite: {
    css: { transformer: 'lightningcss', lightningcss: { targets } },
    build: { cssMinify: 'lightningcss', cssTarget: ['chrome111', 'safari16.4', 'firefox128'] },
  },
});
