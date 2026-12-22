import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const pages = [
  { path: '/', lang: 'de', other: { path: '/en/', lang: 'en' } },
  { path: '/en/', lang: 'en', other: { path: '/', lang: 'de' } },
] as const;

for (const { path, lang, other } of pages) {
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

    test('has no axe violations', async ({ page }) => {
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations).toEqual([]);
    });

    test('makes no request outside the local origin and runs no scripts', async ({
      page,
      baseURL,
    }) => {
      const requests: { url: string; type: string }[] = [];
      page.on('request', (r) => requests.push({ url: r.url(), type: r.resourceType() }));

      await page.goto(path);
      await page.waitForLoadState('networkidle');

      expect(requests.filter((r) => !r.url.startsWith(`${baseURL}/`))).toEqual([]);
      expect(requests.filter((r) => r.type === 'script')).toEqual([]);
      await expect(page.locator('script')).toHaveCount(0);
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });

      test('language link leads to the other language', async ({ page }) => {
        await page.goto(path);
        await page.locator(`a[hreflang="${other.lang}"]`).click();
        await expect(page).toHaveURL(other.path);
        await expect(page.locator('html')).toHaveAttribute('lang', other.lang);
      });
    });
  });
}
