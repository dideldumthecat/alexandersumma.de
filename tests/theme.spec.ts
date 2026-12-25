import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { themeColors } from '../src/config';
import { copy } from '../src/copy';
import { langs, routes } from '../src/routes';
import { allPages } from './helpers';

/** The theme as painted, plus the matching browser UI color. */
async function expectTheme(page: Page, theme: 'light' | 'dark') {
  const hex = themeColors[theme];
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');
  await expect(page.locator('html')).toHaveCSS('background-color', `rgb(${rgb})`);
  const used = await page.evaluate(
    () =>
      [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].find(
        (meta) => matchMedia(meta.media).matches,
      )!.content,
  );
  expect(used).toBe(hex);
}

for (const { path } of allPages) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test.describe(`${path} in the ${colorScheme} theme`, () => {
      test.use({ colorScheme, reducedMotion: 'reduce' });

      test('has no axe violations', async ({ page }) => {
        await page.goto(path);
        await expectTheme(page, colorScheme);
        // Below 40rem other controls are shown.
        for (const width of [1280, 375]) {
          await page.setViewportSize({ width, height: 800 });
          expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        }
      });
    });
  }
}

for (const lang of langs) {
  const path = routes.home[lang];
  const other = lang === 'de' ? 'en' : 'de';

  test.describe(`theme (${lang})`, () => {
    test('toggle works by keyboard and survives reload and language switch', async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'light' });
      await page.goto(path);
      await expectTheme(page, 'light');

      const toggle = page.getByRole('button', { name: copy[lang].toggleTheme });
      await toggle.focus();
      await expect(toggle).not.toHaveCSS('outline-style', 'none');
      await page.keyboard.press('Enter');
      await expectTheme(page, 'dark');
      await expect(page.locator('html')).not.toHaveAttribute('data-theme-switching');

      await page.reload();
      await expectTheme(page, 'dark');
      await page.locator(`header a[hreflang="${other}"]`).click();
      await expectTheme(page, 'dark');

      await page.getByRole('button', { name: copy[other].toggleTheme }).press('Space');
      await expectTheme(page, 'light');

      await page.locator(`a[href="${routes.privacy[other]}"]`).click();
      await expect(page).toHaveURL(routes.privacy[other]);
      await expectTheme(page, 'light');

      expect(await page.evaluate(() => localStorage.length)).toBe(0);
      expect(await page.context().cookies()).toEqual([]);
    });

    for (const colorScheme of ['light', 'dark'] as const) {
      test(`new pages follow the ${colorScheme} system theme`, async ({ browser, page }) => {
        const chosen = colorScheme === 'light' ? 'dark' : 'light';
        await page.emulateMedia({ colorScheme });
        await page.goto(path);
        await page.getByRole('button', { name: copy[lang].toggleTheme }).click();
        await expectTheme(page, chosen);

        const context = await browser.newContext({ colorScheme });
        for (const fresh of [await page.context().newPage(), await context.newPage()]) {
          await fresh.emulateMedia({ colorScheme });
          await fresh.goto(path);
          await expectTheme(fresh, colorScheme);
        }
        await context.close();
      });
    }

    test('takes over the stored theme when a page is shown again', async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'light' });
      await page.goto(path);
      // As if the theme was changed on another page while this one sat in the back cache.
      await page.evaluate(() => {
        sessionStorage.setItem('theme', 'dark');
        dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
      });
      await expectTheme(page, 'dark');

      await page.evaluate(() => {
        sessionStorage.setItem('theme', 'toString');
        dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
      });
      await expect(page.locator('html')).not.toHaveAttribute('data-theme');
      await expectTheme(page, 'light');
    });

    test('toggle reports whether dark mode is on', async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.goto(path);
      const toggle = page.getByRole('button', { name: copy[lang].toggleTheme });
      await expect(toggle).toHaveAttribute('aria-pressed', 'true');

      // Without a stored choice it follows the system.
      await page.emulateMedia({ colorScheme: 'light' });
      await expect(toggle).toHaveAttribute('aria-pressed', 'false');

      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-pressed', 'true');
      await page.reload();
      await expect(toggle).toHaveAttribute('aria-pressed', 'true');

      // As if the theme was changed back on another page.
      await page.evaluate(() => {
        sessionStorage.removeItem('theme');
        dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
      });
      await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    });

    test('choosing the system theme follows the system again', async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'light' });
      await page.goto(path);
      const toggle = page.getByRole('button', { name: copy[lang].toggleTheme });
      await toggle.click();
      await toggle.click();
      expect(await page.evaluate(() => sessionStorage.getItem('theme'))).toBeNull();
      await expectTheme(page, 'light');

      await page.emulateMedia({ colorScheme: 'dark' });
      await expectTheme(page, 'dark');
      await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    });

    test('toggle works with blocked storage', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.addInitScript(() => {
        Object.defineProperty(window, 'sessionStorage', {
          get: () => {
            throw new DOMException('blocked', 'SecurityError');
          },
        });
      });
      await page.emulateMedia({ colorScheme: 'light' });
      await page.goto(path);
      await page.getByRole('button', { name: copy[lang].toggleTheme }).click();
      await expectTheme(page, 'dark');
      expect(errors).toEqual([]);
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });

      for (const colorScheme of ['light', 'dark'] as const) {
        test(`follows the ${colorScheme} system theme`, async ({ page }) => {
          await page.emulateMedia({ colorScheme });
          await page.goto(path);
          await expectTheme(page, colorScheme);
          await expect(page.getByRole('button', { name: copy[lang].toggleTheme })).toHaveCount(0);
        });
      }
    });
  });
}

/** Fails unless hiding the element changes what is painted in and around its box. */
async function expectPainted(page: Page, element: Locator) {
  const { x, y, width, height } = (await element.boundingBox())!;
  const clip = { x, y, width, height };
  const shown = await page.screenshot({ clip, fullPage: true });
  await element.evaluate((node: HTMLElement) => (node.style.visibility = 'hidden'));
  const hidden = await page.screenshot({ clip, fullPage: true });
  await element.evaluate((node: HTMLElement) => (node.style.visibility = ''));
  expect(shown.equals(hidden), await element.evaluate((node) => node.outerHTML)).toBe(false);
}

test.describe('forced colors', () => {
  test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no forced colors mode');

  for (const colorScheme of ['light', 'dark'] as const) {
    for (const route of ['home', 'privacy'] as const) {
      test(`${route} keeps content, controls and focus visible, ${colorScheme}`, async ({
        page,
      }) => {
        // Tall enough for the whole page, so that nothing scrolls under the header.
        await page.setViewportSize({ width: 1280, height: 3000 });
        await page.emulateMedia({ colorScheme, forcedColors: 'active', reducedMotion: 'reduce' });
        await page.goto(routes[route].de);
        await page.evaluate(() => document.fonts.ready);
        expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);

        const content = 'header img, header .name, main :is(h1, h2, h3, p, address), footer span';
        for (const element of await page.locator(content).all()) {
          await expectPainted(page, element);
        }

        const toggle = page.locator('header .theme-toggle');
        const icons = await toggle
          .locator('svg')
          .evaluateAll((svgs) =>
            svgs.map((svg) => getComputedStyle(svg.querySelector('path')!).fill),
          );
        // Exactly one of the two icons is transparent.
        expect(icons.filter((fill) => /^rgba.*, 0\)$/.test(fill))).toHaveLength(1);

        await page.keyboard.press('Shift');
        // Not filtered by visibility: hiding a control must not change what the locator means.
        for (const control of await page.locator('a, button').all()) {
          if (!(await control.isVisible())) continue;
          await expectPainted(page, control);
          const { x, y, width, height } = (await control.boundingBox())!;
          const around = { x: x - 6, y: y - 6, width: width + 12, height: height + 12 };
          const clip = { ...around, x: Math.max(around.x, 0) };
          const blurred = await page.screenshot({ clip, fullPage: true });
          await control.focus();
          const focused = await page.screenshot({ clip, fullPage: true });
          await control.blur();
          expect(focused.equals(blurred), await control.evaluate((n) => n.outerHTML)).toBe(false);
        }
      });
    }
  }
});
