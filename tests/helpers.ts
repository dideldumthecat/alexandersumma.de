import { expect, type Locator, type Page } from '@playwright/test';
import { contact } from '../src/config';
import { langs, routes, type Lang, type RouteId } from '../src/routes';

export const allPages = (Object.keys(routes) as RouteId[]).flatMap((route) =>
  langs.map((lang) => {
    const other: Lang = lang === 'de' ? 'en' : 'de';
    return {
      route,
      lang,
      path: routes[route][lang],
      other: { lang: other, path: routes[route][other] },
    };
  }),
);

/** The visible number; German visitors get the national format. Empty without a number. */
export const phoneLabel = (lang: Lang) =>
  lang === 'de' ? contact.phone.replace('+49 ', '0') : contact.phone;
export const phoneHref = contact.phone && `tel:${contact.phone.replace(/\s/g, '')}`;

/** WebKit on macOS only tabs to links with Alt. */
export const tabKey = (browserName: string) =>
  browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';

/** A length token in px, as it resolves inside the given element. */
export const tokenPx = (element: Locator, token: string) =>
  element.evaluate((parent, token) => {
    const probe = document.createElement('div');
    probe.style.cssText = `position: absolute; width: var(${token})`;
    parent.append(probe);
    const { width } = probe.getBoundingClientRect();
    probe.remove();
    return width;
  }, token);

export const unit = (page: Page) => tokenPx(page.locator('body'), '--unit');

export function expectWholeUnits(length: number, unit: number) {
  expect(length).toBeGreaterThan(0);
  expect(Math.abs(length - Math.round(length / unit) * unit)).toBeLessThan(1);
}

/** The number of lines the element's text is set in. */
export const lineCount = (element: Locator) =>
  element.evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
  });

// Styles are set through the CSSOM, as the content security policy blocks injected style tags.
export const enlargeText = (page: Page) =>
  page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });

export const horizontalOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
