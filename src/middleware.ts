import { defineMiddleware } from 'astro:middleware';

/** Staging/preview protection: redirect preview hosts to production (301). */
const CANONICAL_ORIGIN = 'https://dariocolognesi.it';

export const onRequest = defineMiddleware(async (context, next) => {
  const host = context.request.headers.get('host') ?? context.url.host;

  if (host.endsWith('.workers.dev')) {
    const target = new URL(context.url.pathname + context.url.search, CANONICAL_ORIGIN);
    return context.redirect(target.href, 301);
  }

  return next();
});
