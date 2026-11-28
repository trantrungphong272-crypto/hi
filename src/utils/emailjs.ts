import emailjs from '@emailjs/browser';
import type { ContactPayload } from './contact';

export const CONTACT_RECIPIENT_EMAIL = 'kenbaothu02877@gmail.com';

export interface EmailJsConfig {
  serviceId: string;
  templateId: string;
  publicKey: string;
}

export interface EmailJsTemplateParams {
  from_name: string;
  name: string;
  from_email: string;
  email: string;
  reply_to: string;
  to_email: string;
  message: string;
  [key: string]: unknown;
}

export function readEmailJsConfig(
  env?: Record<string, unknown>
): EmailJsConfig {
  const source =
    env ??
    ((import.meta as unknown as { env?: Record<string, unknown> }).env ?? {});
  const str = (val: unknown) => (typeof val === 'string' ? val.trim() : '');
  return {
    serviceId: str(source.VITE_EMAILJS_SERVICE_ID),
    templateId: str(source.VITE_EMAILJS_TEMPLATE_ID),
    publicKey: str(source.VITE_EMAILJS_PUBLIC_KEY),
  };
}

export function getMissingEmailJsKeys(config: EmailJsConfig): string[] {
  const missing: string[] = [];
  if (!config.serviceId) missing.push('VITE_EMAILJS_SERVICE_ID');
  if (!config.templateId) missing.push('VITE_EMAILJS_TEMPLATE_ID');
  if (!config.publicKey) missing.push('VITE_EMAILJS_PUBLIC_KEY');
  return missing;
}

export function buildEmailJsTemplateParams(
  payload: ContactPayload,
  recipientEmail: string = CONTACT_RECIPIENT_EMAIL
): EmailJsTemplateParams {
  return {
    from_name: payload.name,
    name: payload.name,
    from_email: payload.email,
    email: payload.email,
    reply_to: payload.email,
    to_email: recipientEmail,
    message: payload.message,
  };
}

export type EmailJsSendFn = (
  serviceId: string,
  templateId: string,
  templateParams: Record<string, unknown>,
  options: { publicKey: string }
) => Promise<{ status: number; text: string }>;

export type EmailJsSendResult =
  | { ok: true }
  | {
      ok: false;
      code: 'MISSING_CONFIG' | 'SEND_FAILED';
      missingKeys?: string[];
      detail?: string;
    };

export async function sendContactViaEmailJs(
  payload: ContactPayload,
  options?: {
    env?: Record<string, unknown>;
    sendImpl?: EmailJsSendFn;
  }
): Promise<EmailJsSendResult> {
  const config = readEmailJsConfig(options?.env);
  const missingKeys = getMissingEmailJsKeys(config);
  if (missingKeys.length > 0) {
    return { ok: false, code: 'MISSING_CONFIG', missingKeys };
  }

  const sendFn: EmailJsSendFn =
    options?.sendImpl ??
    ((serviceId, templateId, templateParams, opts) =>
      emailjs.send(serviceId, templateId, templateParams, opts));

  try {
    const res = await sendFn(
      config.serviceId,
      config.templateId,
      buildEmailJsTemplateParams(payload),
      { publicKey: config.publicKey }
    );
    if (res && typeof res.status === 'number' && res.status >= 400) {
      return {
        ok: false,
        code: 'SEND_FAILED',
        detail: res.text || `HTTP ${res.status}`,
      };
    }
    return { ok: true };
  } catch (err) {
    const detail =
      err &&
      typeof err === 'object' &&
      'text' in err &&
      typeof (err as { text?: unknown }).text === 'string'
        ? (err as { text: string }).text
        : err instanceof Error
          ? err.message
          : undefined;
    return {
      ok: false,
      code: 'SEND_FAILED',
      detail,
    };
  }
}
