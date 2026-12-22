import { expect, test } from '@playwright/test';
import { copy } from '../src/copy';
import { langs, routes } from '../src/routes';

// One grid unit.
const unit = 24;
const sizes = [
  [320, 568],
  [390, 844],
  [768, 1024],
  [844, 390],
  [900, 900],
  [1000, 900],
  [1440, 900],
] as const;

for (const lang of langs) {
  test.describe(`lightbox layout (${lang})`, () => {
    for (const [width, height] of sizes) {
      test(`keeps the close button off the photo at ${width} x ${height}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await page.goto(routes.home[lang]);
        const dialog = page.locator('#portrait');
        const open = () => page.getByRole('button', { name: copy[lang].enlargePhoto }).click();
        await open();

        const button = (await dialog.getByRole('button').boundingBox())!;
        const photo = (await dialog.locator('img').boundingBox())!;
        expect(Math.abs(button.y - unit)).toBeLessThan(1);
        expect(Math.abs(width - button.x - button.width - unit)).toBeLessThan(1);

        expect(Math.abs(photo.width - photo.height)).toBeLessThan(1);
        expect(Math.abs(photo.x + photo.width / 2 - width / 2)).toBeLessThan(1);
        expect(Math.abs(photo.y + photo.height / 2 - height / 2)).toBeLessThan(1);
        expect(Math.min(photo.x, photo.y)).toBeGreaterThanOrEqual(unit - 1);
        // At least one unit between them, horizontally or vertically.
        const gap = Math.max(
          button.x - (photo.x + photo.width),
          photo.y - (button.y + button.height),
        );
        expect(gap).toBeGreaterThanOrEqual(unit - 1);

        await page.mouse.click(photo.x + photo.width / 2, photo.y + photo.height / 2);
        await expect(dialog).toBeVisible();

        const beside = [
          [button.x - unit / 2, button.y + button.height / 2],
          [photo.x - unit / 2, photo.y + photo.height / 2],
        ] as const;
        for (const [x, y] of beside) {
          await page.mouse.click(x, y);
          await expect(dialog).toBeHidden();
          await open();
        }
      });
    }
  });
}
