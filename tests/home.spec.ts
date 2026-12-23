import { expect, test, type Locator } from '@playwright/test';
import { contact, site } from '../src/config';
import { copy } from '../src/copy';
import { langs, routes } from '../src/routes';
import { expectOnGrid, geometryWidths, germanTest } from './grid';
import { expectWholeUnits, phoneHref, tabKey, unit } from './helpers';

const targets = [
  contact.linkedin,
  contact.github,
  new RegExp(`^mailto:${contact.email}\\?subject=`),
  ...(phoneHref ? [phoneHref] : []),
];

for (const lang of langs) {
  const path = routes.home[lang];

  test.describe(`start page (${lang})`, () => {
    test('opens only the profile links in a new tab and announces it', async ({ page }) => {
      await page.goto(path);
      const main = page.getByRole('main');
      for (const [label, href] of [
        ['LinkedIn', contact.linkedin],
        ['GitHub', contact.github],
      ] as const) {
        const link = main.getByRole('link', { name: `${label} ${copy[lang].newTab}`, exact: true });
        await expect(link).toHaveAttribute('href', href);
        await expect(link).toHaveAttribute('target', '_blank');
        await expect(link).toHaveAttribute('rel', 'noopener');
      }
      await expect(page.locator('a[target]')).toHaveCount(2);
    });

    for (const width of geometryWidths(lang, [320, 1023, 1440])) {
      test(`hero and cards sit on the dot grid at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        const bar = (n: number) => `.bars span:nth-child(${n})`;
        // Below 40rem the bars share the width; only the outer ends are on the dots.
        const inner = ['1 right', '2 left', '2 right', '3 left', '3 right', '4 left'];
        await expectOnGrid(
          page,
          [
            '.card:not(.inverted)',
            '.card.inverted',
            '.card a',
            'h1',
            '.subline',
            '.lead',
            '.contact > p',
          ],
          [1, 2, 3, 4].map(bar),
          width < 640 ? inner.map((end) => `${bar(Number(end[0]))} ${end.slice(2)}`) : [],
        );
      });
    }

    test('serves every linked icon and the sharing image', async ({ page, request }) => {
      await page.goto(path);
      const hrefs = await page
        .locator('link[rel$="icon"]')
        .evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
      expect(hrefs).toHaveLength(3);
      for (const href of hrefs) expect((await request.get(href)).status(), href).toBe(200);

      // The URL is absolute on the live site, so only its path is requested here.
      const image = await page.locator('meta[property="og:image"]').getAttribute('content');
      const { pathname } = new URL(image!);
      expect(pathname).toMatch(new RegExp(`^/_astro/og-${lang}\\.[\\w-]+\\.png$`));
      expect((await request.get(pathname)).status(), pathname).toBe(200);
    });

    const subjectLink = 'a[href^="mailto:"]';

    test('puts a new reference code in front of the mail subject on every load', async ({
      page,
    }) => {
      const prefix = `mailto:${contact.email}?subject=`;
      const codes = new Set<string>();
      for (let load = 0; load < 3; load++) {
        await page.goto(path);
        const href = (await page.locator(subjectLink).getAttribute('href'))!;
        expect(href.startsWith(prefix)).toBe(true);
        expect(href).not.toContain('+');
        const subject = decodeURIComponent(href.slice(prefix.length));
        const [, code, rest] = /^\[#([2-9A-HJKMNP-Z]{4})\] (.*)$/.exec(subject)!;
        expect(rest).toBe(copy[lang].mailSubject);
        codes.add(code!);
      }
      // Two loads may draw the same code, all three practically never.
      expect(codes.size).toBeGreaterThan(1);
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });

      test('keeps the mail subject, without a code', async ({ page }) => {
        await page.goto(path);
        const subject = encodeURIComponent(copy[lang].mailSubject);
        await expect(page.locator(subjectLink)).toHaveAttribute(
          'href',
          `mailto:${contact.email}?subject=${subject}`,
        );
      });
    });

    test('names the heading including the drawn x', async ({ page }) => {
      await page.goto(path);
      await expect(
        page.getByRole('heading', { level: 1, name: copy[lang].pages.home.heading, exact: true }),
      ).toBeVisible();
    });

    test('labels the phone button with the verb', async ({ page }) => {
      await page.goto(path);
      const name = copy[lang].call;
      await expect(page.getByRole('link', { name, exact: true })).toHaveText(name);
    });

    for (const width of geometryWidths(lang, [320, 639])) {
      test(`stacks the heading on three wide lines at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        const { lines, share } = await page.locator('h1').evaluate((heading) => {
          const boxes = [...heading.childNodes]
            .filter((node) => node.textContent!.trim() || node.nodeName === 'svg')
            .filter((node) => node.nodeName !== 'SPAN')
            .flatMap((node) => {
              const range = document.createRange();
              range.selectNode(node);
              return [...range.getClientRects()].filter((rect) => rect.width > 1);
            });
          return {
            lines: boxes.map((box) => Math.round(box.top + box.height / 2)),
            share: boxes[0]!.width / heading.getBoundingClientRect().width,
          };
        });
        expect(lines).toHaveLength(3);
        expect(lines).toEqual([...new Set(lines)].sort((a, b) => a - b));
        expect(share).toBeLessThanOrEqual(1);
      });
    }

    for (const width of geometryWidths(lang, [1023, 1024])) {
      const stacked = width < 1024;
      const placement = stacked ? 'stacks the cards' : 'sets equal cards side by side';
      test(`${placement} at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        const [first, second] = await page
          .locator('.card')
          .evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect().toJSON()));
        if (stacked) {
          expect(second.top).toBeGreaterThanOrEqual(first.bottom);
        } else {
          expect(second.top).toBe(first.top);
          expect(Math.abs(second.width - first.width)).toBeLessThan(0.1);
        }
      });
    }

    for (const width of geometryWidths(lang, [320, 639])) {
      test(`sets the heading without gaps at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        // Three lines: the two words and the x between them.
        const { height, lineHeight, overflow } = await page.locator('h1').evaluate((h1) => ({
          height: h1.getBoundingClientRect().height,
          lineHeight: parseFloat(getComputedStyle(h1).lineHeight),
          overflow: h1.scrollWidth - h1.clientWidth,
        }));
        expect(Math.abs(height - 3 * lineHeight)).toBeLessThan(1);
        expect(overflow).toBeLessThanOrEqual(0);
      });
    }

    for (const width of geometryWidths(lang, [1023, 1024, 1440])) {
      test(`shows the vertical line only from 64rem up, at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        for (const target of [path, routes.legalNotice[lang]]) {
          await page.goto(target);
          const content = await page.evaluate(
            () => getComputedStyle(document.body, '::after').content,
          );
          expect(content).toBe(width < 1024 ? 'none' : '""');
        }
      });
    }

    for (const width of geometryWidths(lang, [320, 639])) {
      test(`spaces the note evenly between card and footer text at ${width} px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 700 });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        const card = (await page.locator('.card').last().boundingBox())!;
        const note = (await page.locator('.page-tools').boundingBox())!;
        const text = (await page.locator('footer span').boundingBox())!;
        const above = note.y - (card.y + card.height);
        const below = text.y - (note.y + note.height);
        expectWholeUnits(above, await unit(page));
        expect(Math.abs(above - below)).toBeLessThan(2);
      });
    }

    for (const [width, height] of [
      [1376, 1600],
      [1920, 1400],
      [820, 1800],
    ] as const) {
      germanTest(lang)(
        `centers the footer text below main at ${width}x${height}`,
        async ({ page }) => {
          await page.setViewportSize({ width, height });
          for (const target of [path, routes.legalNotice[lang]]) {
            await page.goto(target);
            await page.evaluate(() => document.fonts.ready);
            const main = (await page.locator('main').boundingBox())!;
            const text = (await page.locator('footer span').boundingBox())!;
            const above = text.y - (main.y + main.height);
            const below = height - (text.y + text.height);
            expect(Math.abs(above - below)).toBeLessThanOrEqual(1);
            const scroll = await page.evaluate(
              () => document.documentElement.scrollHeight - document.documentElement.clientHeight,
            );
            expect(scroll).toBe(0);
            await expectOnGrid(page, ['main']);
          }
          await page.goto(path);
          const cards = (await page.locator('.cards').boundingBox())!;
          const footer = (await page.locator('footer').boundingBox())!;
          expect(Math.abs(footer.y - (cards.y + cards.height))).toBeLessThan(1);
          await expectOnGrid(page, ['.contact > p', '.card.inverted']);
        },
      );
    }

    germanTest(lang)('scrolls without overlap on a low screen', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 500 });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const boxes = await page
        .locator('.lead, .contact > p, .cards, footer')
        .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect()));
      for (const [index, box] of boxes.slice(1).entries()) {
        expect(box.top).toBeGreaterThanOrEqual(boxes[index]!.bottom);
      }
      expect(boxes.at(-1)!.bottom).toBeGreaterThan(500);
      // main counts on a footer at least as high as the header.
      const header = (await page.locator('header').boundingBox())!;
      expect(boxes.at(-1)!.height).toBeGreaterThanOrEqual(header.height);
      await page.locator('footer').scrollIntoViewIfNeeded();
      await expect(page.locator('footer')).toBeInViewport({ ratio: 1 });
    });

    for (const width of geometryWidths(lang, [320, 1440])) {
      test(`keeps the line heights around the asterisk at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        const rests = await page.locator('.lead, .contact > p').evaluateAll((elements) =>
          elements.map((element) => {
            const lines =
              element.getBoundingClientRect().height /
              parseFloat(getComputedStyle(element).lineHeight);
            return Math.abs(lines - Math.round(lines));
          }),
        );
        expect(rests).toHaveLength(2);
        for (const rest of rests) expect(rest).toBeLessThan(0.02);
      });
    }

    // Whatever the copy joins with a no-break space, such as a word and its emoticon.
    const joined = /\S+\u00a0\S+/.exec(copy[lang].footnote)?.[0];
    for (const width of geometryWidths(lang, [320, 1440])) {
      test(`keeps joined words of the note on one line at ${width} px`, async ({ page }) => {
        test.skip(!joined, 'the note joins no words');
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        const lines = await page.locator('.contact > p').evaluate((note, joined) => {
          const walker = document.createTreeWalker(note, NodeFilter.SHOW_TEXT);
          let node = walker.nextNode() as Text;
          while (!node.data.includes(joined)) node = walker.nextNode() as Text;
          const range = document.createRange();
          range.setStart(node, node.data.indexOf(joined));
          range.setEnd(node, node.data.indexOf(joined) + joined.length);
          return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
        }, joined!);
        expect(lines).toBe(1);
      });
    }

    test('breaks the subline between sentences before inside one', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 900 });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const subline = page.locator('.subline');
      await expect(subline).toHaveText(copy[lang].tagline.join(' '));
      const [first, second] = await subline.locator('span').evaluateAll((sentences) =>
        sentences.map((sentence) => {
          const { top, bottom, height } = sentence.getBoundingClientRect();
          return { top, bottom, lines: height / parseFloat(getComputedStyle(sentence).lineHeight) };
        }),
      );
      // Either both share one line or the second starts below the whole first.
      const oneLine = Math.abs(second!.top - first!.top) < 1 && first!.lines < 1.5;
      expect(oneLine || second!.top >= first!.bottom - 1).toBe(true);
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

    germanTest(lang)('places the contact buttons side by side at full width', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(path);
      const [first, second] = await page
        .locator('.card.inverted a')
        .evaluateAll((links) => links.map((a) => a.getBoundingClientRect().toJSON()));
      expect(second.top).toBe(first.top);
      expect(second.height).toBe(first.height);
    });

    for (const width of geometryWidths(lang, [320, 640, 1440])) {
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

    germanTest(lang)(
      'gives the stacked footer links large, separate tap areas',
      async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 900 });
        await page.goto(path);
        const [first, second] = await page.locator('footer a').evaluateAll((links) =>
          links.map((a) => {
            const { top, bottom, height } = a.getBoundingClientRect();
            return { top, bottom, height };
          }),
        );
        const tapArea = 2 * (await unit(page));
        expect(first!.height).toBeGreaterThanOrEqual(tapArea);
        expect(second!.height).toBeGreaterThanOrEqual(tapArea);
        expect(second!.top).toBeGreaterThanOrEqual(first!.bottom);
      },
    );

    test('contact links lead to the right targets by keyboard', async ({ page, browserName }) => {
      const tab = tabKey(browserName);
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
  });
}

test('shows a crosshair, except over text, links and buttons', async ({ page }) => {
  /** The cursor of whatever is under the middle of the target. */
  async function cursorOver(target: Locator) {
    await target.scrollIntoViewIfNeeded();
    const box = (await target.boundingBox())!;
    return page.evaluate(
      ([x, y]) => getComputedStyle(document.elementFromPoint(x!, y!)!).cursor,
      [box.x + box.width / 2, box.y + box.height / 2],
    );
  }

  await page.goto(routes.home.en);
  const bottomLeft = await page.evaluate(
    () => getComputedStyle(document.elementFromPoint(2, innerHeight - 2)!).cursor,
  );
  expect(bottomLeft).toBe('crosshair');

  const link = page.locator(`a[href="${contact.linkedin}"]`);
  const main = page.getByRole('main');
  expect(await cursorOver(main.getByRole('paragraph').first())).toBe('text');
  expect(await cursorOver(page.getByRole('contentinfo').getByText(site.name))).toBe('text');
  expect(await cursorOver(link)).toBe('pointer');
  expect(await cursorOver(link.locator('svg'))).toBe('pointer');
  expect(await cursorOver(page.getByRole('banner').getByRole('button'))).toBe('pointer');

  await page.goto(routes.legalNotice.en);
  expect(
    await cursorOver(page.getByRole('banner').getByRole('link', { name: site.name }).last()),
  ).toBe('pointer');
});
