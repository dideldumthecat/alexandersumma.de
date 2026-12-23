import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator } from '@playwright/test';
import { site } from '../src/config';
import { copy } from '../src/copy';
import { langs, routes } from '../src/routes';
import { geometryWidths, germanTest } from './grid';

for (const lang of langs) {
  test.describe(`header (${lang})`, () => {
    for (const width of geometryWidths(lang, [320, 639, 640, 1023, 1024, 1440])) {
      test(`keeps everything on one row, photo at the right edge, at ${width} px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(routes.home[lang]);
        await page.evaluate(() => document.fonts.ready);
        const header = page.locator('header');
        // Below 40rem the tools are not in the header.
        const tools =
          width < 640
            ? []
            : [
                header.getByRole('link', { name: copy[lang].otherLanguage }),
                header.getByRole('button', { name: copy[lang].toggleTheme }),
              ];
        const items = [
          ...tools,
          header.getByText(site.name, { exact: true }),
          header.getByRole('img', { name: site.name }),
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
        for (const target of tools) {
          const box = (await target.boundingBox())!;
          expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
        }
        const content = (await header.locator('.content').boundingBox())!;
        const photo = boxes.at(-1)!;
        expect(Math.abs(photo.x + photo.width - (content.x + content.width))).toBeLessThan(1);

        const lines = await items.at(-2)!.evaluate((name) => {
          const range = document.createRange();
          range.selectNodeContents(name);
          return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
        });
        expect(lines).toBe(1);
      });
    }

    germanTest(lang)('keeps the name on one line at 360 px', async ({ page }) => {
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

    for (const width of [320, 1440]) {
      test(`names the language link in full at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(routes.home[lang]);
        const { otherLanguage } = copy[lang];
        const link = page.getByRole('link', { name: otherLanguage, exact: true });
        await expect(link).toHaveText(otherLanguage);
        // Visually hidden text would be clipped to a single pixel.
        expect((await link.boundingBox())!.width).toBeGreaterThan(24);
      });
    }

    for (const width of geometryWidths(lang, [640, 1023, 1024, 1440])) {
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
        const photo = await box(header.getByRole('img', { name: site.name }));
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

    for (const width of geometryWidths(lang, [320, 640, 1024, 1440])) {
      test(`spaces the content from header and line at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        const units = width < 640 ? 1 : width < 1024 ? 2 : 3;
        for (const route of ['home', 'legalNotice', 'privacy'] as const) {
          await page.goto(routes[route][lang]);
          const first = page.locator(route === 'home' ? '.bars' : 'main h1');
          const header = (await page.locator('header').boundingBox())!;
          // The visible edge of a title is the top of its capitals, not its line box.
          const inset =
            route === 'home'
              ? 0
              : await first.evaluate((title) => {
                  const { lineHeight, fontSize } = getComputedStyle(title);
                  return parseFloat(lineHeight) / 2 - 0.354 * parseFloat(fontSize);
                });
          const top = (await first.boundingBox())!.y + inset - (header.y + header.height);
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

    for (const width of geometryWidths(lang, [320, 639])) {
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
      [320, 500],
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
        const targets = page.locator(
          'main a, .page-tools a:visible, .page-tools button:visible, footer a',
        );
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

    germanTest(lang)('scrolls away in a low viewport', async ({ page }) => {
      await page.setViewportSize({ width: 844, height: 390 });
      await page.goto(routes.home[lang]);
      await page.evaluate(() => scrollTo(0, 200));
      expect((await page.locator('header').boundingBox())!.y).toBe(-200);
    });

    germanTest(lang)('lets the vertical line show through', async ({ page }) => {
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

    for (const width of geometryWidths(lang, [320, 639])) {
      for (const route of ['home', 'legalNotice', 'privacy'] as const) {
        test(`${route} has the tools above the footer at ${width} px`, async ({ page }) => {
          await page.setViewportSize({ width, height: 800 });
          await page.goto(routes[route][lang]);
          await page.evaluate(() => document.fonts.ready);
          const box = async (target: Locator) => (await target.boundingBox())!;
          const header = page.locator('header');
          const items = [
            header.getByText(site.name, { exact: true }),
            header.getByRole('img', { name: site.name }),
            ...(route === 'home'
              ? []
              : [header.getByRole('link', { name: copy[lang].homeLink, exact: true })]),
          ];
          const centers: number[] = [];
          for (const item of items) {
            const { y, height } = await box(item);
            centers.push(y + height / 2);
          }
          expect(Math.max(...centers) - Math.min(...centers)).toBeLessThan(2);
          expect((await box(header)).height).toBe(72);
          const lines = await items[0]!.evaluate((name) => {
            const range = document.createRange();
            range.selectNodeContents(name);
            return range.getClientRects().length;
          });
          expect(lines).toBe(1);

          // Role queries skip hidden elements, so each matches exactly one.
          const link = page.getByRole('link', { name: copy[lang].otherLanguage, exact: true });
          const toggle = page.getByRole('button', { name: copy[lang].toggleTheme });
          await expect(link).toHaveCount(1);
          await expect(toggle).toHaveCount(1);
          const main = await box(page.locator('main'));
          const footer = await box(page.locator('footer'));
          const first = await box(link);
          const second = await box(toggle);
          expect(first.y).toBeGreaterThanOrEqual(main.y + main.height - 1);
          expect(second.y).toBeGreaterThanOrEqual(first.y + first.height);
          expect(Math.abs(footer.y - (second.y + second.height) - 24)).toBeLessThan(1);
          for (const target of [first, second]) {
            expect(target.height).toBe(48);
            expect(Math.abs(target.x + target.width - (main.x + main.width))).toBeLessThan(1);
          }

          const card = page.locator('.page-tools');
          const edges = () =>
            card.evaluate((element) => {
              const { left, right } = element.getBoundingClientRect();
              const { clientWidth, scrollWidth } = document.documentElement;
              return { left, gap: clientWidth - right, overflow: scrollWidth - clientWidth };
            });
          const { left, gap, overflow } = await edges();
          expect(Math.abs(gap)).toBeLessThan(1);
          expect(overflow).toBe(0);
          expect(Math.abs(main.x + main.width - left - 4 * 24)).toBeLessThan(1);
          const { y, height } = await box(card);
          expect(height).toBe(4 * 24);
          expect(Math.abs(y - (main.y + main.height) - 2 * 24)).toBeLessThan(1);
          expect(Math.abs(footer.y - (y + height) - 24)).toBeLessThan(1);

          for (const target of [link, toggle]) {
            await target.focus();
            // Room between the outline, including its offset, and the screen edge.
            const room = await target.evaluate((element) => {
              const style = getComputedStyle(element);
              const outline = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
              const { right } = element.getBoundingClientRect();
              return style.outlineStyle === 'none'
                ? -1
                : document.documentElement.clientWidth - right - outline;
            });
            expect(room).toBeGreaterThanOrEqual(0);
          }

          await page.addStyleTag({ content: 'html { font-size: 200% }' });
          const large = await edges();
          expect(Math.abs(large.gap)).toBeLessThan(1);
          expect(large.overflow).toBe(0);
          // Nothing sticks out of the card.
          const outer = await box(card);
          for (const target of [link, toggle]) {
            const inner = await box(target);
            expect(inner.x).toBeGreaterThanOrEqual(outer.x);
            expect(inner.y).toBeGreaterThanOrEqual(outer.y);
            expect(inner.y + inner.height).toBeLessThanOrEqual(outer.y + outer.height + 1);
          }
        });
      }
    }

    for (const width of [640, 1023, 1024, 1440]) {
      test(`has the tools only in the header at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(routes.privacy[lang]);
        await expect(page.locator('.page-tools')).toBeHidden();
        const header = page.locator('header');
        await expect(
          header.getByRole('link', { name: copy[lang].otherLanguage, exact: true }),
        ).toBeVisible();
        await expect(header.getByRole('button', { name: copy[lang].toggleTheme })).toBeVisible();
      });
    }

    test('has no back link on the start page', async ({ page }) => {
      await page.goto(routes.home[lang]);
      await expect(page.getByRole('link', { name: copy[lang].homeLink })).toHaveCount(0);
    });

    for (const route of ['legalNotice', 'privacy'] as const) {
      for (const width of geometryWidths(lang, [320, 639, 640, 1023, 1024, 1440])) {
        test(`${route} places the back link at ${width} px`, async ({ page }) => {
          await page.setViewportSize({ width, height: 800 });
          await page.goto(routes[route][lang]);
          const back = page.getByRole('link', { name: copy[lang].homeLink, exact: true });
          const icon = (await back.locator('svg').boundingBox())!;
          const content = (await page.locator('main').boundingBox())!;
          expect(icon.height).toBe(24);
          // The drawn chevron spans 68 to 172 of the 256 icon units of its box.
          const at = (units: number) => icon.x + (icon.width * units) / 256;
          if (width < 64 * 16) {
            expect(Math.abs(at(68) - content.x)).toBeLessThan(1);
          } else {
            const line = await page.evaluate(() =>
              parseFloat(getComputedStyle(document.body, '::after').left),
            );
            const title = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
            expect(Math.abs(at(120) - line - 72)).toBeLessThan(1);
            expect(Math.abs(title.x - at(120) - 72)).toBeLessThan(1);
          }
          // The tap area reaches 24 px from the center in every direction.
          const hit = await back.evaluate((link) => {
            const { x, y, width, height } = link.getBoundingClientRect();
            return [-23, 23].every((dx) =>
              [-23, 23].every(
                (dy) => document.elementFromPoint(x + width / 2 + dx, y + height / 2 + dy) === link,
              ),
            );
          });
          expect(hit).toBe(true);
        });
      }

      test(`${route} back link leads home by keyboard`, async ({ page, browserName }) => {
        // WebKit on macOS only tabs to links with Alt.
        const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
        await page.goto(routes[route][lang]);
        const back = page.getByRole('link', { name: copy[lang].homeLink, exact: true });
        await page.keyboard.press(tab);
        await expect(back).toBeFocused();
        await expect(back).not.toHaveCSS('outline-style', 'none');
        await page.keyboard.press('Enter');
        await expect(page).toHaveURL(routes.home[lang]);
      });
    }

    test.describe('at a mobile width', () => {
      test.use({ viewport: { width: 375, height: 800 } });
      const other = lang === 'de' ? 'en' : 'de';

      test('has no axe violations', async ({ page }) => {
        for (const route of ['home', 'legalNotice', 'privacy'] as const) {
          await page.goto(routes[route][lang]);
          expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        }
      });

      test('theme toggle and language link work', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await page.goto(routes.home[lang]);
        await page.getByRole('button', { name: copy[lang].toggleTheme }).click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await page.getByRole('link', { name: copy[lang].otherLanguage, exact: true }).click();
        await expect(page).toHaveURL(routes.home[other]);
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      });

      test.describe('without JavaScript', () => {
        test.use({ javaScriptEnabled: false });

        test('the card holds only the language link', async ({ page }) => {
          await page.goto(routes.home[lang]);
          expect((await page.locator('.page-tools').boundingBox())!.height).toBe(48);
        });

        test('language link works', async ({ page }) => {
          await page.goto(routes.privacy[lang]);
          await page.getByRole('link', { name: copy[lang].otherLanguage, exact: true }).click();
          await expect(page).toHaveURL(routes.privacy[other]);
        });
      });
    });
  });
}
