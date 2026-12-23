export const langs = ['de', 'en'] as const;
export type Lang = (typeof langs)[number];

export const routes = {
  home: { de: '/', en: '/en/' },
  legalNotice: { de: '/impressum/', en: '/en/legal-notice/' },
  privacy: { de: '/datenschutz/', en: '/en/privacy/' },
  notFound: { de: '/404.html', en: '/en/404.html' },
} as const satisfies Record<string, Record<Lang, string>>;

/** The `hreflang` alternates of the start page; German is the default. */
export const homeAlternates = [
  ...langs.map((lang) => ({ hreflang: lang, path: routes.home[lang] })),
  { hreflang: 'x-default', path: routes.home.de },
];

export type RouteId = keyof typeof routes;
