import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEmailJsTemplateParams,
  getMissingEmailJsKeys,
  readEmailJsConfig,
  sendContactViaEmailJs,
} from './emailjs';

test('readEmailJsConfig and getMissingEmailJsKeys validate client env vars', () => {
  const empty = readEmailJsConfig({});
  assert.deepEqual(getMissingEmailJsKeys(empty), [
    'VITE_EMAILJS_SERVICE_ID',
    'VITE_EMAILJS_TEMPLATE_ID',
    'VITE_EMAILJS_PUBLIC_KEY',
  ]);

  const partial = readEmailJsConfig({
    VITE_EMAILJS_SERVICE_ID: '  service_abc  ',
    VITE_EMAILJS_PUBLIC_KEY: 'public_xyz',
  });
  assert.equal(partial.serviceId, 'service_abc');
  assert.deepEqual(getMissingEmailJsKeys(partial), ['VITE_EMAILJS_TEMPLATE_ID']);
});

test('buildEmailJsTemplateParams populates standard template variables', () => {
  const params = buildEmailJsTemplateParams({
    name: 'Trần Trung Phong',
    email: 'phong@example.com',
    message: 'Xin chào, mình muốn trao đổi về dự án.',
  });
  assert.equal(params.from_name, 'Trần Trung Phong');
  assert.equal(params.name, 'Trần Trung Phong');
  assert.equal(params.from_email, 'phong@example.com');
  assert.equal(params.email, 'phong@example.com');
  assert.equal(params.reply_to, 'phong@example.com');
  assert.equal(params.to_email, 'kenbaothu02877@gmail.com');
  assert.equal(params.message, 'Xin chào, mình muốn trao đổi về dự án.');
});

test('sendContactViaEmailJs handles missing config, success, and failure cleanly', async () => {
  const missing = await sendContactViaEmailJs(
    {
      name: 'Trần Trung Phong',
      email: 'phong@example.com',
      message: 'Xin chào, mình muốn trao đổi về dự án.',
    },
    { env: {} }
  );
  assert.equal(missing.ok, false);
  if (!missing.ok) {
    assert.equal(missing.code, 'MISSING_CONFIG');
    assert.equal(missing.missingKeys?.length, 3);
  }

  let calledWith: unknown[] = [];
  const success = await sendContactViaEmailJs(
    {
      name: 'Trần Trung Phong',
      email: 'phong@example.com',
      message: 'Xin chào, mình muốn trao đổi về dự án.',
    },
    {
      env: {
        VITE_EMAILJS_SERVICE_ID: 'service_123',
        VITE_EMAILJS_TEMPLATE_ID: 'template_456',
        VITE_EMAILJS_PUBLIC_KEY: 'pub_789',
      },
      sendImpl: async (serviceId, templateId, templateParams, options) => {
        calledWith = [serviceId, templateId, templateParams, options];
        return { status: 200, text: 'OK' };
      },
    }
  );
  assert.equal(success.ok, true);
  assert.equal(calledWith[0], 'service_123');
  assert.equal(calledWith[1], 'template_456');
  assert.deepEqual(calledWith[3], { publicKey: 'pub_789' });

  const failure = await sendContactViaEmailJs(
    {
      name: 'Trần Trung Phong',
      email: 'phong@example.com',
      message: 'Xin chào, mình muốn trao đổi về dự án.',
    },
    {
      env: {
        VITE_EMAILJS_SERVICE_ID: 'service_123',
        VITE_EMAILJS_TEMPLATE_ID: 'template_456',
        VITE_EMAILJS_PUBLIC_KEY: 'pub_789',
      },
      sendImpl: async () => {
        throw { status: 400, text: 'Template not found' };
      },
    }
  );
  assert.equal(failure.ok, false);
  if (!failure.ok) {
    assert.equal(failure.code, 'SEND_FAILED');
    assert.equal(failure.detail, 'Template not found');
  }
});
