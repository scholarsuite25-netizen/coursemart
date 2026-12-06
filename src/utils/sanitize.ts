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
