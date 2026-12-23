import { expect, test, type Page } from '@playwright/test';
import type { langs } from '../src/routes';

type Lang = (typeof langs)[number];

// Pure geometry runs in German, the longer copy, and at 320 px in both languages.
export const geometryWidths = (lang: Lang, widths: number[]) =>
  widths.filter((width) => lang === 'de' || width === 320);

export const germanTest = (lang: Lang) =>
  lang === 'de' ? test : ((() => {}) as unknown as typeof test);

/**
 * Asserts that all four edges of each element lie on whole grid units, within 1 px.
 * The origin is read from the painted dot pattern, not from the layout.
 * Strokes are thinner than a unit: their ends and their top edge are checked.
 * `skip` names single edges that are off the grid by design, as "selector edge".
 */
export async function expectOnGrid(
  page: Page,
  selectors: string[],
  strokes: string[] = [],
  skip: string[] = [],
) {
  const offGrid = await page.evaluate(
    ({ selectors, strokes, skip }) => {
      const unit = 1.5 * parseFloat(getComputedStyle(document.documentElement).fontSize);
      const body = document.body.getBoundingClientRect();
      const position = getComputedStyle(document.body, '::before').backgroundPosition;
      const match = /^(-?[\d.]+)px (-?[\d.]+)px$/.exec(position);
      if (!match) return [`unexpected background position: ${position}`];
      // Each dot sits half a unit into its tile.
      const originX = body.left + Number(match[1]) + unit / 2;
      const originY = body.top + Number(match[2]) + unit / 2;
      const distance = (value: number) => Math.abs(value - Math.round(value / unit) * unit);

      return [...selectors, ...strokes].flatMap((selector) => {
        const element = document.querySelector(selector);
        if (!element) return [`${selector}: not found`];
        const box = element.getBoundingClientRect();
        const vertical = strokes.includes(selector)
          ? { top: box.top - originY }
          : { top: box.top - originY, bottom: box.bottom - originY };
        return Object.entries({
          left: box.left - originX,
          right: box.right - originX,
          ...vertical,
        })
          .filter(([edge, value]) => !skip.includes(`${selector} ${edge}`) && distance(value) > 1)
          .map(([edge, value]) => `${selector} ${edge}: ${value / unit} units`);
      });
    },
    { selectors, strokes, skip },
  );

  expect(offGrid).toEqual([]);
}
