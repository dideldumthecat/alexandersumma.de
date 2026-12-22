import { expect, test } from '@playwright/test';
import { contact } from '../src/config';
import { copy } from '../src/copy';
import { langs, routes } from '../src/routes';
import { expectOnGrid } from './grid';

const targets = [
  contact.linkedin,
  contact.github,
  `mailto:${contact.email}`,
  ...(contact.phone ? [`tel:${contact.phone.replace(/\s/g, '')}`] : []),
];

for (const lang of langs) {
  const path = routes.home[lang];

  test.describe(`start page (${lang})`, () => {
    for (const width of [320, 375, 768, 1023, 1440]) {
      test(`hero and cards sit on the dot grid at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        await expectOnGrid(
          page,
          ['.card:not(.inverted)', '.card.inverted', '.card a', 'h1', '.subline', '.lead'],
          [1, 2, 3, 4].map((n) => `.bars span:nth-child(${n})`),
        );
      });
    }

    test('names the heading including the drawn x', async ({ page }) => {
      await page.goto(path);
      await expect(
        page.getByRole('heading', { level: 1, name: 'Development x Design', exact: true }),
      ).toBeVisible();
    });

    const phone = lang === 'de' ? '06109 9667904' : '+49 6109 9667904';

    test('labels the phone button with the verb and the number', async ({ page }) => {
      await page.goto(path);
      const name = `${copy[lang].call}: ${phone}`;
      await expect(page.getByRole('link', { name, exact: true })).toHaveText(phone);
    });

    test('draws the x three times and finishes within five seconds', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(path);
      const timings = await page.locator('h1 path').evaluateAll((strokes) =>
        strokes.flatMap((stroke) =>
          stroke.getAnimations().map((animation) => {
            const { iterations, endTime } = animation.effect!.getComputedTiming();
            return { iterations, endTime: Number(endTime) };
          }),
        ),
      );
      expect(timings).toHaveLength(2);
      for (const { iterations, endTime } of timings) {
        expect(iterations).toBe(3);
        expect(endTime).toBeLessThan(5000);
      }
    });

    for (const width of [320, 375, 768, 1023, 1440]) {
      test(`keeps the number on one line at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        const lines = await page.getByText(phone).evaluate((label) => {
          const range = document.createRange();
          range.selectNodeContents(label);
          return range.getClientRects().length;
        });
        expect(lines).toBe(1);
      });
    }

    test('places the contact buttons side by side at full width', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(path);
      const [first, second] = await page
        .locator('.card.inverted a')
        .evaluateAll((links) => links.map((a) => a.getBoundingClientRect().top));
      expect(first).toBe(second);
    });

    for (const width of [375, 768, 1440]) {
      test(`arranges the footer for ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        const [copyright, first, second] = await page
          .locator('footer span, footer a')
          .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().top));
        if (width < 640) {
          expect(copyright).toBeLessThan(first!);
          expect(first).toBeLessThan(second!);
        } else {
          expect(Math.abs(copyright! - first!)).toBeLessThan(2);
          expect(first).toBe(second);
        }
      });
    }

    test('gives the stacked footer links large, separate tap areas', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 900 });
      await page.goto(path);
      const [first, second] = await page.locator('footer a').evaluateAll((links) =>
        links.map((a) => {
          const { top, bottom, height } = a.getBoundingClientRect();
          return { top, bottom, height };
        }),
      );
      expect(first!.height).toBeGreaterThanOrEqual(48);
      expect(second!.height).toBeGreaterThanOrEqual(48);
      expect(second!.top).toBeGreaterThanOrEqual(first!.bottom);
    });

    test('contact links lead to the right targets by keyboard', async ({ page, browserName }) => {
      // WebKit on macOS only tabs to links with Alt.
      const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
      const links = page.locator('main a');
      await page.goto(path);
      await expect(links).toHaveCount(targets.length);

      // Record activations instead of leaving the local origin.
      await page.evaluate(() => {
        document.addEventListener('click', (event) => {
          event.preventDefault();
          const link = (event.target as Element).closest('a')!;
          document.body.dataset.opened = link.getAttribute('href')!;
        });
      });
      await page.locator('header button:visible').last().focus();

      for (const [index, target] of targets.entries()) {
        await page.keyboard.press(tab);
        await expect(links.nth(index)).toBeFocused();
        await expect(links.nth(index)).not.toHaveCSS('outline-style', 'none');
        await page.keyboard.press('Enter');
        await expect(page.locator('body')).toHaveAttribute('data-opened', target);
      }
    });

    test('shows the complete x without animation when motion is reduced', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      for (const stroke of await page.locator('h1 path').all()) {
        await expect(stroke).toHaveCSS('animation-name', 'none');
        await expect(stroke).toHaveCSS('stroke-dasharray', 'none');
      }
    });

    for (const width of [320, 1280]) {
      test(`has no horizontal scrolling at 200 % text size, ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        await page.addStyleTag({ content: 'html { font-size: 200% }' });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBe(0);
      });
    }
  });
}
