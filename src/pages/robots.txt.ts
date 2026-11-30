export const prerender = true;

import type { APIContext } from 'astro';

/**
 * Generated rather than static so the sitemap URL always matches the
 * `site` value configured in `astro.config.mjs`.
 */
export function GET(context: APIContext) {
  // `context.site` mirrors `site` in astro.config.mjs (production domain);
  // the fallback must never be a preview/local host.
  const sitemap = new URL('sitemap-index.xml', context.site ?? 'https://dariocolognesi.it').href;

  return new Response(
    `User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`,
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
  );
}
