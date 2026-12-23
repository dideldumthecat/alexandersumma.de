import { expect, test } from '@playwright/test';
import { contact, site } from '../src/config';
import { copy } from '../src/copy';
import { langs, routes } from '../src/routes';
import { expectOnGrid } from './grid';

const legal = ['legalNotice', 'privacy'] as const;

for (const route of legal) {
  test(`${route} has the same headings in both languages`, async ({ page }) => {
    const counts: number[][] = [];
    for (const lang of langs) {
      await page.goto(routes[route][lang]);
      counts.push([
        await page.getByRole('heading', { level: 2 }).count(),
        await page.getByRole('heading', { level: 3 }).count(),
      ]);
    }
    expect(counts[0]![0]).toBe(copy.de.legal[route].length);
    expect(counts[1]).toEqual(counts[0]);
  });

  for (const lang of langs) {
    test.describe(`${routes[route][lang]}`, () => {
      test.describe('without JavaScript', () => {
        test.use({ javaScriptEnabled: false });

        test('shows the contact data with working links', async ({ page }) => {
          await page.goto(routes[route][lang]);
          const main = page.getByRole('main');
          for (const text of [site.name, ...contact.address]) {
            await expect(main.locator('address').first()).toContainText(text);
          }
          const email = main.getByRole('link', { name: contact.email, exact: true });
          await expect(email).toHaveAttribute('href', `mailto:${contact.email}`);
          const number = lang === 'de' ? '06109 9667904' : '+49 6109 9667904';
          const phone = main.getByRole('link', { name: number, exact: true });
          await expect(phone).toHaveAttribute('href', `tel:${contact.phone.replace(/\s/g, '')}`);
          await expect(main).not.toContainText(/[{}]|\*\*/);
        });
      });

      for (const width of [320, 375, 768, 1023, 1280, 1440]) {
        test(`keeps all text on the dot grid at ${width} px`, async ({ page }) => {
          await page.setViewportSize({ width, height: 800 });
          await page.goto(routes[route][lang]);
          await page.evaluate(() => document.fonts.ready);
          const sizes = await page
            .locator('.legal section')
            .evaluateAll((sections) => sections.map((section) => section.childElementCount));
          await expectOnGrid(
            page,
            sizes.flatMap((size, i) =>
              Array.from(
                { length: size },
                (_, j) => `.legal section:nth-of-type(${i + 1}) > :nth-child(${j + 1})`,
              ),
            ),
          );
        });
      }
    });
  }
}
