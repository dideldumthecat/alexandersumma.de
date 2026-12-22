import { defineConfig } from 'astro/config';

// Browser floor: Chrome 111, Safari 16.4, Firefox 128 (lightningcss encodes major << 16 | minor << 8).
const targets = {
  chrome: 111 << 16,
  safari: (16 << 16) | (4 << 8),
  firefox: 128 << 16,
};

export default defineConfig({
  site: 'https://www.alexandersumma.de',
  output: 'static',
  vite: {
    css: { transformer: 'lightningcss', lightningcss: { targets } },
    build: { cssMinify: 'lightningcss', cssTarget: ['chrome111', 'safari16.4', 'firefox128'] },
  },
});
