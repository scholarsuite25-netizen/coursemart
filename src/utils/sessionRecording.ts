import { isOptionalAnalyticsConsented } from './funnelAnalytics';

const RECORDING_ROUTES = ['/', '/catalog', '/courses', '/digital-products', '/membership', '/product/'];

export function isSessionRecordingTargetRoute(pathname: string): boolean {
  if (pathname === '/') return true;
  return RECORDING_ROUTES.some((prefix) => prefix !== '/' && pathname.startsWith(prefix));
}

export function initSessionRecording(pathname: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!isOptionalAnalyticsConsented()) return;
  if (!isSessionRecordingTargetRoute(pathname)) return;

  const env = (import.meta as unknown as { env?: Record<string, string> }).env;
  const clarityId = env?.VITE_CLARITY_PROJECT_ID?.trim();
  if (!clarityId) return;

  const win = window as unknown as {
    clarity?: (...args: unknown[]) => void;
    __dwcClarityLoaded?: boolean;
  };
  if (win.__dwcClarityLoaded) {
    try {
      win.clarity?.('set', 'dwc_route', pathname);
    } catch {
      // Non-fatal
    }
    return;
  }

  win.__dwcClarityLoaded = true;
  win.clarity =
    win.clarity ||
    function clarityStub(...args: unknown[]) {
      ((win.clarity as unknown as { q?: unknown[] }).q =
        (win.clarity as unknown as { q?: unknown[] }).q || []).push(args);
    };

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${encodeURIComponent(clarityId)}`;
  document.head.appendChild(script);
}
