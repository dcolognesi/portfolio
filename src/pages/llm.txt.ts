export const prerender = true;

import type { APIContext } from 'astro';

/** Alias: the standard filename is `llms.txt` (llmstxt.org). */
export function GET(context: APIContext) {
  const base = (context.site ?? new URL('https://dariocolognesi.it')).href.replace(/\/+$/, '');
  return context.redirect(`${base}/llms.txt`, 301);
}
