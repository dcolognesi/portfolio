export const prerender = true;

import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import siteConfig from '~/config/site';
import { isVisible } from '~/lib/utils';

/**
 * `llms.txt` (llmstxt.org): Markdown index of the site for LLM crawlers.
 * Generated like `robots.txt` so every URL matches the production `site`
 * in `astro.config.mjs` and only published (`isVisible`) projects appear.
 */
export async function GET(context: APIContext) {
  const base = (context.site ?? new URL(siteConfig.url)).href.replace(/\/+$/, '');
  const link = (path: string) => `${base}${path}`;

  const projects = (await getCollection('projects'))
    .filter(isVisible)
    .sort((a, b) => a.data.order - b.data.order);

  const lines = [
    `# ${siteConfig.name}`,
    '',
    `> ${siteConfig.description}`,
    '',
    `> ${siteConfig.role} — ${siteConfig.contact.location}.`,
    '',
    '## Pages',
    '',
    `- [Home](${link('/')}): ${siteConfig.title}`,
    `- [About](${link('/about/')}): About ${siteConfig.author} — ${siteConfig.role}.`,
    `- [Projects](${link('/work/')}): Selected analytics and SEO projects by ${siteConfig.author}.`,
    `- [Contact](${link('/contact/')}): Contact ${siteConfig.author} about analytics, BI, automation and technical SEO.`,
    `- [Privacy](${link('/privacy/')}): How ${siteConfig.name} handles visitor data.`,
    `- [Terms](${link('/terms/')}): Terms of use for ${siteConfig.name}.`,
    '',
    '## Projects',
    '',
    ...projects.map((p) => `- [${p.data.title}](${link(`/work/${p.id}/`)}): ${p.data.description}`),
    '',
    '## Optional',
    '',
    `- [Sitemap](${link('/sitemap.xml')}): XML sitemap of all published pages.`,
    `- [Robots](${link('/robots.txt')}): Crawler directives for this site.`,
    `- [LinkedIn](${siteConfig.social.find((s) => s.label === 'LinkedIn')?.href ?? ''}): ${siteConfig.author} on LinkedIn.`,
    `- [GitHub](${siteConfig.social.find((s) => s.label === 'GitHub')?.href ?? ''}): ${siteConfig.author} on GitHub.`,
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
