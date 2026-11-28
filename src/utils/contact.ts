export interface ContactPayload {
  name: string;
  email: string;
  message: string;
}

export interface ContactFieldErrors {
  name?: string;
  email?: string;
  message?: string;
}

export interface ContactValidationResult {
  valid: boolean;
  errors: ContactFieldErrors;
  sanitized: ContactPayload;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const MAX_NAME_LENGTH = 100;
export const MAX_EMAIL_LENGTH = 160;
export const MAX_MESSAGE_LENGTH = 3000;

/**
 * Loại bỏ ký tự điều khiển xuống dòng để tránh chèn header email bất hợp lệ.
 */
export function stripControlChars(value: string): string {
  return value.replace(/[\r\n\0]+/g, ' ').trim();
}

/**
 * Escape HTML an toàn khi dựng nội dung email HTML.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Kiểm tra và chuẩn hóa dữ liệu form liên hệ (dùng chung cho client và server).
 */
export function validateContactInput(
  raw: Partial<ContactPayload> | null | undefined,
  lang: 'vi' | 'en' = 'vi'
): ContactValidationResult {
  const name = stripControlChars(typeof raw?.name === 'string' ? raw.name : '');
  const email = stripControlChars(
    typeof raw?.email === 'string' ? raw.email : ''
  );
  const message = (typeof raw?.message === 'string' ? raw.message : '').trim();

  const errors: ContactFieldErrors = {};

  if (!name) {
    errors.name =
      lang === 'en' ? 'Please enter your full name.' : 'Vui lòng nhập họ và tên.';
  } else if (name.length < 2) {
    errors.name =
      lang === 'en'
        ? 'Full name must be at least 2 characters.'
        : 'Họ và tên cần ít nhất 2 ký tự.';
  } else if (name.length > MAX_NAME_LENGTH) {
    errors.name =
      lang === 'en'
        ? `Full name must be at most ${MAX_NAME_LENGTH} characters.`
        : `Họ và tên tối đa ${MAX_NAME_LENGTH} ký tự.`;
  }

  if (!email) {
    errors.email =
      lang === 'en'
        ? 'Please enter your email address.'
        : 'Vui lòng nhập địa chỉ E-mail.';
  } else if (email.length > MAX_EMAIL_LENGTH || !EMAIL_RE.test(email)) {
    errors.email =
      lang === 'en'
        ? 'Please enter a valid email address.'
        : 'Địa chỉ E-mail không đúng định dạng.';
  }

  if (!message) {
    errors.message =
      lang === 'en'
        ? 'Please enter your message.'
        : 'Vui lòng nhập nội dung tin nhắn.';
  } else if (message.length < 10) {
    errors.message =
      lang === 'en'
        ? 'Message must be at least 10 characters.'
        : 'Nội dung tin nhắn cần ít nhất 10 ký tự.';
  } else if (message.length > MAX_MESSAGE_LENGTH) {
    errors.message =
      lang === 'en'
        ? `Message must be at most ${MAX_MESSAGE_LENGTH} characters.`
        : `Nội dung tin nhắn tối đa ${MAX_MESSAGE_LENGTH} ký tự.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: { name, email, message },
  };
}

export interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  minIntervalMs: number;
}

export interface RateLimitCheck {
  allowed: boolean;
  retryAfterSeconds: number;
}

/**
 * Bộ giới hạn tần suất gửi form theo IP để chống spam / gửi liên tục nhiều lần.
 */
export function createRateLimiter(options: RateLimiterOptions) {
  const hits = new Map<string, number[]>();

  return {
    check(key: string, now: number = Date.now()): RateLimitCheck {
      const recent = (hits.get(key) ?? []).filter(
        (ts) => now - ts < options.windowMs
      );

      if (recent.length > 0) {
        const last = recent[recent.length - 1];
        const elapsedSinceLast = now - last;
        if (elapsedSinceLast < options.minIntervalMs) {
          hits.set(key, recent);
          return {
            allowed: false,
            retryAfterSeconds: Math.max(
              1,
              Math.ceil((options.minIntervalMs - elapsedSinceLast) / 1000)
            ),
          };
        }
      }

      if (recent.length >= options.maxRequests) {
        const oldest = recent[0];
        hits.set(key, recent);
        return {
          allowed: false,
          retryAfterSeconds: Math.max(
            1,
            Math.ceil((options.windowMs - (now - oldest)) / 1000)
          ),
        };
      }

      recent.push(now);
      hits.set(key, recent);
      return { allowed: true, retryAfterSeconds: 0 };
    },
  };
}
