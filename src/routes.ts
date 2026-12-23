export const langs = ['de', 'en'] as const;
export type Lang = (typeof langs)[number];

export const routes = {
  home: { de: '/', en: '/en/' },
  legalNotice: { de: '/impressum/', en: '/en/legal-notice/' },
  privacy: { de: '/datenschutz/', en: '/en/privacy/' },
  notFound: { de: '/404.html', en: '/en/404.html' },
} as const satisfies Record<string, Record<Lang, string>>;

export type RouteId = keyof typeof routes;
