import { expect, test, type Locator } from '@playwright/test';
import { site } from '../src/config';
import { copy } from '../src/copy';
import { langs, routes } from '../src/routes';

for (const lang of langs) {
  test.describe(`header (${lang})`, () => {
    for (const width of [320, 375, 390, 639, 640, 1023, 1024, 1440]) {
      test(`keeps everything on one row, photo at the right edge, at ${width} px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(routes.home[lang]);
        await page.evaluate(() => document.fonts.ready);
        const header = page.locator('header');
        const items = [
          header.getByRole('link', { name: copy[lang].otherLanguage }),
          header.getByRole('button', { name: copy[lang].toggleTheme }),
          header.getByText(site.name, { exact: true }),
          header.getByRole('button', { name: copy[lang].enlargePhoto }),
        ];
        const boxes: { x: number; y: number; width: number; height: number }[] = [];
        for (const item of items) {
          await expect(item).toBeVisible();
          boxes.push((await item.boundingBox())!);
        }

        const centers = boxes.map((box) => box.y + box.height / 2);
        expect(Math.max(...centers) - Math.min(...centers)).toBeLessThan(2);
        const gaps = boxes.slice(1).map((box, i) => box.x - (boxes[i]!.x + boxes[i]!.width));
        const nameToPhoto = gaps.pop()!;
        expect(nameToPhoto).toBeGreaterThanOrEqual(0);
        for (const gap of gaps) expect(gap).toBeGreaterThan(nameToPhoto);

        // Three grid units below 40rem, four above.
        expect((await header.boundingBox())!.height).toBe(width < 640 ? 72 : 96);
        for (const target of items.slice(0, 2)) {
          const box = (await target.boundingBox())!;
          expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
        }
        const content = (await header.locator('.content').boundingBox())!;
        const photo = boxes.at(-1)!;
        expect(Math.abs(photo.x + photo.width - (content.x + content.width))).toBeLessThan(1);

        const lines = await items[2]!.evaluate((name) => {
          const range = document.createRange();
          range.selectNodeContents(name);
          return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
        });
        expect(lines).toBe(1);
      });
    }

    test('keeps the name on one line at 360 px', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto(routes.home[lang]);
      await page.evaluate(() => document.fonts.ready);
      const lines = await page.locator('header .name').evaluate((name) => {
        const range = document.createRange();
        range.selectNodeContents(name);
        return range.getClientRects().length;
      });
      expect(lines).toBe(1);
    });

    for (const width of [375, 1440]) {
      test(`names the language link in full at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(routes.home[lang]);
        const { otherLanguage, otherLanguageShort } = copy[lang];
        const link = page.getByRole('link', { name: otherLanguage, exact: true });
        const short = link.getByText(otherLanguageShort, { exact: true });
        const full = (await link.getByText(otherLanguage, { exact: true }).boundingBox())!;
        await expect(short).toBeVisible({ visible: width < 640 });
        // Visually hidden text is clipped to a single pixel.
        expect(full.width > 1).toBe(width >= 640);
      });
    }

    for (const width of [320, 375, 768, 1023, 1024, 1440]) {
      const grouped = width >= 1024;
      const placement = grouped ? 'next to the name' : 'at the left edge';
      test(`puts the tools ${placement} at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(routes.home[lang]);
        await page.evaluate(() => document.fonts.ready);
        const header = page.locator('header');
        const box = async (target: Locator) => (await target.boundingBox())!;
        const content = await box(page.locator('main'));
        const link = await box(header.getByRole('link', { name: copy[lang].otherLanguage }));
        const toggle = await box(header.getByRole('button', { name: copy[lang].toggleTheme }));
        const name = await box(header.getByText(site.name, { exact: true }));
        const photo = await box(header.getByRole('button', { name: copy[lang].enlargePhoto }));
        expect(Math.abs(photo.x + photo.width - (content.x + content.width))).toBeLessThan(1);
        if (grouped) {
          const toName = name.x - (toggle.x + toggle.width);
          expect(toName).toBeGreaterThan(3 * (photo.x - (name.x + name.width)));
          expect(toggle.x - (link.x + link.width)).toBeLessThan(toName);
        } else {
          expect(Math.abs(link.x - content.x)).toBeLessThan(1);
        }
      });
    }

    for (const width of [375, 768, 1024, 1280, 1440]) {
      test(`spaces the content from header and line at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        const units = width < 640 ? 1 : width < 1024 ? 2 : 3;
        for (const route of ['home', 'legalNotice', 'privacy'] as const) {
          await page.goto(routes[route][lang]);
          const first = page.locator(route === 'home' ? '.bars' : 'main h1');
          const header = (await page.locator('header').boundingBox())!;
          const top = (await first.boundingBox())!.y - (header.y + header.height);
          expect(Math.abs(top - units * 24)).toBeLessThan(1);
          if (width < 1024) continue;
          const line = await page.evaluate(() =>
            parseFloat(getComputedStyle(document.body, '::after').left),
          );
          const left = (await page.locator('main').boundingBox())!.x;
          expect(line).toBeGreaterThanOrEqual(0);
          expect(Math.abs(left - line - 3 * 24)).toBeLessThan(1);
        }
      });
    }

    for (const width of [320, 375, 639]) {
      test(`spreads the bars over the content width at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(routes.home[lang]);
        const content = (await page.locator('main').boundingBox())!;
        const bars = await page
          .locator('.bars span')
          .evaluateAll((spans) => spans.map((span) => span.getBoundingClientRect().toJSON()));
        expect(Math.abs(bars[0].left - content.x)).toBeLessThan(1);
        expect(Math.abs(bars[3].right - (content.x + content.width))).toBeLessThan(1);
        const widths = bars.map((bar) => bar.width);
        expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(0.1);
      });
    }

    for (const [width, height] of [
      [393, 500],
      [1440, 500],
    ] as const) {
      test(`stays on top and never hides focus at ${width} x ${height}`, async ({
        page,
        browserName,
      }) => {
        // WebKit on macOS only tabs to links with Alt.
        const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
        await page.setViewportSize({ width, height });
        await page.goto(routes.home[lang]);
        await page.evaluate(() => document.fonts.ready);
        const targets = page.locator('main a, footer a');
        const count = await targets.count();
        const expectBelowHeader = async () => {
          const hidden = await page.evaluate(() => {
            const header = document.querySelector('header')!.getBoundingClientRect();
            const focused = document.activeElement!;
            return !focused.closest('header') && focused.getBoundingClientRect().top < header.bottom
              ? focused.outerHTML
              : null;
          });
          expect(hidden).toBeNull();
        };

        await targets.first().focus();
        for (let i = 1; i < count; i++) {
          await page.keyboard.press(tab);
          await expectBelowHeader();
        }
        for (let i = 1; i < count; i++) {
          await page.keyboard.press(`Shift+${tab}`);
          await expectBelowHeader();
        }

        await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
        const header = page.locator('header');
        expect((await header.boundingBox())!.y).toBe(0);
        await expect(header).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        const onTop = await header.evaluate((element) => {
          const { width, height } = element.getBoundingClientRect();
          return [0.1, 0.5, 0.9].every((share) =>
            element.contains(document.elementFromPoint(width * share, height / 2)),
          );
        });
        expect(onTop).toBe(true);
      });
    }

    test('scrolls away in a low viewport', async ({ page }) => {
      await page.setViewportSize({ width: 844, height: 390 });
      await page.goto(routes.home[lang]);
      await page.evaluate(() => scrollTo(0, 200));
      expect((await page.locator('header').boundingBox())!.y).toBe(-200);
    });

    test('lets the vertical line show through', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(routes.home[lang]);
      const x = await page.evaluate(() =>
        parseFloat(getComputedStyle(document.body, '::after').left),
      );
      const pixel = (left: number) =>
        page.screenshot({ clip: { x: left, y: 40, width: 1, height: 1 } });
      expect(await pixel(x)).not.toEqual(await pixel(x + 4));
    });

    for (const route of ['home', 'legalNotice', 'privacy'] as const) {
      test(`${route} has no horizontal scrolling at 320 px and 200 % text`, async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 800 });
        await page.goto(routes[route][lang]);
        await page.addStyleTag({ content: 'html { font-size: 200% }' });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBe(0);
      });
    }
  });
}
