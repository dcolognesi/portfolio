import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

interface D1Database {
  prepare(query: string): { bind(...values: number[]): { all(): Promise<{ results: unknown[] }> } };
}

export const GET: APIRoute = async ({ request }) => {
  const runtime = env as unknown as { CRM_API_KEY?: string; DB?: D1Database };
  const token = request.headers.get('authorization');
  if (!runtime.CRM_API_KEY || token !== `Bearer ${runtime.CRM_API_KEY}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const rawAfterId = new URL(request.url).searchParams.get('after_id') ?? '0';
  if (!/^\d+$/.test(rawAfterId)) return Response.json({ error: 'Invalid after_id' }, { status: 400 });
  const afterId = Number(rawAfterId);
  if (!Number.isSafeInteger(afterId)) return Response.json({ error: 'Invalid after_id' }, { status: 400 });
  if (!runtime.DB) return Response.json({ error: 'D1 unavailable' }, { status: 503 });
  const { results } = await runtime.DB.prepare(
    'SELECT * FROM tracking_events WHERE id > ? ORDER BY id ASC LIMIT 500',
  ).bind(afterId).all();
  return Response.json({ events: results });
};
