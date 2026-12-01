import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createRateLimiter,
  escapeHtml,
  stripControlChars,
  validateContactInput,
} from './contact';

test('validateContactInput rejects empty and malformed fields', () => {
  const empty = validateContactInput({ name: '', email: '', message: '' });
  assert.equal(empty.valid, false);
  assert.ok(empty.errors.name);
  assert.ok(empty.errors.email);
  assert.ok(empty.errors.message);

  const badEmail = validateContactInput({
    name: 'Nguyễn Văn A',
    email: 'invalid-email',
    message: 'Xin chào, mình muốn trao đổi về dự án mới.',
  });
  assert.equal(badEmail.valid, false);
  assert.ok(badEmail.errors.email);
  assert.equal(badEmail.errors.name, undefined);
  assert.equal(badEmail.errors.message, undefined);

  const emptyEn = validateContactInput({ name: '', email: 'bad', message: '' }, 'en');
  assert.equal(emptyEn.valid, false);
  assert.match(emptyEn.errors.name ?? '', /full name/i);
  assert.match(emptyEn.errors.email ?? '', /valid email/i);
  assert.match(emptyEn.errors.message ?? '', /message/i);
});

test('validateContactInput accepts valid input and strips header control characters', () => {
  const valid = validateContactInput({
    name: '  Nguyễn Văn A\r\n ',
    email: 'user@example.com',
    message: 'Mình muốn trao đổi về cơ hội hợp tác phát triển web.',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
  assert.equal(valid.sanitized.name, 'Nguyễn Văn A');
  assert.equal(valid.sanitized.email, 'user@example.com');
});

test('escapeHtml and stripControlChars sanitize untrusted strings', () => {
  assert.equal(
    escapeHtml('<script>alert("xss")</script> & \'test\''),
    '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;'
  );
  assert.equal(stripControlChars("Line1\r\nBcc: evil@test.com"), 'Line1 Bcc: evil@test.com');
});

test('createRateLimiter blocks rapid repeat submits and burst floods', () => {
  const limiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 2,
    minIntervalMs: 10_000,
  });

  assert.equal(limiter.check('1.2.3.4', 1_000).allowed, true);
  // Too soon (< 10s)
  const tooFast = limiter.check('1.2.3.4', 5_000);
  assert.equal(tooFast.allowed, false);
  assert.equal(tooFast.retryAfterSeconds, 6);

  // Second request after 12s succeeds
  assert.equal(limiter.check('1.2.3.4', 13_000).allowed, true);

  // Third request in same 60s window exceeds maxRequests=2
  const burst = limiter.check('1.2.3.4', 30_000);
  assert.equal(burst.allowed, false);
  assert.ok(burst.retryAfterSeconds > 0);
});

import {
  createSubmissionDeduplicator,
  extractClientIp,
  getHealthStatus,
  handleContactSubmission,
} from './contactService';

test('extractClientIp extracts first forwarded IP or falls back cleanly', () => {
  assert.equal(
    extractClientIp({ 'x-forwarded-for': '203.0.113.9, 10.0.0.1' }, '127.0.0.1'),
    '203.0.113.9'
  );
  assert.equal(
    extractClientIp({ 'x-real-ip': '198.51.100.4' }, '127.0.0.1'),
    '198.51.100.4'
  );
  assert.equal(extractClientIp({}, '127.0.0.1'), '127.0.0.1');
});

test('getHealthStatus returns ok true', () => {
  assert.deepEqual(getHealthStatus(), { ok: true });
});

test('handleContactSubmission validates key, sends owner email via Resend, and blocks duplicates', async () => {
  const limiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 5,
    minIntervalMs: 1_000,
  });
  const dedupe = createSubmissionDeduplicator(60_000);

  const missingKey = await handleContactSubmission({
    body: {
      name: 'Trần Trung Phong',
      email: 'user@example.com',
      message: 'Xin chào, mình muốn hợp tác làm web.',
      submissionId: 'missing-1',
    },
    clientIp: '1.1.1.1',
    env: {},
    rateLimiter: limiter,
    deduplicator: dedupe,
    now: 1_000,
  });
  assert.equal(missingKey.status, 500);
  assert.equal(missingKey.payload.ok, false);
  assert.match(missingKey.payload.message, /RESEND_API_KEY/);

  let capturedBody: { html?: string; to?: string[] } = {};
  let capturedAuth = '';
  const okRes = await handleContactSubmission({
    body: {
      name: 'Phong <script>',
      email: 'user@example.com',
      message: 'Tin nhắn hợp lệ có nhiều hơn 10 ký tự.',
      submissionId: 'resend-1',
    },
    clientIp: '1.1.1.1',
    env: { RESEND_API_KEY: 're_test_key' },
    rateLimiter: limiter,
    deduplicator: dedupe,
    now: 5_000,
    fetchImpl: (async (_url, init) => {
      capturedAuth = String((init?.headers as Record<string, string>)?.Authorization ?? '');
      capturedBody = JSON.parse(String(init?.body ?? '{}')) as {
        html?: string;
        to?: string[];
      };
      return new Response(JSON.stringify({ id: 'email_123' }), { status: 200 });
    }) as typeof fetch,
  });
  assert.equal(okRes.status, 200);
  assert.equal(okRes.payload.ok, true);
  assert.equal(capturedAuth, 'Bearer re_test_key');
  assert.match(String(capturedBody.html ?? ''), /&lt;script&gt;/);
  assert.deepEqual(capturedBody.to, ['kenbaothu02877@gmail.com']);

  const dup = await handleContactSubmission({
    body: {
      name: 'Phong <script>',
      email: 'user@example.com',
      message: 'Tin nhắn hợp lệ có nhiều hơn 10 ký tự.',
      submissionId: 'resend-1',
    },
    clientIp: '1.1.1.1',
    env: { RESEND_API_KEY: 're_test_key' },
    rateLimiter: limiter,
    deduplicator: dedupe,
    now: 10_000,
  });
  assert.equal(dup.status, 409);
  assert.equal(dup.payload.code, 'DUPLICATE_SUBMISSION');
});

import { EventEmitter } from 'node:events';
import vercelContactHandler from '../../api/contact';
import vercelHealthHandler from '../../api/health';

function createMockRes() {
  const headers: Record<string, string> = {};
  let body = '';
  const res = {
    statusCode: 200,
    setHeader(k: string, v: string) {
      headers[k.toLowerCase()] = String(v);
    },
    end(chunk?: string) {
      if (chunk) body += chunk;
    },
    getHeaders: () => headers,
    getBody: () => JSON.parse(body || '{}'),
  };
  return res;
}

test('Vercel /api/contact and /api/health handlers validate HTTP methods and inputs', async () => {
  const healthReq = Object.assign(new EventEmitter(), { method: 'GET', headers: {} });
  const healthRes = createMockRes();
  await vercelHealthHandler(healthReq as never, healthRes as never);
  assert.equal(healthRes.statusCode, 200);
  assert.equal(healthRes.getBody().ok, true);

  const getReq = Object.assign(new EventEmitter(), {
    method: 'GET',
    headers: {},
    socket: { remoteAddress: '127.0.0.1' },
  });
  const getRes = createMockRes();
  await vercelContactHandler(getReq as never, getRes as never);
  assert.equal(getRes.statusCode, 405);
  assert.equal(getRes.getHeaders().allow, 'POST');

  const badJsonReq = Object.assign(new EventEmitter(), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{bad json',
    socket: { remoteAddress: '127.0.0.1' },
  });
  const badJsonRes = createMockRes();
  await vercelContactHandler(badJsonReq as never, badJsonRes as never);
  assert.equal(badJsonRes.statusCode, 400);
  assert.equal(badJsonRes.getBody().ok, false);

  const invalidFieldsReq = Object.assign(new EventEmitter(), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: { name: '', email: 'invalid', message: '' },
    socket: { remoteAddress: '203.0.113.55' },
  });
  const invalidFieldsRes = createMockRes();
  await vercelContactHandler(invalidFieldsReq as never, invalidFieldsRes as never);
  assert.equal(invalidFieldsRes.statusCode, 400);
  assert.equal(invalidFieldsRes.getBody().ok, false);
  assert.ok(invalidFieldsRes.getBody().fieldErrors?.email);
});


