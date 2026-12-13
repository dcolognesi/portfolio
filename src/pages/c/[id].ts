import type { APIRoute } from 'astro';
import { waitUntil } from 'cloudflare:workers';
import { insertAnalyticsEvent } from '~/lib/analytics-d1';

export const prerender = false;

export const GET: APIRoute = async ({ params, request }) => {
  const id = params.id;
  if (!id || !/^[a-zA-Z0-9_-]{1,200}$/.test(id)) return new Response('Not found', { status: 404 });
  const cf = (request as Request & { cf?: { city?: string; country?: string } }).cf;
  const event = insertAnalyticsEvent({
    applicationId: id,
    eventType: 'edge_hit',
    eventTarget: '/',
    city: cf?.city ?? null,
    country: cf?.country ?? null,
    userAgent: request.headers.get('user-agent')?.slice(0, 512) ?? null,
  }).catch((error) => console.error('[analytics] Failed to record CV edge hit.', error));
  waitUntil(event);
  return Response.redirect(new URL(`/?r=${encodeURIComponent(id)}`, request.url), 302);
};
