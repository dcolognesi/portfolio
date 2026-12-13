import { pageEventTarget } from '~/lib/analytics';

const respectsOptOut =
  localStorage.getItem('ignore_track') !== null ||
  navigator.doNotTrack === '1' ||
  (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

if (!respectsOptOut) {
  const url = new URL(window.location.href);
  const applicationId = url.searchParams.get('r');
  if (applicationId) {
    sessionStorage.setItem('tracking_application_id', applicationId.slice(0, 200));
    url.searchParams.delete('r');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  }
  const trackedApplicationId = sessionStorage.getItem('tracking_application_id');
  const sessionId = crypto.randomUUID();
  const startedAt = performance.now();
  let activeMilliseconds = 0;
  let visibleSince = document.visibilityState === 'visible' ? startedAt : null;
  let ended = false;

  const activeSeconds = () => {
    const currentActive = visibleSince === null ? 0 : performance.now() - visibleSince;
    return Math.floor((activeMilliseconds + currentActive) / 1000);
  };

  const send = (event: {
    event_type: 'page_view' | 'click' | 'session_end';
    event_target: string;
    session_id: string;
    active_seconds?: number;
    application_id?: string | null;
  }) => {
    const body = JSON.stringify(event);
    const blob = new Blob([body], { type: 'application/json' });

    if (!navigator.sendBeacon('/api/analytics/', blob)) {
      void fetch('/api/analytics/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        credentials: 'omit',
        cache: 'no-store',
        keepalive: true,
      }).catch(() => undefined);
    }
  };

  const pageTarget = pageEventTarget(new URL(window.location.href));

  send({
    event_type: 'page_view',
    event_target: pageTarget,
    session_id: sessionId,
    application_id: trackedApplicationId,
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && visibleSince !== null) {
      activeMilliseconds += performance.now() - visibleSince;
      visibleSince = null;
    } else if (document.visibilityState === 'visible' && visibleSince === null) {
      visibleSince = performance.now();
    }
  });

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    let eventTarget: string | undefined;
    const trackedElement = target.closest<HTMLElement>('[data-track]');
    if (trackedElement) eventTarget = trackedElement.dataset.track;
    else if (target.closest('.phone-reveal')) {
      eventTarget = 'phone';
    } else {
      const anchor = target.closest<HTMLAnchorElement>('a[href]');
      if (!anchor) return;
      const href = anchor.getAttribute('href') ?? '';

      if (href.startsWith('mailto:')) eventTarget = 'email';
      else if (href.startsWith('tel:')) eventTarget = 'phone';
      else {
        let destination: URL;
        try {
          destination = new URL(href, window.location.href);
        } catch {
          return;
        }

        const host = destination.hostname.toLowerCase();
        if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) eventTarget = 'linkedin';
        else if (host === 'github.com' || host.endsWith('.github.com')) eventTarget = 'github';
        else if (destination.pathname === '/contact' || destination.pathname === '/contact/') {
          eventTarget = 'contact';
        } else {
          const project = destination.pathname.match(/^\/work\/([a-z0-9_-]+)\/?$/i);
          if (project) eventTarget = `project_${project[1].toLowerCase()}`;
        }
      }
    }

    if (eventTarget) {
      send({
        event_type: 'click',
        event_target: eventTarget,
        session_id: sessionId,
        application_id: trackedApplicationId,
      });
    }
  });

  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (form instanceof HTMLFormElement && form.matches('[action="/api/contact/"]')) {
      send({
        event_type: 'click',
        event_target: 'contact',
        session_id: sessionId,
      });
    }
  });

  window.addEventListener(
    'pagehide',
    () => {
      if (ended) return;
      ended = true;
      send({
        event_type: 'session_end',
        event_target: pageTarget,
        session_id: sessionId,
        active_seconds: activeSeconds(),
        application_id: trackedApplicationId,
      });
    },
    { once: true },
  );
}
