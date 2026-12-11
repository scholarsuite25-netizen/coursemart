import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApiApp } from './createApp.ts';
import { createRuntimeStoreIsolator, WORKSPACE_ROOT } from '../../tests/e2e/helpers/e2eHarness.ts';

interface CapturedEmail {
  url: string;
  body: Record<string, unknown>;
}

interface StoredMasterclassLead {
  id: string;
  name: string;
  email: string;
  whatsapp?: string;
  registeredAt: string;
  sentStages: Array<'day0' | 'day1' | 'day2'>;
  converted: boolean;
}

describe('Masterclass Follow-Up Automation & Configuration Invariants', () => {
  const isolator = createRuntimeStoreIsolator();
  const capturedEmails: CapturedEmail[] = [];
  const CRON_SECRET = 'test-cron-secret-mcf';
  const ENV_KEYS = [
    'CRON_SECRET',
    'RESEND_API_KEY',
    'EMAILBUMP_API_KEY',
    'EMAILBUMB_API_KEY',
    'BREVO_API_KEY',
    'EMAIL_PROVIDER',
    'GOOGLE_SHEET_WEBHOOK_URL',
  ] as const;

  const prevEnv: Record<string, string | undefined> = {};
  const originalFetch = globalThis.fetch;
  let server: Server;
  let baseUrl = '';

  before(async () => {
    for (const key of ENV_KEYS) {
      prevEnv[key] = process.env[key];
    }

    process.env.CRON_SECRET = CRON_SECRET;
    process.env.RESEND_API_KEY = 're_test_offline_stub_key';
    process.env.EMAIL_PROVIDER = 'resend';
    delete process.env.EMAILBUMP_API_KEY;
    delete process.env.EMAILBUMB_API_KEY;
    delete process.env.BREVO_API_KEY;
    delete process.env.GOOGLE_SHEET_WEBHOOK_URL;

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.startsWith('http://127.0.0.1:') || url.startsWith('http://localhost:')) {
        return originalFetch(input, init);
      }

      let parsedBody: Record<string, unknown> = {};
      if (typeof init?.body === 'string') {
        try {
          parsedBody = JSON.parse(init.body) as Record<string, unknown>;
        } catch {
          parsedBody = {};
        }
      }
      capturedEmails.push({ url, body: parsedBody });
      return new Response(JSON.stringify({ id: `stub-msg-${capturedEmails.length}` }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    isolator.snapshotAndReset({});
    const app = createApiApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    globalThis.fetch = originalFetch;
    for (const key of ENV_KEYS) {
      if (prevEnv[key] !== undefined) process.env[key] = prevEnv[key];
      else delete process.env[key];
    }
    isolator.restore();
  });

  test('POST and GET /api/masterclass-followup/process enforce auth, support Bearer/admin auth, and honor dryRun=1', async () => {
    capturedEmails.length = 0;
    const seededLead: StoredMasterclassLead = {
      id: 'mcl-dryrun-1',
      name: 'Dry Run Lead',
      email: 'dryrun@example.test',
      registeredAt: new Date(Date.now() - 30 * 3600_000).toISOString(),
      sentStages: [],
      converted: false,
    };
    isolator.reset({ masterclass_leads: [seededLead] });

    const unauthPost = await fetch(`${baseUrl}/api/masterclass-followup/process`, { method: 'POST' });
    assert.equal(unauthPost.status, 401);

    const unauthGet = await fetch(`${baseUrl}/api/masterclass-followup/process`);
    assert.equal(unauthGet.status, 401);

    const wrongBearer = await fetch(`${baseUrl}/api/masterclass-followup/process`, {
      method: 'POST',
      headers: { Authorization: 'Bearer wrong-secret' },
    });
    assert.equal(wrongBearer.status, 401);

    for (const [method, headers] of [
      ['POST', { Authorization: `Bearer ${CRON_SECRET}` }],
      ['GET', { Authorization: `Bearer ${CRON_SECRET}` }],
      ['GET', { 'x-admin-test': 'true' }],
    ] as Array<[string, Record<string, string>]>) {
      const dryRes = await fetch(`${baseUrl}/api/masterclass-followup/process?dryRun=1`, {
        method,
        headers,
      });
      assert.equal(dryRes.status, 200);
      const dryJson = (await dryRes.json()) as {
        ok: boolean;
        dryRun: boolean;
        checked: number;
        dispatched: number;
        logsAdded: unknown[];
      };
      assert.deepEqual(dryJson, {
        ok: true,
        dryRun: true,
        checked: 1,
        dispatched: 0,
        logsAdded: [],
      });
    }

    assert.equal(capturedEmails.length, 0, 'dryRun must not send outbound emails');
    const rawStore = isolator.readRaw();
    const leads = rawStore.masterclass_leads as StoredMasterclassLead[];
    assert.deepEqual(leads[0].sentStages, [], 'dryRun must not mutate lead sentStages');
    assert.equal(rawStore.masterclass_followup_logs, undefined, 'dryRun must not write follow-up logs');
  });

  test('Masterclass follow-up progresses Day 0 -> Day 1 (>=24h) -> Day 2 (>=48h), prevents duplicate sends, and skips converted leads', async () => {
    capturedEmails.length = 0;
    isolator.reset({});

    // 1. Signup via POST /api/lead creates Day 0 and sends Day 0 welcome email
    const signupRes = await fetch(`${baseUrl}/api/lead`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: 'masterclass',
        name: 'Adaeze Tester',
        email: 'adaeze@example.test',
        whatsapp: '+2348030002222',
      }),
    });
    assert.equal(signupRes.status, 200);

    const afterSignup = isolator.readRaw();
    const leadsAfterSignup = afterSignup.masterclass_leads as StoredMasterclassLead[];
    assert.equal(leadsAfterSignup.length, 1);
    assert.deepEqual(leadsAfterSignup[0].sentStages, ['day0']);

    const day0Emails = capturedEmails.filter(
      (e) => Array.isArray(e.body.to) && (e.body.to as string[]).includes('adaeze@example.test')
    );
    assert.equal(day0Emails.length, 1);
    assert.match(String(day0Emails[0].body.subject), /Welcome! Your DWC Masterclass Seat/i);

    // Immediate re-run (< 24h) does not duplicate Day 0 or send Day 1 prematurely
    const tooEarlyRes = await fetch(`${baseUrl}/api/masterclass-followup/process`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    });
    assert.equal(tooEarlyRes.status, 200);
    const tooEarlyJson = (await tooEarlyRes.json()) as { ok: boolean; checked: number; dispatched: number };
    assert.equal(tooEarlyJson.ok, true);
    assert.equal(tooEarlyJson.checked, 1);
    assert.equal(tooEarlyJson.dispatched, 0);

    // 2. At >= 24h, Day 1 is dispatched while converted lead is skipped
    const activeLead = leadsAfterSignup[0];
    const convertedLead: StoredMasterclassLead = {
      id: 'mcl-converted-1',
      name: 'Converted Buyer',
      email: 'converted@example.test',
      registeredAt: new Date(Date.now() - 72 * 3600_000).toISOString(),
      sentStages: [],
      converted: true,
    };

    isolator.reset({
      masterclass_leads: [
        { ...activeLead, registeredAt: new Date(Date.now() - 25 * 3600_000).toISOString() },
        convertedLead,
      ],
      masterclass_followup_logs: afterSignup.masterclass_followup_logs || [],
    });

    const day1Res = await fetch(`${baseUrl}/api/masterclass-followup/process`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    });
    assert.equal(day1Res.status, 200);
    const day1Json = (await day1Res.json()) as {
      ok: boolean;
      dryRun: boolean;
      checked: number;
      dispatched: number;
      logsAdded: Array<{ stage: string; email: string; emailSent: boolean }>;
    };
    assert.equal(day1Json.ok, true);
    assert.equal(day1Json.dryRun, false);
    assert.equal(day1Json.checked, 2);
    assert.equal(day1Json.dispatched, 1);
    assert.equal(day1Json.logsAdded[0].stage, 'day1');
    assert.equal(day1Json.logsAdded[0].email, 'adaeze@example.test');
    assert.equal(day1Json.logsAdded[0].emailSent, true);

    // Re-running after Day 1 does not duplicate sends
    const day1RepeatRes = await fetch(`${baseUrl}/api/masterclass-followup/process`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    });
    assert.equal(day1RepeatRes.status, 200);
    const day1RepeatJson = (await day1RepeatRes.json()) as { dispatched: number };
    assert.equal(day1RepeatJson.dispatched, 0);

    // 3. At >= 48h, Day 2 is dispatched
    const afterDay1 = isolator.readRaw();
    const leadsAfterDay1 = afterDay1.masterclass_leads as StoredMasterclassLead[];
    const updatedActive = leadsAfterDay1.find((l) => l.id === activeLead.id)!;
    assert.deepEqual(updatedActive.sentStages, ['day0', 'day1']);

    isolator.reset({
      masterclass_leads: [
        { ...updatedActive, registeredAt: new Date(Date.now() - 49 * 3600_000).toISOString() },
        convertedLead,
      ],
      masterclass_followup_logs: afterDay1.masterclass_followup_logs || [],
    });

    const day2Res = await fetch(`${baseUrl}/api/masterclass-followup/process`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    });
    assert.equal(day2Res.status, 200);
    const day2Json = (await day2Res.json()) as {
      ok: boolean;
      checked: number;
      dispatched: number;
      logsAdded: Array<{ stage: string; email: string; emailSent: boolean }>;
    };
    assert.equal(day2Json.ok, true);
    assert.equal(day2Json.checked, 2);
    assert.equal(day2Json.dispatched, 1);
    assert.equal(day2Json.logsAdded[0].stage, 'day2');
    assert.equal(day2Json.logsAdded[0].email, 'adaeze@example.test');
    assert.equal(day2Json.logsAdded[0].emailSent, true);

    // Re-running after Day 2 does not duplicate sends
    const day2RepeatRes = await fetch(`${baseUrl}/api/masterclass-followup/process`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    });
    assert.equal(day2RepeatRes.status, 200);
    const day2RepeatJson = (await day2RepeatRes.json()) as { dispatched: number };
    assert.equal(day2RepeatJson.dispatched, 0);

    const finalStore = isolator.readRaw();
    const finalLeads = finalStore.masterclass_leads as StoredMasterclassLead[];
    assert.deepEqual(
      finalLeads.find((l) => l.id === activeLead.id)?.sentStages,
      ['day0', 'day1', 'day2']
    );
    assert.deepEqual(
      finalLeads.find((l) => l.id === convertedLead.id)?.sentStages,
      [],
      'Converted lead must remain skipped'
    );

    const activeEmails = capturedEmails.filter(
      (e) => Array.isArray(e.body.to) && (e.body.to as string[]).includes('adaeze@example.test')
    );
    const convertedEmails = capturedEmails.filter(
      (e) => Array.isArray(e.body.to) && (e.body.to as string[]).includes('converted@example.test')
    );
    assert.equal(activeEmails.length, 3, 'Expected exactly Day 0, Day 1, and Day 2 emails');
    assert.equal(convertedEmails.length, 0, 'Converted lead must receive 0 emails');
  });

  test('GET /api/cron/daily-maintenance?dryRun=1 reports tasks.masterclassFollowup as skipped', async () => {
    const res = await fetch(`${baseUrl}/api/cron/daily-maintenance?dryRun=1`, {
      headers: { Authorization: `Bearer ${CRON_SECRET}` },
    });
    assert.equal(res.status, 200);
    const json = (await res.json()) as {
      ok: boolean;
      dryRun: boolean;
      tasks: Record<string, { skipped?: boolean; reason?: string }>;
    };
    assert.equal(json.ok, true);
    assert.equal(json.dryRun, true);
    assert.ok('masterclassFollowup' in json.tasks);
    assert.equal(json.tasks.masterclassFollowup.skipped, true);
  });

  test('vercel.json and settings.json satisfy scheduling, blank-link, and exclusion invariants', () => {
    const vercelConfig = JSON.parse(
      fs.readFileSync(path.join(WORKSPACE_ROOT, 'vercel.json'), 'utf8')
    ) as {
      crons?: Array<{ path: string; schedule: string }>;
      schedules?: Record<string, { schedule: string; path: string; requestMethod: string }>;
    };

    assert.ok(Array.isArray(vercelConfig.crons) && vercelConfig.crons.length > 0);
    assert.equal(vercelConfig.crons[0].schedule, '0 0 * * *');
    assert.deepEqual(vercelConfig.schedules?.['masterclass-followup'], {
      schedule: '0 * * * *',
      path: '/api/masterclass-followup/process',
      requestMethod: 'POST',
    });

    const settingsRaw = fs.readFileSync(path.join(WORKSPACE_ROOT, 'settings.json'), 'utf8');
    const excludedTermRegex = new RegExp(['name', 'shift'].join(''), 'i');
    assert.equal(excludedTermRegex.test(settingsRaw), false);

    const settingsJson = JSON.parse(settingsRaw) as {
      marketplaces: {
        afternic: { storeLink: string };
        sedo: { storeLink: string };
        dan: { storeLink: string };
        atom: { storeLink: string };
        namecheap: { storeLink: string };
        flippa: { storeLink: string };
        escrow: { link: string };
        namesilo: { storeLink: string };
        spaceship: { storeLink: string };
      };
    };

    const marketplaceLinks = [
      settingsJson.marketplaces.afternic.storeLink,
      settingsJson.marketplaces.sedo.storeLink,
      settingsJson.marketplaces.dan.storeLink,
      settingsJson.marketplaces.atom.storeLink,
      settingsJson.marketplaces.namecheap.storeLink,
      settingsJson.marketplaces.flippa.storeLink,
      settingsJson.marketplaces.escrow.link,
      settingsJson.marketplaces.namesilo.storeLink,
      settingsJson.marketplaces.spaceship.storeLink,
    ];
    assert.equal(marketplaceLinks.length, 9);
    for (const link of marketplaceLinks) {
      assert.equal(link, '');
    }
  });
});
