import { defineMiddleware } from 'astro:middleware';
import { waitUntil } from 'cloudflare:workers';
import { insertAnalyticsEvent } from '~/lib/analytics-d1';
import { isLikelyBot, pageEventTarget } from '~/lib/analytics';

/** Staging/preview protection: redirect preview hosts to production (301). */
const CANONICAL_ORIGIN = 'https://dariocolognesi.it';

export const onRequest = defineMiddleware(async (context, next) => {
  const host = context.request.headers.get('host') ?? context.url.host;

  if (host.endsWith('.workers.dev')) {
    const target = new URL(context.url.pathname + context.url.search, CANONICAL_ORIGIN);
    return context.redirect(target.href, 301);
  }

  const response = await next();
  const acceptsHtml = (context.request.headers.get('accept') ?? '').includes('text/html');
  const optedOut =
    context.request.headers.get('dnt') === '1' ||
    context.request.headers.get('sec-gpc') === '1';
  const bot = isLikelyBot(context.request.headers.get('user-agent'));
  const isPageRequest =
    context.request.method === 'GET' &&
    acceptsHtml &&
    !optedOut &&
    !bot &&
    !context.url.pathname.startsWith('/api/') &&
    !context.url.pathname.startsWith('/_astro/') &&
    !/\.[a-z0-9]{1,8}$/i.test(context.url.pathname);

  if (isPageRequest && response.status < 500 && response.headers.get('content-type')?.includes('text/html')) {
    waitUntil(
      insertAnalyticsEvent({
        eventType: 'edge_hit',
        eventTarget: pageEventTarget(context.url),
      }).catch((error) => {
        console.error('[analytics] Failed to record edge hit in D1.', error);
      }),
    );
  }

  return response;
});
