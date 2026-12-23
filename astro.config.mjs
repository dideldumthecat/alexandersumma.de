import { defineConfig, fontProviders } from 'astro/config';
import { createHash } from 'node:crypto';
import { glob, readFile, rename, rmdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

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

// Astro neither hashes `is:inline` scripts nor puts its policy first in the head. The theme script
// and the mail subject script are the only scripts that run, so their hashes, taken from the built
// page, are the whole `script-src`.
// JSON-LD blocks are data, which the policy does not govern.
const finishCsp = {
  name: 'finish-csp',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const root = fileURLToPath(dir);
      for await (const name of glob('**/*.html', { cwd: root })) {
        const file = `${root}/${name}`;
        const html = await readFile(file, 'utf8');
        const [policy] = html.match(/<meta http-equiv="content-security-policy"[^>]*>/) ?? [];
        const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter(
          ([, attributes]) => !/\stype="application\/ld\+json"/.test(attributes),
        );
        const charset = '<meta charset="utf-8">';
        if (
          !policy ||
          !html.includes(charset) ||
          !scripts[0]?.[1].includes('data-theme-script') ||
          !scripts.slice(1).every(([, attributes]) => attributes.includes('data-subject-script'))
        ) {
          throw new Error(`${name}: expected a policy, a charset and only the known scripts`);
        }
        const hashes = scripts.map(
          ([, , code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`,
        );
        const complete = policy.replace(/script-src [^;]*;/, `script-src ${hashes.join(' ')};`);
        await writeFile(
          file,
          html.replace(policy, '').replace(charset, () => charset + complete),
        );
      }
    },
  },
};

export default defineConfig({
  site: 'https://www.alexandersumma.de',
  output: 'static',
  integrations: [flatEnglish404, finishCsp],
  security: {
    csp: {
      directives: [
        "default-src 'none'",
        "img-src 'self'",
        "font-src 'self'",
        "base-uri 'none'",
        "form-action 'none'",
      ],
    },
  },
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
