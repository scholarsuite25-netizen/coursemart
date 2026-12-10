export const DWC_RESEND_FROM = 'Digital Wealth Creators <samuel@digitalwealthcreators.org.ng>';
export const DWC_REPLY_TO = 'sbomotoso@gmail.com';
export const DWC_LEAD_TO = 'samuel@digitalwealthcreators.org.ng';
export const DWC_LEAD_BCC = 'sbomotoso@gmail.com';

export interface SendResendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  bcc?: string | string[];
  from?: string;
}

export interface SendResendEmailResult {
  ok: boolean;
  id?: string;
  error?: string;
}

export async function sendResendEmail(
  options: SendResendEmailOptions
): Promise<SendResendEmailResult> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) {
    return {
      ok: false,
      error: 'RESEND_API_KEY is not configured in environment variables.',
    };
  }

  const from = (process.env.EMAIL_FROM || '').trim() || options.from || DWC_RESEND_FROM;
  const toList = Array.isArray(options.to) ? options.to : [options.to];
  const bccList = options.bcc
    ? Array.isArray(options.bcc)
      ? options.bcc
      : [options.bcc]
    : undefined;

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: toList,
        ...(bccList && bccList.length > 0 ? { bcc: bccList } : {}),
        reply_to: options.replyTo || DWC_REPLY_TO,
        subject: options.subject,
        html: options.html,
        ...(options.text ? { text: options.text } : {}),
      }),
    });

    const data = (await resp.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!resp.ok) {
      return {
        ok: false,
        error: data.message || `Resend returned HTTP ${resp.status}`,
      };
    }
    return { ok: true, id: data.id };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error sending email via Resend.',
    };
  }
}

export async function sendFormNotificationEmail(params: {
  formType: string;
  payload: Record<string, unknown>;
}): Promise<SendResendEmailResult> {
  const rows = Object.entries(params.payload)
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 10px;border:1px solid #e2e8f0;font-weight:bold;">${String(k)}</td><td style="padding:6px 10px;border:1px solid #e2e8f0;">${String(v)}</td></tr>`
    )
    .join('');

  const html = `
    <div style="font-family:Arial,sans-serif;color:#0a192f;">
      <h2>New ${params.formType} Submission — Digital Wealth Creators</h2>
      <table style="border-collapse:collapse;width:100%;max-width:600px;">
        ${rows}
      </table>
      <p style="margin-top:16px;font-size:12px;color:#64748b;">
        Sent from digitalwealthcreators.org.ng · Reply directly to reach the team.
      </p>
    </div>
  `;

  return sendResendEmail({
    from: DWC_RESEND_FROM,
    to: DWC_LEAD_TO,
    bcc: DWC_LEAD_BCC,
    replyTo: DWC_REPLY_TO,
    subject: `[DWC Lead] New ${params.formType} submission`,
    html,
  });
}
