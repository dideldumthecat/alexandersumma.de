import { expect, test } from '@playwright/test';
import { langs, routes } from '../src/routes';
import { geometryWidths } from './grid';
import { enlargeText } from './helpers';

for (const lang of langs) {
  test.describe(`contact cards (${lang})`, () => {
    for (const width of geometryWidths(lang, [320, 1023, 1440])) {
      test(`pads the title like the sides and the bottom at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(routes.home[lang]);
        await page.evaluate(() => document.fonts.ready);
        const cards = await page.locator('.card').evaluateAll((elements) =>
          elements.map((card) => {
            const title = card.querySelector('h2')!;
            // An empty inline block sits on the baseline.
            const probe = document.createElement('span');
            probe.style.display = 'inline-block';
            title.prepend(probe);
            const baseline = probe.getBoundingClientRect().bottom;
            probe.remove();
            const { fontWeight, fontSize, fontFamily } = getComputedStyle(title);
            const context = document.createElement('canvas').getContext('2d')!;
            context.font = `${fontWeight} ${fontSize} ${fontFamily}`;
            const capHeight = context.measureText('H').actualBoundingBoxAscent;
            const { paddingLeft, paddingBottom } = getComputedStyle(card);
            return {
              top: baseline - capHeight - card.getBoundingClientRect().top,
              side: parseFloat(paddingLeft),
              bottom: parseFloat(paddingBottom),
            };
          }),
        );
        expect(cards).toHaveLength(2);
        for (const { top, side, bottom } of cards) {
          expect(Math.abs(top - side)).toBeLessThan(4);
          expect(Math.abs(top - bottom)).toBeLessThan(4);
        }
      });
    }

    test('keeps the side spacing at 320 px when the text is enlarged', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto(routes.home[lang]);
      const spacing = () =>
        page
          .locator('.card')
          .first()
          .evaluate((card) => ({
            margin: card.getBoundingClientRect().left,
            padding: parseFloat(getComputedStyle(card).paddingLeft),
          }));
      const before = await spacing();
      expect(before.padding).toBe(24);
      await enlargeText(page);
      expect(await spacing()).toEqual(before);
    });

    test('keeps title and buttons apart at 320 px and 200 % text', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto(routes.home[lang]);
      await enlargeText(page);
      await page.evaluate(() => document.fonts.ready);
      for (const card of await page.locator('.card').all()) {
        const box = (await card.boundingBox())!;
        const title = (await card.locator('h2').boundingBox())!;
        const button = (await card.locator('a').first().boundingBox())!;
        expect(title.y).toBeGreaterThanOrEqual(box.y);
        expect(title.y + title.height).toBeLessThanOrEqual(button.y);
      }
    });
  });
}
