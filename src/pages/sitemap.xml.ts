export const prerender = true;

import type { APIContext } from 'astro';

/**
 * Conventional `/sitemap.xml` alias for the `@astrojs/sitemap` index
 * (`/sitemap-index.xml`, generated from `site` in `astro.config.mjs`).
 * Crawlers and tools expect `sitemap.xml` at the root; without this
 * endpoint it returns 404 while the index exists. Both URLs point to
 * the same `sitemap-0.xml`, always on the production domain.
 */
export function GET(context: APIContext) {
  const origin = (context.site ?? new URL('https://dariocolognesi.it')).href.replace(/\/+$/, '');
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>` +
    `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
    `<sitemap><loc>${origin}/sitemap-0.xml</loc></sitemap>` +
    `</sitemapindex>`;

  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
