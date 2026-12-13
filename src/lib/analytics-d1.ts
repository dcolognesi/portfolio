import { env } from 'cloudflare:workers';
import type { AnalyticsEvent } from './analytics';

export const APPLICATION_ID = 'swp-freelancer-portfolio';

interface D1Database {
  prepare(query: string): {
    bind(...values: (string | number | null)[]): {
      run(): Promise<unknown>;
    };
  };
}

export async function insertAnalyticsEvent(event: AnalyticsEvent): Promise<void> {
  const database = (env as unknown as { DB?: D1Database }).DB;
  if (!database) throw new Error('Cloudflare D1 binding DB is unavailable.');

  const activeSeconds = Math.max(0, Math.min(86_400, Math.floor(event.activeSeconds ?? 0)));
  await database
    .prepare(
      `INSERT INTO tracking_events
        (application_id, session_id, event_type, event_target, active_seconds, city, country, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      event.applicationId ?? APPLICATION_ID,
      event.sessionId ?? null,
      event.eventType,
      event.eventTarget,
      activeSeconds,
      event.city ?? null,
      event.country ?? null,
      event.userAgent ?? null,
    )
    .run();
}
