import { expect, test } from '@playwright/test';
import { copy } from '../src/copy';
import { langs, routes } from '../src/routes';
import { expectOnGrid } from './grid';
import { allPages, enlargeText, horizontalOverflow, tabKey, unit } from './helpers';

const origin = 'https://www.alexandersumma.de';
const alternates = [
  ['de', origin + routes.home.de],
  ['en', origin + routes.home.en],
  ['x-default', origin + routes.home.de],
];

test('serves a sitemap of the start pages and a robots.txt that names it', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const urls = sitemap.split('<url>').slice(1);
  expect(urls.map((url) => /<loc>(.*)<\/loc>/.exec(url)?.[1])).toEqual(
    langs.map((lang) => origin + routes.home[lang]),
  );
  for (const url of urls) {
    const links = [...url.matchAll(/hreflang="(.*?)" href="(.*?)"/g)];
    expect(links.map(([, hreflang, href]) => [hreflang, href])).toEqual(alternates);
  }

  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toBe(`User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
});

test('violates no content security policy, also with dark mode and the toggle', async ({
  page,
}) => {
  const violations: string[] = [];
  await page.exposeFunction('reportViolation', (violation: string) => violations.push(violation));
  await page.addInitScript(() => {
    addEventListener('securitypolicyviolation', (event) => {
      const report = (window as unknown as { reportViolation: (text: string) => void })
        .reportViolation;
      report(`${location.pathname}: ${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  await page.emulateMedia({ colorScheme: 'dark' });

  for (const { path } of allPages) {
    await page.goto(path);
    // The policy comes first, so that it governs everything after it.
    await expect(page.locator('head > :nth-child(2)')).toHaveAttribute(
      'http-equiv',
      'content-security-policy',
    );
    await expect(page.locator('meta[http-equiv]')).not.toHaveAttribute('content', /unsafe-/);
    // The theme script ran: without it there is no toggle.
    await page.locator('.theme-toggle:visible').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.locator('.theme-toggle:visible').click();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState('networkidle');
  }

  expect(violations).toEqual([]);
});

for (const { route, path, lang, other } of allPages) {
  test.describe(`${path} (${lang})`, () => {
    test('loads with the right language, one h1 and no console errors', async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      page.on('pageerror', (e) => errors.push(e.message));

      await page.goto(path);

      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page).toHaveTitle(/\S/);
      await expect(page.locator('h1')).toHaveCount(1);
      expect(errors).toEqual([]);
    });

    test('serves every linked icon and social image, hashed except favicon.ico', async ({
      page,
      request,
    }) => {
      await page.goto(path);
      const urls = await page
        .locator('link[rel$="icon"], meta[property="og:image"]')
        .evaluateAll((tags) =>
          tags.map((tag) => tag.getAttribute('href') ?? tag.getAttribute('content')!),
        );
      expect(urls).toHaveLength(route === 'home' ? 4 : 3);

      for (const url of urls) {
        // Social image URLs are absolute, on the live site; only their path is requested here.
        const { pathname } = new URL(url, origin);
        expect(url).toBe(url.startsWith('/') ? pathname : origin + pathname);
        if (pathname !== '/favicon.ico') {
          expect(pathname).toMatch(/^\/_astro\/[\w-]+\.[\w-]{8}\.(png|svg)$/);
        }
        expect((await request.get(pathname)).status(), pathname).toBe(200);
      }
    });

    test('is indexable only if it is the start page', async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('meta[name="robots"][content="noindex"]')).toHaveCount(
        route === 'home' ? 0 : 1,
      );

      const hrefs = (selector: string) =>
        page
          .locator(selector)
          .evaluateAll((links) =>
            links.map((a) => [a.getAttribute('hreflang'), a.getAttribute('href')]),
          );
      expect(await hrefs('link[rel="canonical"]')).toEqual(
        route === 'home' ? [[null, origin + path]] : [],
      );
      expect(await hrefs('link[rel="alternate"]')).toEqual(route === 'home' ? alternates : []);

      const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
      expect(jsonLd).toHaveLength(route === 'home' ? 1 : 0);
      if (route === 'home') {
        const graph = JSON.parse(jsonLd[0]!)['@graph'];
        expect(graph).toMatchObject([
          { '@type': 'WebSite', publisher: { '@id': graph[1]['@id'] } },
          { '@type': 'Person', ...copy[lang].structuredData },
        ]);
      }
    });

    test('makes no request outside the local origin and runs only its own scripts', async ({
      page,
      baseURL,
    }) => {
      const requests: { url: string; type: string }[] = [];
      page.on('request', (r) => requests.push({ url: r.url(), type: r.resourceType() }));

      await page.goto(path);
      await page.waitForLoadState('networkidle');

      expect(requests.filter((r) => !r.url.startsWith(`${baseURL}/`))).toEqual([]);
      expect(requests.filter((r) => r.type === 'script')).toEqual([]);
      // Only the start page has the mail subject script.
      const own = route === 'home' ? 2 : 1;
      await expect(page.locator('script:not([type="application/ld+json"])')).toHaveCount(own);
      await expect(page.locator('script[data-subject-script]:not([src])')).toHaveCount(own - 1);
      await expect(page.locator('script[data-theme-script]:not([src])')).toHaveCount(1);
    });

    test('has no horizontal scrolling, also with 200 % text', async ({ page }) => {
      // The legal pages are also checked at desktop widths in legal.spec.
      for (const width of route === 'home' ? [320, 1440] : [320]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        expect(await horizontalOverflow(page)).toBe(0);
        await enlargeText(page);
        expect(await horizontalOverflow(page)).toBe(0);
        for (const link of await page.locator('a[href^="mailto:"]').all()) {
          await expect(link).toHaveCSS('hyphens', 'manual');
        }
      }
    });

    // All pages share one frame, so two of them cover the grid.
    if (path === routes.home.de || path === routes.legalNotice.de) {
      for (const width of [320, 1023, 1440]) {
        test(`sits on the dot grid at ${width} px`, async ({ page }) => {
          await page.setViewportSize({ width, height: 700 });
          await page.goto(path);
          await page.evaluate(() => document.fonts.ready);
          // Below 40rem the header is padded by half a unit; from there up the footer text is
          // centered in the remaining height, off the grid.
          await expectOnGrid(
            page,
            [
              'header .content',
              '.portrait',
              'main',
              'footer .content',
              ...(width < 640 ? ['.page-tools'] : []),
            ],
            [],
            width < 640
              ? ['.portrait left', '.portrait top', '.portrait bottom', '.page-tools right']
              : ['footer .content top', 'footer .content bottom'],
          );
        });
      }
    }

    test('header and footer links work by keyboard with visible focus', async ({
      page,
      browserName,
    }) => {
      const tab = tabKey(browserName);
      await page.goto(path);
      const hrefs = await page
        .locator('header a, footer a')
        .evaluateAll((links) => links.map((a) => a.getAttribute('href')!));

      for (const [index, href] of hrefs.entries()) {
        await page.goto(path);
        const link = page.locator('header a, footer a').nth(index);
        const position = await link.evaluate((a) =>
          [...document.querySelectorAll('a[href], button')]
            .filter((element) => element.checkVisibility())
            .indexOf(a),
        );
        for (let i = 0; i <= position; i++) await page.keyboard.press(tab);
        await expect(link).toBeFocused();
        await expect(link).not.toHaveCSS('outline-style', 'none');
        await page.keyboard.press('Enter');
        await expect(page).toHaveURL(href);
      }
    });

    if (route === 'notFound') {
      test('links back to the start page with a tap area of 2 units', async ({ page }) => {
        await page.goto(path);
        const link = page
          .getByRole('main')
          .getByRole('link', { name: copy[lang].notFound.homeLink });
        expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(2 * (await unit(page)));
        await link.click();
        await expect(page).toHaveURL(routes.home[lang]);
      });
    }

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });

      test('language link leads to the same page in the other language', async ({ page }) => {
        await page.goto(path);
        const link = page.locator('header nav a');
        await expect(link).toHaveAccessibleName(copy[lang].otherLanguage);
        await expect(link).toHaveAttribute('lang', other.lang);
        await expect(link).toHaveAttribute('hreflang', other.lang);
        await link.click();
        await expect(page).toHaveURL(other.path);
        await expect(page.locator('html')).toHaveAttribute('lang', other.lang);
      });
    });
  });
}

test('every font token loads its family from the local origin', async ({ page }) => {
  await page.goto(routes.home.de);
  const { wanted, loaded } = await page.evaluate(async () => {
    await document.fonts.ready;
    const style = getComputedStyle(document.documentElement);
    const name = (family: string) => family.split(',')[0]!.replaceAll('"', '').trim();
    return {
      wanted: ['--font-display', '--font-body', '--font-subline'].map((token) =>
        name(style.getPropertyValue(token)),
      ),
      loaded: [...document.fonts]
        .filter((font) => font.status === 'loaded')
        .map((font) => name(font.family)),
    };
  });
  for (const family of wanted) expect(loaded).toContain(family);
});
