import type { APIRoute } from 'astro';
import { waitUntil } from 'cloudflare:workers';
import { insertAnalyticsEvent } from '~/lib/analytics-d1';
import {
  isValidEventTarget,
  isValidEventType,
  isValidSessionId,
  isLikelyBot,
  type AnalyticsEvent,
} from '~/lib/analytics';

export const prerender = false;

const response = (status: number) =>
  new Response(null, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });

export const POST: APIRoute = async ({ request }) => {
  if (isLikelyBot(request.headers.get('user-agent'))) return response(204);

  const origin = request.headers.get('origin');
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host) return response(403);
    } catch {
      return response(403);
    }
  }

  const length = Number(request.headers.get('content-length') ?? 0);
  if (length > 2048) return response(413);

  let payload: Record<string, unknown>;
  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > 2048) return response(413);
    payload = JSON.parse(body) as Record<string, unknown>;
  } catch {
    return response(400);
  }

  const eventType = payload.event_type;
  const eventTarget = payload.event_target;
  const sessionId = payload.session_id;
  const activeSeconds = payload.active_seconds;
  const applicationId = payload.application_id;

  // Edge hits are generated at the Worker edge and cannot be submitted by browsers.
  if (
    !isValidEventType(eventType) ||
    eventType === 'edge_hit' ||
    !isValidEventTarget(eventType, eventTarget) ||
    (sessionId !== undefined && sessionId !== null && !isValidSessionId(sessionId)) ||
    (applicationId !== undefined && (typeof applicationId !== 'string' || !/^[a-zA-Z0-9_-]{1,200}$/.test(applicationId))) ||
    (activeSeconds !== undefined &&
      (typeof activeSeconds !== 'number' || !Number.isFinite(activeSeconds) || activeSeconds < 0))
  ) {
    return response(400);
  }

  const event: AnalyticsEvent = {
    eventType,
    eventTarget,
    sessionId: typeof sessionId === 'string' ? sessionId : null,
    activeSeconds: typeof activeSeconds === 'number' ? activeSeconds : 0,
    applicationId: typeof applicationId === 'string' ? applicationId : undefined,
    city: (request as Request & { cf?: { city?: string; country?: string } }).cf?.city ?? null,
    country: (request as Request & { cf?: { city?: string; country?: string } }).cf?.country ?? null,
    userAgent: request.headers.get('user-agent')?.slice(0, 512) ?? null,
  };

  waitUntil(
    insertAnalyticsEvent(event).catch((error) => {
      console.error('[analytics] Failed to insert event into D1.', error);
    }),
  );

  return response(202);
};
