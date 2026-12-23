import type { APIRoute } from 'astro';
import { homeAlternates, langs, routes } from '../routes';

export const GET: APIRoute = ({ site }) => {
  const absolute = (path: string) => new URL(path, site).href;
  const links = homeAlternates
    .map(
      ({ hreflang, path }) =>
        `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${absolute(path)}" />`,
    )
    .join('\n');
  const urls = langs
    .map((lang) => `  <url>\n    <loc>${absolute(routes.home[lang])}</loc>\n${links}\n  </url>`)
    .join('\n');

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
