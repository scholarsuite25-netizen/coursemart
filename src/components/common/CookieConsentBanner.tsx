import { useEffect, useState } from 'react';
import { Cookie, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { initSessionRecording } from '../../utils/sessionRecording';

const COOKIE_CONSENT_KEY = 'dwc_cookie_consent_v1';

interface CookieConsentChoice {
  essential: true;
  analytics: boolean;
  decidedAt: string;
}

export function CookieConsentBanner() {
  const { navigate } = useStore();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = window.localStorage.getItem(COOKIE_CONSENT_KEY);
      if (!saved) {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  const saveChoice = (analytics: boolean) => {
    const choice: CookieConsentChoice = {
      essential: true,
      analytics,
      decidedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(choice));
    } catch {
      // Ignore storage errors in private browsing
    }
    setVisible(false);
    if (analytics && typeof window !== 'undefined') {
      initSessionRecording(window.location.pathname);
    }
  };

  if (!visible) return null;

  return (
    <aside
      role="region"
      aria-label="Cookie and privacy preferences"
      onKeyDown={(e) => {
        if (e.key === 'Escape') saveChoice(false);
      }}
      style={{
        backgroundColor: 'var(--color-surface)',
        borderColor: 'var(--color-border)',
        color: 'var(--color-text-primary)',
      }}
      className="fixed bottom-3 left-3 right-3 sm:left-6 sm:right-auto sm:bottom-6 sm:max-w-md z-30 rounded-[var(--radius-md)] border p-4 shadow-2xl print:hidden"
    >
      <div className="flex items-start gap-3">
        <div
          style={{ backgroundColor: 'var(--color-accent-subtle)' }}
          className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
        >
          <Cookie className="w-4 h-4" style={{ color: 'var(--color-accent-text)' }} />
        </div>
        <div className="space-y-2 min-w-0">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--color-success)' }} />
            <p className="dwc-h4 text-sm">Privacy &amp; Cookie Preferences</p>
          </div>
          <p className="dwc-caption leading-relaxed">
            We use essential storage for your cart, course progress, and dark mode, plus optional
            analytics, session recording, and heatmap cookies under NDPA 2023.{' '}
            <button
              type="button"
              onClick={() => navigate('/privacy')}
              style={{ color: 'var(--color-accent-text)' }}
              className="font-semibold underline cursor-pointer"
            >
              Read Privacy Notice
            </button>
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => saveChoice(true)}
              className="dwc-btn-primary text-xs px-3.5 py-1.5"
            >
              Accept All
            </button>
            <button
              type="button"
              onClick={() => saveChoice(false)}
              className="dwc-btn-secondary text-xs px-3.5 py-1.5"
            >
              Essential Only
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
