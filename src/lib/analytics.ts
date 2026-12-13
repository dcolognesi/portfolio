export type AnalyticsEventType = 'edge_hit' | 'page_view' | 'click' | 'session_end';

export interface AnalyticsEvent {
  applicationId?: string;
  eventType: AnalyticsEventType;
  eventTarget: string;
  sessionId?: string | null;
  activeSeconds?: number;
  city?: string | null;
  country?: string | null;
  userAgent?: string | null;
}

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign'] as const;

function safeUtmValue(value: string): string | undefined {
  const normalized = value.trim().toLowerCase();
  if (!normalized || normalized.length > 20 || !/^[a-z0-9._-]+$/.test(normalized)) {
    return undefined;
  }
  return normalized;
}

/** Store only the page path and a small, allowlisted set of campaign tags. */
export function pageEventTarget(url: URL): string {
  const path = /^\/[a-z0-9/_-]{0,100}$/i.test(url.pathname) ? url.pathname : '/other/';
  const target = new URLSearchParams();
  for (const key of UTM_KEYS) {
    const value = url.searchParams.get(key);
    if (value) {
      const safeValue = safeUtmValue(value);
      if (safeValue) target.set(key, safeValue);
    }
  }

  const query = target.toString();
  return `${path}${query ? `?${query}` : ''}`;
}

export function isValidSessionId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9-]{36}$/i.test(value);
}

export function isValidEventType(value: unknown): value is AnalyticsEventType {
  return value === 'edge_hit' || value === 'page_view' || value === 'click' || value === 'session_end';
}

/** Exclude common automated clients without storing their user-agent strings. */
export function isLikelyBot(userAgent: string | null): boolean {
  return Boolean(
    userAgent &&
      /(?:bot|crawler|spider|slurp|headless|lighthouse|pagespeed|prerender|curl\/|wget\/|python-requests|httpie\/)/i.test(
        userAgent,
      ),
  );
}

export function isValidEventTarget(type: AnalyticsEventType, value: unknown): value is string {
  if (typeof value !== 'string' || value.length < 1 || value.length > 200) return false;

  if (type === 'click') {
    return /^(contact|email|github|linkedin|phone|project_[a-z0-9_-]{1,100})$/.test(value);
  }

  if (type === 'page_view' || type === 'edge_hit' || type === 'session_end') {
    return /^\/[a-z0-9/_-]{0,100}(?:\?utm_(?:source|medium|campaign)=[a-z0-9._-]{1,20}(?:&utm_(?:source|medium|campaign)=[a-z0-9._-]{1,20}){0,2})?$/i.test(value);
  }

  return false;
}

