export function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeEmailHeader(value: string): string {
  return String(value).replace(/[\r\n]+/g, ' ').trim();
}

/**
 * Strips HTML tags, script/style payloads, javascript: URIs, and control characters
 * from user-supplied plain text fields (signup names, search queries, checkout notes, comments).
 */
export function sanitizePlainText(raw: string, maxLength = 500): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeSearchQuery(raw: string): string {
  return sanitizePlainText(raw, 120);
}

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  'guerrillamail.com',
  'guerrillamail.info',
  '10minutemail.com',
  'yopmail.com',
  'trashmail.com',
  'sharklasers.com',
  'getnada.com',
  'throwawaymail.com',
  'fakeinbox.com',
  'dispostable.com',
  'maildrop.cc',
  'mintemail.com',
  'burnermail.io',
]);

export function isDisposableEmailDomain(email: string): boolean {
  if (typeof email !== 'string') return false;
  const parts = email.trim().toLowerCase().split('@');
  if (parts.length !== 2 || !parts[1]) return false;
  return DISPOSABLE_EMAIL_DOMAINS.has(parts[1]);
}

export function getClientDeviceFingerprint(): string {
  if (typeof window === 'undefined') return 'server';
  try {
    const existing = window.localStorage.getItem('dwc_device_fp_v1');
    if (existing) return existing;
    const raw = [
      navigator.userAgent || '',
      navigator.language || '',
      String(screen?.width || 0),
      String(screen?.height || 0),
      String(new Date().getTimezoneOffset()),
    ].join('|');
    let hash = 0;
    for (let i = 0; i < raw.length; i += 1) {
      hash = ((hash << 5) - hash + raw.charCodeAt(i)) | 0;
    }
    const fp = `dfp_${Math.abs(hash).toString(36)}`;
    window.localStorage.setItem('dwc_device_fp_v1', fp);
    return fp;
  } catch {
    return 'dfp_fallback';
  }
}
