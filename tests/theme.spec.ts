import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { themeColors } from '../src/config';
import { copy } from '../src/copy';
import { langs, routes, type RouteId } from '../src/routes';

const allPages = (Object.keys(routes) as RouteId[]).flatMap((route) =>
  langs.map((lang) => ({ lang, path: routes[route][lang] })),
);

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

for (const { lang, path } of allPages) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test.describe(`${path} in the ${colorScheme} theme`, () => {
      test.use({ colorScheme, reducedMotion: 'reduce' });

      test('has no axe violations, closed and with the lightbox open', async ({ page }) => {
        await page.goto(path);
        await expectTheme(page, colorScheme);
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

        await page.getByRole('button', { name: copy[lang].enlargePhoto }).click();
        await expect(page.getByRole('dialog')).toBeVisible();
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      });
    });
  }
}

for (const lang of langs) {
  const path = routes.home[lang];
  const other = lang === 'de' ? 'en' : 'de';

  test.describe(`theme and lightbox (${lang})`, () => {
    test('toggle works by keyboard and survives reload and language switch', async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'light' });
      await page.goto(path);
      await expectTheme(page, 'light');

      const toggle = page.getByRole('button', { name: copy[lang].toggleTheme });
      await toggle.focus();
      await expect(toggle).not.toHaveCSS('outline-style', 'none');
      await page.keyboard.press('Enter');
      await expectTheme(page, 'dark');

      await page.reload();
      await expectTheme(page, 'dark');
      await page.locator(`header a[hreflang="${other}"]`).click();
      await expectTheme(page, 'dark');

      await page.getByRole('button', { name: copy[other].toggleTheme }).press('Space');
      await expectTheme(page, 'light');
    });

    test('toggle works with blocked storage', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', {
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

    test('lightbox opens and closes, and focus returns to the photo', async ({ page }) => {
      await page.goto(path);
      const photo = page.getByRole('button', { name: copy[lang].enlargePhoto });
      const dialog = page.getByRole('dialog');
      const close = page.getByRole('button', { name: copy[lang].close });

      await photo.click();
      await expect(dialog).toBeVisible();
      await close.click();
      await expect(dialog).toBeHidden();

      await photo.click();
      await page.mouse.click(2, 2);
      await expect(dialog).toBeHidden();

      for (const key of ['Escape', 'Enter']) {
        await photo.focus();
        await page.keyboard.press('Enter');
        await expect(dialog).toBeVisible();
        await expect(close).toBeFocused();
        await page.keyboard.press(key);
        await expect(dialog).toBeHidden();
        await expect(photo).toBeFocused();
      }
    });

    test('requests the portrait only when the lightbox opens', async ({ page }) => {
      const requested: string[] = [];
      page.on('request', (r) => /\/portrait\./.test(r.url()) && requested.push(r.url()));
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      expect(requested).toEqual([]);

      await page.getByRole('button', { name: copy[lang].enlargePhoto }).click();
      await expect.poll(() => requested.length).toBe(1);
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });

      for (const colorScheme of ['light', 'dark'] as const) {
        test(`follows the ${colorScheme} system theme and opens the lightbox`, async ({ page }) => {
          await page.emulateMedia({ colorScheme });
          await page.goto(path);
          const rgb = colorScheme === 'light' ? 'rgb(244, 244, 244)' : 'rgb(24, 25, 28)';
          await expect(page.locator('html')).toHaveCSS('background-color', rgb);
          await expect(page.getByRole('button', { name: copy[lang].toggleTheme })).toHaveCount(0);

          await page.getByRole('button', { name: copy[lang].enlargePhoto }).click();
          await expect(page.getByRole('dialog')).toBeVisible();
        });
      }
    });
  });
}
