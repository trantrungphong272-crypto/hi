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
