import { expect, type Page } from '@playwright/test';

/**
 * Asserts that all four edges of each element lie on whole grid units, within 1 px.
 * The origin is read from the painted dot pattern, not from the layout.
 */
export async function expectOnGrid(page: Page, selectors: string[]) {
  const offGrid = await page.evaluate((selectors) => {
    const unit = 1.5 * parseFloat(getComputedStyle(document.documentElement).fontSize);
    const body = document.body.getBoundingClientRect();
    const position = getComputedStyle(document.body, '::before').backgroundPosition;
    const match = /^(-?[\d.]+)px (-?[\d.]+)px$/.exec(position);
    if (!match) return [`unexpected background position: ${position}`];
    // Each dot sits half a unit into its tile.
    const originX = body.left + Number(match[1]) + unit / 2;
    const originY = body.top + Number(match[2]) + unit / 2;
    const distance = (value: number) => Math.abs(value - Math.round(value / unit) * unit);

    return selectors.flatMap((selector) => {
      const element = document.querySelector(selector);
      if (!element) return [`${selector}: not found`];
      const box = element.getBoundingClientRect();
      return Object.entries({
        left: box.left - originX,
        right: box.right - originX,
        top: box.top - originY,
        bottom: box.bottom - originY,
      })
        .filter(([, value]) => distance(value) > 1)
        .map(([edge, value]) => `${selector} ${edge}: ${value / unit} units`);
    });
  }, selectors);

  expect(offGrid).toEqual([]);
}
