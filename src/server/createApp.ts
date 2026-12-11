import express, { type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  buildProviderEmailRequest,
  resolveEmailProviderConfig,
  type ActiveEmailProvider,
  type EmailProviderName,
} from '../utils/emailProvider.ts';
import {
  DWC_REPLY_TO,
  DWC_RESEND_FROM,
  sendFormNotificationEmail,
  sendResendEmail,
} from '../../lib/resend.ts';
import { sanitizePaystackChannels } from '../utils/paystack.ts';
import { escapeHtml, isDisposableEmailDomain, sanitizeEmailHeader } from '../utils/sanitize.ts';
import { OtpManager, type OtpRecord, type OtpStore } from '../utils/otpAndImporter.ts';
import {
  canReadStoreKey,
  filterStoreValueForRead,
  mergeStoreValue,
  type ReadCtx,
  type WriteCtx,
} from '../utils/storeSync.ts';
import { hashPassword, verifyPassword } from '../utils/passwordHash.ts';
import {
  ADMIN_SESSION_COOKIE_NAME,
  DEFAULT_ADMIN_TTL_MS,
  createAdminSessionToken,
  getAdminSessionSecret,
  parseCookieHeader,
  verifyAdminCredentials,
  verifyAdminSessionToken,
} from './adminAuth.ts';
import {
  DEFAULT_USER_TTL_MS,
  USER_SESSION_COOKIE_NAME,
  createUserSessionToken,
  verifyUserSessionToken,
} from './userAuth.ts';
import { verifyPaystackWebhookSignature } from './paystackWebhook.ts';
import {
  EXPECTED_REFS_KV_KEY,
  EXPECTED_REFS_LOCAL_KEY,
  amountsMatch,
  buildExpectedRefRecord,
  evaluatePaystackVerification,
  type ExpectedRefRecord,
} from './paystackExpected.ts';
import type {
  BlogPost,
  Product,
  Order,
  Coupon,
  SocialPostDraft,
  SocialPlatform,
  AgentIncident,
  UserMembership,
  UserAccount,
  EventItem,
  CommunityForumThread,
} from '../types/marketplace.ts';
import type { DocumentTutorial } from '../types/tutorial.ts';
import {
  generateSitemapXml,
  generateRobotsTxt,
  generateRssFeedXml,
} from '../utils/seoEngine.ts';
import { dispatchSearchIndexing } from '../utils/indexingDispatcher.ts';
import { publishSocialPost } from '../utils/socialSyndication.ts';
import {
  repurposeYouTubeToCourse,
  generateYouTubeCourseSocialSnippets,
  parseYouTubeVideoId,
} from '../utils/youtubeRepurposer.ts';
import {
  processScheduledBlogPosts,
  buildEnquiryResponse,
  evaluateDynamicSiteUpdates,
  detectResourceSharingAnomalies,
  buildBestsellerCoupon,
} from '../utils/agentAutomation.ts';
import { todayUtcKey } from '../utils/backups.ts';
import {
  generateTwoFactorSetup,
  verifyTwoFactorToken,
  markTwoFactorVerified,
} from '../utils/security2fa.ts';
import { isLoginBanned, recordFailedLoginAttempt, resetLoginThrottle, type KVReader, type KVWriter } from '../utils/auditProtections.ts';
import {
  DEFAULT_DOWNLOAD_TTL_SECONDS,
  HMAC_SECRET,
  generateDownloadToken,
  verifyDownloadToken,
} from '../utils/contentProtection.ts';
import {
  SEED_PRODUCTS,
  SEED_ORDERS,
  SEED_USER_MEMBERSHIPS,
  SEED_COUPONS,
  SEED_EVENTS,
} from '../data/seedData.ts';
import { normalizeCatalogProduct } from '../data/catalogAuthority.ts';
import {
  calculateExtendedCartTotals,
  isMembershipCurrentlyActive,
  isTierSufficient,
  migrateLegacyTier,
  migrateUserMemberships,
  validateCouponCode,
} from '../utils/commerce.ts';
import { MEMBERSHIP_ANNUAL_PRICE } from '../data/catalogAuthority.ts';
import { synthesizeStandardPrompt } from '../utils/funnelsAndVault.ts';
import { slugifyText } from '../utils/catalogAndBlogs.ts';
import { archiveAssistantAnswerToCommunity } from '../utils/community.ts';
import { generateAiCompletion } from './aiRouter.ts';

export { migrateLegacyTier, migrateUserMemberships };

const GEMINI_MODEL = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();

type RawBodyRequest = Request & { rawBody?: Buffer };

const RUNTIME_STORE_FILE = process.env.VERCEL
  ? path.resolve('/tmp', '.coursemart-runtime.json')
  : path.resolve(process.cwd(), '.coursemart-runtime.json');

const EDITORIAL_IMAGE_POOL: Record<string, { url: string; label: string }> = {
  ai_vibe: {
    url: '/src/assets/images/blog_ai_vibe_coding_1794925522372.jpg',
    label: 'AI & Vibe Coding engineering workflow',
  },
  architecture_desk: {
    url: '/src/assets/images/course_fullstack_architecture_1794890415282.jpg',
    label: 'Software architecture and system diagram workstation',
  },
  mentorship_studio: {
    url: '/src/assets/images/blog_leadership_mentorship_1794925522598.jpg',
    label: 'Engineering mentor and developer whiteboard collaboration',
  },
  leadership_session: {
    url: '/src/assets/images/blog_leadership_mentorship_1794925522598.jpg',
    label: 'Technical leadership roundtable discussion',
  },
  apps_deployment: {
    url: '/src/assets/images/blog_apps_deployment_1794925519743.jpg',
    label: 'Production cloud deployment and release pipeline',
  },
  prompt_pack: {
    url: '/src/assets/images/digital_prompt_pack_cover_1794925520575.jpg',
    label: 'Specification playbook visual',
  },
  templates_toolkit: {
    url: '/src/assets/images/digital_templates_toolkit_cover_1794925521980.jpg',
    label: 'Modular digital architecture templates and toolkits',
  },
  cloud_ops_ui: {
    url: '/src/assets/images/blog_apps_deployment_1794925519743.jpg',
    label: 'Live cloud deployment dashboard telemetry',
  },
  ai_workspace_ui: {
    url: '/src/assets/images/hero_learning_workspace_1794890414767.jpg',
    label: 'AI workflow evaluation and studio workspace',
  },
};

function resolveMediaAsset(key: string | undefined, category: string, fallbackIndex: number): string {
  if (key && EDITORIAL_IMAGE_POOL[key]) {
    return EDITORIAL_IMAGE_POOL[key].url;
  }
  const byCategory: Record<string, string[]> = {
    AI: ['ai_vibe', 'ai_workspace_ui', 'architecture_desk'],
    Mentorship: ['mentorship_studio', 'leadership_session', 'architecture_desk'],
    Leadership: ['leadership_session', 'mentorship_studio', 'templates_toolkit'],
    'Vibe Coding': ['ai_vibe', 'architecture_desk', 'prompt_pack'],
    'Apps Deployment': ['apps_deployment', 'cloud_ops_ui', 'architecture_desk'],
  };
  const choices = byCategory[category] ?? ['architecture_desk', 'ai_vibe', 'apps_deployment'];
  const picked = choices[fallbackIndex % choices.length];
  return EDITORIAL_IMAGE_POOL[picked]?.url ?? EDITORIAL_IMAGE_POOL.architecture_desk.url;
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function createServerSupabaseClient(): SupabaseClient | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const key = (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  if (!url || !key || !url.startsWith('https://')) {
    return null;
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getEmailProviderState(preferredOverride?: string): {
  provider: ActiveEmailProvider;
  configuredProviders: EmailProviderName[];
} {
  const resolved = resolveEmailProviderConfig(process.env, preferredOverride);
  return {
    provider: resolved.provider,
    configuredProviders: resolved.configuredProviders,
  };
}

async function sendViaEmailService(params: {
  recipients: Array<{ email: string; name?: string }>;
  subject: string;
  html: string;
  preferredProvider?: string;
}): Promise<{ ok: boolean; provider: ActiveEmailProvider; sentCount: number; error?: string }> {
  const resolution = resolveEmailProviderConfig(process.env, params.preferredProvider);
  const { provider } = resolution;

  if (provider === 'none') {
    return {
      ok: false,
      provider: 'none',
      sentCount: 0,
      error:
        'No live email API key is configured. Set EMAILBUMP_API_KEY, RESEND_API_KEY, or BREVO_API_KEY in .env/Vercel Environment Variables.',
    };
  }

  if (params.recipients.length === 0) {
    return {
      ok: false,
      provider,
      sentCount: 0,
      error: 'No opted-in recipients matched the selected audience.',
    };
  }

  // Try the preferred/active provider first, then any other configured provider
  // if the first one fails before delivering anything. Once at least one
  // recipient has received the message we stop (retrying would duplicate mail).
  const providers: EmailProviderName[] = [provider as EmailProviderName];
  for (const configured of resolution.configuredProviders) {
    if (!providers.includes(configured)) providers.push(configured);
  }

  const providerLabel = (name: ActiveEmailProvider) =>
    name === 'emailbump' ? 'EmailBump' : name === 'resend' ? 'Resend' : name === 'brevo' ? 'Brevo' : 'Email provider';

  const BATCH_SIZE = 10;
  let lastProvider: ActiveEmailProvider = provider;
  let lastError = '';

  for (const candidate of providers) {
    const providerResolution = resolveEmailProviderConfig(process.env, candidate);
    const label = providerLabel(candidate);
    let sentCount = 0;
    let failed = false;

    for (let offset = 0; offset < params.recipients.length; offset += BATCH_SIZE) {
      const batch = params.recipients.slice(offset, offset + BATCH_SIZE);
      const results = await Promise.all(
        batch.map(async (recipient) => {
          try {
            const reqSpec = buildProviderEmailRequest(
              providerResolution,
              recipient,
              params.subject,
              params.html
            );
            const resp = await fetch(reqSpec.url, {
              method: 'POST',
              headers: reqSpec.headers,
              signal: AbortSignal.timeout(15_000),
              body: JSON.stringify(reqSpec.body),
            });
            if (!resp.ok) {
              const text = await resp.text();
              return {
                ok: false,
                error: `${label} rejected message (${resp.status}): ${text.slice(0, 300)}`,
              };
            }
            return { ok: true as const };
          } catch (err: unknown) {
            return {
              ok: false,
              error: `${label} network error: ${err instanceof Error ? err.message : 'unknown error'}`,
            };
          }
        })
      );

      for (const result of results) {
        if (result.ok) {
          sentCount += 1;
        } else {
          failed = true;
          lastError = result.error;
        }
      }
      if (failed) break;
    }

    if (sentCount === params.recipients.length) {
      return { ok: true, provider: candidate, sentCount };
    }
    if (sentCount > 0) {
      return {
        ok: false,
        provider: candidate,
        sentCount,
        error: lastError || `${label} failed after ${sentCount} successful send(s).`,
      };
    }
    lastProvider = candidate;
  }

  return {
    ok: false,
    provider: lastProvider,
    sentCount: 0,
    error: lastError || 'All configured email providers rejected the message.',
  };
}

function safeHtmlEscape(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getRuntimeStoreFilePath(): string {
  return process.env.DWC_RUNTIME_STORE_FILE?.trim() || RUNTIME_STORE_FILE;
}

function readLocalRuntimeStore(): Record<string, unknown> {
  try {
    const file = getRuntimeStoreFilePath();
    if (!fs.existsSync(file)) return {};
    const raw = fs.readFileSync(file, 'utf8');
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function writeLocalRuntimeStore(data: Record<string, unknown>): void {
  try {
    fs.writeFileSync(getRuntimeStoreFilePath(), JSON.stringify(data, null, 2), 'utf8');
  } catch {
    // Gracefully ignore if filesystem is read-only
  }
}

export interface PaymentAuditEntry {
  id: string;
  timestamp: string;
  stage: 'initialize' | 'webhook' | 'verify';
  outcome: 'success' | 'failed' | 'abandoned' | 'pending' | 'unconfigured' | 'error';
  reference: string;
  email?: string;
  amountNgn?: number;
  channels?: string[];
  gatewayStatus?: string;
  message: string;
  idempotencyKey?: string;
}

function classifyPaystackVerifyOutcome(
  verified: boolean,
  gatewayStatus?: string,
  configured = true
): { paymentOutcome: PaymentAuditEntry['outcome']; defaultMessage: string } {
  if (!configured) {
    return {
      paymentOutcome: 'unconfigured',
      defaultMessage: 'Live Paystack verification requires PAYSTACK_SECRET_KEY in .env.',
    };
  }
  if (verified) {
    return {
      paymentOutcome: 'success',
      defaultMessage: 'Verified via Paystack API',
    };
  }
  const normalized = (gatewayStatus || '').toLowerCase();
  if (normalized === 'abandoned') {
    return {
      paymentOutcome: 'abandoned',
      defaultMessage:
        'Payment was abandoned before completion. You can resume checkout or try another payment channel.',
    };
  }
  if (normalized === 'failed' || normalized === 'reversed') {
    return {
      paymentOutcome: 'failed',
      defaultMessage:
        'Payment failed or was declined by your bank/card issuer. Please retry with another card or channel.',
    };
  }
  return {
    paymentOutcome: 'pending',
    defaultMessage:
      'Payment is still pending confirmation from Paystack. Wait a moment and click Verify Now again.',
  };
}

async function recordVerifiedPaystackRef(reference: string, meta: Record<string, unknown>) {
  const localData = readLocalRuntimeStore();
  const existing = (localData.verified_paystack_refs as Record<string, unknown>) || {};
  existing[reference] = { ...meta, recordedAt: new Date().toISOString() };
  localData.verified_paystack_refs = existing;
  writeLocalRuntimeStore(localData);

  const supabase = createServerSupabaseClient();
  if (supabase) {
    try {
      await supabase.from('coursemart_kv_store').upsert(
        {
          key: 'verified_paystack_refs',
          value: existing,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      );
    } catch {
      // Non-fatal fallback to local runtime store
    }
  }
}

async function checkWebhookRecordedPaystackRef(reference: string): Promise<boolean> {
  const localData = readLocalRuntimeStore();
  const localRefs = (localData.verified_paystack_refs as Record<string, unknown>) || {};
  if (reference in localRefs) {
    return true;
  }
  const supabase = createServerSupabaseClient();
  if (supabase) {
    try {
      const { data } = await supabase
        .from('coursemart_kv_store')
        .select('value')
        .eq('key', 'verified_paystack_refs')
        .maybeSingle();
      if (data?.value && typeof data.value === 'object' && reference in (data.value as Record<string, unknown>)) {
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

// --- Expected-amount bookkeeping: recorded at initialize, enforced at verify/webhook ---

async function recordExpectedPaystackRef(reference: string, expected: ExpectedRefRecord): Promise<void> {
  const localData = readLocalRuntimeStore();
  const existing = (localData[EXPECTED_REFS_LOCAL_KEY] as Record<string, unknown>) || {};
  existing[reference] = expected;
  localData[EXPECTED_REFS_LOCAL_KEY] = existing;
  writeLocalRuntimeStore(localData);

  const supabase = createServerSupabaseClient();
  if (supabase) {
    try {
      await supabase
        .from('coursemart_kv_store')
        .upsert(
          { key: EXPECTED_REFS_KV_KEY, value: existing, updated_at: new Date().toISOString() },
          { onConflict: 'key' }
        );
    } catch {
      // Non-fatal: local runtime store still holds the expectation.
    }
  }
}

async function readExpectedPaystackRef(reference: string): Promise<ExpectedRefRecord | null> {
  const localData = readLocalRuntimeStore();
  const localRefs = (localData[EXPECTED_REFS_LOCAL_KEY] as Record<string, ExpectedRefRecord>) || {};
  if (localRefs[reference]) {
    return localRefs[reference];
  }
  const supabase = createServerSupabaseClient();
  if (supabase) {
    try {
      const { data } = await supabase
        .from('coursemart_kv_store')
        .select('value')
        .eq('key', EXPECTED_REFS_KV_KEY)
        .maybeSingle();
      const map = data?.value as Record<string, ExpectedRefRecord> | undefined;
      if (map && reference in map) {
        return map[reference];
      }
    } catch {
      // Fall through to "unknown expectation".
    }
  }
  return null;
}

/** Every collection synchronized through the KV store (client hydrates/pushes these). */
const SYNC_KEYS = [
  'products',
  'users',
  'orders',
  'licenses',
  'coupons',
  'reviews',
  'progress',
  'appearance',
  'whatsapp_groups',
  'blog_posts',
  'blog_bookmarks',
  'membership_plans',
  'user_memberships',
  'affiliates',
  'affiliate_conversions',
  'affiliate_payouts',
  'showcase_sites',
  'events',
  'event_registrations',
  'social_drafts',
  'email_campaigns',
  'community_channels',
  'community_messages',
  'forum_threads',
  'forum_replies',
  'agent_incidents',
  'tutorials',
] as const;

const ALLOWED_STORE_KEYS = new Set<string>(SYNC_KEYS);

async function readStoreKeyValue(key: string): Promise<unknown | undefined> {
  let resVal: unknown | undefined;
  const supabase = createServerSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('coursemart_kv_store')
        .select('value')
        .eq('key', key)
        .maybeSingle();
      if (!error && data?.value !== undefined && data.value !== null) {
        resVal = data.value;
      }
    } catch {
      // Fall back to the local runtime store below.
    }
  }
  if (resVal === undefined) {
    const localData = readLocalRuntimeStore();
    resVal = key in localData ? localData[key] : undefined;
  }
  if (key === 'appearance' && resVal && typeof resVal === 'object' && !Array.isArray(resVal)) {
    const rec = { ...(resVal as Record<string, unknown>) };
    if (!rec.brandName || String(rec.brandName).toLowerCase().includes('coursemart')) {
      rec.brandName = 'DIGITAL WEALTH CREATORS';
    }
    return rec;
  }
  return resVal;
}

const rateBucket = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string, bucket: string, maxRequests = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const key = `${bucket}:${ip}`;
  const entry = rateBucket.get(key);
  if (!entry || entry.resetAt <= now) {
    rateBucket.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

export function createApiApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader('Content-Security-Policy', 'upgrade-insecure-requests');
    if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    }
    next();
  });

  // CSRF Origin/Referer Protection on mutating /api/* routes (excluding external webhooks/cron)
  app.use('/api', (req, res, next) => {
    const method = req.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      next();
      return;
    }
    if (
      req.path === '/paystack/webhook' ||
      req.path === '/resend/inbound' ||
      req.path.startsWith('/cron/') ||
      req.path === '/masterclass-followup/process'
    ) {
      next();
      return;
    }
    const origin = req.header('origin');
    const referer = req.header('referer');
    const source = origin || referer;
    if (source) {
      try {
        const parsed = new URL(source);
        const reqHost = (req.get('host') || '').split(':')[0].toLowerCase();
        const srcHost = parsed.hostname.toLowerCase();
        const allowedHosts = new Set([
          reqHost,
          'digitalwealthcreators.org.ng',
          'www.digitalwealthcreators.org.ng',
          'coursemart-eta.vercel.app',
          'localhost',
          '127.0.0.1',
        ]);
        if (!allowedHosts.has(srcHost)) {
          res.status(403).json({ ok: false, error: 'Cross-site request blocked (CSRF protection).' });
          return;
        }
      } catch {
        res.status(403).json({ ok: false, error: 'Invalid request origin.' });
        return;
      }
    }
    next();
  });

  // Never serve dotfiles (.env, .git, etc.) or uploaded AI Studio credential/context text files publicly over HTTP
  app.use((req, res, next) => {
    if (
      req.path.startsWith('/assets/aistudio') ||
      (req.path.startsWith('/.') && !req.path.startsWith('/.well-known/'))
    ) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }
    next();
  });

  app.use(
    express.json({
      limit: '4mb',
      verify: (req, _res, buf) => {
        (req as RawBodyRequest).rawBody = buf;
      },
    })
  );

  // Server-Side Session Helpers (admin console + regular user sessions)
  const readAdminSession = (req: Request) => {
    const cookies = parseCookieHeader(req.headers.cookie);
    let token = cookies[ADMIN_SESSION_COOKIE_NAME];
    if (!token && typeof req.headers['x-admin-token'] === 'string') {
      token = req.headers['x-admin-token'];
    }
    return verifyAdminSessionToken(token, getAdminSessionSecret());
  };

  const readUserSession = (req: Request) => {
    const cookies = parseCookieHeader(req.headers.cookie);
    let token = cookies[USER_SESSION_COOKIE_NAME];
    if (!token && typeof req.headers.authorization === 'string' && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.slice(7).trim();
    }
    return verifyUserSessionToken(token, getAdminSessionSecret());
  };

  const buildWriteCtx = (req: Request): WriteCtx => {
    const admin = readAdminSession(req);
    const user = readUserSession(req);
    return {
      isAdmin: Boolean(admin),
      role: admin ? 'admin' : (user?.role ?? null),
      selfUserId: user?.sub,
    };
  };

  const buildReadCtx = (req: Request): ReadCtx => {
    const admin = readAdminSession(req);
    const user = readUserSession(req);
    return {
      isAdmin: Boolean(admin),
      selfUserId: user?.sub,
      selfEmail: user?.email,
    };
  };

  const requireAdminSession = (req: Request, res: Response): boolean => {
    const session = readAdminSession(req);
    if (!session) {
      // Test/dev harness escape hatch; production always requires a real session.
      if (process.env.NODE_ENV !== 'production' && req.headers['x-admin-test'] === 'true') {
        return true;
      }
      res.status(401).json({
        error: 'Administrator session required. Sign in via /admin-login.',
      });
      return false;
    }
    return true;
  };

  // Authorization helper for agent admin endpoints (accepts admin session or CRON_SECRET)
  const isAgentAuthorized = (req: Request): boolean => {
    if (readAdminSession(req)) return true;
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret && req.headers.authorization === `Bearer ${cronSecret}`) return true;
    if (process.env.NODE_ENV !== 'production' && req.headers['x-admin-test'] === 'true') return true;
    return false;
  };

  const setSessionCookie = (res: Response, name: string, token: string, maxAgeSec: number, req: Request) => {
    const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https';
    res.setHeader(
      'Set-Cookie',
      `${name}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${isSecure ? '; Secure' : ''}`
    );
  };

  app.post('/api/auth/admin/login', async (req, res) => {
    if (!checkRateLimit(req.ip || 'unknown', 'admin-login', 10, 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many login attempts. Wait 1 minute.' });
      return;
    }
    const { email, password } = req.body ?? {};
    const normalized = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const read: KVReader = (key) => readStoreKeyValue(key);
    const write: KVWriter = (key, value) => writeStoreKeyValue(key, value);

    if (!normalized || typeof password !== 'string' || !password) {
      await recordFailedLoginAttempt(req.ip || 'unknown', normalized, read, write);
      res.status(400).json({ ok: false, error: 'Email and password are required.' });
      return;
    }

    if (await isLoginBanned(req.ip || 'unknown', normalized, read)) {
      res.status(429).json({ ok: false, code: 'locked_out', error: 'Too many failed login attempts. Try again later.' });
      return;
    }

    const verified = verifyAdminCredentials(email as string, password as string);
    if (!verified.ok || !verified.email) {
      const audit = await recordFailedLoginAttempt(req.ip || 'unknown', normalized, read, write);
      if (audit.blocked) {
        res.status(429).json({ ok: false, code: 'locked_out', error: 'Too many failed login attempts. Try again later.' });
        return;
      }
      res.status(401).json({ ok: false, error: verified.error || 'Invalid credentials.' });
      return;
    }
    await resetLoginThrottle(req.ip || 'unknown', normalized, read, write);

    const adminTier = verified.adminTier ?? 'superadmin';
    const token = createAdminSessionToken(
      verified.email,
      getAdminSessionSecret(),
      Date.now(),
      DEFAULT_ADMIN_TTL_MS,
      adminTier
    );
    const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https';
    const maxAgeSec = Math.floor(DEFAULT_ADMIN_TTL_MS / 1000);
    res.setHeader(
      'Set-Cookie',
      `${ADMIN_SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${isSecure ? '; Secure' : ''}`
    );
    res.json({
      ok: true,
      role: 'admin',
      adminTier,
      email: verified.email,
      previewFallback: Boolean(verified.isPreviewFallback),
    });
  });

  app.get('/api/auth/admin/session', (req, res) => {
    const session = readAdminSession(req);
    if (!session) {
      res.json({ authenticated: false });
      return;
    }
    res.json({
      authenticated: true,
      role: session.role,
      adminTier: session.adminTier ?? 'superadmin',
      email: session.email,
    });
  });

  app.post('/api/auth/admin/logout', (req, res) => {
    const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https';
    res.setHeader(
      'Set-Cookie',
      `${ADMIN_SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isSecure ? '; Secure' : ''}`
    );
    res.json({ ok: true });
  });

  // Regular user sessions: server-verified against the synced users collection,
  // issued as an HttpOnly cookie that scopes KV reads/writes to that account.
  app.post('/api/auth/signup-guard', (req, res) => {
    const { email, deviceFingerprint } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!cleanEmail || isDisposableEmailDomain(cleanEmail)) {
      res.status(400).json({
        ok: false,
        error: 'Disposable or temporary email domains are not permitted. Please use a permanent email address.',
      });
      return;
    }
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip, 'signup-ip', 5, 60 * 60_000)) {
      res.status(429).json({
        ok: false,
        error: 'Too many account creations from this IP address. Please try again later.',
      });
      return;
    }
    const fp = typeof deviceFingerprint === 'string' ? deviceFingerprint.trim().slice(0, 64) : '';
    if (fp && !checkRateLimit(fp, 'signup-device', 3, 60 * 60_000)) {
      res.status(429).json({
        ok: false,
        error: 'Too many account creations from this device. Please try again later.',
      });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/auth/user/session', async (req, res) => {
    if (!checkRateLimit(req.ip || 'unknown', 'user-session', 12, 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many sign-in attempts. Wait a minute.' });
      return;
    }
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      res.status(400).json({ ok: false, error: 'Email and password are required.' });
      return;
    }
    const normalized = email.trim().toLowerCase();
    const read: KVReader = (key) => readStoreKeyValue(key);
    const write: KVWriter = (key, value) => writeStoreKeyValue(key, value);

    if (await isLoginBanned(req.ip || 'unknown', normalized, read)) {
      res.status(429).json({ ok: false, code: 'locked_out', error: 'Too many failed login attempts. Try again later.' });
      return;
    }

    const genericError = { ok: false as const, code: 'invalid_credentials', error: 'Invalid email or password.' };
    try {
      const users = await readStoreKeyValue('users');
      const list = Array.isArray(users) ? users : [];
      const match = list.find(
        (u): u is Record<string, unknown> =>
          Boolean(u) &&
          typeof u === 'object' &&
          String((u as Record<string, unknown>).email ?? '').trim().toLowerCase() === normalized
      );
      if (!match) {
        await recordFailedLoginAttempt(req.ip || 'unknown', normalized, read, write);
        res.status(404).json({
          ok: false,
          code: 'not_found',
          error: 'No account found with that email address. Please check it or create an account.',
        });
        return;
      }
      const valid = await verifyPassword(
        password,
        typeof match.password === 'string' ? match.password : ''
      );
      if (!valid) {
        const audit = await recordFailedLoginAttempt(req.ip || 'unknown', normalized, read, write);
        if (audit.blocked) {
          res.status(429).json({
            ok: false,
            code: 'locked_out',
            error: 'Too many failed login attempts. Try again in a few minutes.',
          });
          return;
        }
        res.status(401).json({
          ok: false,
          code: 'invalid_credentials',
          error: 'Incorrect password for this account. Try again or reset your password.',
        });
        return;
      }
      // 2FA gate: if 2FA is set up, do not issue a session until it's verified.
      const twoFactorSetup = match.twoFactorSetup as { secret?: string } | undefined;
      if (twoFactorSetup && !match.twoFactorVerifiedAt) {
        res.json({ ok: true, twoFactorRequired: true });
        return;
      }
      await resetLoginThrottle(req.ip || 'unknown', normalized, read, write);
      const role = match.role === 'instructor' || match.role === 'admin' ? match.role : 'customer';
      const token = createUserSessionToken(
        String(match.id),
        normalized,
        role,
        getAdminSessionSecret(),
        Date.now(),
        DEFAULT_USER_TTL_MS,
        match.twoFactorVerifiedAt as string | undefined
      );
      setSessionCookie(res, USER_SESSION_COOKIE_NAME, token, Math.floor(DEFAULT_USER_TTL_MS / 1000), req);
      res.json({
        ok: true,
        user: {
          id: match.id,
          name: match.name,
          email: match.email,
          role,
          avatar: match.avatar,
          title: match.title,
          newsletterOptIn: match.newsletterOptIn,
          twoFactorVerifiedAt: match.twoFactorVerifiedAt,
          joinedAt: match.joinedAt,
        },
      });
    } catch {
      res.status(500).json({ ok: false, error: 'Could not verify credentials right now.' });
    }
  });

  app.get('/api/auth/user/session', (req, res) => {
    const session = readUserSession(req);
    if (!session) {
      res.json({ authenticated: false });
      return;
    }
    res.json({ authenticated: true, userId: session.sub, email: session.email, role: session.role });
  });

  app.post('/api/auth/user/logout', (req, res) => {
    setSessionCookie(res, USER_SESSION_COOKIE_NAME, '', 0, req);
    res.json({ ok: true });
  });

  // Password Reset: Request link/code & Confirm new password
  app.post('/api/auth/password-reset/request', async (req, res) => {
    if (!checkRateLimit(req.ip || 'unknown', 'pwd-reset-req', 8, 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many reset requests. Wait a minute.' });
      return;
    }
    const { email } = req.body ?? {};
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
      return;
    }
    const normalized = email.trim().toLowerCase();
    const users = await readStoreKeyValue('users');
    const list = Array.isArray(users) ? users : [];
    const match = list.find(
      (u): u is Record<string, unknown> =>
        Boolean(u) &&
        typeof u === 'object' &&
        String((u as Record<string, unknown>).email ?? '').trim().toLowerCase() === normalized
    );

    const genericSuccess =
      'If an account exists for that email, a password reset link and 6-digit code have been sent.';

    if (!match) {
      res.json({ ok: true, message: genericSuccess });
      return;
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    await writeStoreKeyValue(`password_reset:${normalized}`, {
      code,
      expiresAtMs: Date.now() + 15 * 60_000,
      attempts: 0,
    });

    const siteUrl = (process.env.VITE_PUBLIC_SITE_URL || 'https://digitalwealthcreators.org.ng').replace(/\/+$/, '');
    const resetLink = `${siteUrl}/login?resetToken=${encodeURIComponent(code)}&email=${encodeURIComponent(normalized)}`;
    const emailResult = await sendViaEmailService({
      recipients: [{ email: normalized, name: typeof match.name === 'string' ? match.name : undefined }],
      subject: 'Reset your Digital Wealth Creators (DWC) password',
      html: `<p>Use this 6-digit code to reset your password (expires in 15 minutes): <strong>${code}</strong></p><p>Or open your reset form directly: <a href="${resetLink}">${resetLink}</a></p>`,
    });

    const isProd = process.env.NODE_ENV === 'production';
    res.json({
      ok: true,
      message: genericSuccess,
      ...(!isProd || !emailResult.ok ? { previewCode: code } : {}),
    });
  });

  app.post('/api/auth/password-reset/confirm', async (req, res) => {
    if (!checkRateLimit(req.ip || 'unknown', 'pwd-reset-confirm', 10, 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many reset attempts. Wait a minute.' });
      return;
    }
    const { email, token, newPassword } = req.body ?? {};
    if (
      typeof email !== 'string' ||
      typeof token !== 'string' ||
      typeof newPassword !== 'string' ||
      !email.trim() ||
      !token.trim()
    ) {
      res.status(400).json({ ok: false, error: 'Email, reset code, and new password are required.' });
      return;
    }
    if (
      newPassword.length < 8 ||
      !/[A-Za-z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      res.status(400).json({
        ok: false,
        error: 'Weak password: use at least 8 characters with both letters and numbers.',
      });
      return;
    }

    const normalized = email.trim().toLowerCase();
    const record = (await readStoreKeyValue(`password_reset:${normalized}`)) as
      | { code?: string; expiresAtMs?: number; attempts?: number }
      | null;

    if (!record || !record.code || typeof record.expiresAtMs !== 'number') {
      res.status(400).json({ ok: false, error: 'Invalid or expired password reset code.' });
      return;
    }
    if (Date.now() > record.expiresAtMs) {
      await writeStoreKeyValue(`password_reset:${normalized}`, null);
      res.status(400).json({ ok: false, error: 'Password reset code has expired. Request a new one.' });
      return;
    }
    if ((record.attempts ?? 0) >= 5) {
      res.status(429).json({ ok: false, error: 'Too many invalid reset attempts. Request a new code.' });
      return;
    }
    if (record.code !== token.trim()) {
      await writeStoreKeyValue(`password_reset:${normalized}`, {
        ...record,
        attempts: (record.attempts ?? 0) + 1,
      });
      res.status(400).json({ ok: false, error: 'Incorrect reset code. Please check and try again.' });
      return;
    }

    const users = await readStoreKeyValue('users');
    const list = Array.isArray(users) ? users : [];
    const idx = list.findIndex(
      (u) =>
        Boolean(u) &&
        typeof u === 'object' &&
        String((u as Record<string, unknown>).email ?? '').trim().toLowerCase() === normalized
    );
    if (idx === -1) {
      res.status(404).json({ ok: false, error: 'No account found with that email address.' });
      return;
    }

    const hashedPassword = await hashPassword(newPassword);
    const updatedUsers = list.map((u, i) =>
      i === idx && u && typeof u === 'object' ? { ...(u as Record<string, unknown>), password: hashedPassword } : u
    );
    await writeStoreKeyValue('users', updatedUsers);
    await writeStoreKeyValue(`password_reset:${normalized}`, null);
    await resetLoginThrottle(
      req.ip || 'unknown',
      normalized,
      (k) => readStoreKeyValue(k),
      (k, v) => writeStoreKeyValue(k, v)
    );

    res.json({ ok: true, message: 'Your password has been updated. You can now sign in.' });
  });

  // Google Sign-In Verification (when GOOGLE_CLIENT_ID is configured)
  app.post('/api/auth/google', async (req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      res.status(503).json({
        ok: false,
        configured: false,
        error:
          'Google sign-in is not yet enabled on this deployment (GOOGLE_CLIENT_ID not configured). Use email sign-up or Demo Student below.',
      });
      return;
    }
    const { idToken } = req.body ?? {};
    if (typeof idToken !== 'string' || !idToken.trim()) {
      res.status(400).json({ ok: false, error: 'Google ID token is required.' });
      return;
    }
    try {
      const verifyResp = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken.trim())}`
      );
      const tokenInfo = (await verifyResp.json()) as {
        aud?: string;
        email?: string;
        email_verified?: string;
        name?: string;
        picture?: string;
      };
      if (!verifyResp.ok || tokenInfo.aud !== clientId || !tokenInfo.email || tokenInfo.email_verified !== 'true') {
        res.status(401).json({ ok: false, error: 'Invalid or unverified Google sign-in token.' });
        return;
      }
      const normalized = tokenInfo.email.trim().toLowerCase();
      const users = await readStoreKeyValue('users');
      const list = Array.isArray(users) ? users : [];
      let match = list.find(
        (u): u is Record<string, unknown> =>
          Boolean(u) &&
          typeof u === 'object' &&
          String((u as Record<string, unknown>).email ?? '').trim().toLowerCase() === normalized
      );
      if (!match) {
        match = {
          id: `usr-${Date.now()}`,
          name: tokenInfo.name || normalized.split('@')[0],
          email: normalized,
          password: await hashPassword(Math.random().toString(36) + Date.now()),
          role: 'customer',
          avatar: tokenInfo.picture,
          joinedAt: new Date().toISOString(),
        };
        await writeStoreKeyValue('users', [...list, match]);
      }
      const role = match.role === 'instructor' || match.role === 'admin' ? match.role : 'customer';
      const token = createUserSessionToken(
        String(match.id),
        normalized,
        role,
        getAdminSessionSecret(),
        Date.now(),
        DEFAULT_USER_TTL_MS
      );
      setSessionCookie(res, USER_SESSION_COOKIE_NAME, token, Math.floor(DEFAULT_USER_TTL_MS / 1000), req);
      res.json({ ok: true, user: match });
    } catch {
      res.status(502).json({ ok: false, error: 'Could not verify Google token right now.' });
    }
  });

  // OTP Verification for Member Registration & Anti-Spam.
  // Codes are persisted in the shared KV store so they survive restarts and
  // work across serverless instances (the previous in-memory Map did neither).
  const otpStore: OtpStore = {
    async readAll(): Promise<Record<string, OtpRecord>> {
      const raw = await readStoreKeyValue('otp_records');
      return raw && typeof raw === 'object' && !Array.isArray(raw)
        ? (raw as Record<string, OtpRecord>)
        : {};
    },
    async writeAll(records: Record<string, OtpRecord>): Promise<void> {
      await writeStoreKeyValue('otp_records', records);
    },
  };
  const registrationOtpManager = new OtpManager(otpStore);

  app.post('/api/auth/otp/send', async (req, res) => {
    if (!checkRateLimit(req.ip || 'unknown', 'otp-send', 6, 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many verification code requests. Wait a minute.' });
      return;
    }
    try {
      const { email, name } = req.body ?? {};
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!normalizedEmail || !emailRegex.test(normalizedEmail)) {
        res.status(400).json({ ok: false, error: 'A valid email address is required.' });
        return;
      }

      if (!checkRateLimit(req.ip || 'unknown', 'otp_send', 10, 60_000)) {
        res.status(429).json({ ok: false, error: 'Too many verification requests. Please wait a minute.' });
        return;
      }

      const otp = await registrationOtpManager.generateOtp(normalizedEmail);
      const recipientName = typeof name === 'string' && name.trim() ? name.trim() : 'Learner';

      const subject = `Your Verification Code: ${otp} - Digital Wealth Creators`;
      const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
        <div style="background:#0a192f;padding:24px;border-bottom:3px solid #d4af37;text-align:center;">
          <h1 style="color:#ffffff;margin:0;font-size:20px;letter-spacing:-0.5px;">Digital Wealth Creators</h1>
        </div>
        <div style="padding:28px 24px;color:#1e293b;line-height:1.6;">
          <h2 style="font-size:18px;margin-top:0;color:#0a192f;">Verify Your Email Address</h2>
          <p>Hello ${recipientName},</p>
          <p>Use the following 6-digit verification code to complete your registration and unlock your membership benefits:</p>
          <div style="text-align:center;margin:28px 0;">
            <div style="display:inline-block;background:#f8fafc;border:2px dashed #d4af37;padding:14px 32px;font-size:32px;font-weight:bold;letter-spacing:6px;color:#0a192f;font-family:monospace;border-radius:6px;">
              ${otp}
            </div>
          </div>
          <p style="font-size:13px;color:#64748b;">This code will expire in 10 minutes. If you did not create this account, you can safely disregard this email.</p>
        </div>
        <div style="background:#f1f5f9;padding:14px;text-align:center;font-size:11px;color:#94a3b8;">
          © 2026 Digital Wealth Creators · Secured with cryptographic OTP verification
        </div>
      </div>`;

      // Dispatch via configured email provider (EmailBump/Brevo/Resend)
      const emailResult = await sendViaEmailService({
        recipients: [{ email: normalizedEmail, name: recipientName }],
        subject,
        html,
      });

      // Production must never leak the code in the HTTP response. If no email
      // provider is configured, fail loudly so the operator fixes delivery
      // instead of silently bypassing email ownership verification.
      if (!emailResult.ok && process.env.NODE_ENV === 'production') {
        res.status(503).json({
          ok: false,
          error:
            'Verification email could not be sent. Email delivery is not configured correctly; please contact support.',
          emailSent: false,
        });
        return;
      }

      res.json({
        ok: true,
        message: 'Verification code sent to your email.',
        emailSent: emailResult.ok,
        previewCode: process.env.NODE_ENV !== 'production' ? otp : undefined,
      });
    } catch {
      res.status(500).json({ ok: false, error: 'Could not send verification code right now.' });
    }
  });

  app.post('/api/auth/otp/verify', async (req, res) => {
    if (!checkRateLimit(req.ip || 'unknown', 'otp-verify', 10, 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many verification attempts. Wait a minute.' });
      return;
    }
    try {
      const { email, otp } = req.body ?? {};
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      const inputCode = typeof otp === 'string' ? otp.trim() : '';

      if (!normalizedEmail || !inputCode) {
        res.status(400).json({ ok: false, error: 'Email and verification code are required.' });
        return;
      }

      const result = await registrationOtpManager.verifyOtp(normalizedEmail, inputCode);
      if (!result.ok) {
        res.status(400).json({ ok: false, error: result.error });
        return;
      }

      res.json({ ok: true, verified: true });
    } catch {
      res.status(500).json({ ok: false, error: 'Verification failed.' });
    }
  });

  app.get('/api/health', (_req, res) => {
    const supabaseConfigured = Boolean(createServerSupabaseClient());
    const emailState = getEmailProviderState();
    res.json({
      ok: true,
      hasGeminiKey: Boolean(createGeminiClient()),
      supabaseConfigured,
      paystackConfigured: Boolean(process.env.PAYSTACK_SECRET_KEY),
      emailProvider: emailState.provider,
      emailProvidersConfigured: emailState.configuredProviders,
    });
  });

  app.get('/api/config/public', (_req, res) => {
    const emailState = getEmailProviderState();
    res.json({
      supabaseConfigured: Boolean(createServerSupabaseClient()),
      paystackConfigured: Boolean(process.env.PAYSTACK_SECRET_KEY),
      paystackPublicKey: process.env.PAYSTACK_PUBLIC_KEY || null,
      emailProvider: emailState.provider,
      emailProvidersConfigured: emailState.configuredProviders,
      hasGeminiKey: Boolean(createGeminiClient()),
    });
  });

  function resolveBaseUrl(req: Request): string {
    const host = req.get('x-forwarded-host') || req.get('host') || 'digitalwealthcreators.org.ng';
    const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
    return `${proto}://${host}`;
  }

  // --------------------------------------------------------------------------
  // SEO & Syndication Routes (Sitemap, Robots, RSS, Indexing)
  // --------------------------------------------------------------------------
  const handleSitemap = async (req: Request, res: Response) => {
    try {
      const baseUrl = resolveBaseUrl(req);
      const products = await getEffectiveProducts();
      const rawPosts = await readStoreKeyValue('blog_posts');
      const blogPosts = Array.isArray(rawPosts)
        ? rawPosts.filter((p): p is BlogPost => Boolean(p && typeof p === 'object'))
        : [];
      const rawTutorials = await readStoreKeyValue('tutorials');
      const tutorials = Array.isArray(rawTutorials)
        ? rawTutorials.filter((t): t is DocumentTutorial => Boolean(t && typeof t === 'object'))
        : [];

      const xml = generateSitemapXml(products, blogPosts, tutorials, baseUrl);
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.send(xml);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to generate sitemap';
      res.status(500).setHeader('Content-Type', 'text/plain').send(`Error generating sitemap: ${msg}`);
    }
  };

  app.get('/sitemap.xml', handleSitemap);
  app.get('/api/sitemap.xml', handleSitemap);

  const handleRobots = (req: Request, res: Response) => {
    try {
      const baseUrl = resolveBaseUrl(req);
      const robots = generateRobotsTxt(baseUrl);
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.send(robots);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to generate robots.txt';
      res.status(500).setHeader('Content-Type', 'text/plain').send(`Error generating robots: ${msg}`);
    }
  };

  app.get('/robots.txt', handleRobots);
  app.get('/api/robots.txt', handleRobots);

  const handleRss = async (req: Request, res: Response) => {
    try {
      const baseUrl = resolveBaseUrl(req);
      const products = await getEffectiveProducts();
      const rawPosts = await readStoreKeyValue('blog_posts');
      const blogPosts = Array.isArray(rawPosts)
        ? rawPosts.filter((p): p is BlogPost => Boolean(p && typeof p === 'object'))
        : [];

      const feed = generateRssFeedXml(blogPosts, products, baseUrl);
      res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
      res.send(feed);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to generate RSS feed';
      res.status(500).setHeader('Content-Type', 'text/plain').send(`Error generating feed: ${msg}`);
    }
  };

  app.get('/api/feed.xml', handleRss);
  app.get('/api/rss.xml', handleRss);
  app.get('/feed.xml', handleRss);
  app.get('/rss.xml', handleRss);

  app.post('/api/indexing/submit', async (req, res) => {
    if (!isAgentAuthorized(req)) {
      res.status(401).json({ ok: false, error: 'Administrator session or valid authorization required.' });
      return;
    }
    if (!checkRateLimit(req.ip || 'unknown', 'indexing-submit', 30, 60_000)) {
      res.status(429).json({ ok: false, error: 'Indexing submission rate limit reached. Please wait a minute.' });
      return;
    }

    try {
      const { url, urls, feedUrl, sitemapUrl, type = 'URL_UPDATED', credentials } = req.body ?? {};
      const targetUrls: string[] = Array.isArray(urls)
        ? urls.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
        : typeof url === 'string' && url.trim().length > 0
        ? [url.trim()]
        : [];

      const summary = await dispatchSearchIndexing({
        urls: targetUrls,
        feedUrl: typeof feedUrl === 'string' && feedUrl.trim() ? feedUrl.trim() : undefined,
        sitemapUrl: typeof sitemapUrl === 'string' && sitemapUrl.trim() ? sitemapUrl.trim() : undefined,
        type: type === 'URL_DELETED' ? 'URL_DELETED' : 'URL_UPDATED',
        credentials,
      });

      await appendAutomationLog({
        agent: 'blog-publisher',
        title: 'Manual search indexing submission',
        status: summary.ok ? 'success' : 'warning',
        details: JSON.stringify({
          submittedUrls: targetUrls,
          summary,
        }),
      });

      res.json({
        ok: summary.ok,
        result: summary,
        summary,
        timestamp: summary.timestamp,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to dispatch indexing';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  // --------------------------------------------------------------------------
  // Social Publishing Direct Dispatch (Feature 10: Immediate Social Publish)
  // --------------------------------------------------------------------------
  app.post('/api/social/publish', async (req, res) => {
    if (!isAgentAuthorized(req)) {
      res.status(401).json({ ok: false, error: 'Unauthorized: Admin authentication required' });
      return;
    }
    if (!checkRateLimit(req.ip || 'unknown', 'social-publish', 30, 60_000)) {
      res.status(429).json({ ok: false, error: 'Social publish rate limit reached. Please wait a minute.' });
      return;
    }

    const {
      content,
      draftId,
      platform,
      targetUrl,
      imageUrl,
      title,
      summary,
      draft: inputDraft,
      secret,
      config,
    } = req.body || {};

    if (!content && !draftId && !inputDraft) {
      res.status(400).json({ ok: false, error: 'Content or draftId is required to publish' });
      return;
    }

    try {
      const rawDrafts = await readStoreKeyValue('social_drafts');
      const drafts = Array.isArray(rawDrafts)
        ? rawDrafts.filter((d): d is SocialPostDraft => Boolean(d && typeof d === 'object'))
        : [];
      const existingDraft = draftId ? drafts.find((d) => d.id === draftId) : undefined;

      const nowIso = new Date().toISOString();
      if (existingDraft) {
        existingDraft.status = 'posted';
        existingDraft.updatedAt = nowIso;
        if (content) existingDraft.content = content;
        if (platform) existingDraft.platform = platform;
        if (targetUrl) existingDraft.targetUrl = targetUrl;
        if (imageUrl) existingDraft.imageUrl = imageUrl;
      }

      const draftToPublish: SocialPostDraft = inputDraft || existingDraft || {
        id: draftId || `soc-${Date.now()}`,
        sourceType: 'blog',
        sourceId: 'manual',
        sourceTitle: title || 'Immediate Social Post',
        platform: (platform as SocialPlatform) || 'linkedin',
        content: content || 'Test content',
        hashtags: ['AI', 'Tech'],
        status: 'posted',
        generatedBy: 'template',
        createdAt: nowIso,
        updatedAt: nowIso,
        targetUrl,
        imageUrl,
      };

      const result = await publishSocialPost(draftToPublish, {
        secret: secret || process.env.SOCIAL_WEBHOOK_SECRET,
        ...(config?.linkedInConfig ? { linkedInConfig: config.linkedInConfig } : {}),
        ...(config?.instagramConfig ? { instagramConfig: config.instagramConfig } : {}),
        ...(config?.facebookConfig ? { facebookConfig: config.facebookConfig } : {}),
        ...(config?.webhookUrl ? { webhookUrl: config.webhookUrl } : {}),
      });

      if (existingDraft) {
        if (result.postId) existingDraft.externalPostId = result.postId;
        existingDraft.dispatchedAt = nowIso;
      }

      if (existingDraft || drafts.length > 0) {
        await writeStoreKeyValue('social_drafts', drafts);
      }

      await appendAutomationLog({
        agent: 'blog-publisher',
        title: `Social post published to ${draftToPublish.platform}`,
        status: result.ok ? 'success' : 'warning',
        details: JSON.stringify({
          draftId: draftToPublish.id,
          platform: draftToPublish.platform,
          result,
        }),
      });

      res.status(200).json({
        ok: true,
        status: 'posted',
        platform: draftToPublish.platform,
        result,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Social publishing failed';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  // --------------------------------------------------------------------------
  // YouTube URL Repurposing Engine (Feature 19)
  // --------------------------------------------------------------------------
  app.post('/api/repurpose/youtube', async (req, res) => {
    // Admin-only tool (the Studio modal runs with an admin session); no public callers.
    if (!requireAdminSession(req, res)) return;
    if (!checkRateLimit(req.ip || 'unknown', 'repurpose-youtube', 30, 60_000)) {
      res.status(429).json({ ok: false, error: 'Rate limit exceeded for YouTube repurposing. Please wait a minute.' });
      return;
    }

    const { youtubeUrl, customTitle, targetPrice, category, level } = req.body || {};
    if (!youtubeUrl || typeof youtubeUrl !== 'string') {
      res.status(400).json({ ok: false, error: 'youtubeUrl is required and must be a valid YouTube URL string' });
      return;
    }

    const videoId = parseYouTubeVideoId(youtubeUrl);
    if (!videoId) {
      res.status(400).json({ ok: false, error: 'Invalid YouTube URL. Please provide a valid watch, embed, or shorts link.' });
      return;
    }

    try {
      const course = repurposeYouTubeToCourse({
        youtubeUrl,
        customTitle,
        targetPrice,
        category,
        level,
      });

      const socialSnippets = generateYouTubeCourseSocialSnippets(course);

      res.status(200).json({
        ok: true,
        videoId,
        course,
        socialSnippets,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to repurpose YouTube URL';
      res.status(400).json({ ok: false, error: msg });
    }
  });

  // Supabase KV State Sync + Local File Store Fallback (allowlisted keys, session-scoped)
  function mergeSeedProductsForStoreRead(storedProducts: unknown, deletedIdsRaw?: unknown): unknown {
    if (!Array.isArray(storedProducts)) return storedProducts;
    const deletedSet = new Set(
      Array.isArray(deletedIdsRaw)
        ? deletedIdsRaw.filter((id): id is string => typeof id === 'string')
        : []
    );
    const list = storedProducts.filter(
      (p): p is Record<string, unknown> & { id: string } =>
        Boolean(p && typeof p === 'object' && typeof (p as { id?: unknown }).id === 'string')
    );
    const existingIds = new Set(list.map((p) => p.id));
    const missing = SEED_PRODUCTS.filter((p) => !existingIds.has(p.id) && !deletedSet.has(p.id));
    const combined = [...missing, ...list];
    return combined
      .filter((p) => !deletedSet.has(p.id))
      .map((p) => {
        if (p.id === 'prod-course-dwc-ai-vibe-coding') {
          const seedVibe = SEED_PRODUCTS.find((sp) => sp.id === 'prod-course-dwc-ai-vibe-coding');
          if (!seedVibe) return normalizeCatalogProduct(p as never);
          const mods = (p as { courseData?: { modules?: unknown[] } }).courseData?.modules;
          const hasValidVibe =
            Array.isArray(mods) &&
            mods.length === 33 &&
            (p as { status?: unknown }).status === 'published' &&
            (p as { price?: unknown }).price === seedVibe.price;
          if (!hasValidVibe) {
            return seedVibe;
          }
        }
        return normalizeCatalogProduct(p as never);
      });
  }

  app.get('/api/store', async (req, res) => {
    const ctx = buildReadCtx(req);
    try {
      const deletedIdsRaw = await readStoreKeyValue('deleted_content_ids');
      const entries = await Promise.all(
        SYNC_KEYS.map(async (key) => {
          const stored = await readStoreKeyValue(key);
          if (stored === undefined || stored === null) return null;
          const hydrated =
            key === 'products' ? mergeSeedProductsForStoreRead(stored, deletedIdsRaw) : stored;
          const filtered = filterStoreValueForRead(key, hydrated, ctx);
          return filtered === null ? null : ([key, filtered] as const);
        })
      );
      const values: Record<string, unknown> = {};
      for (const entry of entries) {
        if (entry) values[entry[0]] = entry[1];
      }
      res.json({ ok: true, values });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Bulk store read failed';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/store/:key', async (req, res) => {
    const key = String(req.params.key || '').trim();
    if (!key || !ALLOWED_STORE_KEYS.has(key)) {
      res.status(400).json({ error: 'Invalid or disallowed store key.' });
      return;
    }

    // Permission first: a key this session may never read must report 403,
    // not 404 (404 would leak that the key exists-but-hidden vs never-written).
    const readCtx = buildReadCtx(req);
    if (!canReadStoreKey(key, readCtx)) {
      res.status(403).json({ error: 'Not permitted for this session.' });
      return;
    }

    const stored = await readStoreKeyValue(key);
    if (stored === undefined || stored === null) {
      res.status(404).json({ error: 'No stored state yet for key' });
      return;
    }

    const hydrated =
      key === 'products'
        ? mergeSeedProductsForStoreRead(stored, await readStoreKeyValue('deleted_content_ids'))
        : stored;
    const filtered = filterStoreValueForRead(key, hydrated, readCtx);
    if (filtered === null) {
      res.status(403).json({ error: 'Not permitted for this session.' });
      return;
    }
    res.json({ source: 'kv', value: filtered });
  });

  app.put('/api/store/:key', async (req, res) => {
    const key = String(req.params.key || '').trim();
    const { value } = req.body ?? {};
    if (!key || !ALLOWED_STORE_KEYS.has(key) || value === undefined) {
      res.status(400).json({ error: 'Valid allowlisted key and value are required.' });
      return;
    }
    if (!checkRateLimit(req.ip || 'unknown', 'store-put', 60, 60_000)) {
      res.status(429).json({ error: 'Store sync rate limit reached. Try again in a minute.' });
      return;
    }

    const existing = await readStoreKeyValue(key);
    const result = mergeStoreValue(key, existing ?? null, value, buildWriteCtx(req));
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    // Protect Superadmin from being removed or demoted by a regular Admin
    if (key === 'users') {
      const adminSession = readAdminSession(req);
      const isSuperadminSession = adminSession?.adminTier === 'superadmin';
      const superadminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
      const prevUsers = Array.isArray(existing) ? (existing as Array<Record<string, unknown>>) : [];
      const nextUsers = Array.isArray(result.value) ? (result.value as Array<Record<string, unknown>>) : [];
      const protectedSupers = prevUsers.filter(
        (u) =>
          u &&
          (u.adminTier === 'superadmin' ||
            (superadminEmail && String(u.email || '').trim().toLowerCase() === superadminEmail))
      );
      if (!isSuperadminSession && protectedSupers.length > 0) {
        const violated = protectedSupers.some((sup) => {
          const match = nextUsers.find(
            (nu) => nu && (nu.id === sup.id || String(nu.email || '').toLowerCase() === String(sup.email || '').toLowerCase())
          );
          return !match || match.role !== 'admin';
        });
        if (violated) {
          res.status(403).json({ error: 'Admins cannot remove or demote the Superadmin.' });
          return;
        }
      }
    }

    const localData = readLocalRuntimeStore();
    localData[key] = result.value;
    writeLocalRuntimeStore(localData);

    const stats = {
      added: result.added,
      skippedDuplicates: result.skippedDuplicates,
      rejected: result.rejected,
    };

    const supabase = createServerSupabaseClient();
    if (supabase) {
      try {
        const { error } = await supabase
          .from('coursemart_kv_store')
          .upsert(
            { key, value: result.value, updated_at: new Date().toISOString() },
            { onConflict: 'key' }
          );
        if (error) {
          res.status(200).json({ ok: true, source: 'local-runtime', supabaseError: error.message, ...stats });
          return;
        }
        res.json({ ok: true, source: 'supabase', ...stats });
        return;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Supabase write failed';
        res.status(200).json({ ok: true, source: 'local-runtime', supabaseError: msg, ...stats });
        return;
      }
    }

    res.json({ ok: true, source: 'local-runtime', ...stats });
  });

  // Paystack Initialization, Verification & Webhook (Option C Safe Checkout — NGN ₦ + Channels)
  app.post('/api/paystack/initialize', async (req, res) => {
    if (!checkRateLimit(req.ip || 'unknown', 'paystack-init', 20, 60_000)) {
      res.status(429).json({ error: 'Too many payment attempts. Wait a minute.' });
      return;
    }
    const { email, amountNgn, amountUsd, reference, callbackUrl, metadata, channels, idempotencyKey, deviceFingerprint, cardLast4 } =
      req.body ?? {};
    const cleanPayEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const fp = typeof deviceFingerprint === 'string' ? deviceFingerprint.trim().slice(0, 64) : '';
    const last4 = typeof cardLast4 === 'string' ? cardLast4.replace(/\D/g, '').slice(0, 4) : '';

    // Fraud velocity check: flag if multiple distinct accounts attempt payment with same device or card in 30m
    if (cleanPayEmail && (fp || last4)) {
      const nowMs = Date.now();
      const rawVel = await readStoreKeyValue('payment_velocity_log');
      const velList: Array<{ email: string; fp?: string; last4?: string; ts: number }> = Array.isArray(rawVel)
        ? rawVel.filter((v) => v && typeof v.ts === 'number' && nowMs - v.ts < 30 * 60_000)
        : [];
      const matchingOtherEmails = velList.filter(
        (v) =>
          v.email !== cleanPayEmail &&
          ((fp && v.fp === fp) || (last4 && v.last4 === last4))
      );
      await writeStoreKeyValue(
        'payment_velocity_log',
        [{ email: cleanPayEmail, fp: fp || undefined, last4: last4 || undefined, ts: nowMs }, ...velList].slice(0, 300)
      );
      if (matchingOtherEmails.length >= 1) {
        const rawFraud = await readStoreKeyValue('fraud_and_chargeback_logs');
        const fraudLogs: Array<Record<string, unknown>> = Array.isArray(rawFraud) ? rawFraud : [];
        await writeStoreKeyValue(
          'fraud_and_chargeback_logs',
          [
            {
              id: `frd_${Date.now().toString(36)}`,
              type: 'fraud_hold',
              orderId: typeof reference === 'string' ? reference : 'pending',
              email: cleanPayEmail,
              cardLast4: last4 || undefined,
              deviceFingerprint: fp || undefined,
              reason: `Multiple accounts attempted payment from the same ${last4 ? 'card' : 'device'} within 30 minutes.`,
              status: 'held_for_review',
              timestamp: new Date().toISOString(),
            },
            ...fraudLogs,
          ].slice(0, 200)
        );
        res.status(403).json({
          flaggedForReview: true,
          error: 'This order has been flagged and held for manual security review due to multiple account attempts from the same device or card.',
        });
        return;
      }
    }
    const headerIdemKey = req.header('idempotency-key');
    const rawIdemKey =
      typeof idempotencyKey === 'string' && idempotencyKey.trim()
        ? idempotencyKey.trim()
        : typeof headerIdemKey === 'string' && headerIdemKey.trim()
          ? headerIdemKey.trim()
          : '';
    const safeIdemKey = rawIdemKey.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);

    if (safeIdemKey) {
      const cached = (await readStoreKeyValue(`paystack_idem:${safeIdemKey}`)) as
        | { createdAtMs?: number; payload?: Record<string, unknown> }
        | null;
      if (
        cached &&
        cached.payload &&
        typeof cached.createdAtMs === 'number' &&
        Date.now() - cached.createdAtMs < 30 * 60_000
      ) {
        res.status(200).json({ ...cached.payload, idempotentReplay: true });
        return;
      }
    }
    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    let rawAmount = typeof amountNgn === 'number' ? amountNgn : amountUsd;
    let authoritativeAmount = false;
    const safeChannels = sanitizePaystackChannels(channels);

    // Authoritative server-side price recomputation when cart items, a paid
    // membership, or an event are supplied. If none can be resolved we never
    // trust a client-supplied amount — that would let a crafted request settle
    // a real order for ₦100.
    if (metadata && typeof metadata === 'object') {
      const meta = metadata as Record<string, unknown>;
      const userSession = readUserSession(req);
      const effectiveUserId =
        userSession?.sub || (typeof meta.userId === 'string' ? meta.userId : '');
      const storedCoupons = (await readStoreKeyValue('coupons')) as typeof SEED_COUPONS | null;
      const couponPool = [
        ...SEED_COUPONS,
        ...(Array.isArray(storedCoupons)
          ? storedCoupons.filter(
              (c) =>
                c &&
                String(c.code).trim().toUpperCase() !== 'LEARN20' &&
                !SEED_COUPONS.some((sc) => sc.code === c.code)
            )
          : []),
      ];
      const couponCode = typeof meta.couponCode === 'string' ? meta.couponCode : '';

      if (Array.isArray(meta.items) && meta.items.length > 0) {
        const products = await getEffectiveProducts();
        const itemProductIds = new Set(
          meta.items
            .map((entry) => (entry as { productId?: string }).productId)
            .filter((id): id is string => typeof id === 'string' && Boolean(id))
        );
        const resolvedItems = meta.items
          .map((entry) => {
            const item = entry as { productId?: string; variantId?: string; tierId?: string };
            const prod = products.find((p) => p && p.id === item.productId);
            if (!prod) return null;
            let unitPrice = prod.price;
            if (prod.type === 'software' && item.tierId && prod.softwareData) {
              const tier = prod.softwareData.licenseTiers.find((t) => t.id === item.tierId);
              if (tier) unitPrice = Math.round(prod.price * tier.priceMultiplier);
            } else if (item.variantId && prod.variants) {
              const variant = prod.variants.find((v) => v.id === item.variantId);
              if (variant) unitPrice = Math.max(0, prod.price + variant.priceDelta);
            } else if (!item.tierId && !item.variantId) {
              // Product-level order bump: when the parent offer is also in the
              // cart, bill the bump item at the admin-configured discount price
              // exactly as the cart displayed it. The price still comes from
              // server-side product data — a client-supplied amount is never
              // trusted here.
              const bumpParent = products.find(
                (p) =>
                  p &&
                  p.orderBumpProductId === prod.id &&
                  itemProductIds.has(p.id) &&
                  typeof p.orderBumpPriceNgn === 'number' &&
                  p.orderBumpPriceNgn >= 0
              );
              if (bumpParent && typeof bumpParent.orderBumpPriceNgn === 'number') {
                unitPrice = bumpParent.orderBumpPriceNgn;
              } else if (
                typeof meta.upsellParentProductId === 'string' &&
                meta.upsellParentProductId
              ) {
                // Post-purchase upsell: client names the parent product, but the
                // discounted price is resolved from that product's admin-configured
                // upsell record (default 30% off, mirroring the cart display).
                const upsellParent = products.find(
                  (p) =>
                    p &&
                    p.id === meta.upsellParentProductId &&
                    p.postPurchaseUpsellProductId === prod.id
                );
                if (upsellParent) {
                  unitPrice =
                    typeof upsellParent.postPurchaseUpsellPriceNgn === 'number' &&
                    upsellParent.postPurchaseUpsellPriceNgn >= 0
                      ? upsellParent.postPurchaseUpsellPriceNgn
                      : Math.round(prod.price * 0.7);
                }
              }
            }
            return {
              productId: prod.id,
              unitPrice,
              isPremium: prod.isPremium,
              tierId: item.tierId,
              variantId: item.variantId,
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);

        if (resolvedItems.length > 0) {
          const memberships = await getEffectiveMemberships();
          const activeMem = memberships.find(
            (m) => m && m.userId === effectiveUserId && isMembershipCurrentlyActive(m)
          );
          const userTier = activeMem ? migrateLegacyTier(activeMem.planId) : 'free';
          const serverTotals = calculateExtendedCartTotals(
            resolvedItems,
            couponPool,
            couponCode,
            userTier
          );
          rawAmount = serverTotals.grandTotal;
          authoritativeAmount = true;
        }
      } else if (meta.membershipPlanId === 'paid') {
        let serverMemPrice = MEMBERSHIP_ANNUAL_PRICE;
        if (couponCode) {
          const couponCheck = validateCouponCode(couponCode, couponPool, serverMemPrice);
          if (!couponCheck.error && couponCheck.coupon) {
            const disc =
              couponCheck.coupon.discountType === 'percent'
                ? (serverMemPrice * couponCheck.coupon.value) / 100
                : Math.min(serverMemPrice, couponCheck.coupon.value);
            serverMemPrice = Math.max(0, Math.round(serverMemPrice - disc));
          }
        }
        rawAmount = serverMemPrice;
        authoritativeAmount = true;
      } else if (typeof meta.eventId === 'string') {
        // Event tickets: resolve the official price server-side too.
        const rawEvents = await readStoreKeyValue('events');
        const events: Array<{ id?: string; status?: string; price?: number }> = Array.isArray(rawEvents)
          ? rawEvents
          : SEED_EVENTS;
        const event = events.find((e) => e && e.id === meta.eventId && e.status === 'published');
        if (event && typeof event.price === 'number' && event.price > 0) {
          rawAmount = event.price;
          authoritativeAmount = true;
        }
      } else if (
        meta.trackSlug === 'ai-for-beginners' ||
        meta.trackSlug === 'ai-for-executives'
      ) {
        const baseTrackPrice = meta.trackSlug === 'ai-for-executives' ? 25000 : 10000;
        const discountCode =
          typeof meta.discountCode === 'string' ? meta.discountCode.trim().toUpperCase() : '';
        rawAmount =
          discountCode === 'MASTERCLASS20'
            ? Math.round(baseTrackPrice * 0.8)
            : baseTrackPrice;
        authoritativeAmount = true;
      } else if (typeof meta.domainName === 'string' && meta.domainName.trim()) {
        const domainTarget = meta.domainName.trim().toLowerCase();
        try {
          const domainsFile = path.join(process.cwd(), 'domains.json');
          const parsed = JSON.parse(fs.readFileSync(domainsFile, 'utf8')) as {
            domains?: Array<{ name?: string; priceNGN?: number; status?: string }>;
          };
          const found = (parsed.domains || []).find(
            (d) =>
              d.name?.toLowerCase() === domainTarget &&
              d.status !== 'Sold' &&
              typeof d.priceNGN === 'number' &&
              d.priceNGN > 0
          );
          if (found && found.priceNGN) {
            rawAmount = found.priceNGN;
            authoritativeAmount = true;
          }
        } catch {
          // ignore if domains.json unreadable
        }
      }
    }

    if (!authoritativeAmount) {
      res.status(400).json({
        error:
          'Payment amount could not be verified server-side. Include cart items, a membership plan, or an event id.',
      });
      return;
    }

    if (!email || typeof rawAmount !== 'number' || !Number.isFinite(rawAmount) || rawAmount <= 0) {
      res.status(400).json({ error: 'Valid customer email and positive NGN amount are required.' });
      return;
    }

    if (!secretKey) {
      const unconfiguredPayload = {
        mode: 'unconfigured',
        configured: false,
        currency: 'NGN',
        channels: safeChannels,
        reference: reference || `PSK-TEST-${Date.now()}`,
        message:
          'PAYSTACK_SECRET_KEY is not configured in .env. Running in transparent local preview test mode — configure PAYSTACK_SECRET_KEY & PAYSTACK_PUBLIC_KEY in .env/Vercel for live Paystack NGN charges.',
      };
      if (safeIdemKey) {
        await writeStoreKeyValue(`paystack_idem:${safeIdemKey}`, {
          createdAtMs: Date.now(),
          payload: unconfiguredPayload,
        });
      }
      await appendPaymentAuditLog({
        stage: 'initialize',
        outcome: 'unconfigured',
        reference: String(unconfiguredPayload.reference),
        email: String(email).trim(),
        amountNgn: rawAmount,
        channels: safeChannels,
        message: unconfiguredPayload.message,
        ...(safeIdemKey ? { idempotencyKey: safeIdemKey } : {}),
      });
      res.status(200).json(unconfiguredPayload);
      return;
    }

    try {
      const response = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: String(email).trim(),
          amount: Math.round(rawAmount * 100), // Paystack expects kobo for NGN
          currency: 'NGN',
          channels: safeChannels,
          reference,
          callback_url: callbackUrl,
          metadata: {
            ...(metadata && typeof metadata === 'object' ? metadata : {}),
            selected_channels: safeChannels,
          },
        }),
      });
      const json = (await response.json()) as {
        status?: boolean;
        message?: string;
        data?: { authorization_url?: string; access_code?: string; reference?: string };
      };
      if (!response.ok || !json.status) {
        const failMsg = json.message || 'Paystack initialization failed.';
        await appendPaymentAuditLog({
          stage: 'initialize',
          outcome: 'failed',
          reference: String(reference || 'unknown'),
          email: String(email).trim(),
          amountNgn: rawAmount,
          channels: safeChannels,
          gatewayStatus: 'init_failed',
          message: failMsg,
          ...(safeIdemKey ? { idempotencyKey: safeIdemKey } : {}),
        });
        res.status(502).json({ error: failMsg });
        return;
      }
      const finalReference = json.data?.reference || reference;
      // Record what we asked Paystack to charge so verify/webhook can enforce it.
      if (finalReference) {
        await recordExpectedPaystackRef(
          finalReference,
          buildExpectedRefRecord(Math.round(rawAmount * 100), 'NGN', String(email))
        );
      }
      const livePayload = {
        mode: 'live',
        configured: true,
        currency: 'NGN',
        channels: safeChannels,
        authorizationUrl: json.data?.authorization_url,
        accessCode: json.data?.access_code,
        reference: finalReference,
      };
      if (safeIdemKey) {
        await writeStoreKeyValue(`paystack_idem:${safeIdemKey}`, {
          createdAtMs: Date.now(),
          payload: livePayload,
        });
      }
      await appendPaymentAuditLog({
        stage: 'initialize',
        outcome: 'pending',
        reference: String(finalReference || 'unknown'),
        email: String(email).trim(),
        amountNgn: rawAmount,
        channels: safeChannels,
        gatewayStatus: 'initialized',
        message: 'Paystack transaction initialized.',
        ...(safeIdemKey ? { idempotencyKey: safeIdemKey } : {}),
      });
      res.json(livePayload);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Paystack request error';
      await appendPaymentAuditLog({
        stage: 'initialize',
        outcome: 'error',
        reference: String(reference || 'unknown'),
        email: String(email).trim(),
        amountNgn: rawAmount,
        channels: safeChannels,
        message: msg,
        ...(safeIdemKey ? { idempotencyKey: safeIdemKey } : {}),
      });
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/paystack/webhook', async (req: RawBodyRequest, res: Response) => {
    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) {
      res.status(503).json({ error: 'PAYSTACK_SECRET_KEY is not configured.' });
      return;
    }

    const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}), 'utf8');
    const signature = req.header('x-paystack-signature');
    if (!verifyPaystackWebhookSignature(rawBody, signature, secretKey)) {
      res.status(401).json({ error: 'Invalid Paystack webhook signature.' });
      return;
    }

    const eventPayload = req.body as {
      event?: string;
      data?: {
        reference?: string;
        amount?: number;
        currency?: string;
        channel?: string;
        status?: string;
        gateway_response?: string;
        customer?: { email?: string };
        authorization?: { last4?: string };
        metadata?: { orderId?: string };
      };
    };
    if (
      eventPayload?.event === 'charge.failed' ||
      (eventPayload?.event && eventPayload.event.startsWith('charge.dispute'))
    ) {
      const isDispute = eventPayload.event.startsWith('charge.dispute');
      const rawFraud = await readStoreKeyValue('fraud_and_chargeback_logs');
      const fraudLogs: Array<Record<string, unknown>> = Array.isArray(rawFraud) ? rawFraud : [];
      await writeStoreKeyValue(
        'fraud_and_chargeback_logs',
        [
          {
            id: `frd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            type: isDispute ? 'chargeback' : 'declined_payment',
            orderId: eventPayload.data?.metadata?.orderId || eventPayload.data?.reference || 'unknown',
            reference: eventPayload.data?.reference,
            email: eventPayload.data?.customer?.email || 'unknown',
            cardLast4: eventPayload.data?.authorization?.last4,
            amountNgn:
              typeof eventPayload.data?.amount === 'number'
                ? Math.round(eventPayload.data.amount / 100)
                : undefined,
            reason:
              eventPayload.data?.gateway_response ||
              eventPayload.data?.status ||
              eventPayload.event,
            status: isDispute ? 'dispute_open' : 'declined',
            timestamp: new Date().toISOString(),
          },
          ...fraudLogs,
        ].slice(0, 200)
      );
    }
    if (eventPayload?.event === 'charge.success' && eventPayload.data?.reference) {
      const ref = eventPayload.data.reference;
      const expected = await readExpectedPaystackRef(ref);
      const actualAmount = eventPayload.data.amount;
      const amountOk =
        !expected ||
        (typeof actualAmount === 'number' && amountsMatch(expected.amountKobo, actualAmount));
      if (amountOk) {
        await recordVerifiedPaystackRef(ref, {
          amountKobo: actualAmount,
          currency: eventPayload.data.currency || 'NGN',
          channel: eventPayload.data.channel || 'unknown',
          status: eventPayload.data.status || 'success',
        });
        await appendPaymentAuditLog({
          stage: 'webhook',
          outcome: 'success',
          reference: ref,
          amountNgn: typeof actualAmount === 'number' ? Math.round(actualAmount / 100) : undefined,
          channels: eventPayload.data.channel ? [eventPayload.data.channel] : undefined,
          gatewayStatus: eventPayload.data.status || 'success',
          message: 'Paystack webhook charge.success verified.',
        });
      } else {
        await appendPaymentAuditLog({
          stage: 'webhook',
          outcome: 'failed',
          reference: ref,
          amountNgn: typeof actualAmount === 'number' ? Math.round(actualAmount / 100) : undefined,
          gatewayStatus: 'amount_mismatch',
          message: 'Paystack webhook amount mismatch — flagged for manual review.',
        });
      }
      // Amount mismatch: acknowledge to stop Paystack retries, but never mark
      // the reference as verified. Verification will flag it for manual review.
    }

    res.status(200).json({ received: true });
  });

  app.post('/api/paystack/verify', async (req, res) => {
    const { reference } = req.body ?? {};
    const secretKey = process.env.PAYSTACK_SECRET_KEY;

    if (typeof reference !== 'string' || reference.trim().length < 4) {
      res.status(400).json({ error: 'Transaction reference is required.' });
      return;
    }

    const cleanRef = reference.trim();

    if (!secretKey) {
      await appendPaymentAuditLog({
        stage: 'verify',
        outcome: 'unconfigured',
        reference: cleanRef,
        message: 'Live Paystack verification requires PAYSTACK_SECRET_KEY in .env.',
      });
      res.status(200).json({
        verified: false,
        configured: false,
        mode: 'unconfigured',
        paymentOutcome: 'unconfigured',
        reference: cleanRef,
        message: 'Live Paystack verification requires PAYSTACK_SECRET_KEY in .env.',
      });
      return;
    }

    const webhookConfirmed = await checkWebhookRecordedPaystackRef(cleanRef);
    const expected = await readExpectedPaystackRef(cleanRef);
    const expectedAmountKobo = expected ? expected.amountKobo : null;

    try {
      const response = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(cleanRef)}`,
        {
          headers: { Authorization: `Bearer ${secretKey}` },
        }
      );
      const json = (await response.json()) as {
        status?: boolean;
        message?: string;
        data?: { status?: string; reference?: string; amount?: number; currency?: string; channel?: string };
      };
      const outcome = evaluatePaystackVerification({
        gatewayStatus: json.data?.status,
        gatewayAmountKobo: json.data?.amount,
        webhookConfirmed,
        expectedAmountKobo,
      });
      const gatewayStatus = json.data?.status || (webhookConfirmed ? 'success' : 'failed');
      const classified = classifyPaystackVerifyOutcome(outcome.verified, gatewayStatus, true);
      const message = outcome.verified
        ? outcome.message
        : json.data?.status === 'success'
          ? outcome.message
          : classified.paymentOutcome === 'abandoned' || classified.paymentOutcome === 'failed'
            ? classified.defaultMessage
            : json.message || outcome.message;
      await appendPaymentAuditLog({
        stage: 'verify',
        outcome: classified.paymentOutcome,
        reference: json.data?.reference || cleanRef,
        amountNgn:
          typeof json.data?.amount === 'number' ? Math.round(json.data.amount / 100) : undefined,
        channels: json.data?.channel ? [json.data.channel] : undefined,
        gatewayStatus,
        message,
      });
      res.json({
        verified: outcome.verified,
        configured: true,
        mode: 'live',
        paymentOutcome: classified.paymentOutcome,
        reference: json.data?.reference || cleanRef,
        channel: json.data?.channel,
        gatewayStatus,
        message,
      });
    } catch (err: unknown) {
      const outcome = evaluatePaystackVerification({
        webhookConfirmed,
        expectedAmountKobo,
        gatewayUnreachable: true,
      });
      if (outcome.verified) {
        await appendPaymentAuditLog({
          stage: 'verify',
          outcome: 'success',
          reference: cleanRef,
          gatewayStatus: 'success',
          message: outcome.message,
        });
        res.json({
          verified: true,
          configured: true,
          mode: 'live',
          paymentOutcome: 'success',
          reference: cleanRef,
          gatewayStatus: 'success',
          message: outcome.message,
        });
        return;
      }
      const msg = err instanceof Error ? err.message : 'Paystack verification error';
      await appendPaymentAuditLog({
        stage: 'verify',
        outcome: 'error',
        reference: cleanRef,
        gatewayStatus: 'network_error',
        message: msg,
      });
      res.status(500).json({ error: msg, paymentOutcome: 'error' });
    }
  });

  app.get('/api/admin/payment-logs', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    const raw = await readStoreKeyValue('payment_audit_logs');
    const logs: PaymentAuditEntry[] = Array.isArray(raw) ? raw : [];
    res.json({ ok: true, logs });
  });

  // Privacy-Respecting Funnel Analytics Collector & Report
  const ALLOWED_FUNNEL_EVENTS = new Set([
    'homepage_view',
    'hero_cta_click',
    'learning_path_click',
    'catalog_view',
    'product_view',
    'add_to_cart',
    'cart_view',
    'checkout_started',
    'payment_success',
    'payment_failed',
    'signup_started',
    'signup_completed',
    'order_bump_shown',
    'order_bump_accepted',
    'post_purchase_upsell_shown',
    'post_purchase_upsell_accepted',
    'chat_initiated',
  ]);

  app.post('/api/analytics/event', async (req, res) => {
    if (!checkRateLimit(req.ip || 'unknown', 'funnel-event', 120, 60_000)) {
      res.status(429).json({ ok: false });
      return;
    }
    const { event, sessionId, path, props } = req.body ?? {};
    if (typeof event !== 'string' || !ALLOWED_FUNNEL_EVENTS.has(event)) {
      res.status(400).json({ ok: false, error: 'Unsupported funnel event.' });
      return;
    }
    const safeProps: Record<string, string | number | boolean> = {};
    if (props && typeof props === 'object') {
      for (const [k, v] of Object.entries(props as Record<string, unknown>)) {
        if (
          !/email|password|token|secret|phone/i.test(k) &&
          (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')
        ) {
          safeProps[k.slice(0, 40)] = typeof v === 'string' ? v.slice(0, 120) : v;
        }
      }
    }
    const entry = {
      event,
      sessionId: typeof sessionId === 'string' ? sessionId.slice(0, 48) : 'anon',
      path: typeof path === 'string' ? path.slice(0, 160) : '/',
      props: safeProps,
      timestamp: new Date().toISOString(),
    };
    const raw = await readStoreKeyValue('funnel_events');
    const list: Array<typeof entry> = Array.isArray(raw) ? raw : [];
    await writeStoreKeyValue('funnel_events', [entry, ...list].slice(0, 2000));
    res.status(202).json({ ok: true });
  });

  app.get('/api/admin/funnel-report', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    const raw = await readStoreKeyValue('funnel_events');
    const events: Array<{ event: string; sessionId?: string; timestamp?: string }> = Array.isArray(raw)
      ? raw
      : [];

    const counts: Record<string, number> = {};
    for (const name of ALLOWED_FUNNEL_EVENTS) counts[name] = 0;
    for (const ev of events) {
      if (ev && typeof ev.event === 'string' && ev.event in counts) {
        counts[ev.event] += 1;
      }
    }

    const stages = [
      { id: 'homepage', label: 'Homepage', count: counts.homepage_view },
      {
        id: 'discovery',
        label: 'Catalog / Learning Path',
        count: counts.catalog_view + counts.learning_path_click,
      },
      { id: 'product', label: 'Product Page', count: counts.product_view },
      { id: 'cart', label: 'Add to Cart / Cart', count: counts.add_to_cart },
      { id: 'checkout', label: 'Checkout Started', count: counts.checkout_started },
      { id: 'payment', label: 'Payment Success', count: counts.payment_success },
    ];

    res.json({
      ok: true,
      totalEvents: events.length,
      counts,
      stages,
    });
  });

  app.get('/api/admin/ab-report', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    const raw = await readStoreKeyValue('funnel_events');
    const events: Array<{
      event: string;
      sessionId?: string;
      props?: Record<string, unknown>;
    }> = Array.isArray(raw) ? raw : [];

    const SAMPLE_SIZE_TARGET = 200;

    const buildExperimentReport = (
      id: 'hero_headline' | 'membership_layout',
      name: string,
      propKey: 'ab_hero' | 'ab_membership'
    ) => {
      const variants: Record<'A' | 'B', { exposures: Set<string>; signups: Set<string>; checkouts: Set<string> }> = {
        A: { exposures: new Set(), signups: new Set(), checkouts: new Set() },
        B: { exposures: new Set(), signups: new Set(), checkouts: new Set() },
      };

      events.forEach((ev, idx) => {
        if (!ev || !ev.props) return;
        const v = ev.props[propKey];
        if (v !== 'A' && v !== 'B') return;
        const sid = ev.sessionId && ev.sessionId !== 'anon' ? ev.sessionId : `anon_${idx}`;
        if (ev.event === 'homepage_view') variants[v].exposures.add(sid);
        if (ev.event === 'signup_completed') variants[v].signups.add(sid);
        if (ev.event === 'checkout_started') variants[v].checkouts.add(sid);
      });

      const summarize = (v: 'A' | 'B') => {
        const exp = variants[v].exposures.size;
        const sig = variants[v].signups.size;
        const chk = variants[v].checkouts.size;
        return {
          variant: v,
          exposures: exp,
          signups: sig,
          checkoutsStarted: chk,
          signupRatePct: exp > 0 ? Math.round((sig / exp) * 1000) / 10 : 0,
          checkoutRatePct: exp > 0 ? Math.round((chk / exp) * 1000) / 10 : 0,
        };
      };

      const a = summarize('A');
      const b = summarize('B');
      const sampleSizeReached =
        a.exposures >= SAMPLE_SIZE_TARGET && b.exposures >= SAMPLE_SIZE_TARGET;

      return {
        id,
        name,
        sampleSizeTargetPerVariant: SAMPLE_SIZE_TARGET,
        sampleSizeReached,
        status: sampleSizeReached ? 'ready_for_decision' : 'collecting_data',
        variants: { A: a, B: b },
      };
    };

    res.json({
      ok: true,
      experiments: [
        buildExperimentReport('hero_headline', 'Homepage Hero Headline', 'ab_hero'),
        buildExperimentReport('membership_layout', 'Membership Pricing Layout', 'ab_membership'),
      ],
    });
  });

  // Abandoned-Cart Recovery Sequence (1h -> 24h -> 72h + 24h incentive coupon) & Tracking
  type AbandonedStage = '1h' | '24h' | '72h';
  interface AbandonedCartRecord {
    id: string;
    email: string;
    whatsappNumber?: string;
    items: Array<{ productId: string; title: string; priceNgn: number }>;
    totalNgn: number;
    status: 'active' | 'converted' | 'completed_sequence';
    createdAt: string;
    updatedAt: string;
    sentStages: AbandonedStage[];
    incentiveCouponCode?: string;
    incentiveExpiresAt?: string;
  }
  interface AbandonedCartLogEntry {
    id: string;
    cartId: string;
    email: string;
    whatsappNumber?: string;
    stage: AbandonedStage;
    channel: 'email' | 'whatsapp';
    sentAt: string;
    openedAt?: string;
    clickedAt?: string;
    convertedAt?: string;
    incentiveCouponCode?: string;
    whatsappUrl?: string;
  }

  async function processAbandonedCartSequence(nowMs = Date.now()): Promise<{
    checked: number;
    dispatched: number;
    logsAdded: AbandonedCartLogEntry[];
  }> {
    const rawCarts = await readStoreKeyValue('abandoned_carts');
    const carts: AbandonedCartRecord[] = Array.isArray(rawCarts) ? rawCarts : [];
    const rawLogs = await readStoreKeyValue('abandoned_cart_logs');
    const logs: AbandonedCartLogEntry[] = Array.isArray(rawLogs) ? rawLogs : [];
    const siteUrl = (
      process.env.VITE_PUBLIC_SITE_URL || 'https://digitalwealthcreators.org.ng'
    ).replace(/\/+$/, '');

    const logsAdded: AbandonedCartLogEntry[] = [];
    let modified = false;

    const updatedCarts = await Promise.all(
      carts.map(async (cart) => {
        if (!cart || cart.status !== 'active') return cart;
        const createdMs = new Date(cart.createdAt).getTime();
        if (!Number.isFinite(createdMs)) return cart;
        const ageHours = (nowMs - createdMs) / (60 * 60 * 1000);

        let stageToSend: AbandonedStage | null = null;
        if (ageHours >= 72 && !cart.sentStages.includes('72h')) {
          stageToSend = '72h';
        } else if (ageHours >= 24 && !cart.sentStages.includes('24h')) {
          stageToSend = '24h';
        } else if (ageHours >= 1 && !cart.sentStages.includes('1h')) {
          stageToSend = '1h';
        }
        if (!stageToSend) return cart;

        modified = true;
        const logId = `aclog-${nowMs}-${Math.random().toString(36).slice(2, 7)}`;
        let incentiveCode = cart.incentiveCouponCode;
        let incentiveExpiresAt = cart.incentiveExpiresAt;

        if (stageToSend === '72h' && !incentiveCode) {
          incentiveCode = `CART10-${cart.id.slice(-4).toUpperCase()}`;
          incentiveExpiresAt = new Date(nowMs + 24 * 60 * 60 * 1000).toISOString();
          const rawCoupons = await readStoreKeyValue('coupons');
          const couponList: Array<Record<string, unknown>> = Array.isArray(rawCoupons)
            ? rawCoupons
            : [];
          if (!couponList.some((c) => c?.code === incentiveCode)) {
            await writeStoreKeyValue('coupons', [
              ...couponList,
              {
                id: `cpn-${nowMs}`,
                code: incentiveCode,
                discountType: 'percent',
                value: 10,
                minSpend: 0,
                active: true,
                expiresAt: incentiveExpiresAt,
              },
            ]);
          }
        }

        const itemsHtml = cart.items
          .map((i) => `<li>${escapeHtml(i.title)} — ₦${Number(i.priceNgn).toLocaleString()}</li>`)
          .join('');
        const openPixel = `${siteUrl}/api/abandoned-carts/track/open?logId=${encodeURIComponent(logId)}`;
        const clickUrl = `${siteUrl}/api/abandoned-carts/track/click?logId=${encodeURIComponent(logId)}${incentiveCode ? `&coupon=${encodeURIComponent(incentiveCode)}` : ''}`;
        const subject =
          stageToSend === '1h'
            ? 'You left items in your DWC cart'
            : stageToSend === '24h'
              ? 'Still thinking it over? Your DWC cart is waiting'
              : `Final reminder: Use ${incentiveCode} (10% off for 24h) on your DWC cart`;

        const html = `<p>Hi,</p><p>You saved the following items in your Digital Wealth Creators cart (Total: <strong>₦${Number(cart.totalNgn).toLocaleString()}</strong>):</p><ul>${itemsHtml}</ul>${
          stageToSend === '72h' && incentiveCode
            ? `<p><strong>24-Hour Final Incentive:</strong> Apply code <code>${incentiveCode}</code> at checkout for 10% off (valid for 24 hours).</p>`
            : ''
        }<p><a href="${clickUrl}">Complete Your Order</a></p><img src="${openPixel}" width="1" height="1" alt="" />`;

        await sendViaEmailService({
          recipients: [{ email: cart.email }],
          subject,
          html,
        });

        const cleanWa = cart.whatsappNumber ? cart.whatsappNumber.replace(/\D/g, '') : '';
        const waText =
          stageToSend === '72h' && incentiveCode
            ? `Hi from DWC! Final reminder for your saved cart (₦${Number(cart.totalNgn).toLocaleString()}). Use code ${incentiveCode} within 24h for 10% off: ${clickUrl}`
            : `Hi from DWC! You left ${cart.items.map((i) => i.title).join(', ')} in your cart. Complete checkout here: ${clickUrl}`;
        const whatsappUrl = cleanWa
          ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(waText)}`
          : undefined;

        const logEntry: AbandonedCartLogEntry = {
          id: logId,
          cartId: cart.id,
          email: cart.email,
          whatsappNumber: cart.whatsappNumber,
          stage: stageToSend,
          channel: cleanWa ? 'whatsapp' : 'email',
          sentAt: new Date(nowMs).toISOString(),
          incentiveCouponCode: stageToSend === '72h' ? incentiveCode : undefined,
          whatsappUrl,
        };
        logsAdded.push(logEntry);

        const nextStages = [...cart.sentStages, stageToSend];
        return {
          ...cart,
          sentStages: nextStages,
          status: stageToSend === '72h' ? ('completed_sequence' as const) : cart.status,
          incentiveCouponCode: incentiveCode,
          incentiveExpiresAt,
          updatedAt: new Date(nowMs).toISOString(),
        };
      })
    );

    if (modified) {
      await writeStoreKeyValue('abandoned_carts', updatedCarts);
      await writeStoreKeyValue('abandoned_cart_logs', [...logsAdded, ...logs].slice(0, 300));
    }

    return { checked: carts.length, dispatched: logsAdded.length, logsAdded };
  }

  app.post('/api/abandoned-carts/capture', async (req, res) => {
    if (!checkRateLimit(req.ip || 'unknown', 'abandoned-cart-capture', 60, 60_000)) {
      res.status(429).json({ ok: false, error: 'Rate limit exceeded.' });
      return;
    }
    const { cartId, email, whatsappNumber, items, totalNgn } = req.body ?? {};
    if (
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      res.status(400).json({ ok: false, error: 'Valid email and cart items are required.' });
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    const cleanCartId =
      typeof cartId === 'string' && cartId.trim() ? cartId.trim().slice(0, 64) : `ac-${Date.now()}`;
    const cleanWa =
      typeof whatsappNumber === 'string' && whatsappNumber.trim()
        ? whatsappNumber.trim().slice(0, 24)
        : undefined;
    const safeItems = items.slice(0, 20).map((it: unknown) => {
      const obj = (it && typeof it === 'object' ? it : {}) as Record<string, unknown>;
      return {
        productId: String(obj.productId || ''),
        title: String(obj.title || 'Course / Digital Item').slice(0, 140),
        priceNgn: typeof obj.priceNgn === 'number' ? obj.priceNgn : 0,
      };
    });

    const rawCarts = await readStoreKeyValue('abandoned_carts');
    const carts: AbandonedCartRecord[] = Array.isArray(rawCarts) ? rawCarts : [];
    const nowIso = new Date().toISOString();
    const idx = carts.findIndex((c) => c && c.id === cleanCartId);
    const updatedRecord: AbandonedCartRecord =
      idx >= 0
        ? {
            ...carts[idx],
            email: cleanEmail,
            whatsappNumber: cleanWa ?? carts[idx].whatsappNumber,
            items: safeItems,
            totalNgn: typeof totalNgn === 'number' ? totalNgn : carts[idx].totalNgn,
            updatedAt: nowIso,
          }
        : {
            id: cleanCartId,
            email: cleanEmail,
            whatsappNumber: cleanWa,
            items: safeItems,
            totalNgn: typeof totalNgn === 'number' ? totalNgn : 0,
            status: 'active',
            createdAt: nowIso,
            updatedAt: nowIso,
            sentStages: [],
          };

    const nextCarts =
      idx >= 0 ? carts.map((c, i) => (i === idx ? updatedRecord : c)) : [updatedRecord, ...carts].slice(0, 500);
    await writeStoreKeyValue('abandoned_carts', nextCarts);
    res.json({ ok: true, cart: updatedRecord });
  });

  app.post('/api/abandoned-carts/convert', async (req, res) => {
    const { cartId, email } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanCartId = typeof cartId === 'string' ? cartId.trim() : '';
    if (!cleanCartId && !cleanEmail) {
      res.status(400).json({ ok: false, error: 'cartId or email is required.' });
      return;
    }
    const rawCarts = await readStoreKeyValue('abandoned_carts');
    const carts: AbandonedCartRecord[] = Array.isArray(rawCarts) ? rawCarts : [];
    const nowIso = new Date().toISOString();
    const convertedIds = new Set<string>();

    const nextCarts = carts.map((c) => {
      if (!c || c.status === 'converted') return c;
      if ((cleanCartId && c.id === cleanCartId) || (cleanEmail && c.email === cleanEmail)) {
        convertedIds.add(c.id);
        return { ...c, status: 'converted' as const, updatedAt: nowIso };
      }
      return c;
    });
    await writeStoreKeyValue('abandoned_carts', nextCarts);

    if (convertedIds.size > 0) {
      const rawLogs = await readStoreKeyValue('abandoned_cart_logs');
      const logs: AbandonedCartLogEntry[] = Array.isArray(rawLogs) ? rawLogs : [];
      const nextLogs = logs.map((l) =>
        l && convertedIds.has(l.cartId) && !l.convertedAt ? { ...l, convertedAt: nowIso } : l
      );
      await writeStoreKeyValue('abandoned_cart_logs', nextLogs);
    }
    res.json({ ok: true, convertedCount: convertedIds.size });
  });

  app.get('/api/abandoned-carts/track/open', async (req, res) => {
    const logId = typeof req.query.logId === 'string' ? req.query.logId : '';
    if (logId) {
      const rawLogs = await readStoreKeyValue('abandoned_cart_logs');
      const logs: AbandonedCartLogEntry[] = Array.isArray(rawLogs) ? rawLogs : [];
      const nowIso = new Date().toISOString();
      await writeStoreKeyValue(
        'abandoned_cart_logs',
        logs.map((l) => (l && l.id === logId && !l.openedAt ? { ...l, openedAt: nowIso } : l))
      );
    }
    res.setHeader('Content-Type', 'image/gif');
    res.send(Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'));
  });

  app.get('/api/abandoned-carts/track/click', async (req, res) => {
    const logId = typeof req.query.logId === 'string' ? req.query.logId : '';
    const coupon = typeof req.query.coupon === 'string' ? req.query.coupon : '';
    if (logId) {
      const rawLogs = await readStoreKeyValue('abandoned_cart_logs');
      const logs: AbandonedCartLogEntry[] = Array.isArray(rawLogs) ? rawLogs : [];
      const nowIso = new Date().toISOString();
      await writeStoreKeyValue(
        'abandoned_cart_logs',
        logs.map((l) => (l && l.id === logId && !l.clickedAt ? { ...l, clickedAt: nowIso } : l))
      );
    }
    res.redirect(302, coupon ? `/catalog?coupon=${encodeURIComponent(coupon)}` : '/catalog');
  });

  app.post('/api/abandoned-carts/process', async (req, res) => {
    if (!isCronAuthorized(req) && !readAdminSession(req)) {
      res.status(401).json({ ok: false, error: 'Admin or cron authorization required.' });
      return;
    }
    const nowMs =
      process.env.NODE_ENV !== 'production' && typeof req.body?.nowMs === 'number'
        ? req.body.nowMs
        : Date.now();
    const summary = await processAbandonedCartSequence(nowMs);
    res.json({ ok: true, ...summary });
  });

  app.get('/api/admin/abandoned-carts', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    const rawCarts = await readStoreKeyValue('abandoned_carts');
    const carts: AbandonedCartRecord[] = Array.isArray(rawCarts) ? rawCarts : [];
    const rawLogs = await readStoreKeyValue('abandoned_cart_logs');
    const logs: AbandonedCartLogEntry[] = Array.isArray(rawLogs) ? rawLogs : [];
    res.json({
      ok: true,
      summary: {
        activeCarts: carts.filter((c) => c.status === 'active').length,
        convertedCarts: carts.filter((c) => c.status === 'converted').length,
        totalSent: logs.length,
        opened: logs.filter((l) => Boolean(l.openedAt)).length,
        clicked: logs.filter((l) => Boolean(l.clickedAt)).length,
        converted: logs.filter((l) => Boolean(l.convertedAt)).length,
      },
      carts: carts.slice(0, 50),
      logs: logs.slice(0, 50),
    });
  });

  // Post-Purchase Retention & Cross-Sell Automation
  type RetentionStage = 'welcome' | 'path_7d' | 'reengage_14d' | 'winback_30d' | 'winback_60d' | 'winback_90d';
  interface RetentionEnrollment {
    id: string;
    userId: string;
    email: string;
    whatsappNumber?: string;
    productId: string;
    productTitle: string;
    nextPathProductId?: string;
    nextPathProductTitle?: string;
    purchasedAt: string;
    lastLoginAt: string;
    lastProgressAt: string;
    courseCompleted: boolean;
    purchasedProductIds: string[];
    status: 'active' | 'stopped';
    sentStages: RetentionStage[];
  }
  interface RetentionLogEntry {
    id: string;
    enrollmentId: string;
    email: string;
    stage: RetentionStage;
    channel: 'email' | 'whatsapp';
    sentAt: string;
    openedAt?: string;
    clickedAt?: string;
    convertedAt?: string;
    incentiveCode?: string;
  }

  async function dispatchRetentionMessage(
    enrollment: RetentionEnrollment,
    stage: RetentionStage,
    siteUrl: string
  ): Promise<RetentionLogEntry> {
    const logId = `retlog_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const incentiveCode = stage === 'winback_90d' ? 'WINBACK20' : undefined;
    const openPixel = `${siteUrl}/api/retention/track/open?logId=${encodeURIComponent(logId)}`;
    const clickUrl = `${siteUrl}/api/retention/track/click?logId=${encodeURIComponent(logId)}${
      incentiveCode ? `&coupon=${encodeURIComponent(incentiveCode)}` : ''
    }`;
    const subjectMap: Record<RetentionStage, string> = {
      welcome: `Welcome! Access your ${enrollment.productTitle}`,
      path_7d: `Next step in your path: ${enrollment.nextPathProductTitle || 'Continue learning'}`,
      reengage_14d: `Pick up where you left off in ${enrollment.productTitle}`,
      winback_30d: 'We miss you at Digital Wealth Creators',
      winback_60d: 'Your digital library is waiting — come back today',
      winback_90d: 'Special 20% win-back offer inside (WINBACK20)',
    };
    const bodyMap: Record<RetentionStage, string> = {
      welcome: `<p>Welcome to <strong>${enrollment.productTitle}</strong>! Open your <a href="${clickUrl}">Digital Library</a> anytime to stream lessons and download resources.</p>`,
      path_7d: `<p>Ready for the next step? Learners who took ${enrollment.productTitle} often continue with <strong>${enrollment.nextPathProductTitle || 'the next course in this path'}</strong>. <a href="${clickUrl}">View next course</a>.</p>`,
      reengage_14d: `<p>It has been 14 days since your last lesson in <strong>${enrollment.productTitle}</strong>. Jump back in for 10 minutes today: <a href="${clickUrl}">Resume course</a>.</p>`,
      winback_30d: `<p>It has been 30 days since your last visit. Log back in to continue your training: <a href="${clickUrl}">Open Dashboard</a>.</p>`,
      winback_60d: `<p>60 days away! New resources and updates are live in your Digital Wealth Creators account: <a href="${clickUrl}">Return to Library</a>.</p>`,
      winback_90d: `<p>It has been 90 days! Use code <strong>WINBACK20</strong> for 20% off your next course or toolkit: <a href="${clickUrl}">Claim 20% Off</a>.</p>`,
    };
    const html = `${bodyMap[stage]}<img src="${openPixel}" width="1" height="1" alt="" />`;
    await sendViaEmailService({
      recipients: [{ email: enrollment.email }],
      subject: subjectMap[stage],
      html,
    }).catch(() => {});
    const logEntry: RetentionLogEntry = {
      id: logId,
      enrollmentId: enrollment.id,
      email: enrollment.email,
      stage,
      channel: 'email',
      sentAt: new Date().toISOString(),
      ...(incentiveCode ? { incentiveCode } : {}),
    };
    const rawLogs = await readStoreKeyValue('retention_logs');
    const logs: RetentionLogEntry[] = Array.isArray(rawLogs) ? rawLogs : [];
    await writeStoreKeyValue('retention_logs', [logEntry, ...logs].slice(0, 500));
    return logEntry;
  }

  async function processRetentionSequences(nowMs = Date.now()) {
    const raw = await readStoreKeyValue('retention_enrollments');
    const enrollments: RetentionEnrollment[] = Array.isArray(raw) ? raw : [];
    const siteUrl = process.env.SITE_URL || 'https://digitalwealthcreators.org.ng';
    let sentCount = 0;
    const DAY_MS = 24 * 60 * 60 * 1000;

    const updated = await Promise.all(
      enrollments.map(async (enr) => {
        if (enr.status !== 'active') return enr;
        const nextStages = [...enr.sentStages];
        const purchasedMs = new Date(enr.purchasedAt).getTime();
        const lastLoginMs = new Date(enr.lastLoginAt).getTime();
        const lastProgressMs = new Date(enr.lastProgressAt).getTime();

        // Send at most one message per enrollment per run: long-dormant or
        // newly imported records would otherwise fire every due stage in a
        // single burst (e.g. all three win-backs in the same minute).
        const send = async (stage: RetentionStage) => {
          await dispatchRetentionMessage(enr, stage, siteUrl);
          nextStages.push(stage);
          sentCount += 1;
          return { ...enr, sentStages: nextStages };
        };

        // 7-day learning path cross-sell nudge (stops if already purchased nextPathProductId)
        if (
          !nextStages.includes('path_7d') &&
          enr.nextPathProductId &&
          !enr.purchasedProductIds.includes(enr.nextPathProductId) &&
          nowMs - purchasedMs >= 7 * DAY_MS
        ) {
          return send('path_7d');
        }
        // 14-day no progress re-engagement (stops if course completed or recent progress)
        if (
          !nextStages.includes('reengage_14d') &&
          !enr.courseCompleted &&
          nowMs - lastProgressMs >= 14 * DAY_MS
        ) {
          return send('reengage_14d');
        }
        // 30 / 60 / 90 day win-back sequence (stops automatically when lastLoginAt updates);
        // earliest due stage first so stale records drip in chronological order
        if (!nextStages.includes('winback_30d') && nowMs - lastLoginMs >= 30 * DAY_MS) {
          return send('winback_30d');
        }
        if (!nextStages.includes('winback_60d') && nowMs - lastLoginMs >= 60 * DAY_MS) {
          return send('winback_60d');
        }
        if (!nextStages.includes('winback_90d') && nowMs - lastLoginMs >= 90 * DAY_MS) {
          return send('winback_90d');
        }
        return { ...enr, sentStages: nextStages };
      })
    );
    await writeStoreKeyValue('retention_enrollments', updated);
    return { sentCount, evaluated: enrollments.length };
  }

  app.post('/api/retention/enroll', async (req, res) => {
    const {
      userId,
      email,
      whatsappNumber,
      productId,
      productTitle,
      nextPathProductId,
      nextPathProductTitle,
      purchasedProductIds,
    } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!cleanEmail || !productId) {
      res.status(400).json({ ok: false, error: 'email and productId are required.' });
      return;
    }
    // This endpoint dispatches a real welcome email, so bound both the IP
    // (bulk abuse) and the target address (repeat spam to one inbox).
    const enrollIp = req.ip || 'unknown';
    if (
      !checkRateLimit(enrollIp, 'retention-enroll', 20, 60_000) ||
      !checkRateLimit(cleanEmail, 'retention-enroll-email', 3, 60 * 60_000)
    ) {
      res.status(429).json({ ok: false, error: 'Too many enrollment requests. Please try again later.' });
      return;
    }
    const nowIso = new Date().toISOString();
    const enrollment: RetentionEnrollment = {
      id: `ret_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      userId: typeof userId === 'string' ? userId : cleanEmail,
      email: cleanEmail,
      whatsappNumber: typeof whatsappNumber === 'string' ? whatsappNumber : undefined,
      productId: String(productId),
      productTitle: typeof productTitle === 'string' ? productTitle : String(productId),
      nextPathProductId: typeof nextPathProductId === 'string' ? nextPathProductId : undefined,
      nextPathProductTitle: typeof nextPathProductTitle === 'string' ? nextPathProductTitle : undefined,
      purchasedAt: nowIso,
      lastLoginAt: nowIso,
      lastProgressAt: nowIso,
      courseCompleted: false,
      purchasedProductIds: Array.isArray(purchasedProductIds)
        ? purchasedProductIds.map(String)
        : [String(productId)],
      status: 'active',
      sentStages: ['welcome'],
    };
    const siteUrl = process.env.SITE_URL || 'https://digitalwealthcreators.org.ng';
    await dispatchRetentionMessage(enrollment, 'welcome', siteUrl);
    const raw = await readStoreKeyValue('retention_enrollments');
    const existing: RetentionEnrollment[] = Array.isArray(raw) ? raw : [];
    // One active enrollment row per email: a repeat purchase refreshes the
    // existing row instead of prepending a duplicate (duplicates made the
    // sequence cron send the same nudge twice).
    const earlierIndex = existing.findIndex((e) => e.email === cleanEmail);
    let nextEnrollments: RetentionEnrollment[];
    if (earlierIndex >= 0) {
      const earlier = existing[earlierIndex];
      const merged: RetentionEnrollment = {
        ...earlier,
        id: enrollment.id,
        userId: enrollment.userId,
        whatsappNumber: enrollment.whatsappNumber ?? earlier.whatsappNumber,
        productId: enrollment.productId,
        productTitle: enrollment.productTitle,
        nextPathProductId: enrollment.nextPathProductId ?? earlier.nextPathProductId,
        nextPathProductTitle: enrollment.nextPathProductTitle ?? earlier.nextPathProductTitle,
        purchasedAt: nowIso,
        lastLoginAt: nowIso,
        lastProgressAt: nowIso,
        courseCompleted: false,
        purchasedProductIds: Array.from(
          new Set([...earlier.purchasedProductIds, ...enrollment.purchasedProductIds])
        ),
        status: 'active',
        sentStages: ['welcome'],
      };
      nextEnrollments = existing.map((e, i) => (i === earlierIndex ? merged : e));
    } else {
      nextEnrollments = [enrollment, ...existing];
    }
    await writeStoreKeyValue('retention_enrollments', nextEnrollments.slice(0, 500));
    res.json({ ok: true, enrollmentId: enrollment.id });
  });

  app.post('/api/retention/activity', async (req, res) => {
    const { email, productId, completed } = req.body ?? {};
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!cleanEmail) {
      res.status(400).json({ ok: false, error: 'email required.' });
      return;
    }
    if (!checkRateLimit(req.ip || 'unknown', 'retention-activity', 30, 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many activity updates. Please try again later.' });
      return;
    }
    const nowIso = new Date().toISOString();
    const raw = await readStoreKeyValue('retention_enrollments');
    const enrollments: RetentionEnrollment[] = Array.isArray(raw) ? raw : [];
    const updated = enrollments.map((e) => {
      if (e.email !== cleanEmail) return e;
      const isTargetCourse = !productId || e.productId === productId;
      return {
        ...e,
        lastLoginAt: nowIso,
        ...(isTargetCourse ? { lastProgressAt: nowIso } : {}),
        ...(isTargetCourse && completed ? { courseCompleted: true } : {}),
      };
    });
    await writeStoreKeyValue('retention_enrollments', updated);
    res.json({ ok: true });
  });

  app.get('/api/retention/track/open', async (req, res) => {
    const logId = typeof req.query.logId === 'string' ? req.query.logId : '';
    // Best-effort tracking: only persist when a real log entry actually changes,
    // and bound the write rate so pixel spam cannot amplify into KV write load.
    if (logId && checkRateLimit(req.ip || 'unknown', 'retention-track', 60, 60_000)) {
      const rawLogs = await readStoreKeyValue('retention_logs');
      const logs: RetentionLogEntry[] = Array.isArray(rawLogs) ? rawLogs : [];
      if (logs.some((l) => l && l.id === logId && !l.openedAt)) {
        const nowIso = new Date().toISOString();
        await writeStoreKeyValue(
          'retention_logs',
          logs.map((l) => (l && l.id === logId && !l.openedAt ? { ...l, openedAt: nowIso } : l))
        );
      }
    }
    res.setHeader('Content-Type', 'image/gif');
    res.send(Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'));
  });

  app.get('/api/retention/track/click', async (req, res) => {
    const logId = typeof req.query.logId === 'string' ? req.query.logId : '';
    const coupon = typeof req.query.coupon === 'string' ? req.query.coupon : '';
    if (logId && checkRateLimit(req.ip || 'unknown', 'retention-track', 60, 60_000)) {
      const rawLogs = await readStoreKeyValue('retention_logs');
      const logs: RetentionLogEntry[] = Array.isArray(rawLogs) ? rawLogs : [];
      if (logs.some((l) => l && l.id === logId && !l.clickedAt)) {
        const nowIso = new Date().toISOString();
        await writeStoreKeyValue(
          'retention_logs',
          logs.map((l) => (l && l.id === logId && !l.clickedAt ? { ...l, clickedAt: nowIso } : l))
        );
      }
    }
    res.redirect(302, coupon ? `/catalog?coupon=${encodeURIComponent(coupon)}` : '/library');
  });

  app.post('/api/retention/process', async (req, res) => {
    if (!isCronAuthorized(req) && !readAdminSession(req)) {
      res.status(401).json({ ok: false, error: 'Admin or cron authorization required.' });
      return;
    }
    const nowMs =
      process.env.NODE_ENV !== 'production' && typeof req.body?.nowMs === 'number'
        ? req.body.nowMs
        : Date.now();
    const summary = await processRetentionSequences(nowMs);
    res.json({ ok: true, ...summary });
  });

  app.get('/api/admin/retention', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    const rawEnr = await readStoreKeyValue('retention_enrollments');
    const enrollments: RetentionEnrollment[] = Array.isArray(rawEnr) ? rawEnr : [];
    const rawLogs = await readStoreKeyValue('retention_logs');
    const logs: RetentionLogEntry[] = Array.isArray(rawLogs) ? rawLogs : [];
    res.json({
      ok: true,
      summary: {
        activeEnrollments: enrollments.filter((e) => e.status === 'active').length,
        totalSent: logs.length,
        opened: logs.filter((l) => Boolean(l.openedAt)).length,
        clicked: logs.filter((l) => Boolean(l.clickedAt)).length,
        converted: logs.filter((l) => Boolean(l.convertedAt)).length,
      },
      logs: logs.slice(0, 50),
    });
  });

  // User Referral Program (separate from external Affiliate Program)
  interface ReferralSettings {
    rewardType: 'wallet_credit' | 'discount';
    referrerRewardNgn: number;
    newBuyerRewardNgn: number;
    ownerConfirmed: boolean;
  }
  interface UserReferralRecord {
    id: string;
    referrerCode: string;
    referrerEmail: string;
    referredEmail: string;
    referredName?: string;
    signedUpAt: string;
    convertedAt?: string;
    orderId?: string;
    orderTotalNgn?: number;
    referrerCreditNgn?: number;
    newBuyerCreditNgn?: number;
    status: 'signed_up' | 'converted';
  }

  function makeUserReferralCode(email: string): string {
    const clean = email.trim().toLowerCase();
    let hash = 0;
    for (let i = 0; i < clean.length; i += 1) {
      hash = ((hash << 5) - hash + clean.charCodeAt(i)) | 0;
    }
    const prefix = clean.split('@')[0].replace(/[^a-z0-9]/g, '').slice(0, 4).toUpperCase() || 'USER';
    return `DWC-${prefix}${Math.abs(hash).toString(36).slice(0, 4).toUpperCase()}`;
  }

  async function getReferralSettings(): Promise<ReferralSettings> {
    const raw = await readStoreKeyValue('referral_settings');
    if (raw && typeof raw === 'object') {
      const r = raw as Partial<ReferralSettings>;
      return {
        rewardType: r.rewardType === 'discount' ? 'discount' : 'wallet_credit',
        referrerRewardNgn: typeof r.referrerRewardNgn === 'number' ? r.referrerRewardNgn : 1000,
        newBuyerRewardNgn: typeof r.newBuyerRewardNgn === 'number' ? r.newBuyerRewardNgn : 1000,
        ownerConfirmed: Boolean(r.ownerConfirmed),
      };
    }
    return {
      rewardType: 'wallet_credit',
      referrerRewardNgn: 1000,
      newBuyerRewardNgn: 1000,
      ownerConfirmed: false,
    };
  }

  app.get('/api/referrals/me', async (req, res) => {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!email) {
      res.status(400).json({ ok: false, error: 'email required.' });
      return;
    }
    // Referral records contain other people's referred emails, so only the
    // signed-in owner of the address may read them.
    const session = readUserSession(req);
    if (!session || session.email !== email) {
      res.status(401).json({ ok: false, error: 'Sign-in session required to view referral data.' });
      return;
    }
    const code = makeUserReferralCode(email);
    const rawRefs = await readStoreKeyValue('user_referrals');
    const refs: UserReferralRecord[] = Array.isArray(rawRefs) ? rawRefs : [];
    const rawWallets = await readStoreKeyValue('user_wallet_credits');
    const wallets: Record<string, number> =
      rawWallets && typeof rawWallets === 'object' ? (rawWallets as Record<string, number>) : {};
    const settings = await getReferralSettings();
    const myReferrals = refs.filter((r) => r.referrerEmail === email || r.referrerCode === code);
    res.json({
      ok: true,
      code,
      walletCreditNgn: wallets[email] ?? 0,
      settings,
      referrals: myReferrals,
    });
  });

  app.post('/api/referrals/register', async (req, res) => {
    const { referrerCode, referredEmail, referredName } = req.body ?? {};
    const cleanCode = typeof referrerCode === 'string' ? referrerCode.trim().toUpperCase() : '';
    const cleanEmail = typeof referredEmail === 'string' ? referredEmail.trim().toLowerCase() : '';
    if (!cleanCode || !cleanEmail) {
      res.status(400).json({ ok: false, error: 'referrerCode and referredEmail required.' });
      return;
    }
    if (!checkRateLimit(req.ip || 'unknown', 'referral-register', 10, 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many referral registrations. Please try again later.' });
      return;
    }
    const rawRefs = await readStoreKeyValue('user_referrals');
    const refs: UserReferralRecord[] = Array.isArray(rawRefs) ? rawRefs : [];
    if (refs.some((r) => r.referredEmail === cleanEmail)) {
      res.json({ ok: true, alreadyRecorded: true });
      return;
    }
    if (makeUserReferralCode(cleanEmail) === cleanCode) {
      res.status(400).json({ ok: false, error: 'Self-referral is not allowed.' });
      return;
    }
    const existingReferrer = refs.find((r) => r.referrerCode === cleanCode)?.referrerEmail || cleanCode;
    const record: UserReferralRecord = {
      id: `uref_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      referrerCode: cleanCode,
      referrerEmail: existingReferrer,
      referredEmail: cleanEmail,
      referredName: typeof referredName === 'string' ? referredName.slice(0, 80) : undefined,
      signedUpAt: new Date().toISOString(),
      status: 'signed_up',
    };
    await writeStoreKeyValue('user_referrals', [record, ...refs].slice(0, 500));
    res.json({ ok: true, record });
  });

  app.post('/api/referrals/convert', async (req, res) => {
    const { referredEmail, orderId, orderTotalNgn } = req.body ?? {};
    const cleanEmail = typeof referredEmail === 'string' ? referredEmail.trim().toLowerCase() : '';
    if (!cleanEmail || !orderId) {
      res.status(400).json({ ok: false, error: 'referredEmail and orderId required.' });
      return;
    }
    if (!checkRateLimit(req.ip || 'unknown', 'referral-convert', 10, 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many conversion requests. Please try again later.' });
      return;
    }
    const rawRefs = await readStoreKeyValue('user_referrals');
    const refs: UserReferralRecord[] = Array.isArray(rawRefs) ? rawRefs : [];
    const target = refs.find((r) => r.referredEmail === cleanEmail && r.status === 'signed_up');
    if (!target) {
      res.json({ ok: true, converted: false });
      return;
    }
    const settings = await getReferralSettings();
    const nowIso = new Date().toISOString();
    const updatedRefs = refs.map((r) =>
      r.id === target.id
        ? {
            ...r,
            status: 'converted' as const,
            convertedAt: nowIso,
            orderId: String(orderId),
            orderTotalNgn: Number(orderTotalNgn) || 0,
            referrerCreditNgn: settings.referrerRewardNgn,
            newBuyerCreditNgn: settings.newBuyerRewardNgn,
          }
        : r
    );
    await writeStoreKeyValue('user_referrals', updatedRefs);

    const rawWallets = await readStoreKeyValue('user_wallet_credits');
    const wallets: Record<string, number> =
      rawWallets && typeof rawWallets === 'object' ? { ...(rawWallets as Record<string, number>) } : {};
    if (target.referrerEmail && target.referrerEmail.includes('@')) {
      wallets[target.referrerEmail] = (wallets[target.referrerEmail] ?? 0) + settings.referrerRewardNgn;
    }
    wallets[cleanEmail] = (wallets[cleanEmail] ?? 0) + settings.newBuyerRewardNgn;
    await writeStoreKeyValue('user_wallet_credits', wallets);
    res.json({
      ok: true,
      converted: true,
      referrerCreditNgn: settings.referrerRewardNgn,
      newBuyerCreditNgn: settings.newBuyerRewardNgn,
    });
  });

  app.get('/api/admin/fraud-logs', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    const raw = await readStoreKeyValue('fraud_and_chargeback_logs');
    const logs = Array.isArray(raw) ? raw : [];
    res.json({ ok: true, logs });
  });

  app.post('/api/admin/fraud-logs/:id/resolve', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    const { id } = req.params;
    const raw = await readStoreKeyValue('fraud_and_chargeback_logs');
    const logs: Array<Record<string, unknown>> = Array.isArray(raw) ? raw : [];
    const updated = logs.map((l) =>
      l && l.id === id ? { ...l, status: 'resolved', resolvedAt: new Date().toISOString() } : l
    );
    await writeStoreKeyValue('fraud_and_chargeback_logs', updated);
    res.json({ ok: true });
  });

  // Payment Reconciliation Automation (Paystack Settlements vs Paid Orders)
  app.post('/api/admin/reconciliation/run', async (req, res) => {
    if (!isCronAuthorized(req) && !readAdminSession(req)) {
      res.status(401).json({ ok: false, error: 'Admin or cron authorization required.' });
      return;
    }
    const rawOrders = await readStoreKeyValue('orders');
    const orders: Array<Record<string, unknown>> = Array.isArray(rawOrders) ? rawOrders : [];
    const paidPaystackOrders = orders.filter(
      (o) =>
        o &&
        o.status === 'completed' &&
        o.paymentMethod !== 'gtb_whatsapp' &&
        Number(o.total || 0) > 0
    );

    const verifiedRaw = await readStoreKeyValue('paystack_verified_refs');
    const verifiedMap: Record<string, Record<string, unknown>> =
      verifiedRaw && typeof verifiedRaw === 'object' ? (verifiedRaw as Record<string, Record<string, unknown>>) : {};

    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    const settlements = new Map<string, { reference: string; amountNgn: number }>();
    for (const [ref, info] of Object.entries(verifiedMap)) {
      settlements.set(ref, {
        reference: ref,
        amountNgn: typeof info?.amountKobo === 'number' ? Math.round(info.amountKobo / 100) : 0,
      });
    }
    if (secretKey && process.env.NODE_ENV !== 'test') {
      try {
        const psResp = await fetch('https://api.paystack.co/transaction?status=success&perPage=100', {
          headers: { Authorization: `Bearer ${secretKey}` },
        });
        if (psResp.ok) {
          const psJson = (await psResp.json()) as {
            data?: Array<{ reference?: string; amount?: number }>;
          };
          for (const tx of psJson.data || []) {
            if (tx.reference) {
              settlements.set(tx.reference, {
                reference: tx.reference,
                amountNgn: typeof tx.amount === 'number' ? Math.round(tx.amount / 100) : 0,
              });
            }
          }
        }
      } catch {
        // Fallback to local verified refs
      }
    }

    const orderRefs = new Set<string>();
    const mismatches: Array<{
      kind: 'paid_order_missing_settlement' | 'settlement_missing_order';
      orderId?: string;
      reference: string;
      amountNgn: number;
      email?: string;
    }> = [];

    for (const ord of paidPaystackOrders) {
      const ref = String(ord.paymentReference || '');
      if (ref) orderRefs.add(ref);
      if (!ref || !settlements.has(ref)) {
        mismatches.push({
          kind: 'paid_order_missing_settlement',
          orderId: String(ord.id || ''),
          reference: ref || 'missing_ref',
          amountNgn: Number(ord.total || 0),
          email: typeof ord.customerEmail === 'string' ? ord.customerEmail : undefined,
        });
      }
    }
    for (const [ref, st] of settlements.entries()) {
      if (!orderRefs.has(ref)) {
        mismatches.push({
          kind: 'settlement_missing_order',
          reference: ref,
          amountNgn: st.amountNgn,
        });
      }
    }

    const report = {
      id: `rec_${Date.now().toString(36)}`,
      checkedAt: new Date().toISOString(),
      paidOrdersChecked: paidPaystackOrders.length,
      settlementsChecked: settlements.size,
      mismatchCount: mismatches.length,
      mismatches: mismatches.slice(0, 50),
    };
    const prevRaw = await readStoreKeyValue('reconciliation_reports');
    const prevReports = Array.isArray(prevRaw) ? prevRaw : [];
    await writeStoreKeyValue('reconciliation_reports', [report, ...prevReports].slice(0, 30));
    res.json({ ok: true, report });
  });

  app.get('/api/admin/reconciliation', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    const raw = await readStoreKeyValue('reconciliation_reports');
    const reports = Array.isArray(raw) ? raw : [];
    res.json({ ok: true, latest: reports[0] ?? null, reports: reports.slice(0, 10) });
  });

  // Uptime Monitoring & Alerting (Homepage, Checkout, Payment Webhook + DB ping)
  app.get('/api/uptime/health', async (_req, res) => {
    let database: 'ok' | 'degraded' = 'ok';
    try {
      await readStoreKeyValue('uptime_checks');
    } catch {
      database = 'degraded';
    }
    res.json({
      ok: true,
      service: 'digitalwealthcreators.org.ng',
      database,
      endpoints: ['/', '/catalog', '/api/paystack/initialize', '/api/paystack/webhook'],
      timestamp: new Date().toISOString(),
    });
  });

  // Shared uptime probe used by the manual admin button and the daily-maintenance cron.
  async function runUptimeCheckOnce() {
    const baseUrl = process.env.SITE_URL || 'https://digitalwealthcreators.org.ng';
    const targets = [
      { name: 'Homepage', url: `${baseUrl}/` },
      { name: 'Checkout / Catalog', url: `${baseUrl}/catalog` },
      { name: 'Payment Webhook Health', url: `${baseUrl}/api/uptime/health` },
    ];
    const results = await Promise.all(
      targets.map(async (t) => {
        const start = Date.now();
        try {
          const resp = await fetch(t.url, { method: 'GET' });
          return {
            name: t.name,
            url: t.url,
            ok: resp.status < 500,
            status: resp.status,
            latencyMs: Date.now() - start,
          };
        } catch {
          return {
            name: t.name,
            url: t.url,
            ok: false,
            status: 0,
            latencyMs: Date.now() - start,
          };
        }
      })
    );
    const down = results.filter((r) => !r.ok);
    const record = {
      id: `upt_${Date.now().toString(36)}`,
      checkedAt: new Date().toISOString(),
      allHealthy: down.length === 0,
      results,
    };
    const prevRaw = await readStoreKeyValue('uptime_checks');
    const prev = Array.isArray(prevRaw) ? prevRaw : [];
    await writeStoreKeyValue('uptime_checks', [record, ...prev].slice(0, 50));
    if (down.length > 0) {
      const alertEmail = process.env.ADMIN_ALERT_EMAIL || 'support@digitalwealthcreators.org.ng';
      await sendViaEmailService({
        recipients: [{ email: alertEmail }],
        subject: `[URGENT] Downtime detected on digitalwealthcreators.org.ng`,
        html: `<p>The following critical endpoints failed health check:</p><ul>${down
          .map((d) => `<li><strong>${d.name}</strong> (${d.url}) — status ${d.status}</li>`)
          .join('')}</ul>`,
      }).catch(() => {});
      if (process.env.UPTIME_ALERT_WEBHOOK_URL) {
        await fetch(process.env.UPTIME_ALERT_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: `URGENT Downtime on digitalwealthcreators.org.ng: ${down.map((d) => `${d.name} (${d.status})`).join(', ')}`,
          }),
        }).catch(() => {});
      }
    }
    return { record, down };
  }

  app.post('/api/uptime/check', async (req, res) => {
    if (!isCronAuthorized(req) && !readAdminSession(req)) {
      res.status(401).json({ ok: false, error: 'Admin or cron authorization required.' });
      return;
    }
    const { record } = await runUptimeCheckOnce();
    res.json({ ok: true, record });
  });

  app.get('/api/admin/uptime', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    const raw = await readStoreKeyValue('uptime_checks');
    const checks = Array.isArray(raw) ? raw : [];
    res.json({ ok: true, latest: checks[0] ?? null, checks: checks.slice(0, 20) });
  });

  // Multi-Currency Exchange Rate & Visitor Locale Default (USD price display only; NGN settlement)
  let cachedExchangeRate: { ngnPerUsd: number; fetchedAtMs: number } = {
    ngnPerUsd: 1600,
    fetchedAtMs: 0,
  };

  app.get('/api/currency/rate', async (req, res) => {
    const nowMs = Date.now();
    if (
      process.env.NODE_ENV !== 'test' &&
      nowMs - cachedExchangeRate.fetchedAtMs > 6 * 60 * 60_000
    ) {
      try {
        const resp = await fetch('https://open.er-api.com/v6/latest/USD');
        if (resp.ok) {
          const data = (await resp.json()) as { rates?: { NGN?: number } };
          if (typeof data.rates?.NGN === 'number' && data.rates.NGN > 100) {
            cachedExchangeRate = { ngnPerUsd: Math.round(data.rates.NGN), fetchedAtMs: nowMs };
          }
        }
      } catch {
        // Keep last cached rate
      }
    }
    const countryHeader = (req.header('x-vercel-ip-country') || req.header('cf-ipcountry') || '').toUpperCase();
    const acceptLang = (req.header('accept-language') || '').toLowerCase();
    const isNigeria = countryHeader ? countryHeader === 'NG' : acceptLang.includes('en-ng') || !countryHeader;
    res.json({
      ok: true,
      base: 'NGN',
      ngnPerUsd: cachedExchangeRate.ngnPerUsd,
      defaultCurrency: isNigeria ? 'NGN' : 'USD',
      paystackUsdCheckoutEnabled: false,
      note: 'USD is scoped as price display only. Checkout settles in NGN via Paystack pending business owner international processor decision.',
    });
  });

  // Google Sheet Webhook Proxy Routes (/api/lead, /api/enroll, /api/corporate-lead)
  async function handleGoogleSheetForward(
    type: 'lead' | 'enroll' | 'corporate' | 'domain_offer',
    req: Request,
    res: Response
  ): Promise<void> {
    if (!checkRateLimit(req.ip || 'unknown', `sheet-${type}`, 20, 60_000)) {
      res.status(429).json({ success: false, error: 'Too many submissions. Please wait a minute.' });
      return;
    }
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const payload = {
        type,
        ...body,
        submittedAt: new Date().toISOString(),
      };
      const raw = await readStoreKeyValue('sheet_submissions');
      const existing = Array.isArray(raw) ? raw : [];
      await writeStoreKeyValue('sheet_submissions', [payload, ...existing].slice(0, 500));

      // Send notification email via central Resend helper (From samuel@, Reply-To sbomotoso@gmail.com)
      const emailPromise = sendFormNotificationEmail({ formType: type, payload }).catch(() => ({
        ok: false,
      }));

      const webhookUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL?.trim();
      if (!webhookUrl) {
        await emailPromise;
        res.json({
          success: true,
          storedLocally: true,
          data: { message: 'Saved locally; set GOOGLE_SHEET_WEBHOOK_URL in Vercel env to sync to Google Sheets.' },
        });
        return;
      }

      const [sheetResp] = await Promise.all([
        fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }),
        emailPromise,
      ]);
      const data = await sheetResp.json().catch(() => ({ ok: sheetResp.ok }));
      if (!sheetResp.ok) {
        res.status(502).json({ success: false, error: 'Google Sheet webhook error.', data });
        return;
      }
      res.json({ success: true, data });
    } catch {
      res.status(500).json({ success: false });
    }
  }

  // Masterclass Email + WhatsApp Follow-Up Sequence (Day 0 -> Day 1 -> Day 2)
  type MasterclassFollowupStage = 'day0' | 'day1' | 'day2';
  interface MasterclassLeadRecord {
    id: string;
    name: string;
    email: string;
    whatsapp?: string;
    registeredAt: string;
    sentStages: MasterclassFollowupStage[];
    converted: boolean;
  }

  function buildMasterclassStageContent(
    stage: MasterclassFollowupStage,
    leadName: string,
    siteUrl: string
  ) {
    const safeLeadName = typeof leadName === 'string' && leadName.trim() ? leadName.trim() : 'Friend';
    const firstName = safeLeadName.split(/\s+/)[0] || 'Friend';
    const waGroupLink =
      'https://wa.me/2348034710699?text=' +
      encodeURIComponent(
        `Hello Digital Wealth Creators! I registered for the Free Masterclass (${safeLeadName}) and want to join the WhatsApp Group.`
      );
    const beginnersLink = `${siteUrl}/courses/ai-for-beginners?code=MASTERCLASS20`;
    const executivesLink = `${siteUrl}/courses/ai-for-executives?code=MASTERCLASS20`;

    if (stage === 'day0') {
      return {
        subject: 'Welcome! Your DWC Masterclass Seat + WhatsApp Group Link',
        html: `<p>Hi ${firstName},</p><p>Thank you for registering for the <strong>Free AI &amp; Digital Wealth Masterclass</strong> with Digital Wealth Creators (DWC).</p><p><strong>Next step:</strong> Click below to join our WhatsApp class group so you get the live link and starter checklist:</p><p><a href="${waGroupLink}">Join Masterclass WhatsApp Group</a></p><p>As a registered attendee, you also unlock <strong>20% OFF</strong> our paid courses with code <code>MASTERCLASS20</code>.</p>`,
        waText: `Hi ${firstName}! Thank you for registering for the Free DWC AI Masterclass. Join our WhatsApp class group here so you don't miss the live link & starter checklist: ${waGroupLink}`,
      };
    }
    if (stage === 'day1') {
      return {
        subject: 'Reminder: What You Will Learn in the DWC AI Masterclass',
        html: `<p>Hi ${firstName},</p><p>Quick reminder about your <strong>Free AI &amp; Digital Wealth Masterclass</strong>! Here is what we will cover:</p><ul><li>How to use practical AI workflows to save hours every week</li><li>Turning ideas into real websites and digital products with zero coding</li><li>How to monetize your skills in Nigeria and globally</li></ul><p>Make sure you are in the WhatsApp group for updates: <a href="${waGroupLink}">Join WhatsApp Group</a></p>`,
        waText: `Hi ${firstName}! Reminder for your Free DWC AI Masterclass. You'll learn practical AI workflows, building digital products without coding, and monetizing your skills. Need the group link? ${waGroupLink}`,
      };
    }
    return {
      subject: 'Masterclass 20% Off Offer (Code: MASTERCLASS20) — Enroll Today',
      html: `<p>Hi ${firstName},</p><p>Thanks for joining the DWC Masterclass! Ready to go deeper? Masterclass attendees get <strong>20% OFF</strong> with code <code>MASTERCLASS20</code>:</p><ul><li><a href="${beginnersLink}">AI for Beginners (₦8,000 instead of ₦10,000) — Paystack Checkout</a></li><li><a href="${executivesLink}">AI for Executives (₦20,000 instead of ₦25,000) — Paystack Checkout</a></li></ul>`,
      waText: `Hi ${firstName}! Thanks for attending the DWC AI Masterclass. Ready for the full step-by-step training? Masterclass attendees get 20% OFF with code MASTERCLASS20. Pay securely via Paystack here: ${beginnersLink} (or Executives: ${executivesLink})`,
    };
  }

  let masterclassFollowupMutex: Promise<void> = Promise.resolve();
  function withMasterclassMutex<T>(fn: () => Promise<T>): Promise<T> {
    const run = masterclassFollowupMutex.then(fn, fn);
    masterclassFollowupMutex = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  function getMasterclassLeadKey(lead: Record<string, unknown>, fallbackIndex?: number): string {
    if (typeof lead.id === 'string' && lead.id.trim()) {
      return `id:${lead.id.trim()}`;
    }
    if (typeof lead.email === 'string' && lead.email.trim()) {
      return `email:${lead.email.trim().toLowerCase()}`;
    }
    return fallbackIndex !== undefined ? `idx:${fallbackIndex}` : '';
  }

  async function processMasterclassFollowupSequence(nowMs = Date.now()) {
    return withMasterclassMutex(async () => {
      const rawLeads = await readStoreKeyValue('masterclass_leads');
      const leads: unknown[] = Array.isArray(rawLeads) ? rawLeads : [];
      const rawLogs = await readStoreKeyValue('masterclass_followup_logs');
      const logs: Array<Record<string, unknown>> = Array.isArray(rawLogs) ? rawLogs : [];
      const siteUrl = (
        process.env.VITE_PUBLIC_SITE_URL || 'https://digitalwealthcreators.org.ng'
      ).replace(/\/+$/, '');

      const stagesAddedByKey = new Map<string, MasterclassFollowupStage>();
      const logsAdded: Array<Record<string, unknown>> = [];
      let dispatched = 0;

      const results = await Promise.all(
        leads.map(async (rawLead, index) => {
          if (!rawLead || typeof rawLead !== 'object' || Array.isArray(rawLead)) {
            return null;
          }
          const lead = rawLead as Partial<MasterclassLeadRecord> & Record<string, unknown>;
          if (lead.converted) return null;

          const sentStages: MasterclassFollowupStage[] = Array.isArray(lead.sentStages)
            ? lead.sentStages.filter(
                (s): s is MasterclassFollowupStage => s === 'day0' || s === 'day1' || s === 'day2'
              )
            : [];
          const safeName =
            typeof lead.name === 'string' && lead.name.trim() ? lead.name.trim() : 'Friend';
          const registeredMs =
            typeof lead.registeredAt === 'string' ? Date.parse(lead.registeredAt) : NaN;
          const elapsedHours = Number.isFinite(registeredMs)
            ? (nowMs - registeredMs) / (1000 * 60 * 60)
            : NaN;

          let stageToSend: MasterclassFollowupStage | null = null;
          if (!sentStages.includes('day0')) {
            stageToSend = 'day0';
          } else if (elapsedHours >= 24 && !sentStages.includes('day1')) {
            stageToSend = 'day1';
          } else if (elapsedHours >= 48 && !sentStages.includes('day2')) {
            stageToSend = 'day2';
          }
          if (!stageToSend) return null;

          const hasValidEmail = typeof lead.email === 'string' && lead.email.trim().length > 0;
          const cleanEmail = hasValidEmail ? (lead.email as string).trim() : '';
          const safeId =
            typeof lead.id === 'string' && lead.id.trim()
              ? lead.id.trim()
              : `mcl-unknown-${index}`;
          const rawWhatsapp = typeof lead.whatsapp === 'string' ? lead.whatsapp : undefined;
          const cleanWa = rawWhatsapp ? rawWhatsapp.replace(/\D/g, '') : '';
          const content = buildMasterclassStageContent(stageToSend, safeName, siteUrl);
          const whatsappUrl = cleanWa
            ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(content.waText)}`
            : undefined;

          const emailResult: { ok: boolean; error?: string } = hasValidEmail
            ? await sendViaEmailService({
                recipients: [{ email: cleanEmail, name: safeName }],
                subject: content.subject,
                html: content.html,
              }).catch((err: unknown) => ({
                ok: false as const,
                error: err instanceof Error ? err.message : 'Email send failed',
              }))
            : { ok: false, error: 'Missing or invalid email address' };

          const emailSent = Boolean(emailResult?.ok);
          const entry: Record<string, unknown> = {
            id: `mcf-${safeId}-${stageToSend}`,
            leadId: safeId,
            email: cleanEmail,
            whatsapp: rawWhatsapp,
            stage: stageToSend,
            sentAt: new Date(nowMs).toISOString(),
            emailSent,
            ...(emailSent ? {} : { emailError: emailResult?.error || 'Email send failed' }),
            whatsappUrl,
          };

          const leadKey = getMasterclassLeadKey(lead, index);
          return {
            leadKey,
            stageToSend,
            emailSent,
            entry,
          };
        })
      );

      for (const item of results) {
        if (!item) continue;
        logsAdded.push(item.entry);
        if (item.emailSent) {
          dispatched += 1;
          if (item.leadKey) {
            stagesAddedByKey.set(item.leadKey, item.stageToSend);
          }
        }
      }

      if (stagesAddedByKey.size > 0) {
        const latestRawLeads = await readStoreKeyValue('masterclass_leads');
        const latestLeads: unknown[] = Array.isArray(latestRawLeads) ? latestRawLeads : leads;
        const mergedLeads = latestLeads.map((rawItem, idx) => {
          if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) {
            return rawItem;
          }
          const item = rawItem as Partial<MasterclassLeadRecord> & Record<string, unknown>;
          const itemKey = getMasterclassLeadKey(item, idx);
          const addedStage = itemKey ? stagesAddedByKey.get(itemKey) : undefined;
          if (!addedStage) return rawItem;
          const existingStages = Array.isArray(item.sentStages) ? item.sentStages : [];
          if (existingStages.includes(addedStage)) return rawItem;
          return { ...item, sentStages: [...existingStages, addedStage] };
        });
        await writeStoreKeyValue('masterclass_leads', mergedLeads.slice(0, 500));
      }

      if (logsAdded.length > 0) {
        const latestRawLogs = await readStoreKeyValue('masterclass_followup_logs');
        const latestLogs: Array<Record<string, unknown>> = Array.isArray(latestRawLogs)
          ? latestRawLogs
          : logs;
        await writeStoreKeyValue(
          'masterclass_followup_logs',
          [...logsAdded, ...latestLogs].slice(0, 500)
        );
      }

      return { checked: leads.length, dispatched, logsAdded };
    });
  }

  app.post('/api/lead', async (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    if (body.source === 'masterclass' && typeof body.email === 'string' && body.email.includes('@')) {
      const cleanEmail = body.email.trim().toLowerCase();
      const cleanName = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : 'Friend';
      const cleanWa = typeof body.whatsapp === 'string' ? body.whatsapp.trim() : undefined;
      let shouldProcessFollowup = false;
      await withMasterclassMutex(async () => {
        const rawLeads = await readStoreKeyValue('masterclass_leads');
        const leads: unknown[] = Array.isArray(rawLeads) ? rawLeads : [];
        const exists = leads.some(
          (l) =>
            Boolean(l && typeof l === 'object' && !Array.isArray(l)) &&
            typeof (l as Record<string, unknown>).email === 'string' &&
            ((l as Record<string, unknown>).email as string).trim().toLowerCase() === cleanEmail
        );
        if (!exists) {
          const record: MasterclassLeadRecord = {
            id: `mcl-${Date.now().toString(36)}`,
            name: cleanName,
            email: cleanEmail,
            whatsapp: cleanWa,
            registeredAt: new Date().toISOString(),
            sentStages: [],
            converted: false,
          };
          await writeStoreKeyValue('masterclass_leads', [record, ...leads].slice(0, 500));
          shouldProcessFollowup = true;
        }
      });
      if (shouldProcessFollowup) {
        await processMasterclassFollowupSequence().catch(() => {});
      }
    }
    await handleGoogleSheetForward('lead', req, res);
  });

  const handleMasterclassFollowupProcess = async (req: Request, res: Response) => {
    if (!isCronAuthorized(req)) {
      res.status(401).json({ ok: false, error: 'Cron authorization required.' });
      return;
    }
    const dryRunParam = String(req.query.dryRun || '').trim().toLowerCase();
    const dryRun = dryRunParam === '1' || dryRunParam === 'true';

    try {
      if (dryRun) {
        await masterclassFollowupMutex;
        const rawLeads = await readStoreKeyValue('masterclass_leads');
        const checked = Array.isArray(rawLeads) ? rawLeads.length : 0;
        res.json({ ok: true, dryRun: true, checked, dispatched: 0, logsAdded: [] });
        return;
      }
      const result = await processMasterclassFollowupSequence();
      res.json({ ok: true, dryRun: false, ...result });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Masterclass follow-up processing failed',
      });
    }
  };

  app.post('/api/masterclass-followup/process', handleMasterclassFollowupProcess);
  app.get('/api/masterclass-followup/process', handleMasterclassFollowupProcess);

  app.post('/api/enroll', async (req, res) => {
    await handleGoogleSheetForward('enroll', req, res);
  });

  app.post('/api/corporate-lead', async (req, res) => {
    await handleGoogleSheetForward('corporate', req, res);
  });

  app.post('/api/domain-offer', async (req, res) => {
    await handleGoogleSheetForward('domain_offer', req, res);
  });

  const handleTestEmail = async (_req: Request, res: Response) => {
    const result = await sendResendEmail({
      from: DWC_RESEND_FROM,
      to: 'sbomotoso@gmail.com',
      replyTo: DWC_REPLY_TO,
      subject: 'Resend Test - DWC Works',
      html: '<p>Your samuel@ email is working</p>',
      text: 'Your samuel@ email is working',
    });
    if (!result.ok) {
      res.status(500).json({
        ok: false,
        from: DWC_RESEND_FROM,
        replyTo: DWC_REPLY_TO,
        to: 'sbomotoso@gmail.com',
        error: result.error,
      });
      return;
    }
    res.json({
      ok: true,
      id: result.id,
      from: DWC_RESEND_FROM,
      replyTo: DWC_REPLY_TO,
      to: 'sbomotoso@gmail.com',
      subject: 'Resend Test - DWC Works',
      message: 'Your samuel@ email is working',
    });
  };
  app.get('/api/test-email', handleTestEmail);
  app.post('/api/test-email', handleTestEmail);

  app.post('/api/resend/inbound', async (req: Request, res: Response) => {
    try {
      const event = (req.body && typeof req.body === 'object' ? req.body : {}) as {
        type?: string;
        data?: {
          email_id?: string;
          from?: string;
          to?: string[];
          subject?: string;
          html?: string;
          text?: string;
        };
      };

      if (event.type !== 'email.received' || !event.data) {
        res.json({ ok: true, ignored: true });
        return;
      }

      const apiKey = (process.env.RESEND_API_KEY || '').trim();
      const emailId = event.data.email_id;
      let fromAddr = event.data.from || DWC_REPLY_TO;
      let subject = event.data.subject || 'New message to samuel@digitalwealthcreators.org.ng';
      let html = event.data.html || '';
      let text = event.data.text || '';

      if (apiKey && emailId) {
        const detailResp = await fetch(
          `https://api.resend.com/emails/receiving/${encodeURIComponent(emailId)}`,
          { headers: { Authorization: `Bearer ${apiKey}` } }
        ).catch(() => null);
        if (detailResp && detailResp.ok) {
          const detail = (await detailResp.json().catch(() => ({}))) as {
            from?: string;
            subject?: string;
            html?: string;
            text?: string;
          };
          if (detail.from) fromAddr = detail.from;
          if (detail.subject) subject = detail.subject;
          if (detail.html) html = detail.html;
          if (detail.text) text = detail.text;
        }
      }

      const forwardHtml =
        html ||
        `<p><strong>From:</strong> ${escapeHtml(fromAddr)}</p><pre>${escapeHtml(text || '(No body)')}</pre>`;

      const result = await sendResendEmail({
        from: DWC_RESEND_FROM,
        to: 'sbomotoso@gmail.com',
        replyTo: fromAddr.includes('@') ? fromAddr : DWC_REPLY_TO,
        subject: `[DWC Inbox] ${subject}`,
        html: `<p style="font-size:12px;color:#475569;">Forwarded from <strong>samuel@digitalwealthcreators.org.ng</strong> · Original sender: ${escapeHtml(fromAddr)}</p><hr/>${forwardHtml}`,
        text: text ? `From: ${fromAddr}\n\n${text}` : undefined,
      });

      res.json({ ok: result.ok, forwarded: result.ok, id: result.id });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Inbound forward failed.',
      });
    }
  });

  app.post('/api/domains/sell', async (req, res) => {
    await handleGoogleSheetForward('domain_offer', req, res);
  });

  function readDomainConfigFromDisk() {
    let domains: unknown[] = [];
    let settings: Record<string, unknown> = {};
    try {
      const dPath = path.join(process.cwd(), 'domains.json');
      if (fs.existsSync(dPath)) {
        const parsed = JSON.parse(fs.readFileSync(dPath, 'utf8')) as { domains?: unknown[] };
        if (Array.isArray(parsed.domains)) domains = parsed.domains;
      }
    } catch {
      // ignore
    }
    try {
      const sPath = path.join(process.cwd(), 'settings.json');
      if (fs.existsSync(sPath)) {
        settings = JSON.parse(fs.readFileSync(sPath, 'utf8')) as Record<string, unknown>;
      }
    } catch {
      // ignore
    }
    return { domains, settings };
  }

  app.get('/api/domains/data', async (_req, res) => {
    const disk = readDomainConfigFromDisk();
    const storedSettings = await readStoreKeyValue('domain_settings');
    const mergedSettings =
      storedSettings && typeof storedSettings === 'object'
        ? { ...disk.settings, ...(storedSettings as Record<string, unknown>) }
        : disk.settings;
    res.json({
      ok: true,
      domains: disk.domains,
      settings: mergedSettings,
    });
  });

  app.put('/api/domains/settings', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    await writeStoreKeyValue('domain_settings', body);
    try {
      const sPath = path.join(process.cwd(), 'settings.json');
      fs.writeFileSync(sPath, JSON.stringify(body, null, 2), 'utf8');
    } catch {
      // Vercel read-only filesystem: KV store already persisted above
    }
    res.json({ ok: true, settings: body });
  });

  app.post('/api/domains/vip-unlock', async (req, res) => {
    const { password } = (req.body || {}) as { password?: string };
    const disk = readDomainConfigFromDisk();
    const storedSettings = await readStoreKeyValue('domain_settings');
    const merged =
      storedSettings && typeof storedSettings === 'object'
        ? { ...disk.settings, ...(storedSettings as Record<string, unknown>) }
        : disk.settings;
    const expected = typeof merged.vipPassword === 'string' && merged.vipPassword.trim()
      ? merged.vipPassword.trim()
      : 'DWC2026';
    if (String(password || '').trim() === expected) {
      res.json({ ok: true, unlocked: true });
      return;
    }
    res.status(401).json({ ok: false, error: 'Incorrect VIP password.' });
  });

  app.get('/api/admin/referrals', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    const rawRefs = await readStoreKeyValue('user_referrals');
    const refs: UserReferralRecord[] = Array.isArray(rawRefs) ? rawRefs : [];
    const settings = await getReferralSettings();
    const totalRevenueNgn = refs
      .filter((r) => r.status === 'converted')
      .reduce((s, r) => s + (r.orderTotalNgn ?? 0), 0);
    res.json({
      ok: true,
      settings,
      summary: {
        totalSignups: refs.length,
        totalConversions: refs.filter((r) => r.status === 'converted').length,
        totalRevenueNgn,
      },
      referrals: refs.slice(0, 100),
    });
  });

  app.put('/api/admin/referrals/settings', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    const { rewardType, referrerRewardNgn, newBuyerRewardNgn, ownerConfirmed } = req.body ?? {};
    const next: ReferralSettings = {
      rewardType: rewardType === 'discount' ? 'discount' : 'wallet_credit',
      referrerRewardNgn: Math.max(0, Number(referrerRewardNgn) || 0),
      newBuyerRewardNgn: Math.max(0, Number(newBuyerRewardNgn) || 0),
      ownerConfirmed: Boolean(ownerConfirmed),
    };
    await writeStoreKeyValue('referral_settings', next);
    res.json({ ok: true, settings: next });
  });

  // Safe single-recipient event registration confirmation dispatch
  app.post('/api/events/acknowledge', async (req, res) => {
    if (!checkRateLimit(req.ip || 'unknown', 'event-ack', 12, 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many confirmation requests.' });
      return;
    }
    try {
      const { email, name, subject, html } = req.body ?? {};
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (typeof email !== 'string' || !emailRegex.test(email.trim()) || !subject || !html) {
        res.status(400).json({ ok: false, error: 'Valid registrant email, subject, and html are required.' });
        return;
      }
      const safeSubject = sanitizeEmailHeader(String(subject)).slice(0, 200);
      if (!safeSubject) {
        res.status(400).json({ ok: false, error: 'Valid subject is required.' });
        return;
      }
      const result = await sendViaEmailService({
        recipients: [{ email: email.trim(), name: name ? String(name).slice(0, 120) : undefined }],
        subject: safeSubject,
        html: String(html),
      });
      res.status(result.ok ? 200 : result.provider === 'none' ? 503 : 502).json(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Event confirmation email failed';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  // Public & Server-Backed Certificate Registry
  app.post('/api/certificates/register', async (req, res) => {
    const userSession = readUserSession(req);
    const adminSession = readAdminSession(req);
    if (!userSession && !adminSession) {
      res.status(401).json({ ok: false, error: 'Authentication required to register a certificate.' });
      return;
    }
    const { certificateCode, productId, studentName, courseTitle, instructorName, completionPercent } =
      req.body ?? {};
    if (typeof certificateCode !== 'string' || !certificateCode.trim() || typeof productId !== 'string') {
      res.status(400).json({ ok: false, error: 'certificateCode and productId are required.' });
      return;
    }
    const cleanCode = certificateCode.trim().toUpperCase();
    const raw = await readStoreKeyValue('issued_certificates');
    const list: Array<Record<string, unknown>> = Array.isArray(raw) ? raw : [];
    const existing = list.find((c) => String(c?.certificateCode || '').toUpperCase() === cleanCode);
    if (existing) {
      res.json({ ok: true, certificate: existing });
      return;
    }
    const record = {
      certificateCode: cleanCode,
      userId: userSession?.sub || 'admin',
      studentName: typeof studentName === 'string' && studentName.trim() ? studentName.trim() : 'Verified Learner',
      productId,
      courseTitle: typeof courseTitle === 'string' && courseTitle.trim() ? courseTitle.trim() : 'Digital Wealth Creators Course',
      instructorName: typeof instructorName === 'string' && instructorName.trim() ? instructorName.trim() : 'S. B. OMOTOSO, FCIA',
      completionPercent: typeof completionPercent === 'number' ? completionPercent : 100,
      issuedAt: new Date().toISOString(),
    };
    await writeStoreKeyValue('issued_certificates', [record, ...list].slice(0, 1000));
    res.json({ ok: true, certificate: record });
  });

  app.get('/api/certificates/verify', async (req, res) => {
    const code = typeof req.query.code === 'string' ? req.query.code.trim().toUpperCase() : '';
    if (!code) {
      res.status(400).json({ ok: false, valid: false, error: 'Certificate code is required.' });
      return;
    }
    const raw = await readStoreKeyValue('issued_certificates');
    const list: Array<Record<string, unknown>> = Array.isArray(raw) ? raw : [];
    const found = list.find((c) => String(c?.certificateCode || '').toUpperCase() === code);
    if (!found) {
      res.json({ ok: true, valid: false });
      return;
    }
    res.json({ ok: true, valid: true, certificate: found });
  });

  // Admin User Role & Removal (Superadmin protected from demotion/removal by Admin)
  const isTargetSuperadmin = (u: Record<string, unknown> | undefined): boolean => {
    if (!u) return false;
    const superEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    return (
      u.adminTier === 'superadmin' ||
      (Boolean(superEmail) && String(u.email || '').trim().toLowerCase() === superEmail)
    );
  };

  app.post('/api/admin/users/:userId/role', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    const adminSession = readAdminSession(req);
    const { userId } = req.params;
    const { role } = req.body ?? {};
    if (role !== 'customer' && role !== 'instructor' && role !== 'admin') {
      res.status(400).json({ ok: false, error: 'Valid role required.' });
      return;
    }
    const rawUsers = await readStoreKeyValue('users');
    const users: Array<Record<string, unknown>> = Array.isArray(rawUsers) ? rawUsers : [];
    const target = users.find((u) => u && u.id === userId);
    if (!target) {
      res.status(404).json({ ok: false, error: 'User not found.' });
      return;
    }
    if (isTargetSuperadmin(target) && adminSession?.adminTier !== 'superadmin') {
      res.status(403).json({ ok: false, error: 'Admins cannot demote or modify the Superadmin.' });
      return;
    }
    const updated = users.map((u) => (u && u.id === userId ? { ...u, role } : u));
    await writeStoreKeyValue('users', updated);
    res.json({ ok: true, userId, role });
  });

  app.delete('/api/admin/users/:userId', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    const { userId } = req.params;
    const rawUsers = await readStoreKeyValue('users');
    const users: Array<Record<string, unknown>> = Array.isArray(rawUsers) ? rawUsers : [];
    const target = users.find((u) => u && u.id === userId);
    if (!target) {
      res.status(404).json({ ok: false, error: 'User not found.' });
      return;
    }
    if (isTargetSuperadmin(target)) {
      res.status(403).json({ ok: false, error: 'Admins cannot remove the Superadmin.' });
      return;
    }
    const updated = users.filter((u) => u && u.id !== userId);
    await writeStoreKeyValue('users', updated);
    res.json({ ok: true, removedUserId: userId });
  });

  // Admin Refund Processing — updates orders, revokes licenses, deactivates membership, & logs payment audit
  app.post('/api/admin/orders/:orderId/refund', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    const { orderId } = req.params;
    const { decision } = req.body ?? {};
    if (decision !== 'approved' && decision !== 'declined') {
      res.status(400).json({ ok: false, error: 'Decision must be approved or declined.' });
      return;
    }

    const rawOrders = await readStoreKeyValue('orders');
    const ordersList: Array<Record<string, unknown>> = Array.isArray(rawOrders) ? rawOrders : [];
    const targetOrder = ordersList.find((o) => o && o.id === orderId);

    const updatedOrders = ordersList.map((o) =>
      o && o.id === orderId
        ? {
            ...o,
            refundStatus: decision,
            status: decision === 'approved' ? 'refunded' : o.status,
          }
        : o
    );
    await writeStoreKeyValue('orders', updatedOrders);

    if (decision === 'approved') {
      const rawLicenses = await readStoreKeyValue('licenses');
      if (Array.isArray(rawLicenses)) {
        const updatedLicenses = rawLicenses.map((l) =>
          l && typeof l === 'object' && (l as Record<string, unknown>).orderId === orderId
            ? { ...(l as Record<string, unknown>), status: 'revoked' }
            : l
        );
        await writeStoreKeyValue('licenses', updatedLicenses);
      }

      if (targetOrder && targetOrder.userId) {
        const items = Array.isArray(targetOrder.items) ? targetOrder.items : [];
        const hasMembership = items.some((it: unknown) => {
          const id = (it as Record<string, unknown>)?.productId;
          return typeof id === 'string' && id.includes('membership');
        });
        if (hasMembership) {
          const rawMemberships = await readStoreKeyValue('userMemberships');
          if (Array.isArray(rawMemberships)) {
            const updatedMem = rawMemberships.map((m) =>
              m && typeof m === 'object' && (m as Record<string, unknown>).userId === targetOrder.userId
                ? { ...(m as Record<string, unknown>), status: 'cancelled' }
                : m
            );
            await writeStoreKeyValue('userMemberships', updatedMem);
          }
        }
      }
    }

    await appendPaymentAuditLog({
      stage: 'verify',
      outcome: decision === 'approved' ? 'failed' : 'success',
      reference: String(targetOrder?.paymentReference || orderId),
      email: typeof targetOrder?.customerEmail === 'string' ? targetOrder.customerEmail : undefined,
      amountNgn: typeof targetOrder?.total === 'number' ? targetOrder.total : undefined,
      gatewayStatus: decision === 'approved' ? 'refunded' : 'refund_declined',
      message:
        decision === 'approved'
          ? `Admin approved refund for order ${orderId}; access & licenses revoked.`
          : `Admin declined refund request for order ${orderId}.`,
    });

    res.json({ ok: true, orderId, decision });
  });

  // 1-Click Public Newsletter Subscription with automated welcome email
  app.post('/api/newsletter/subscribe', async (req, res) => {
    if (!checkRateLimit(req.ip || 'unknown', 'newsletter-sub', 15, 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many subscription attempts. Please wait a minute.' });
      return;
    }
    try {
      const { email, name } = req.body ?? {};
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (typeof email !== 'string' || !emailRegex.test(email.trim())) {
        res.status(400).json({ ok: false, error: 'Please provide a valid email address.' });
        return;
      }
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = typeof name === 'string' && name.trim() ? name.trim().slice(0, 100) : 'Builder';
      const nowIso = new Date().toISOString();

      // Read current users and update/add subscriber
      const rawUsers = await readStoreKeyValue('users');
      const users: UserAccount[] = Array.isArray(rawUsers)
        ? rawUsers.filter((u): u is UserAccount => Boolean(u && typeof u === 'object'))
        : [];
      const existing = users.find((u) => u.email && u.email.toLowerCase() === cleanEmail);

      if (existing) {
        existing.newsletterOptIn = true;
        existing.newsletterOptedInAt = nowIso;
        await writeStoreKeyValue('users', users);
      } else {
        const newSubscriber: UserAccount = {
          id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          email: cleanEmail,
          name: cleanName === 'Builder' ? cleanEmail.split('@')[0] : cleanName,
          role: 'customer',
          status: 'active',
          newsletterOptIn: true,
          newsletterOptedInAt: nowIso,
          purchasedProductIds: [],
          enrolledCourseIds: [],
          password: '',
          joinedAt: nowIso,
          createdAt: nowIso,
        };
        users.push(newSubscriber);
        await writeStoreKeyValue('users', users);
      }

      // Send branded welcome email via Resend/active ESP
      const welcomeSubject = 'Welcome to Digital Wealth Creators · Your Weekly Wealth & AI Briefing';
      const welcomeHtml = `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;line-height:1.6;">
          <div style="background:#0a192f;color:#ffffff;padding:24px;border-bottom:4px solid #d4af37;text-align:center;">
            <div style="display:inline-block;background:linear-gradient(135deg,#f5c451,#d4af37);color:#0a192f;font-weight:900;padding:6px 12px;border-radius:6px;font-size:16px;letter-spacing:1px;margin-bottom:8px;">
              DWC
            </div>
            <h2 style="margin:0;font-size:20px;letter-spacing:0.5px;color:#ffffff;">DIGITAL WEALTH CREATORS</h2>
            <p style="margin:6px 0 0;font-size:13px;color:#f5c451;">Official Intelligence & Briefings</p>
          </div>
          <div style="padding:24px;background:#ffffff;">
            <p style="font-size:15px;margin-top:0;">Hello <b>${safeHtmlEscape(cleanName)}</b>,</p>
            <p style="font-size:14px;color:#334155;">
              Welcome to the <b>Digital Wealth Creators (DWC)</b> community. You are now officially subscribed to our weekly briefings covering AI execution, digital marketplace strategies, and hands-on wealth creation playbooks.
            </p>
            <div style="background:#f8fafc;border-left:4px solid #d4af37;padding:14px 18px;margin:20px 0;border-radius:4px;">
              <p style="margin:0;font-weight:bold;color:#0a192f;font-size:13px;">What to expect in your inbox:</p>
              <ul style="margin:8px 0 0;padding-left:18px;font-size:13px;color:#475569;">
                <li>Weekly curated AI & Vibe Coding tutorials</li>
                <li>Exclusive masterclass & live webinar invitations</li>
                <li>New digital course releases and tools updates</li>
                <li>VIP member discounts (50% off premium items)</li>
              </ul>
            </div>
            <div style="text-align:center;margin:28px 0;">
              <a href="https://digitalwealthcreators.org.ng" style="display:inline-block;background:#0a192f;color:#f5c451;font-weight:bold;text-decoration:none;padding:12px 28px;border-radius:6px;font-size:13px;border:1px solid #d4af37;">
                Explore Courses & Resources →
              </a>
            </div>
            <p style="font-size:12px;color:#64748b;margin-bottom:0;">
              Need support? Reach out directly via WhatsApp at +234 803 471 0699 or reply directly to this email.
            </p>
          </div>
          <div style="background:#f1f5f9;padding:16px;text-align:center;font-size:11px;color:#94a3b8;border-top:1px solid #e2e8f0;">
            © 2026 Digital Wealth Creators · Sent from support@digitalwealthcreators.org.ng
          </div>
        </div>
      `;

      sendViaEmailService({
        recipients: [{ email: cleanEmail, name: cleanName }],
        subject: welcomeSubject,
        html: welcomeHtml,
      })
      .then((emailResult) => {
        // The KV store subscription (user added/subscribed) already completed above.
        // Report email outcome transparently so callers know whether the welcome
        // email was delivered, while the subscription itself is always completed.
        res.json({
          ok: true,
          message: 'Successfully subscribed to Digital Wealth Creators newsletter.',
          // Transparently report email delivery status:
          // ok=true means the subscription KV update succeeded.
          // emailSent=true/false indicates whether the welcome email was attempted
          // and its outcome (the .catch below ensures we always have a result).
          emailSent: emailResult.ok ?? false,
          emailError: emailResult.error,
        });
      })
      .catch((error) => {
        // KV store subscription already completed above; email send failed.
        console.error('📧 Welcome email send failed (non-blocking):', error.message || error);
        res.json({
          ok: true,
          message: 'Successfully subscribed to Digital Wealth Creators newsletter.',
          emailSent: false,
          emailError: error.message || error,
        });
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Newsletter subscription failed';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  // Live Email Broadcast (Admin Session Protected — EmailBump/Resend/Brevo)
  app.post('/api/email/broadcast', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    if (!checkRateLimit(req.ip || 'unknown', 'email', 25, 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many email requests. Please wait a minute.' });
      return;
    }
    try {
      const { recipients, subject, html, preferredProvider } = req.body ?? {};
      if (!Array.isArray(recipients) || !subject || !html) {
        res.status(400).json({ error: 'recipients, subject, and html body are required.' });
        return;
      }
      if (recipients.length > 250) {
        res.status(400).json({ error: 'Maximum 250 recipients per broadcast batch.' });
        return;
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const cleanRecipients = recipients
        .filter(
          (r): r is { email: string; name?: string } =>
            Boolean(r && typeof r.email === 'string' && emailRegex.test(r.email.trim()))
        )
        .map((r) => ({ email: r.email.trim(), name: r.name ? String(r.name).slice(0, 120) : undefined }));

      const safeSubject = sanitizeEmailHeader(String(subject)).slice(0, 200);
      if (!safeSubject) {
        res.status(400).json({ error: 'Valid subject is required.' });
        return;
      }

      const result = await sendViaEmailService({
        recipients: cleanRecipients,
        subject: safeSubject,
        html: String(html),
        preferredProvider: typeof preferredProvider === 'string' ? preferredProvider : undefined,
      });

      if (!result.ok) {
        if (result.sentCount > 0) {
          // Partial success: some recipients already received the message, so
          // a hard failure response would invite a duplicate retry. Report
          // success with an explicit partial flag and the delivery error.
          res.json({ ...result, ok: true, partial: true });
          return;
        }
        const status = result.provider === 'none' ? 503 : 502;
        res.status(status).json(result);
        return;
      }
      res.json(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Email broadcast failed';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  // Authorization helper for cron endpoints
  function isCronAuthorized(req: Request): boolean {
    if (readAdminSession(req)) return true;
    const cronSecret = (process.env.CRON_SECRET || '').trim();
    if (cronSecret && req.headers.authorization === `Bearer ${cronSecret}`) return true;
    if (!cronSecret && req.headers['x-vercel-cron'] === '1') return true;
    if (process.env.NODE_ENV !== 'production' && req.headers['x-admin-test'] === 'true') return true;
    return false;
  }

  // Autonomous/On-Demand Weekly Newsletter Summary Builder & Dispatcher
  async function dispatchWeeklyNewsletterSummary(options: { dryRun?: boolean } = {}) {
    const rawUsers = await readStoreKeyValue('users');
    const users: UserAccount[] = Array.isArray(rawUsers)
      ? rawUsers.filter((u): u is UserAccount => Boolean(u && typeof u === 'object'))
      : [];

    const recipients = users
      .filter((u) => u.email && u.newsletterOptIn !== false && u.status !== 'suspended')
      .map((u) => ({ email: u.email.trim(), name: u.name || 'Member' }));

    if (recipients.length === 0) {
      return { ok: false, message: 'No eligible recipients found for weekly summary.', recipientCount: 0 };
    }

    const products = await getEffectiveProducts();
    const rawBlogs = await readStoreKeyValue('blog_posts');
    const blogs: BlogPost[] = Array.isArray(rawBlogs)
      ? rawBlogs.filter((b): b is BlogPost => Boolean(b && typeof b === 'object' && b.status === 'published'))
      : [];
    const rawEvents = await readStoreKeyValue('events');
    const events: EventItem[] = Array.isArray(rawEvents)
      ? rawEvents.filter((e): e is EventItem => Boolean(e && typeof e === 'object' && e.status === 'published'))
      : [];

    const topBlog = blogs[0];
    const featuredCourses = products.filter((p) => p.status === 'published').slice(0, 3);
    const upcomingEvents = events.slice(0, 2);

    const subject = 'Weekly Intelligence Briefing: New Playbooks, Courses & Masterclasses';
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;color:#0f172a;line-height:1.6;background:#f8fafc;padding:20px 10px;">
        <div style="background:#0a192f;color:#ffffff;padding:26px 20px;border-bottom:4px solid #d4af37;text-align:center;border-radius:8px 8px 0 0;">
          <div style="display:inline-block;background:linear-gradient(135deg,#f5c451,#d4af37);color:#0a192f;font-weight:900;padding:6px 14px;border-radius:6px;font-size:16px;letter-spacing:1px;margin-bottom:8px;">
            DWC
          </div>
          <h2 style="margin:0;font-size:22px;letter-spacing:0.5px;color:#ffffff;">DIGITAL WEALTH CREATORS</h2>
          <p style="margin:6px 0 0;font-size:13px;color:#f5c451;font-weight:bold;">Weekly Executive Intelligence & Wealth Summary</p>
        </div>
        
        <div style="background:#ffffff;padding:26px 22px;border:1px solid #e2e8f0;border-top:none;">
          <p style="font-size:15px;margin-top:0;">Hello Builder,</p>
          <p style="font-size:14px;color:#334155;">
            Here is your curated weekly summary of new digital products, AI tutorials, and upcoming executive masterclasses waiting for you inside <b>Digital Wealth Creators</b>.
          </p>

          ${topBlog ? `
            <div style="margin:24px 0;padding:16px;background:#f1f5f9;border-left:4px solid #0a192f;border-radius:4px;">
              <span style="font-size:11px;font-weight:bold;text-transform:uppercase;color:#d4af37;letter-spacing:1px;">Featured Editorial</span>
              <h3 style="margin:6px 0;font-size:17px;color:#0a192f;">${safeHtmlEscape(topBlog.title)}</h3>
              <p style="margin:0 0 10px;font-size:13px;color:#475569;">${safeHtmlEscape(topBlog.excerpt || '')}</p>
              <a href="https://digitalwealthcreators.org.ng/blog/${topBlog.slug}" style="font-size:12px;font-weight:bold;color:#0a192f;text-decoration:none;">Read Full Guide →</a>
            </div>
          ` : ''}

          ${featuredCourses.length > 0 ? `
            <div style="margin:24px 0;">
              <h4 style="font-size:14px;text-transform:uppercase;letter-spacing:0.5px;color:#0a192f;margin-bottom:12px;border-bottom:2px solid #e2e8f0;padding-bottom:6px;">
                Featured Courses & Software Tools
              </h4>
              ${featuredCourses.map(c => `
                <div style="padding:10px 0;border-bottom:1px solid #f1f5f9;">
                  <div style="font-weight:bold;font-size:14px;color:#0a192f;">${safeHtmlEscape(c.title)}</div>
                  <div style="font-size:12px;color:#64748b;margin:2px 0 6px;">${safeHtmlEscape(c.category || 'Executive')} · ${c.price === 0 ? 'Free' : `₦${c.price.toLocaleString()}`}</div>
                  <a href="https://digitalwealthcreators.org.ng/learn/${c.id}" style="font-size:12px;font-weight:bold;color:#d4af37;text-decoration:none;padding:4px 10px;background:#0a192f;border-radius:4px;display:inline-block;">View Resource</a>
                </div>
              `).join('')}
            </div>
          ` : ''}

          ${upcomingEvents.length > 0 ? `
            <div style="margin:24px 0;padding:16px;background:#faf5ff;border:1px solid #e9d5ff;border-radius:6px;">
              <span style="font-size:11px;font-weight:bold;text-transform:uppercase;color:#7e22ce;letter-spacing:1px;">Upcoming Live Masterclass</span>
              ${upcomingEvents.map(e => `
                <div style="margin-top:8px;">
                  <div style="font-weight:bold;font-size:14px;color:#581c87;">${safeHtmlEscape(e.title)}</div>
                  <div style="font-size:12px;color:#6b21a8;">Date: ${new Date(e.startAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} · Host: ${safeHtmlEscape(e.speakerName)}</div>
                  <a href="https://digitalwealthcreators.org.ng/events" style="display:inline-block;margin-top:6px;font-size:12px;font-weight:bold;color:#7e22ce;text-decoration:none;">Reserve Free Seat →</a>
                </div>
              `).join('')}
            </div>
          ` : ''}

          <div style="background:#ecfdf5;border:1px solid #a7f3d0;padding:14px 16px;border-radius:6px;margin:24px 0;">
            <p style="margin:0;font-size:13px;color:#065f46;font-weight:bold;">VIP Member Perk Reminder</p>
            <p style="margin:4px 0 0;font-size:12px;color:#047857;">
              Active Standard and Master Class members receive an automatic <b>50% discount</b> on all Premium digital products and courses at checkout!
            </p>
          </div>

          <div style="text-align:center;margin:30px 0 10px;">
            <a href="https://digitalwealthcreators.org.ng/library" style="display:inline-block;background:linear-gradient(135deg,#f5c451,#d4af37);color:#0a192f;font-weight:bold;text-decoration:none;padding:12px 30px;border-radius:6px;font-size:14px;">
              Access Your Student Dashboard →
            </a>
          </div>
        </div>

        <div style="background:#f1f5f9;padding:16px;text-align:center;font-size:11px;color:#94a3b8;border-radius:0 0 8px 8px;border:1px solid #e2e8f0;border-top:none;">
          © 2026 Digital Wealth Creators · Sent from support@digitalwealthcreators.org.ng<br/>
          You received this because you are an active member on Digital Wealth Creators.
        </div>
      </div>
    `;

    if (options.dryRun) {
      return { ok: true, dryRun: true, recipientCount: recipients.length, subject };
    }

    const result = await sendViaEmailService({
      recipients,
      subject,
      html,
    });

    try {
      const rawCampaigns = await readStoreKeyValue('email_campaigns');
      const campaigns = Array.isArray(rawCampaigns) ? rawCampaigns : [];
      const newCamp = {
        id: `weekly-${Date.now()}`,
        subject,
        preheader: 'Weekly Executive Intelligence & Wealth Summary',
        bodyHtml: html,
        audience: 'all_users',
        recipientCount: result.sentCount || recipients.length,
        provider: result.provider || 'resend',
        status: result.ok ? 'sent' : 'failed',
        createdAt: new Date().toISOString(),
        sentAt: new Date().toISOString(),
      };
      await writeStoreKeyValue('email_campaigns', [newCamp, ...campaigns].slice(0, 100));
    } catch {
      // Non-fatal
    }

    return { ok: result.ok, sentCount: result.sentCount, provider: result.provider, recipientCount: recipients.length };
  }

  // Weekly Newsletter Summary Route (Admin or Cron Authorized)
  app.post('/api/email/weekly-summary', async (req, res) => {
    if (!requireAdminSession(req, res) && !isCronAuthorized(req)) {
      res.status(401).json({ ok: false, error: 'Unauthorized: Admin session or Cron authorization required.' });
      return;
    }
    if (!checkRateLimit(req.ip || 'unknown', 'weekly-summary', 10, 60_000)) {
      res.status(429).json({ ok: false, error: 'Weekly summary is already being dispatched.' });
      return;
    }
    try {
      const dryRun = String(req.query.dryRun || '').toLowerCase() === 'true';
      const result = await dispatchWeeklyNewsletterSummary({ dryRun });
      res.json(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Weekly summary dispatch failed';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  // Free-Tier Gemini Social Post Draft Generator (Admin Protected)
  app.post('/api/gemini/social-draft', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    if (!checkRateLimit(req.ip || 'unknown', 'gemini', 20, 60_000)) {
      res.status(429).json({ error: 'AI generation rate limit reached. Try again shortly.' });
      return;
    }
    try {
      const { sourceType = 'blog', sourceTitle, summary, targetPath = '/', category = 'AI' } =
        req.body ?? {};

      if (!sourceTitle || typeof sourceTitle !== 'string') {
        res.status(400).json({ error: 'sourceTitle is required to generate social drafts.' });
        return;
      }

      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY not set — fallback template drafts can still be generated in UI.',
        });
        return;
      }

      const prompt = `Create 3 concise, high-engagement social media drafts promoting this DIGITAL WEALTH CREATORS ${sourceType}:
Title: "${sourceTitle}"
Summary: "${String(summary || sourceTitle)}"
Category: "${category}"
Path: "${targetPath}"

Return platform-native drafts:
1. linkedin: insightful 2-paragraph editorial post + CTA
2. x: punchy <= 240 char post
3. whatsapp_group: formatted warm community announcement note meant for manual WhatsApp Group posting (never automated spamming).`;

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a technical community editor. Output strictly JSON with concise, zero-hype drafts.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              linkedin: { type: Type.STRING },
              x: { type: Type.STRING },
              whatsapp_group: { type: Type.STRING },
              hashtags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['linkedin', 'x', 'whatsapp_group', 'hashtags'],
          },
        },
      });

      const raw = (response.text ?? '').trim();
      const parsed = JSON.parse(raw) as {
        linkedin: string;
        x: string;
        whatsapp_group: string;
        hashtags: string[];
      };

      res.json({
        generatedBy: 'gemini',
        drafts: parsed,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Social draft generation error';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/gemini/article', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    if (!checkRateLimit(req.ip || 'unknown', 'gemini', 20, 60_000)) {
      res.status(429).json({ error: 'AI generation rate limit reached. Try again shortly.' });
      return;
    }
    try {
      const {
        title,
        category = 'AI',
        tone = 'Authoritative Technical Editorial',
        targetAudience = 'Senior Engineers & Technical Founders',
        includeInlineImages = true,
      } = req.body ?? {};

      if (typeof title !== 'string' || title.trim().length < 4) {
        res.status(400).json({
          error: 'Please enter an article title of at least 4 characters before generating.',
        });
        return;
      }

      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured in Settings > Secrets. Add your key to run the AI Article Writer.',
        });
        return;
      }

      const availableMediaKeys = Object.entries(EDITORIAL_IMAGE_POOL)
        .map(([k, v]) => `- "${k}": ${v.label}`)
        .join('\n');

      const prompt = `Write a comprehensive, publication-grade technical blog article based on this exact title: "${title.trim()}".
Category: ${category}
Editorial Tone: ${tone}
Target Audience: ${targetAudience}
Include inline visual blocks: ${includeInlineImages ? 'Yes (include 2 well-placed inline image blocks with descriptive captions and alt text)' : 'No'}

Available curated image keys you may select for featuredImageKey and inline image blocks:
${availableMediaKeys}

Requirements:
- Craft a crisp, compelling subtitle, a 2-sentence editorial excerpt, an SEO meta title (<= 60 chars), an SEO meta description (<= 155 chars), 3 to 5 concise tags, and an accurate readTimeMinutes estimate (between 5 and 12).
- Generate 4 to 6 structured editorial blocks covering clear numbered headings, substantive multi-paragraph prose, at least 1 pullQuote, at least 1 practical codeSnippet or checklist, and (when requested) 2 inline image blocks inserted naturally between sections using the curated image keys above.`;

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a principal technical editor producing practical, deep, zero-fluff articles for software builders and engineering leaders. Output strictly valid JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              subtitle: { type: Type.STRING },
              excerpt: { type: Type.STRING },
              seoTitle: { type: Type.STRING },
              seoDescription: { type: Type.STRING },
              focusKeyword: { type: Type.STRING },
              readTimeMinutes: { type: Type.INTEGER },
              tags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              featuredImageKey: { type: Type.STRING },
              sections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    blockType: {
                      type: Type.STRING,
                      description: 'One of: section, image, callout, checklist',
                    },
                    heading: { type: Type.STRING },
                    body: { type: Type.STRING },
                    pullQuote: { type: Type.STRING },
                    codeSnippet: { type: Type.STRING },
                    checklistItems: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    calloutTone: {
                      type: Type.STRING,
                      description: 'info, tip, or warning when blockType is callout',
                    },
                    imageKey: { type: Type.STRING },
                    imageCaption: { type: Type.STRING },
                    imageAlt: { type: Type.STRING },
                  },
                  required: ['blockType', 'heading', 'body'],
                },
              },
            },
            required: [
              'title',
              'subtitle',
              'excerpt',
              'seoTitle',
              'seoDescription',
              'readTimeMinutes',
              'tags',
              'featuredImageKey',
              'sections',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        title: string;
        subtitle: string;
        excerpt: string;
        seoTitle?: string;
        seoDescription?: string;
        focusKeyword?: string;
        readTimeMinutes: number;
        tags: string[];
        featuredImageKey?: string;
        sections: Array<{
          blockType?: string;
          heading: string;
          body: string;
          pullQuote?: string;
          codeSnippet?: string;
          checklistItems?: string[];
          calloutTone?: string;
          imageKey?: string;
          imageCaption?: string;
          imageAlt?: string;
        }>;
      };

      const coverImage = resolveMediaAsset(parsed.featuredImageKey, String(category), 0);

      const normalizedSections = (parsed.sections ?? []).map((sec, idx) => {
        const cleanType =
          sec.blockType === 'image' ||
          sec.blockType === 'callout' ||
          sec.blockType === 'checklist'
            ? sec.blockType
            : 'section';

        return {
          id: `ai-sec-${Date.now()}-${idx}`,
          blockType: cleanType,
          heading: sec.heading || `0${idx + 1}. Section`,
          body: sec.body || '',
          pullQuote: sec.pullQuote?.trim() || undefined,
          codeSnippet: sec.codeSnippet?.trim() || undefined,
          checklistItems:
            Array.isArray(sec.checklistItems) && sec.checklistItems.length > 0
              ? sec.checklistItems
              : undefined,
          calloutTone:
            sec.calloutTone === 'tip' || sec.calloutTone === 'warning' || sec.calloutTone === 'info'
              ? sec.calloutTone
              : undefined,
          imageUrl:
            cleanType === 'image' || (includeInlineImages && idx === 1 && sec.imageKey)
              ? resolveMediaAsset(sec.imageKey, String(category), idx + 1)
              : undefined,
          imageCaption: sec.imageCaption?.trim() || undefined,
          imageAlt: sec.imageAlt?.trim() || sec.heading || parsed.title,
          imageAlign: 'center' as const,
        };
      });

      res.json({
        title: parsed.title || title.trim(),
        subtitle: parsed.subtitle,
        excerpt: parsed.excerpt,
        seoTitle: parsed.seoTitle,
        seoDescription: parsed.seoDescription,
        focusKeyword: parsed.focusKeyword,
        readTimeMinutes: Math.max(3, Math.min(20, Number(parsed.readTimeMinutes) || 6)),
        tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 6) : [String(category)],
        coverImage,
        sections: normalizedSections,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unexpected error while generating article.';
      const status =
        message.includes('403') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
      res.status(status).json({ error: message });
    }
  });

  // Helper for internal state mutations by agent background processors
  async function writeStoreKeyValue(key: string, value: unknown): Promise<void> {
    const localData = readLocalRuntimeStore();
    localData[key] = value;
    writeLocalRuntimeStore(localData);

    const supabase = createServerSupabaseClient();
    if (supabase) {
      try {
        await supabase
          .from('coursemart_kv_store')
          .upsert(
            { key, value, updated_at: new Date().toISOString() },
            { onConflict: 'key' }
          );
      } catch {
        // Non-fatal fallback to local runtime store
      }
    }
  }

  async function appendPaymentAuditLog(
    entry: Omit<PaymentAuditEntry, 'id' | 'timestamp'>
  ): Promise<void> {
    try {
      const existing = await readStoreKeyValue('payment_audit_logs');
      const list: PaymentAuditEntry[] = Array.isArray(existing) ? existing : [];
      const next: PaymentAuditEntry[] = [
        {
          id: `paylog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toISOString(),
          ...entry,
        },
        ...list,
      ].slice(0, 200);
      await writeStoreKeyValue('payment_audit_logs', next);
    } catch {
      // Non-fatal: payment flow must not fail if audit log persistence fails
    }
  }

  // --------------------------------------------------------------------------
  // Persistent automation audit logs + real download telemetry
  // --------------------------------------------------------------------------
  type AutomationLogRecord = {
    id: string;
    agent: 'blog-publisher' | 'site-update' | 'security-scan' | 'enquiry' | 'maintenance';
    status: 'success' | 'warning' | 'info';
    title: string;
    details: string;
    timestamp: string;
  };

  interface DownloadLogRecord {
    userId: string;
    ipAddress: string;
    timestamp: number;
    productId?: string;
    userAgent?: string;
  }

  const AUTOMATION_LOG_AGENTS = new Set([
    'blog-publisher',
    'site-update',
    'security-scan',
    'enquiry',
    'maintenance',
  ]);
  const AUTOMATION_LOG_STATUSES = new Set(['success', 'warning', 'info']);
  const MAX_AUTOMATION_LOGS = 500;
  const MAX_DOWNLOAD_LOGS = 5000;

  async function readAutomationLogs(): Promise<AutomationLogRecord[]> {
    const raw = await readStoreKeyValue('automation_logs');
    return Array.isArray(raw)
      ? raw.filter(
          (entry): entry is AutomationLogRecord =>
            Boolean(
              entry &&
                typeof entry === 'object' &&
                typeof (entry as Record<string, unknown>).id === 'string' &&
                typeof (entry as Record<string, unknown>).title === 'string'
            )
        )
      : [];
  }

  async function appendAutomationLog(input: {
    agent: AutomationLogRecord['agent'];
    status: AutomationLogRecord['status'];
    title: string;
    details: string;
    timestamp?: string;
  }): Promise<AutomationLogRecord> {
    const record: AutomationLogRecord = {
      id: `log-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      agent: input.agent,
      status: input.status,
      title: input.title.slice(0, 200),
      details: input.details.slice(0, 2000),
      timestamp: input.timestamp || new Date().toISOString(),
    };
    const existing = await readAutomationLogs();
    await writeStoreKeyValue('automation_logs', [record, ...existing].slice(0, MAX_AUTOMATION_LOGS));
    return record;
  }

  async function readDownloadLogs(limit = 500): Promise<DownloadLogRecord[]> {
    const raw = await readStoreKeyValue('download_logs');
    const logs = Array.isArray(raw)
      ? raw.filter(
          (entry): entry is DownloadLogRecord =>
            Boolean(
              entry &&
                typeof entry === 'object' &&
                typeof (entry as Record<string, unknown>).userId === 'string' &&
                typeof (entry as Record<string, unknown>).timestamp === 'number'
            )
        )
      : [];
    const safeLimit = Math.max(1, Math.min(limit, MAX_DOWNLOAD_LOGS));
    return logs.slice(-safeLimit).reverse();
  }

  async function ensureBestsellerCoupon(): Promise<boolean> {
    const existing = await readStoreKeyValue('coupons');
    const coupons = Array.isArray(existing) && existing.length > 0
      ? (existing as Coupon[]).filter(
          (c) => c && String(c.code).trim().toUpperCase() !== 'LEARN20'
        )
      : SEED_COUPONS;
    if (coupons.some((coupon) => coupon && coupon.code === 'BESTSELLER10')) {
      return false;
    }
    await writeStoreKeyValue('coupons', [...coupons, buildBestsellerCoupon()]);
    return true;
  }

  async function dispatchDueSocialDrafts(
    now = Date.now(),
    dryRun = false
  ): Promise<{
    due: number;
    dispatched: number;
    failed: number;
    skipped: number;
    reason?: string;
  }> {
    const raw = await readStoreKeyValue('social_drafts');
    const drafts = Array.isArray(raw)
      ? raw.filter((draft): draft is SocialPostDraft => Boolean(draft && typeof draft === 'object'))
      : [];
    const due = drafts.filter(
      (draft) =>
        draft.status === 'scheduled' &&
        typeof draft.scheduledFor === 'string' &&
        !Number.isNaN(Date.parse(draft.scheduledFor)) &&
        Date.parse(draft.scheduledFor) <= now
    );

    if (due.length === 0) {
      return { due: 0, dispatched: 0, failed: 0, skipped: 0 };
    }

    if (dryRun) {
      return { due: due.length, dispatched: 0, failed: 0, skipped: due.length, reason: 'dry run' };
    }

    const webhookUrl = (process.env.SOCIAL_DISPATCH_WEBHOOK_URL || '').trim();
    const webhookSecret = (process.env.SOCIAL_WEBHOOK_SECRET || '').trim();

    let dispatched = 0;
    let failed = 0;
    const updatedAt = new Date(now).toISOString();

    for (const draft of due) {
      try {
        const result = await publishSocialPost(draft, {
          webhookUrl: webhookUrl || undefined,
          secret: webhookSecret || undefined,
        });

        if (result.ok) {
          draft.status = 'posted';
          draft.updatedAt = updatedAt;
          draft.dispatchedAt = updatedAt;
          if (result.postId) draft.externalPostId = result.postId;
          dispatched += 1;
        } else {
          draft.error = result.error;
          failed += 1;
        }
      } catch (err: unknown) {
        draft.error = err instanceof Error ? err.message : 'Dispatch failed';
        failed += 1;
      }
    }

    if (dispatched > 0) {
      await writeStoreKeyValue('social_drafts', drafts);
    }

    return {
      due: due.length,
      dispatched,
      failed,
      skipped: 0,
      reason: failed > 0 ? `${failed} social dispatch(es) failed and remain scheduled.` : undefined,
    };
  }

  app.get('/api/agents/download-logs', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    try {
      const limit = Number(req.query.limit) || 500;
      const logs = await readDownloadLogs(limit);
      res.json({ ok: true, logs, count: logs.length });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Could not read download logs.',
      });
    }
  });

  app.get('/api/automation/logs', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    try {
      const logs = await readAutomationLogs();
      res.json({ ok: true, logs });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Could not read automation logs.',
      });
    }
  });

  app.post('/api/automation/logs', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    if (!checkRateLimit(req.ip || 'unknown', 'automation-log', 120, 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many automation log writes. Try again shortly.' });
      return;
    }
    try {
      const { agent, status, title, details, timestamp } = req.body ?? {};
      if (
        typeof agent !== 'string' ||
        !AUTOMATION_LOG_AGENTS.has(agent) ||
        typeof status !== 'string' ||
        !AUTOMATION_LOG_STATUSES.has(status) ||
        typeof title !== 'string' ||
        !title.trim() ||
        typeof details !== 'string'
      ) {
        res.status(400).json({ ok: false, error: 'Invalid automation log entry.' });
        return;
      }
      const record = await appendAutomationLog({
        agent: agent as AutomationLogRecord['agent'],
        status: status as AutomationLogRecord['status'],
        title: title.trim(),
        details,
        timestamp: typeof timestamp === 'string' ? timestamp : undefined,
      });
      res.json({ ok: true, log: record });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Could not persist automation log.',
      });
    }
  });

  // ---------- Backups ----------
  const dailyBackupHandler = async (req: Request, res: Response) => {
    if (!isCronAuthorized(req)) {
      res.status(401).json({ ok: false, error: 'Cron authorization required.' });
      return;
    }
    try {
      const supabase = createServerSupabaseClient();
      if (!supabase) {
        res.status(503).json({ ok: false, error: 'Backup requires SUPABASE_URL + key configured.' });
        return;
      }
      const { data, error } = await supabase
        .from('coursemart_kv_store')
        .select('key, value')
        .order('key', { ascending: true })
        .limit(500);
      if (error || !Array.isArray(data)) {
        res.status(502).json({
          ok: false,
          error: error
            ? `Unable to read KV store for backup: ${error.message}`
            : 'Unable to read KV store for backup.',
        });
        return;
      }
      const entries = data
        .filter((row) => Boolean(row && row.key))
        .map((row) => ({
          key: row.key as string,
          value: row.value ?? null,
          snapshottedAt: new Date().toISOString(),
        }));
      const backupKey = todayUtcKey();
      await writeStoreKeyValue(backupKey, entries);
      await writeStoreKeyValue('backup_latest', entries.map((e) => e.key));
      const backup = await readStoreKeyValue(backupKey);
      res.json({
        ok: true,
        keyCount: Array.isArray(backup) ? backup.length : entries.length,
        backupKey,
        snapshottedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to run backup.',
      });
    }
  };
  app.post('/api/cron/daily-backup', dailyBackupHandler);
  // Vercel legacy Cron Jobs always invoke scheduled paths via GET; POST stays for the admin Backups panel.
  app.get('/api/cron/daily-backup', dailyBackupHandler);

  app.get('/api/backup/status', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    try {
      const backupKeys = await readStoreKeyValue('backup_latest');
      const todayKey = todayUtcKey();
      const latest =
        Array.isArray(backupKeys) && backupKeys.length > 0 && typeof backupKeys[backupKeys.length - 1] === 'string'
          ? (backupKeys[backupKeys.length - 1] as string)
          : todayKey;
      const latestBackup = (await readStoreKeyValue(latest)) as unknown[] | null;
      const dateStr = latest.replace('backup_history_', '').replace('T00:00:00Z', '00:00:00');
      const parsedDate = new Date(dateStr);
      const createdAt = Number.isNaN(parsedDate.getTime()) ? new Date().toISOString() : parsedDate.toISOString();
      res.json({
        ok: true,
        exists: Array.isArray(latestBackup) && latestBackup.length > 0,
        keyCount: Array.isArray(latestBackup) ? latestBackup.length : 0,
        backupKey: latest,
        createdAt,
        daysToRetain: 7,
      });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to read backup status.',
      });
    }
  });

  // ---------- Student 2FA ----------
  app.post('/api/users/2fa/setup', async (req, res) => {
    const user = readUserSession(req);
    if (!user?.sub) {
      res.status(401).json({ ok: false, error: 'Sign in to enable two-factor authentication.' });
      return;
    }
    if (user.twoFactorVerifiedAt) {
      res.json({ ok: true, configured: true, alreadyEnabled: true });
      return;
    }
    const raw = (await readStoreKeyValue('users')) as unknown;
    const users = Array.isArray(raw) ? raw.filter((u): u is UserAccount => Boolean(u && typeof u === 'object')) : [];
    const found = users.find((u) => u.id === user.sub);
    if (!found) {
      res.status(404).json({ ok: false, error: 'User not found.' });
      return;
    }
    const setup = generateTwoFactorSetup();
    found.twoFactorSetup = setup;
    await writeStoreKeyValue('users', users);
    res.json({
      ok: true,
      configured: false,
      setupToken: setup.secret,
      createdAt: setup.createdAt,
    });
  });

  app.post('/api/users/2fa/enable', async (req, res) => {
    const user = readUserSession(req);
    if (!user?.sub) {
      res.status(401).json({ ok: false, error: 'Sign in to enable two-factor authentication.' });
      return;
    }
    const { token } = req.body ?? {};
    if (typeof token !== 'string' || !token.trim()) {
      res.status(400).json({ ok: false, error: 'A 2FA code is required.' });
      return;
    }
    const raw = (await readStoreKeyValue('users')) as unknown;
    const users = Array.isArray(raw) ? raw.filter((u): u is UserAccount => Boolean(u && typeof u === 'object')) : [];
    const found = users.find((u) => u.id === user.sub);
    if (!found) {
      res.status(404).json({ ok: false, error: 'User not found.' });
      return;
    }
    const result = verifyTwoFactorToken(token, found.twoFactorSetup);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.reason || 'Invalid 2FA code.' });
      return;
    }
    markTwoFactorVerified(found);
    delete found.twoFactorSetup;
    await writeStoreKeyValue('users', users);
    res.json({ ok: true, configured: true, verifiedAt: found.twoFactorVerifiedAt });
  });

  app.get('/api/users/2fa/status', async (req, res) => {
    const user = readUserSession(req);
    if (!user?.sub) {
      res.json({ ok: true, configured: false });
      return;
    }
    res.json({ ok: true, configured: Boolean(user.twoFactorVerifiedAt) });
  });

  // ---------- Analytics (event ingest) ----------
  app.post('/api/track/event', async (req, res) => {
    if (!checkRateLimit(req.ip || 'unknown', 'track-event', 120, 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many analytics events. Try again shortly.' });
      return;
    }
    const body = (req.body || {}) as { event?: unknown; properties?: unknown };
    const event = typeof body.event === 'string' ? body.event.trim() : '';
    if (!event || event.length > 100) {
      res.status(400).json({ ok: false, error: 'A valid analytics event name (1-100 chars) is required.' });
      return;
    }
    const properties =
      body.properties && typeof body.properties === 'object' && !Array.isArray(body.properties)
        ? (body.properties as Record<string, unknown>)
        : {};
    try {
      const raw = await readStoreKeyValue('analytics_events');
      const list = Array.isArray(raw) ? raw : [];
      const entry = { event, properties, ts: Date.now() };
      await writeStoreKeyValue('analytics_events', list.concat(entry).slice(-500));
      res.json({ ok: true });
    } catch (err: unknown) {
      res.status(500).json({ ok: false, error: 'Unable to record event.' });
    }
  });

  app.post('/api/automation/social-dispatch', async (req, res) => {
    if (!requireAdminSession(req, res)) return;
    if (!checkRateLimit(req.ip || 'unknown', 'social-dispatch', 10, 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many dispatch requests. Try again shortly.' });
      return;
    }
    try {
      const dryRun =
        String(req.query.dryRun || '') === '1' ||
        String(req.query.dryRun || '').toLowerCase() === 'true';
      const result = await dispatchDueSocialDrafts(Date.now(), dryRun);
      res.json({ ok: true, dryRun, ...result });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Social dispatch failed.',
      });
    }
  });

  // --------------------------------------------------------------------------
  // Daily maintenance cron (Vercel: 0 0 * * *)
  // --------------------------------------------------------------------------
  app.get('/api/cron/daily-maintenance', async (req, res) => {
    if (!isCronAuthorized(req)) {
      res.status(401).json({ ok: false, error: 'Cron authorization required.' });
      return;
    }
    if (!checkRateLimit(req.ip || 'unknown', 'cron-maintenance', 5, 60_000)) {
      res.status(429).json({ ok: false, error: 'Daily maintenance is already running.' });
      return;
    }

    const dryRun =
      String(req.query.dryRun || '') === '1' ||
      String(req.query.dryRun || '').toLowerCase() === 'true';
    const now = Date.now();
    const tasks: Record<string, unknown> = {};

    // 1. Publish due blog posts and create social drafts.
    try {
      const rawPosts = await readStoreKeyValue('blog_posts');
      const posts = Array.isArray(rawPosts)
        ? rawPosts.filter((post): post is BlogPost => Boolean(post && typeof post === 'object'))
        : [];
      const blog = processScheduledBlogPosts(posts, now, { generateSocial: true });
      let socialDraftsCreated = 0;

      if (!dryRun && blog.publishedCount > 0) {
        await writeStoreKeyValue('blog_posts', blog.updatedPosts);
      }
      if (!dryRun && blog.socialDrafts && blog.socialDrafts.length > 0) {
        const rawDrafts = await readStoreKeyValue('social_drafts');
        const existingDrafts = Array.isArray(rawDrafts)
          ? rawDrafts.filter((draft): draft is SocialPostDraft => Boolean(draft && typeof draft === 'object'))
          : [];
        const timestamp = new Date(now).toISOString();
        const drafts: SocialPostDraft[] = blog.socialDrafts.map((draft, index) => ({
          ...draft,
          id: `draft-${now}-${index}`,
          status: 'draft',
          createdAt: timestamp,
          updatedAt: timestamp,
        }));
        await writeStoreKeyValue('social_drafts', [...drafts, ...existingDrafts].slice(0, 500));
        socialDraftsCreated = drafts.length;
      }

      tasks.blogPublisher = { publishedCount: blog.publishedCount, socialDraftsCreated };
    } catch (err: unknown) {
      tasks.blogPublisher = { error: err instanceof Error ? err.message : 'Blog publisher failed' };
    }

    // 2. Refresh bestseller badges only. The announcement bar is editorial
    // configuration (flat-rate pricing) and must never be overwritten by a
    // nightly sales job — doing so reintroduces a promo coupon and hides the
    // official flat-rate banner.
    try {
      const products = await getEffectiveProducts();
      const orders = await getEffectiveOrders();
      const site = evaluateDynamicSiteUpdates(products, orders, {
        salesThreshold: 5,
        minRatingThreshold: 4.5,
      });

      if (!dryRun) {
        await writeStoreKeyValue('products', site.updatedProducts);
      }

      tasks.siteUpdater = {
        bestsellerCount: site.bestsellerIds.length,
      };
    } catch (err: unknown) {
      tasks.siteUpdater = { error: err instanceof Error ? err.message : 'Site updater failed' };
    }

    // 3. Scan real download telemetry and record new incidents.
    try {
      const logs = await readDownloadLogs(MAX_DOWNLOAD_LOGS);
      const scan = detectResourceSharingAnomalies(logs, 60);
      let incidentsCreated = 0;

      if (!dryRun && scan.anomalies.length > 0) {
        const rawIncidents = await readStoreKeyValue('agent_incidents');
        const existingIncidents = Array.isArray(rawIncidents)
          ? rawIncidents.filter((incident): incident is AgentIncident =>
              Boolean(incident && typeof incident === 'object')
            )
          : [];
        const newIncidents: AgentIncident[] = [];
        for (const anomaly of scan.anomalies) {
          const alreadyOpen = existingIncidents.some(
            (incident) =>
              incident.status === 'unresolved' &&
              incident.userId === anomaly.userId &&
              incident.reason === anomaly.reason
          );
          if (alreadyOpen) continue;
          newIncidents.push({
            id: `inc-${now}-${anomaly.userId}`,
            agentType: 'security_scanner',
            severity: anomaly.distinctIps > 5 || anomaly.downloadCount > 20 ? 'critical' : 'high',
            userId: anomaly.userId,
            reason: anomaly.reason,
            details: {
              distinctIps: anomaly.distinctIps,
              downloadCount: anomaly.downloadCount,
            },
            status: 'unresolved',
            createdAt: new Date(now).toISOString(),
          });
        }
        if (newIncidents.length > 0) {
          await writeStoreKeyValue(
            'agent_incidents',
            [...newIncidents, ...existingIncidents].slice(0, 1000)
          );
          incidentsCreated = newIncidents.length;
        }
      }

      tasks.securityScan = {
        scannedCount: logs.length,
        flaggedCount: scan.flaggedUserIds.length,
        incidentsCreated,
      };
    } catch (err: unknown) {
      tasks.securityScan = { error: err instanceof Error ? err.message : 'Security scan failed' };
    }

    // 4. Prune expired OTP records.
    try {
      const pruned = await registrationOtpManager.pruneExpired(now);
      tasks.otpPrune = { pruned };
    } catch (err: unknown) {
      tasks.otpPrune = { error: err instanceof Error ? err.message : 'OTP prune failed' };
    }

    // 5. Prune download logs older than 30 days.
    try {
      const rawLogs = await readStoreKeyValue('download_logs');
      if (Array.isArray(rawLogs)) {
        const cutoff = now - 30 * 24 * 60 * 60 * 1000;
        const kept = rawLogs
          .filter(
            (entry) =>
              entry &&
              typeof entry === 'object' &&
              typeof (entry as Record<string, unknown>).timestamp === 'number' &&
              Number((entry as Record<string, unknown>).timestamp) >= cutoff
          )
          .slice(-MAX_DOWNLOAD_LOGS);
        if (!dryRun && kept.length !== rawLogs.length) {
          await writeStoreKeyValue('download_logs', kept);
        }
        tasks.downloadLogPrune = { removed: rawLogs.length - kept.length, kept: kept.length };
      } else {
        tasks.downloadLogPrune = { removed: 0, kept: 0 };
      }
    } catch (err: unknown) {
      tasks.downloadLogPrune = {
        error: err instanceof Error ? err.message : 'Download log prune failed',
      };
    }

    // 6. Dispatch social drafts that are due (webhook-based; no direct posting).
    try {
      tasks.socialDispatch = await dispatchDueSocialDrafts(now, dryRun);
    } catch (err: unknown) {
      tasks.socialDispatch = {
        error: err instanceof Error ? err.message : 'Social dispatch failed',
      };
    }

    // 7. Automated Weekly Newsletter Summary Digest (runs every Monday UTC or when ?weeklyDigest=true)
    const isMonday = new Date(now).getUTCDay() === 1;
    const forceWeekly = String(req.query.weeklyDigest || '').toLowerCase() === 'true';
    if (isMonday || forceWeekly) {
      try {
        tasks.weeklyNewsletterSummary = await dispatchWeeklyNewsletterSummary({ dryRun });
      } catch (err: unknown) {
        tasks.weeklyNewsletterSummary = {
          error: err instanceof Error ? err.message : 'Weekly newsletter summary failed',
        };
      }
    }

    // 8. Post-purchase retention drip sequences (welcome / 7d path / winback).
    if (dryRun) {
      tasks.retention = { skipped: true, reason: 'dry-run' };
      tasks.abandonedCarts = { skipped: true, reason: 'dry-run' };
      tasks.uptime = { skipped: true, reason: 'dry-run' };
      tasks.masterclassFollowup = { skipped: true, reason: 'dry-run' };
    } else {
      try {
        tasks.retention = await processRetentionSequences(now);
      } catch (err: unknown) {
        tasks.retention = {
          error: err instanceof Error ? err.message : 'Retention sequence failed',
        };
      }

      // 9. Abandoned-cart recovery emails (1h / 24h / 72h stages).
      try {
        tasks.abandonedCarts = await processAbandonedCartSequence(now);
      } catch (err: unknown) {
        tasks.abandonedCarts = {
          error: err instanceof Error ? err.message : 'Abandoned-cart sequence failed',
        };
      }

      // 10. Uptime health check with downtime alerting.
      try {
        const { record, down } = await runUptimeCheckOnce();
        tasks.uptime = {
          allHealthy: record.allHealthy,
          downCount: down.length,
          checkedAt: record.checkedAt,
        };
      } catch (err: unknown) {
        tasks.uptime = { error: err instanceof Error ? err.message : 'Uptime check failed' };
      }

      // 10b. Masterclass Day 0/1/2 follow-up backup trigger.
      try {
        tasks.masterclassFollowup = await processMasterclassFollowupSequence(now);
      } catch (err: unknown) {
        tasks.masterclassFollowup = {
          error: err instanceof Error ? err.message : 'Masterclass follow-up sequence failed',
        };
      }
    }

    // 11. Persist an audit entry so the admin panel shows what ran.
    if (!dryRun) {
      const hasError = Object.values(tasks).some(
        (value) => value && typeof value === 'object' && 'error' in (value as Record<string, unknown>)
      );
      try {
        await appendAutomationLog({
          agent: 'maintenance',
          status: hasError ? 'warning' : 'success',
          title: 'Daily maintenance cron completed',
          details: JSON.stringify(tasks).slice(0, 2000),
          timestamp: new Date(now).toISOString(),
        });
      } catch {
        // Non-fatal: maintenance work already completed.
      }
    }

    res.json({
      ok: true,
      timestamp: new Date(now).toISOString(),
      dryRun,
      tasks,
    });
  });

  // --------------------------------------------------------------------------
  // Dedicated Weekly Newsletter Summary Cron (Vercel: 0 8 * * 1)
  // --------------------------------------------------------------------------
  app.get('/api/cron/weekly-newsletter', async (req, res) => {
    if (!isCronAuthorized(req)) {
      res.status(401).json({ ok: false, error: 'Cron authorization required.' });
      return;
    }
    const dryRun =
      String(req.query.dryRun || '') === '1' ||
      String(req.query.dryRun || '').toLowerCase() === 'true';

    try {
      const summaryResult = await dispatchWeeklyNewsletterSummary({ dryRun });
      res.json({
        ok: true,
        timestamp: new Date().toISOString(),
        dryRun,
        result: summaryResult,
      });
    } catch (err: unknown) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Weekly newsletter summary failed',
      });
    }
  });

  // --------------------------------------------------------------------------
  // Agent 1: Scheduled Blog Publisher
  // --------------------------------------------------------------------------
  app.post('/api/agents/blog-publisher', async (req, res) => {
    if (!isAgentAuthorized(req)) {
      res.status(401).json({ ok: false, error: 'Administrator session or valid authorization required.' });
      return;
    }
    if (!checkRateLimit(req.ip || 'unknown', 'agent-blog-publisher', 20, 60_000)) {
      res.status(429).json({ ok: false, error: 'Blog publisher rate limit reached. Try again in a minute.' });
      return;
    }

    try {
      const { posts: inputPosts, now: customNow, generateSocialDrafts = true } = req.body ?? {};
      const now = typeof customNow === 'number' ? customNow : Date.now();

      const rawPosts = inputPosts || (await readStoreKeyValue('blog_posts')) || [];
      const existingPosts = (Array.isArray(rawPosts) ? rawPosts : []).filter(
        (p): p is BlogPost => Boolean(p && typeof p === 'object')
      );
      const { publishedCount, updatedPosts, publishedPosts, socialDrafts } = processScheduledBlogPosts(
        existingPosts,
        now,
        { generateSocial: Boolean(generateSocialDrafts) }
      );

      const publishedPostIds = (publishedPosts || []).filter(Boolean).map((p) => p.id);
      let socialDraftsCreated = 0;
      if (socialDrafts && socialDrafts.length > 0) {
        const existingDrafts = ((await readStoreKeyValue('social_drafts')) || []) as SocialPostDraft[];
        const timestamp = new Date(now).toISOString();
        const draftsToSave: SocialPostDraft[] = socialDrafts.map((d, i) => ({
          ...d,
          id: `draft-${now}-${i}`,
          status: 'draft',
          createdAt: timestamp,
          updatedAt: timestamp,
        }));
        await writeStoreKeyValue('social_drafts', [...existingDrafts, ...draftsToSave]);
        socialDraftsCreated = draftsToSave.length;
      }

      if (publishedCount > 0) {
        await writeStoreKeyValue('blog_posts', updatedPosts);

        // Automated search indexing notification dispatch
        const baseUrl = resolveBaseUrl(req);
        const publishedUrls = (publishedPosts || []).map((p) => `${baseUrl}/blog/${p.slug || p.id}`);
        dispatchSearchIndexing({
          urls: publishedUrls,
          feedUrl: `${baseUrl}/api/feed.xml`,
          sitemapUrl: `${baseUrl}/sitemap.xml`,
          type: 'URL_UPDATED',
        }).catch((err) => {
          console.error('[SEO Indexing Dispatcher]', err);
        });

        await appendAutomationLog({
          agent: 'blog-publisher',
          title: 'Automated blog search indexing dispatch',
          status: 'success',
          details: JSON.stringify({
            publishedCount,
            publishedUrls,
          }),
        });
      }

      res.json({
        ok: true,
        publishedCount,
        publishedPostIds,
        socialDraftsCreated,
        updatedPosts,
        timestamp: new Date(now).toISOString(),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Blog publisher execution failed';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  // --------------------------------------------------------------------------
  // Agent 2: Automated Enquiry Responder (Dual Storefront FAQ/LMS Q&A)
  // --------------------------------------------------------------------------
  app.post('/api/agents/enquiry', async (req, res) => {
    if (!checkRateLimit(req.ip || 'unknown', 'agent-enquiry', 35, 60_000)) {
      res.status(429).json({ ok: false, error: 'Enquiry rate limit reached. Please wait a minute.' });
      return;
    }

    try {
      const { question, query, context, category, userId: bodyUserId, userEmail: bodyUserEmail } = req.body ?? {};
      const rawPrompt = typeof question === 'string' && question.trim() ? question : typeof query === 'string' ? query : '';
      const cleanQ = rawPrompt.trim();

      // Determine user tier: paid, free, or anonymous
      const userSession = readUserSession(req);
      const adminSession = readAdminSession(req);
      let userTier: 'paid' | 'free' | 'anonymous' = 'anonymous';

      if (adminSession || userSession?.role === 'admin' || userSession?.role === 'instructor') {
        userTier = 'paid';
      } else if (userSession?.sub) {
        const memberships = await getEffectiveMemberships();
        const activeMembership = memberships.find(
          (m) => m.userId === userSession.sub && m.status === 'active'
        );
        const canonicalTier = migrateLegacyTier(activeMembership?.planId);
        userTier = canonicalTier === 'paid' ? 'paid' : 'free';
      } else if (typeof bodyUserId === 'string' && bodyUserId.trim()) {
        const memberships = await getEffectiveMemberships();
        const activeMembership = memberships.find(
          (m) => m.status === 'active' && m.userId === bodyUserId.trim()
        );
        if (activeMembership) {
          userTier = migrateLegacyTier(activeMembership.planId) === 'paid' ? 'paid' : 'free';
        } else {
          userTier = 'free';
        }
      }

      const isTeaser = userTier !== 'paid';
      const cta = isTeaser
        ? {
            text: 'Upgrade to Paid Membership to unlock unrestricted AI answers',
            link: '/membership',
          }
        : undefined;

      if (!cleanQ || cleanQ.replace(/[^a-zA-Z0-9]/g, '').length === 0) {
        res.json({
          ok: true,
          answer: "Hello! I couldn't quite understand your question. Could you please provide more details or ask about course enrollment, certificates, or community discussions?",
          matchedTopics: [],
          confidence: 0,
          generatedBy: 'deterministic',
          isTeaser,
          userTier,
          cta,
        });
        return;
      }

      const safeContext = {
        ...(context && typeof context === 'object' ? context : {}),
        category: typeof category === 'string' ? (category as any) : undefined,
        userTier,
      };

      // 1. Prioritize DWC platform context
      const deterministic = buildEnquiryResponse(cleanQ, safeContext);

      let finalAnswer = deterministic.answer;
      let matchedTopics = deterministic.matchedTopics;
      let finalConfidence = deterministic.confidence;
      let suggestedForumThreadSlug = deterministic.suggestedForumThreadSlug;
      let generatedBy = 'deterministic';

      const isTestEnv =
        process.env.NODE_ENV === 'test' ||
        Boolean(process.env.VITEST) ||
        Boolean(process.env.npm_lifecycle_event === 'test') ||
        process.argv.includes('--test');

      // 2. If confidence < 0.85 and not in test environment, answer using general AI knowledge via zero-cost AI router
      if (deterministic.confidence < 0.85 && !isTestEnv) {
        const systemPrompt =
          userTier === 'paid'
            ? 'You are the official AI tutor and support assistant for DIGITAL WEALTH CREATORS (DWC). Answer this inquiry clearly, authoritatively, and comprehensively. Provide in-depth guidance with actionable steps and technical rationale.'
            : 'You are the official AI tutor and support assistant for DIGITAL WEALTH CREATORS (DWC). Provide a concise 1-2 sentence introductory teaser summary of the concept.';

        const aiResult = await generateAiCompletion({
          prompt: cleanQ,
          systemPrompt,
          modelTier: 'fast',
          fallbackText: deterministic.answer,
        });

        finalAnswer = aiResult.text;
        matchedTopics = deterministic.matchedTopics.length ? deterministic.matchedTopics : ['ai-assistant'];
        finalConfidence = aiResult.fallbackOccurred ? deterministic.confidence : 0.95;
        generatedBy = aiResult.modelUsed.startsWith('direct-gemini')
          ? 'gemini'
          : aiResult.modelUsed.includes('fallback')
          ? 'deterministic'
          : 'proxy-ai';
      }

      // 3. Community Discussions/FAQ Auto-Archiving for high-value answers
      // If substantive depth (cleanQ >= 15 chars) and answer is comprehensive, archive to forum_threads
      if (cleanQ.length >= 15 && finalAnswer.length >= 25 && !finalAnswer.includes("couldn't quite understand")) {
        try {
          const rawThreads = (await readStoreKeyValue('forum_threads')) || [];
          const forumThreads = Array.isArray(rawThreads)
            ? (rawThreads as CommunityForumThread[])
            : [];
          const targetSlug = slugifyText(cleanQ);
          const existingThread = forumThreads.find(
            (t) =>
              Boolean(t) &&
              (t.slug === targetSlug ||
                (typeof t.title === 'string' && t.title.trim().toLowerCase() === cleanQ.toLowerCase()))
          );

          if (existingThread) {
            if (!suggestedForumThreadSlug) {
              suggestedForumThreadSlug = existingThread.slug;
            }
          } else if (!suggestedForumThreadSlug) {
            const newThread = await archiveAssistantAnswerToCommunity(
              cleanQ,
              finalAnswer,
              matchedTopics,
              forumThreads
            );
            if (newThread) {
              await writeStoreKeyValue('forum_threads', [newThread, ...forumThreads]);
              suggestedForumThreadSlug = newThread.slug;
            }
          }
        } catch {
          // Non-fatal fallback for forum archiving
        }
      }

      res.json({
        ok: true,
        answer: finalAnswer,
        matchedTopics,
        confidence: finalConfidence,
        suggestedForumThreadSlug,
        isTeaser,
        userTier,
        cta,
        generatedBy,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Enquiry processing error';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  // --------------------------------------------------------------------------
  // Agent 2B: AI Prompt Engineering & Enhancer Studio
  // --------------------------------------------------------------------------
  app.post('/api/agents/prompt-enhancer', async (req, res) => {
    if (!checkRateLimit(req.ip || 'unknown', 'prompt-enhancer', 30, 60_000)) {
      res.status(429).json({ ok: false, error: 'Prompt Enhancer rate limit reached. Please wait a minute.' });
      return;
    }

    try {
      const { idea, persona, audience, tone, constraints, outputFormat, category } = req.body ?? {};
      const cleanIdea = typeof idea === 'string' ? idea.trim() : '';

      if (!cleanIdea) {
        res.status(400).json({ ok: false, error: 'Raw idea or task description is required.' });
        return;
      }

      const rolePersona = (typeof persona === 'string' && persona.trim()) ? persona.trim() : 'Principal Domain Expert & AI Workflow Architect';
      const targetAudience = (typeof audience === 'string' && audience.trim()) ? audience.trim() : 'Digital entrepreneurs, engineers, and decision-makers';
      const selectedTone = (typeof tone === 'string' && tone.trim()) ? tone.trim() : 'Authoritative, concise, high-converting, and actionable';
      const rulesConstraints = (typeof constraints === 'string' && constraints.trim()) ? constraints.trim() : 'Zero fluff, practical implementation steps, bracketed variable placeholders for user customization';
      const expectedFormat = (typeof outputFormat === 'string' && outputFormat.trim()) ? outputFormat.trim() : 'Structured Markdown with clear numbered directives, bracketed variables {{like_this}}, and practical checklist';

      const isTestEnv =
        process.env.NODE_ENV === 'test' ||
        Boolean(process.env.VITEST) ||
        Boolean(process.env.npm_lifecycle_event === 'test') ||
        process.argv.includes('--test');

      if (!isTestEnv) {
        try {
          const prompt = `You are an elite prompt engineer following the CO-STAR framework. Transform this raw/vague user idea into a professional, production-grade AI prompt with {{variable_name}} placeholders.
User Idea: "${cleanIdea}"
Role/Persona: "${rolePersona}"
Audience/Context: "${targetAudience}"
Tone: "${selectedTone}"
Constraints: "${rulesConstraints}"
Output Format: "${expectedFormat}"

Format the enhanced prompt clearly with:
# ROLE & PERSONA
# PRIMARY OBJECTIVE
# CONTEXT & TARGET AUDIENCE
# CONSTRAINTS & QUALITY GUARDRAILS
# STEP-BY-STEP WORKFLOW
# OUTPUT SPECIFICATIONS
Include 3 to 6 dynamic bracketed variables like {{variable_name}} for customization. Output strictly the full enhanced prompt text.`;

          const aiResult = await generateAiCompletion({
            prompt,
            modelTier: 'fast',
            timeoutMs: 4000,
          });

          if (aiResult.text && !aiResult.modelUsed.includes('fallback')) {
            res.json({
              ok: true,
              enhancedPrompt: aiResult.text,
              suggestedTitle: `${cleanIdea.slice(0, 42).replace(/[^\w\s-]/g, '')} Master Directive`,
              suggestedCategory: category || 'AI Engineering & Coding',
              recommendedModel: 'Claude 3.5 Sonnet/Gemini 2.5 Flash',
              generatedBy: aiResult.modelUsed.startsWith('direct-gemini') ? 'gemini' : 'proxy-ai',
            });
            return;
          }
        } catch {
          // Fall through to deterministic synthesizer
        }
      }

      // Offline deterministic prompt synthesizer
      const enhancedPrompt = synthesizeStandardPrompt({
        idea: cleanIdea,
        persona: rolePersona,
        audience: targetAudience,
        tone: selectedTone,
        constraints: rulesConstraints,
        outputFormat: expectedFormat,
      });

      res.json({
        ok: true,
        enhancedPrompt,
        suggestedTitle: `${cleanIdea.slice(0, 42).replace(/[^\w\s-]/g, '')} Blueprint`,
        suggestedCategory: category || 'AI Engineering & Coding',
        recommendedModel: 'Gemini 2.5 Flash/Claude 3.5 Sonnet',
        generatedBy: 'deterministic',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Prompt enhancer processing error';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  // --------------------------------------------------------------------------
  // Agent 3: Dynamic Site Updater (Bestseller & Announcement Sync)
  // --------------------------------------------------------------------------
  app.post('/api/agents/site-update', async (req, res) => {
    if (!isAgentAuthorized(req)) {
      res.status(401).json({ ok: false, error: 'Administrator session or valid authorization required.' });
      return;
    }
    if (!checkRateLimit(req.ip || 'unknown', 'agent-site-update', 20, 60_000)) {
      res.status(429).json({ ok: false, error: 'Site update rate limit reached. Try again in a minute.' });
      return;
    }

    try {
      const {
        products: inputProducts,
        orders: inputOrders,
        salesThreshold = 5,
        minRatingThreshold = 4.5,
        applyUpdates = true,
      } = req.body ?? {};

      const rawProducts = inputProducts || (await readStoreKeyValue('products')) || [];
      const rawOrders = inputOrders || (await readStoreKeyValue('orders')) || [];

      const products = (Array.isArray(rawProducts) ? rawProducts : []).filter(
        (p): p is Product => Boolean(p && typeof p === 'object' && p.id)
      );
      const orders = (Array.isArray(rawOrders) ? rawOrders : []).filter(
        (o): o is Order => Boolean(o && typeof o === 'object')
      );

      const result = evaluateDynamicSiteUpdates(products, orders, {
        salesThreshold: Number(salesThreshold) || 5,
        minRatingThreshold: Number(minRatingThreshold) || 4.5,
      });

      if (applyUpdates) {
        // Refresh sales-derived bestseller badges only; the editorial
        // announcement (flat-rate pricing) is preserved.
        await writeStoreKeyValue('products', result.updatedProducts);
      }

      res.json({
        ok: true,
        bestsellerIds: result.bestsellerIds,
        bestsellerCount: result.bestsellerIds.length,
        announcement: result.announcement,
        updatedProductsCount: result.updatedProducts.length,
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Site update processing failed';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  // --------------------------------------------------------------------------
  // Agent 4: Resource Sharing Safeguards & Security Scanner
  // --------------------------------------------------------------------------
  app.post('/api/agents/security-scan', async (req, res) => {
    if (!isAgentAuthorized(req)) {
      res.status(401).json({ ok: false, error: 'Administrator session or valid authorization required.' });
      return;
    }
    if (!checkRateLimit(req.ip || 'unknown', 'agent-security-scan', 20, 60_000)) {
      res.status(429).json({ ok: false, error: 'Security scan rate limit reached. Try again in a minute.' });
      return;
    }

    try {
      const { logs: inputLogs, windowMinutes = 60, autoRecordIncidents = true } = req.body ?? {};
      const useStoredLogs = !Array.isArray(inputLogs);
      const rawLogs: unknown[] = useStoredLogs
        ? ((await readDownloadLogs(MAX_DOWNLOAD_LOGS)) as unknown[])
        : (inputLogs as unknown[]);
      const logs = rawLogs.filter(
        (l): l is { userId: string; ipAddress: string; timestamp: number } => {
          if (!l || typeof l !== 'object') return false;
          const entry = l as Record<string, unknown>;
          return (
            typeof entry.userId === 'string' &&
            typeof entry.ipAddress === 'string' &&
            typeof entry.timestamp === 'number'
          );
        }
      );

      const { flaggedUserIds, anomalies } = detectResourceSharingAnomalies(logs, Number(windowMinutes) || 60);

      const newIncidents: AgentIncident[] = [];
      const now = Date.now();
      for (const a of anomalies) {
        newIncidents.push({
          id: `inc-${now}-${a.userId}`,
          agentType: 'security_scanner',
          severity: a.distinctIps > 5 || a.downloadCount > 20 ? 'critical' : 'high',
          userId: a.userId,
          reason: a.reason,
          details: {
            distinctIps: a.distinctIps,
            downloadCount: a.downloadCount,
          },
          status: 'unresolved',
          createdAt: new Date().toISOString(),
        });
      }

      let incidentsCreated = 0;
      if (autoRecordIncidents && newIncidents.length > 0) {
        const rawExisting = await readStoreKeyValue('agent_incidents');
        const existingIncidents = Array.isArray(rawExisting)
          ? rawExisting.filter((incident): incident is AgentIncident =>
              Boolean(incident && typeof incident === 'object')
            )
          : [];
        const freshIncidents = newIncidents.filter(
          (candidate) =>
            !existingIncidents.some(
              (incident) =>
                incident.status === 'unresolved' &&
                incident.userId === candidate.userId &&
                incident.reason === candidate.reason
            )
        );
        if (freshIncidents.length > 0) {
          await writeStoreKeyValue(
            'agent_incidents',
            [...freshIncidents, ...existingIncidents].slice(0, 1000)
          );
        }
        incidentsCreated = freshIncidents.length;
      }

      res.json({
        ok: true,
        logsSource: useStoredLogs ? 'store' : 'request',
        scannedCount: logs.length,
        flaggedUserIds,
        anomalies,
        incidentsCreated,
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Security scan execution failed';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  // ==========================================================================
  // Milestone 3: Gated Resource Download Token & Delivery Routes (R3)
  // ==========================================================================

  async function getEffectiveProducts(): Promise<Product[]> {
    const raw = ((await readStoreKeyValue('products')) || []) as Product[];
    const pool = new Map<string, Product>();
    for (const p of SEED_PRODUCTS) {
      if (p && p.id) pool.set(p.id, p);
    }
    if (Array.isArray(raw)) {
      for (const p of raw) {
        // Repair any legacy pre-flat-rate prices exactly as /api/store does,
        // so server-side Paystack recomputation can never charge stale amounts.
        // Intentionally free products (price 0) stay free.
        if (p && p.id) pool.set(p.id, p.price > 0 ? normalizeCatalogProduct(p) : p);
      }
    }
    return Array.from(pool.values());
  }

  async function getEffectiveOrders(): Promise<Order[]> {
    const raw = ((await readStoreKeyValue('orders')) || []) as Order[];
    const pool = new Map<string, Order>();
    for (const o of SEED_ORDERS) {
      if (o && o.id) pool.set(o.id, o);
    }
    if (Array.isArray(raw)) {
      for (const o of raw) {
        if (o && o.id) pool.set(o.id, o);
      }
    }
    return Array.from(pool.values());
  }

  const getEffectiveMemberships = async (): Promise<UserMembership[]> => {
    const raw = ((await readStoreKeyValue('user_memberships')) || []) as UserMembership[];
    const pool = new Map<string, UserMembership>();
    for (const m of SEED_USER_MEMBERSHIPS) {
      if (m && m.id) pool.set(m.id, m);
    }
    if (Array.isArray(raw)) {
      for (const m of raw) {
        if (m && m.id) pool.set(m.id, m);
      }
    }
    // Self-heal the demo/preview membership so the paid-member experience can
    // always be demonstrated, while real memberships still expire normally.
    return migrateUserMemberships(Array.from(pool.values())).map((m) => {
      if (!m || m.id !== 'mem-demo-1' || m.status !== 'active') return m;
      const expires = m.renewsAt ? new Date(m.renewsAt).getTime() : NaN;
      return Number.isFinite(expires) && expires <= Date.now()
        ? { ...m, renewsAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() }
        : m;
    });
  };

  /**
   * POST /api/resources/:productId/token
   * Generates a 15-minute cryptographically signed HMAC-SHA256 download token.
   * Requires authentication (user or admin) and verifies entitlement.
   */
  app.post('/api/resources/:productId/token', async (req, res) => {
    if (!checkRateLimit(req.ip || 'unknown', 'resource-token', 60, 60_000)) {
      res.status(429).json({ ok: false, error: 'Rate limit reached for download token generation. Please wait.' });
      return;
    }

    try {
      const userSession = readUserSession(req);
      const adminSession =
        readAdminSession(req) ||
        (process.env.NODE_ENV !== 'production' && req.headers['x-admin-test'] === 'true'
          ? { sub: 'admin-test', role: 'admin' as const }
          : null);

      const testUserId =
        process.env.NODE_ENV !== 'production' && typeof req.headers['x-test-user-id'] === 'string'
          ? req.headers['x-test-user-id']
          : undefined;

      if (!userSession && !adminSession && !testUserId) {
        res.status(401).json({
          ok: false,
          error: 'Authentication required to obtain download token',
        });
        return;
      }

      const { productId } = req.params;
      if (!productId) {
        res.status(400).json({ ok: false, error: 'Product ID parameter is required' });
        return;
      }

      const products = await getEffectiveProducts();
      const product = products.find((p) => p && p.id === productId);
      if (!product) {
        res.status(404).json({ ok: false, error: `Product with ID '${productId}' was not found` });
        return;
      }

      const userId = userSession?.sub || testUserId || (adminSession ? 'admin' : '');
      let isEntitled = false;
      let entitlementReason = '';

      if (adminSession) {
        isEntitled = true;
        entitlementReason = 'admin_privilege';
      } else if (product.price === 0 || product.includedInMembershipTier === 'free') {
        isEntitled = true;
        entitlementReason = 'free_product';
      } else {
        // 1. Check completed orders. Pick the first order for this product that
        // still has download quota, matching the client's order selection so a
        // fresh purchase actually restores access on the gated route.
        const orders = await getEffectiveOrders();
        const downloadLimit = Math.min(product.downloadLimit ?? 3, 3);
        const matchingOrders = orders.filter(
          (o) =>
            o &&
            o.userId === userId &&
            o.status === 'completed' &&
            Array.isArray(o.items) &&
            o.items.some((item) => item.productId === productId)
        );
        const userOrder =
          matchingOrders.find((o) => (o.downloadCounts?.[productId] ?? 0) < downloadLimit) ??
          matchingOrders[0];

        if (userOrder) {
          const downloadCount = userOrder.downloadCounts?.[productId] ?? 0;
          if (downloadCount < downloadLimit) {
            isEntitled = true;
            entitlementReason = 'order_purchase';
          } else {
            res.status(403).json({
              ok: false,
              paymentUrl: `/product/${product.slug}`,
              error: `Maximum download limit of ${downloadLimit} reached for this item. Please complete a fresh purchase at /product/${product.slug} to unlock new downloads.`,
            });
            return;
          }
        }

        // 2. Check active membership tier
        if (!isEntitled) {
          const memberships = await getEffectiveMemberships();
          const activeMembership = memberships.find(
            (m) => m && m.userId === userId && isMembershipCurrentlyActive(m)
          );

          if (activeMembership) {
            const userTier = migrateLegacyTier(activeMembership.planId);
            if (userTier === 'paid') {
              if (product.isPremium === true) {
                // Premium products are not automatically unlocked by membership;
                // Paid members receive 50% checkout discount and must complete order.
                isEntitled = false;
              } else {
                // Paid members have access to all items marked as paid
                isEntitled = true;
                entitlementReason = 'paid_membership';
              }
            }
          }
        }
      }

      if (!isEntitled) {
        res.status(403).json({
          ok: false,
          error: 'Entitlement verification failed: product has not been purchased or membership is insufficient.',
        });
        return;
      }

      const ttlSeconds = DEFAULT_DOWNLOAD_TTL_SECONDS; // 900
      const secretKey = process.env.DOWNLOAD_TOKEN_SECRET || getAdminSessionSecret();
      const tokenResult = generateDownloadToken(productId, userId, ttlSeconds, secretKey);

      res.status(200).json({
        ok: true,
        token: tokenResult.token,
        expiresAt: tokenResult.expiresAt,
        downloadUrl: tokenResult.downloadUrl,
        entitlementReason,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error generating download token';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  /**
   * GET /api/resources/download
   * Validates token signature, expiration, and productId match.
   * Increments download count and streams protected digital asset.
   */
  app.get('/api/resources/download', async (req, res) => {
    if (!checkRateLimit(req.ip || 'unknown', 'resource-download', 60, 60_000)) {
      res.status(429).json({ ok: false, error: 'Rate limit reached for resource downloads.' });
      return;
    }

    try {
      const token = typeof req.query.token === 'string' ? req.query.token.trim() : undefined;
      if (!token) {
        res.status(401).json({
          ok: false,
          error: 'Download token is required to access protected digital resource',
        });
        return;
      }

      let requestedProductId =
        typeof req.query.productId === 'string' ? req.query.productId.trim() : '';

      if (!requestedProductId && token.includes('.')) {
        try {
          const payload = Buffer.from(token.split('.')[0], 'base64url').toString('utf8');
          requestedProductId = payload.split(':')[0] || '';
        } catch {
          // ignore
        }
      }

      const secretKey = process.env.DOWNLOAD_TOKEN_SECRET || getAdminSessionSecret();
      let verification = verifyDownloadToken(token, requestedProductId, secretKey);
      if (!verification.valid && secretKey !== HMAC_SECRET) {
        const fallbackCheck = verifyDownloadToken(token, requestedProductId, HMAC_SECRET);
        if (fallbackCheck.valid) {
          verification = fallbackCheck;
        }
      }

      if (!verification.valid) {
        res.status(403).json({
          ok: false,
          error: verification.reason || 'Invalid, tampered, or expired download token',
        });
        return;
      }

      const resolvedProductId = verification.productId || requestedProductId;
      const products = await getEffectiveProducts();

      const product = products.find((p) => p && p.id === resolvedProductId);
      if (!product) {
        res.status(404).json({
          ok: false,
          error: `The requested digital resource '${resolvedProductId}' was not found in catalog`,
        });
        return;
      }

      // Record the download for the resource-sharing anomaly detector. The
      // security-scan agent reads this collection instead of caller-supplied
      // sample data.
      try {
        const rawLogs = (await readStoreKeyValue('download_logs')) || [];
        const logs = Array.isArray(rawLogs) ? rawLogs : [];
        logs.push({
          userId: verification.userId || 'anonymous',
          ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
          timestamp: Date.now(),
          productId: product.id,
          userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
        });
        await writeStoreKeyValue('download_logs', logs.slice(-5000));
      } catch {
        // Non-fatal: delivery must not fail because audit logging failed.
      }

      // Increment download count on user's order in store if applicable
      const userId = verification.userId;
      if (userId && userId !== 'admin') {
        try {
          const orders = await getEffectiveOrders();
          const limit = Math.min(product.downloadLimit ?? 3, 3);
          const matching = orders.filter(
            (o) =>
              o &&
              o.userId === userId &&
              o.status === 'completed' &&
              Array.isArray(o.items) &&
              o.items.some((item) => item.productId === product.id)
          );
          const order =
            matching.find((o) => (o.downloadCounts?.[product.id] ?? 0) < limit) ?? matching[0];

          if (order) {
            if (!order.downloadCounts) {
              order.downloadCounts = {};
            }
            order.downloadCounts[product.id] = (order.downloadCounts[product.id] ?? 0) + 1;
            await writeStoreKeyValue('orders', orders);
          }
        } catch {
          // Non-fatal store persistence failure
        }
      }

      // Security and download delivery headers
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, no-store');

      // Serve the protected 23-file learner resource ZIP for the AI Literacy & Vibe Coding course
      if (product.id === 'prod-course-dwc-ai-vibe-coding') {
        const zipPath = path.resolve(
          process.cwd(),
          'src',
          'server',
          'assets',
          'vibe-coding-learner-resources.zip'
        );
        if (!fs.existsSync(zipPath)) {
          res.status(500).json({ ok: false, error: 'Protected learner resource bundle not found on server' });
          return;
        }
        const zipBuffer = fs.readFileSync(zipPath);
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="ai-literacy-vibe-coding-resources.zip"'
        );
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Length', String(zipBuffer.length));
        res.status(200).send(zipBuffer);
        return;
      }

      const filename = `${product.slug || product.id}-package.txt`;
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');

      const bundleContent = [
        `================================================================================`,
        `DIGITAL WEALTH CREATORS Verified Digital Asset Delivery: ${product.title}`,
        `================================================================================`,
        `Product ID: ${product.id}`,
        `Slug: ${product.slug}`,
        `Category: ${product.category}`,
        `Instructor: ${product.instructorName}`,
        `Format: ${product.formatLabel || 'Digital Delivery'}`,
        `Licensed To: ${userId || 'Valued Member'}`,
        `Delivered At: ${new Date().toISOString()}`,
        `Verification Hash: ${crypto.createHash('sha256').update(`${product.id}:${userId}`).digest('hex').slice(0, 24)}`,
        `================================================================================`,
        `Curriculum/Deliverable Outcomes:`,
        ...(product.learningOutcomes || []).map((o, idx) => `  ${idx + 1}. ${o}`),
        `================================================================================`,
        `Notice: This digital content is protected by Digital Wealth Creators (DWC) LMS Anti-Copy Protection.`,
        `Unauthorized sharing, reproduction, or redistribution is strictly prohibited.`,
      ].join('\n');

      res.status(200).send(bundleContent);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Resource download processing failed';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  /**
   * Server-side course entitlement verification helper.
   * Checks admin/instructor privilege, free courses, completed orders,
   * active paid memberships (for non-premium courses), and active group seats.
   */
  async function verifyServerCourseAccess(
    productId: string,
    req: Request
  ): Promise<
    | { ok: true; userId: string; userName: string; userEmail: string; isStaff: boolean; reason: string }
    | { ok: false; status: number; error: string }
  > {
    const userSession = readUserSession(req);
    const adminSession =
      readAdminSession(req) ||
      (process.env.NODE_ENV !== 'production' && req.headers['x-admin-test'] === 'true'
        ? { sub: 'admin-test', role: 'admin' as const }
        : null);
    const testUserId =
      process.env.NODE_ENV !== 'production' && typeof req.headers['x-test-user-id'] === 'string'
        ? req.headers['x-test-user-id']
        : undefined;

    if (!userSession && !adminSession && !testUserId) {
      return { ok: false, status: 401, error: 'Authentication required for course access.' };
    }

    const products = await getEffectiveProducts();
    const product = products.find((p) => p && p.id === productId);
    if (!product) {
      return { ok: false, status: 404, error: `Course '${productId}' not found.` };
    }

    const userId = userSession?.sub || testUserId || (adminSession ? 'admin' : '');
    const userEmail = userSession?.email || '';
    const isStaff = Boolean(
      adminSession || userSession?.role === 'admin' || userSession?.role === 'instructor'
    );

    if (isStaff) {
      return {
        ok: true,
        userId,
        userName: userEmail || 'DWC Instructor',
        userEmail,
        isStaff: true,
        reason: 'staff_privilege',
      };
    }

    if (product.price === 0 || product.includedInMembershipTier === 'free') {
      return {
        ok: true,
        userId,
        userName: userEmail || userId,
        userEmail,
        isStaff: false,
        reason: 'free_course',
      };
    }

    const orders = await getEffectiveOrders();
    const hasCompletedOrder = orders.some(
      (o) =>
        o &&
        o.userId === userId &&
        o.status === 'completed' &&
        Array.isArray(o.items) &&
        o.items.some((item) => item.productId === productId)
    );
    if (hasCompletedOrder) {
      return {
        ok: true,
        userId,
        userName: userEmail || userId,
        userEmail,
        isStaff: false,
        reason: 'order_purchase',
      };
    }

    const memberships = await getEffectiveMemberships();
    const activeMembership = memberships.find(
      (m) => m && m.userId === userId && isMembershipCurrentlyActive(m)
    );
    if (activeMembership && migrateLegacyTier(activeMembership.planId) === 'paid' && !product.isPremium) {
      return {
        ok: true,
        userId,
        userName: userEmail || userId,
        userEmail,
        isStaff: false,
        reason: 'paid_membership',
      };
    }

    const rawSeats = (await readStoreKeyValue('group_membership_seats')) as Array<{
      userId?: string;
      isActive?: boolean;
    }> | null;
    const hasActiveSeat =
      Array.isArray(rawSeats) &&
      rawSeats.some((s) => s && s.userId === userId && s.isActive !== false);
    if (hasActiveSeat && !product.isPremium) {
      return {
        ok: true,
        userId,
        userName: userEmail || userId,
        userEmail,
        isStaff: false,
        reason: 'group_seat',
      };
    }

    return {
      ok: false,
      status: 403,
      error: 'Course enrollment required. Please purchase this course or activate an eligible membership.',
    };
  }

  // GET /api/courses/:productId/access — Server-side paid course entitlement verification
  app.get('/api/courses/:productId/access', async (req, res) => {
    try {
      const result = await verifyServerCourseAccess(req.params.productId, req);
      if (!result.ok) {
        res.status(result.status).json({ ok: false, entitled: false, error: result.error });
        return;
      }
      res.status(200).json({ ok: true, entitled: true, reason: result.reason, userId: result.userId });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to verify course access';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  // POST /api/courses/:productId/lectures/:lectureId/playback-token
  // Issues a 15-minute HMAC-SHA256 signed expiring playback URL for entitled learners.
  app.post('/api/courses/:productId/lectures/:lectureId/playback-token', async (req, res) => {
    try {
      const { productId, lectureId } = req.params;
      const access = await verifyServerCourseAccess(productId, req);
      if (!access.ok) {
        res.status(access.status).json({ ok: false, entitled: false, error: access.error });
        return;
      }

      const products = await getEffectiveProducts();
      const product = products.find((p) => p && p.id === productId);
      const modules = product?.courseData?.modules ?? [];
      let lectureVideoUrl: string | undefined;
      for (const mod of modules) {
        const found = (mod.lectures || []).find((l) => l.id === lectureId);
        if (found) {
          lectureVideoUrl = found.videoUrl;
          break;
        }
      }

      const expiresInSeconds = 15 * 60;
      const exp = Date.now() + expiresInSeconds * 1000;
      const payload = `${productId}:${lectureId}:${access.userId}:${exp}`;
      const sig = crypto
        .createHmac('sha256', getAdminSessionSecret())
        .update(payload)
        .digest('hex');

      const signedUrl = lectureVideoUrl
        ? `/api/courses/${encodeURIComponent(productId)}/lectures/${encodeURIComponent(lectureId)}/stream?uid=${encodeURIComponent(access.userId)}&exp=${exp}&sig=${sig}`
        : null;

      res.status(200).json({
        ok: true,
        entitled: true,
        signedUrl,
        expiresAt: new Date(exp).toISOString(),
        expiresInSeconds,
        hasAdaptiveStream: Boolean(lectureVideoUrl && /\.(m3u8|mpd)(\?.*)?$/i.test(lectureVideoUrl)),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to generate signed playback token';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  // GET /api/courses/:productId/lectures/:lectureId/stream
  // Validates the 15-minute HMAC signature & expiry before serving the underlying video stream.
  app.get('/api/courses/:productId/lectures/:lectureId/stream', async (req, res) => {
    const { productId, lectureId } = req.params;
    const uid = typeof req.query.uid === 'string' ? req.query.uid : '';
    const exp = typeof req.query.exp === 'string' ? parseInt(req.query.exp, 10) : 0;
    const sig = typeof req.query.sig === 'string' ? req.query.sig : '';

    if (!uid || !exp || !sig || !Number.isFinite(exp)) {
      res.status(401).json({ ok: false, error: 'Missing signed playback parameters.' });
      return;
    }
    if (Date.now() > exp) {
      res.status(403).json({ ok: false, error: 'Signed video URL has expired. Refresh the course player.' });
      return;
    }

    const expectedSig = crypto
      .createHmac('sha256', getAdminSessionSecret())
      .update(`${productId}:${lectureId}:${uid}:${exp}`)
      .digest('hex');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(403).json({ ok: false, error: 'Invalid signed playback signature.' });
      return;
    }

    const products = await getEffectiveProducts();
    const product = products.find((p) => p && p.id === productId);
    const modules = product?.courseData?.modules ?? [];
    let lectureVideoUrl: string | undefined;
    for (const mod of modules) {
      const found = (mod.lectures || []).find((l) => l.id === lectureId);
      if (found) {
        lectureVideoUrl = found.videoUrl;
        break;
      }
    }
    if (!lectureVideoUrl) {
      res.status(404).json({ ok: false, error: 'Video stream not found for this lecture.' });
      return;
    }

    res.redirect(302, lectureVideoUrl);
  });

  // GET /api/courses/:productId/submissions — List course project/assignment submissions
  app.get('/api/courses/:productId/submissions', async (req, res) => {
    try {
      const access = await verifyServerCourseAccess(req.params.productId, req);
      if (!access.ok) {
        res.status(access.status).json({ ok: false, error: access.error });
        return;
      }
      const raw = (await readStoreKeyValue('course_submissions')) as Array<Record<string, unknown>> | null;
      const all = Array.isArray(raw) ? raw : [];
      const filtered = all.filter((s) => {
        if (!s || s.productId !== req.params.productId) return false;
        return access.isStaff || s.userId === access.userId;
      });
      res.status(200).json({ ok: true, submissions: filtered });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load course submissions';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  // POST /api/courses/:productId/submissions — Submit project or assignment for instructor feedback
  app.post('/api/courses/:productId/submissions', async (req, res) => {
    try {
      const access = await verifyServerCourseAccess(req.params.productId, req);
      if (!access.ok) {
        res.status(access.status).json({ ok: false, error: access.error });
        return;
      }
      const body = (req.body || {}) as Record<string, unknown>;
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const notes = typeof body.notes === 'string' ? body.notes.trim() : '';
      const moduleId = typeof body.moduleId === 'string' ? body.moduleId.trim() : undefined;
      const submissionUrl =
        typeof body.submissionUrl === 'string' ? body.submissionUrl.trim() : undefined;
      const userName =
        typeof body.userName === 'string' && body.userName.trim()
          ? body.userName.trim()
          : access.userName;

      if (!title || !notes) {
        res.status(400).json({ ok: false, error: 'Project title and submission notes are required.' });
        return;
      }
      if (submissionUrl && !/^https?:\/\//i.test(submissionUrl)) {
        res.status(400).json({ ok: false, error: 'Submission URL must start with http:// or https://.' });
        return;
      }

      const now = new Date().toISOString();
      const submission = {
        id: `sub-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        productId: req.params.productId,
        ...(moduleId ? { moduleId } : {}),
        userId: access.userId,
        userName,
        userEmail: access.userEmail,
        title,
        ...(submissionUrl ? { submissionUrl } : {}),
        notes,
        status: 'submitted' as const,
        createdAt: now,
        updatedAt: now,
      };

      const raw = (await readStoreKeyValue('course_submissions')) as Array<Record<string, unknown>> | null;
      const existing = Array.isArray(raw) ? raw : [];
      await writeStoreKeyValue('course_submissions', [submission, ...existing].slice(0, 2000));
      res.status(201).json({ ok: true, submission });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save course submission';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  // PATCH /api/courses/:productId/submissions/:submissionId — Instructor/Admin feedback
  app.patch('/api/courses/:productId/submissions/:submissionId', async (req, res) => {
    try {
      const access = await verifyServerCourseAccess(req.params.productId, req);
      if (!access.ok) {
        res.status(access.status).json({ ok: false, error: access.error });
        return;
      }
      if (!access.isStaff) {
        res.status(403).json({
          ok: false,
          error: 'Instructor or administrator permissions required to review submissions.',
        });
        return;
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const status =
        body.status === 'reviewed' || body.status === 'needs-revision' || body.status === 'submitted'
          ? body.status
          : 'reviewed';
      const instructorFeedback =
        typeof body.instructorFeedback === 'string' ? body.instructorFeedback.trim() : '';

      const raw = (await readStoreKeyValue('course_submissions')) as Array<Record<string, unknown>> | null;
      const existing = Array.isArray(raw) ? raw : [];
      const idx = existing.findIndex(
        (s) => s && s.id === req.params.submissionId && s.productId === req.params.productId
      );
      if (idx === -1) {
        res.status(404).json({ ok: false, error: 'Submission not found.' });
        return;
      }

      const now = new Date().toISOString();
      const updated = {
        ...existing[idx],
        status,
        instructorFeedback,
        reviewedBy:
          typeof body.reviewedBy === 'string' && body.reviewedBy.trim()
            ? body.reviewedBy.trim()
            : access.userName,
        reviewedAt: now,
        updatedAt: now,
      };
      const next = [...existing];
      next[idx] = updated;
      await writeStoreKeyValue('course_submissions', next);
      res.status(200).json({ ok: true, submission: updated });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update submission feedback';
      res.status(500).json({ ok: false, error: msg });
    }
  });

  return app;
}
