import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { copy } from '../src/copy';
import { langs, routes, type RouteId } from '../src/routes';
import { expectOnGrid } from './grid';

const pages = (Object.keys(routes) as RouteId[]).flatMap((route) =>
  langs.map((lang) => {
    const otherLang = lang === 'de' ? 'en' : 'de';
    return {
      route,
      lang,
      path: routes[route][lang],
      other: { lang: otherLang, path: routes[route][otherLang] },
    };
  }),
);

for (const { route, path, lang, other } of pages) {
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

    test('is indexable only if it is not a legal page', async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('meta[name="robots"][content="noindex"]')).toHaveCount(
        route === 'home' ? 0 : 1,
      );
    });

    test('has no axe violations', async ({ page }) => {
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations).toEqual([]);
    });

    test('makes no request outside the local origin and runs only the theme script', async ({
      page,
      baseURL,
    }) => {
      const requests: { url: string; type: string }[] = [];
      page.on('request', (r) => requests.push({ url: r.url(), type: r.resourceType() }));

      await page.goto(path);
      await page.waitForLoadState('networkidle');

      expect(requests.filter((r) => !r.url.startsWith(`${baseURL}/`))).toEqual([]);
      expect(requests.filter((r) => r.type === 'script')).toEqual([]);
      await expect(page.locator('script')).toHaveCount(1);
      await expect(page.locator('script[data-theme-script]:not([src])')).toHaveCount(1);
    });

    test('has no horizontal scrolling at 320 px', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
    });

    // All pages share one frame, so two of them cover the grid.
    if (path === routes.home.de || path === routes.legalNotice.de) {
      for (const width of [320, 375, 768, 1023, 1280, 1440]) {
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
      // WebKit on macOS only tabs to links with Alt.
      const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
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

test('all three font families load from the local origin', async ({ page }) => {
  await page.goto(routes.home.de);
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family);
  });
  for (const family of ['Space Grotesk', 'Karma', 'Roboto']) {
    expect(loaded.some((name) => name.includes(family))).toBe(true);
  }
});
