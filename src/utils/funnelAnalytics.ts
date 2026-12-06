import { getAllAbAssignments } from './abTesting';

export type FunnelEventName =
  | 'homepage_view'
  | 'hero_cta_click'
  | 'learning_path_click'
  | 'catalog_view'
  | 'product_view'
  | 'add_to_cart'
  | 'cart_view'
  | 'checkout_started'
  | 'payment_success'
  | 'payment_failed'
  | 'signup_started'
  | 'signup_completed'
  | 'order_bump_shown'
  | 'order_bump_accepted'
  | 'post_purchase_upsell_shown'
  | 'post_purchase_upsell_accepted'
  | 'chat_initiated';

export interface FunnelEventPayload {
  event: FunnelEventName;
  sessionId: string;
  path?: string;
  props?: Record<string, string | number | boolean>;
  timestamp: string;
}

const ANON_SESSION_KEY = 'dwc_anon_funnel_sid_v1';
const COOKIE_CONSENT_KEY = 'dwc_cookie_consent_v1';

function getAnonSessionId(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    const existing = window.sessionStorage.getItem(ANON_SESSION_KEY);
    if (existing) return existing;
    const created = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    window.sessionStorage.setItem(ANON_SESSION_KEY, created);
    return created;
  } catch {
    return 'anon';
  }
}

export function isOptionalAnalyticsConsented(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return true; // Aggregate first-party funnel telemetry before explicit opt-out
    const parsed = JSON.parse(raw) as { analytics?: boolean };
    return parsed.analytics !== false;
  } catch {
    return true;
  }
}

export function trackFunnelEvent(
  event: FunnelEventName,
  props?: Record<string, string | number | boolean | undefined>
): void {
  if (typeof window === 'undefined') return;

  const assignments = getAllAbAssignments();
  const cleanProps: Record<string, string | number | boolean> = {
    ab_hero: assignments.hero_headline,
    ab_membership: assignments.membership_layout,
  };
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v !== undefined && (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')) {
        cleanProps[k] = typeof v === 'string' ? v.slice(0, 120) : v;
      }
    }
  }

  // Forward to Plausible / GA4 only if analytics consent is granted
  if (isOptionalAnalyticsConsented()) {
    const win = window as unknown as {
      plausible?: (ev: string, opts?: { props?: Record<string, string | number | boolean> }) => void;
      gtag?: (cmd: string, ev: string, params?: Record<string, string | number | boolean>) => void;
    };
    try {
      if (typeof win.plausible === 'function') {
        win.plausible(event, { props: cleanProps });
      }
      if (typeof win.gtag === 'function') {
        win.gtag('event', event, cleanProps);
      }
    } catch {
      // Non-fatal third-party forwarding error
    }
  }

  const payload: FunnelEventPayload = {
    event,
    sessionId: getAnonSessionId(),
    path: `${window.location.pathname}${window.location.search}`.slice(0, 160),
    props: cleanProps,
    timestamp: new Date().toISOString(),
  };

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      navigator.sendBeacon('/api/analytics/event', blob);
      return;
    }
    fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Non-fatal telemetry failure
  }
}
