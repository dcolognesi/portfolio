// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import astroNoEmail from 'astro-noemail';
import cloudflare from '@astrojs/cloudflare';

/**
 * The canonical origin of the deployed site (production domain).
 * It drives canonical URLs, Open Graph tags, the sitemap, the RSS
 * feed and robots.txt. Hardcoded on purpose: a build-time env override
 * must never reintroduce the staging/preview host into indexed output.
 */
export default defineConfig({
  site: 'https://dariocolognesi.it',

  // `base: '/repo-name'` is required for project pages on GitHub Pages.
  // base: '/swp-freelancer-portfolio',

  // The site is deployed to Cloudflare Pages/Workers. `output: 'server'`
  // enables on-demand routes (the `/api/contact` endpoint). Every page that
  // should stay static opts in with `export const prerender = true`.
  output: 'server',
  adapter: cloudflare(),
  trailingSlash: 'always',
  build: { format: 'directory' },

  // Astro 7 defaults to 'jsx' whitespace handling; this theme relies on
  // HTML-aware compression so inline spacing in the markup is preserved.
  compressHTML: true,

  integrations: [
    sitemap({
      // The 404 route is built as a real page but must never be indexed
      // or listed in the sitemap.
      filter: (page) => !page.endsWith('/404/'),
    }),
    // Obfuscate email addresses in the generated HTML so scrapers cannot
    // harvest them. The site is fully static, so SSR rewriting is off.
    astroNoEmail({ ssr: false }),
  ],

  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
});
