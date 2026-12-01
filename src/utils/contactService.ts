import crypto from 'node:crypto';
import {
  createRateLimiter,
  escapeHtml,
  stripControlChars,
  validateContactInput,
  type ContactFieldErrors,
} from './contact.ts';

export const DEFAULT_RECIPIENT_EMAIL = 'kenbaothu02877@gmail.com';
export const DEFAULT_FROM_EMAIL = 'Portfolio Contact <onboarding@resend.dev>';

// Giới hạn tần suất gửi form theo IP: tối đa 5 lần / 10 phút, giãn cách tối thiểu 15 giây
const defaultRateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 5,
  minIntervalMs: 15 * 1000,
});

export interface SubmissionDeduplicator {
  checkAndMark: (key: string, now?: number) => boolean;
}

/**
 * Chống gửi trùng lặp khi người dùng bấm nút nhiều lần hoặc trình duyệt retry cùng nội dung.
 */
export function createSubmissionDeduplicator(
  ttlMs: number = 60_000
): SubmissionDeduplicator {
  const seen = new Map<string, number>();

  return {
    checkAndMark(key: string, now: number = Date.now()): boolean {
      for (const [k, expiresAt] of seen.entries()) {
        if (expiresAt <= now) seen.delete(k);
      }
      const existing = seen.get(key);
      if (existing && existing > now) {
        return false;
      }
      seen.set(key, now + ttlMs);
      return true;
    },
  };
}

const defaultDeduplicator = createSubmissionDeduplicator(60_000);

export interface ContactServiceResult {
  status: number;
  headers?: Record<string, string>;
  payload: {
    ok: boolean;
    message: string;
    code?: string;
    fieldErrors?: ContactFieldErrors;
  };
}

export interface ContactServiceOptions {
  body: unknown;
  clientIp: string;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  rateLimiter?: ReturnType<typeof createRateLimiter>;
  deduplicator?: SubmissionDeduplicator;
  now?: number;
}

export function extractClientIp(
  headers: Record<string, string | string[] | undefined>,
  fallbackAddress?: string | null
): string {
  const forwarded = headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0 && forwarded[0]) {
    return forwarded[0].split(',')[0].trim();
  }
  const realIp = headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim().length > 0) {
    return realIp.trim();
  }
  return fallbackAddress || 'unknown';
}

export function getHealthStatus(): { ok: boolean } {
  return { ok: true };
}

export async function handleContactSubmission({
  body,
  clientIp,
  env = process.env,
  fetchImpl = fetch,
  rateLimiter = defaultRateLimiter,
  deduplicator = defaultDeduplicator,
  now = Date.now(),
}: ContactServiceOptions): Promise<ContactServiceResult> {
  const normalizedBody =
    body && typeof body === 'object' && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;

  const validation = validateContactInput(normalizedBody);
  if (!validation.valid) {
    return {
      status: 400,
      payload: {
        ok: false,
        message: 'Vui lòng kiểm tra lại thông tin đã nhập.',
        fieldErrors: validation.errors,
      },
    };
  }

  const { name, email, message } = validation.sanitized;

  const submissionId =
    typeof normalizedBody?.submissionId === 'string'
      ? normalizedBody.submissionId.trim().slice(0, 64)
      : '';
  const dedupeSeed = submissionId
    ? `id:${clientIp}:${submissionId}`
    : `payload:${clientIp}:${crypto
        .createHash('sha256')
        .update(`${email.toLowerCase()}\n${message}`)
        .digest('hex')
        .slice(0, 24)}`;

  if (!deduplicator.checkAndMark(dedupeSeed, now)) {
    return {
      status: 409,
      payload: {
        ok: false,
        code: 'DUPLICATE_SUBMISSION',
        message: 'Yêu cầu này đã được gửi trước đó. Vui lòng chờ giây lát.',
      },
    };
  }

  const rateCheck = rateLimiter.check(clientIp, now);
  if (!rateCheck.allowed) {
    return {
      status: 429,
      headers: { 'Retry-After': String(rateCheck.retryAfterSeconds) },
      payload: {
        ok: false,
        code: 'RATE_LIMITED',
        message: `Bạn gửi hơi nhanh, vui lòng thử lại sau ${rateCheck.retryAfterSeconds} giây.`,
      },
    };
  }

  const apiKey = (env.RESEND_API_KEY || '').trim();
  const toEmail =
    (env.CONTACT_TO_EMAIL || '').trim() || DEFAULT_RECIPIENT_EMAIL;
  const fromEmail = (env.RESEND_FROM_EMAIL || '').trim() || DEFAULT_FROM_EMAIL;

  if (!apiKey) {
    return {
      status: 500,
      payload: {
        ok: false,
        code: 'EMAIL_SERVICE_UNCONFIGURED',
        message:
          'Chưa cấu hình biến môi trường RESEND_API_KEY trên server (hoặc EmailJS trên client).',
      },
    };
  }

  const htmlBody = `
      <div style="font-family:Inter,'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#0b1020;color:#e9eefc;border-radius:12px;">
        <h2 style="margin:0 0 16px;color:#ff2daa;">Tin nhắn mới từ Portfolio</h2>
        <p style="margin:0 0 8px;"><strong>Họ và tên:</strong> ${escapeHtml(name)}</p>
        <p style="margin:0 0 16px;"><strong>E-mail:</strong> ${escapeHtml(email)}</p>
        <div style="padding:16px;background:rgba(255,255,255,0.06);border-radius:8px;white-space:pre-wrap;line-height:1.6;">
          ${escapeHtml(message)}
        </div>
      </div>
    `.trim();

  const textBody = [
    'Tin nhắn mới từ Portfolio',
    `Họ và tên: ${name}`,
    `E-mail: ${email}`,
    '',
    'Nội dung:',
    message,
  ].join('\n');

  try {
    const upstream = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: email,
        subject: `[Portfolio] Lời nhắn mới từ ${stripControlChars(name)}`,
        html: htmlBody,
        text: textBody,
      }),
    });

    if (!upstream.ok) {
      const errData = (await upstream.json().catch(() => null)) as {
        message?: string;
      } | null;
      const rawErrMsg = errData?.message || '';
      console.error(
        `[contact] Resend API returned ${upstream.status}:`,
        rawErrMsg.slice(0, 300)
      );

      let userMsg =
        'Không thể gửi email lúc này do lỗi từ dịch vụ Resend. Vui lòng thử lại sau.';
      if (upstream.status === 401 || upstream.status === 403) {
        userMsg = rawErrMsg.toLowerCase().includes('testing emails')
          ? `Resend đang ở chế độ thử nghiệm: chỉ gửi được đến email đã đăng ký tài khoản Resend (${toEmail}).`
          : 'RESEND_API_KEY không hợp lệ hoặc chưa đủ quyền gửi email. Vui lòng kiểm tra lại key.';
      } else if (upstream.status === 422 && rawErrMsg) {
        userMsg = `Dữ liệu hoặc địa chỉ gửi chưa hợp lệ (${rawErrMsg}).`;
      }

      return {
        status: 502,
        payload: {
          ok: false,
          message: userMsg,
        },
      };
    }

    return {
      status: 200,
      payload: {
        ok: true,
        message: 'Đã gửi lời nhắn thành công! Mình sẽ phản hồi trong thời gian sớm nhất.',
      },
    };
  } catch (error) {
    console.error('[contact] Failed to call Resend API:', error);
    return {
      status: 502,
      payload: {
        ok: false,
        message:
          'Không thể kết nối tới dịch vụ gửi email. Vui lòng thử lại sau.',
      },
    };
  }
}
