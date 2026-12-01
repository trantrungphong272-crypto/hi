import React, { useEffect, useRef, useState } from 'react';
import {
  validateContactInput,
  type ContactFieldErrors,
} from '../utils/contact';
import {
  getMissingEmailJsKeys,
  readEmailJsConfig,
  sendContactViaEmailJs,
} from '../utils/emailjs';
import { TRANSLATIONS, type Language } from '../utils/i18n';

interface SubmitStatus {
  type: 'success' | 'error';
  text: string;
}

interface ContactSectionProps {
  lang: Language;
}

const POST_SUBMIT_COOLDOWN_MS = 12_000;

function generateSubmissionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Khu vực Liên hệ (#contact) theo bố cục 2 cột:
 * - Cột trái: // contact.jsx, tiêu đề, mô tả.
 * - Cột phải: Card form gửi tin nhắn (qua EmailJS nếu đã cấu hình hoặc /api/contact).
 */
export const ContactSection: React.FC<ContactSectionProps> = ({ lang }) => {
  const c = TRANSLATIONS[lang].contact;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<ContactFieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldownActive, setCooldownActive] = useState(false);
  const [status, setStatus] = useState<SubmitStatus | null>(null);

  const cooldownTimerRef = useRef<number | null>(null);
  const activeSubmissionIdRef = useRef<string | null>(null);
  const latestValuesRef = useRef({ name, email, message });
  latestValuesRef.current = { name, email, message };

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current !== null) {
        window.clearTimeout(cooldownTimerRef.current);
      }
    };
  }, []);

  // Cập nhật thông báo lỗi client-side sang ngôn ngữ mới nếu đang hiển thị
  useEffect(() => {
    setErrors((prev) => {
      const keys = Object.keys(prev) as Array<keyof ContactFieldErrors>;
      if (keys.length === 0) return prev;
      const fresh = validateContactInput(latestValuesRef.current, lang).errors;
      const next: ContactFieldErrors = {};
      keys.forEach((k) => {
        if (fresh[k]) next[k] = fresh[k];
      });
      return next;
    });
    setStatus((prev) => {
      if (!prev) return prev;
      const otherLang: Language = lang === 'vi' ? 'en' : 'vi';
      if (prev.text === TRANSLATIONS[otherLang].contact.formInvalidAlert) {
        return { type: 'error', text: TRANSLATIONS[lang].contact.formInvalidAlert };
      }
      return prev;
    });
  }, [lang]);

  const clearFieldError = (field: keyof ContactFieldErrors) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting || cooldownActive) return;

    const validation = validateContactInput({ name, email, message }, lang);
    if (!validation.valid) {
      setErrors(validation.errors);
      setStatus({
        type: 'error',
        text: c.formInvalidAlert,
      });
      return;
    }

    if (!activeSubmissionIdRef.current) {
      activeSubmissionIdRef.current = generateSubmissionId();
    }

    setErrors({});
    setStatus(null);
    setIsSubmitting(true);

    try {
      const emailJsConfig = readEmailJsConfig();
      const emailJsConfigured = getMissingEmailJsKeys(emailJsConfig).length === 0;

      if (emailJsConfigured) {
        const result = await sendContactViaEmailJs(validation.sanitized);
        if (!result.ok) {
          setStatus({
            type: 'error',
            text: result.detail
              ? `${c.submitErrorFallback} (${result.detail})`
              : c.submitErrorFallback,
          });
          return;
        }
        activeSubmissionIdRef.current = null;
        setStatus({
          type: 'success',
          text: c.submitSuccessFallback,
        });
      } else {
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...validation.sanitized,
            submissionId: activeSubmissionIdRef.current,
          }),
        });

        const data = (await response.json().catch(() => null)) as {
          ok?: boolean;
          message?: string;
          fieldErrors?: ContactFieldErrors;
        } | null;

        if (!response.ok || !data?.ok) {
          if (data?.fieldErrors) {
            setErrors(data.fieldErrors);
          }
          setStatus({
            type: 'error',
            text:
              data?.message || `${c.submitErrorFallback} (HTTP ${response.status})`,
          });
          return;
        }

        activeSubmissionIdRef.current = null;
        setStatus({
          type: 'success',
          text: lang === 'vi' ? data.message || c.submitSuccessFallback : c.submitSuccessFallback,
        });
      }

      setName('');
      setEmail('');
      setMessage('');

      // Chống gửi liên tục nhiều lần ngay sau khi vừa gửi thành công
      setCooldownActive(true);
      cooldownTimerRef.current = window.setTimeout(() => {
        setCooldownActive(false);
      }, POST_SUBMIT_COOLDOWN_MS);
    } catch {
      setStatus({
        type: 'error',
        text: c.networkErrorAlert,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="contact">
      <div className="wrap">
        <div className="contact-grid">
          <div className="contact-info reveal">
            <p className="contact-code">
              <span className="contact-slash">//</span> {c.codeLabel}
            </p>
            <h2 className="contact-title">{c.title}</h2>
            <p className="contact-desc">{c.desc}</p>
          </div>

          <div
            className="contact-card reveal"
            style={{ '--d': '.08s' } as React.CSSProperties}
          >
            <form className="contact-form" onSubmit={handleSubmit} noValidate>
              <div className="contact-field">
                <label className="contact-label" htmlFor="contact-name">
                  {c.nameLabel}
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  className={`contact-input${errors.name ? ' has-error' : ''}`}
                  placeholder={c.namePlaceholder}
                  value={name}
                  maxLength={100}
                  autoComplete="name"
                  required
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={
                    errors.name ? 'contact-name-error' : undefined
                  }
                  onChange={(e) => {
                    setName(e.target.value);
                    clearFieldError('name');
                  }}
                />
                {errors.name && (
                  <p
                    id="contact-name-error"
                    className="contact-error"
                    role="alert"
                  >
                    {errors.name}
                  </p>
                )}
              </div>

              <div className="contact-field">
                <label className="contact-label" htmlFor="contact-email">
                  {c.emailLabel}
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  className={`contact-input${errors.email ? ' has-error' : ''}`}
                  placeholder={c.emailPlaceholder}
                  value={email}
                  maxLength={160}
                  autoComplete="email"
                  required
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={
                    errors.email ? 'contact-email-error' : undefined
                  }
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                />
                {errors.email && (
                  <p
                    id="contact-email-error"
                    className="contact-error"
                    role="alert"
                  >
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="contact-field">
                <label className="contact-label" htmlFor="contact-message">
                  {c.messageLabel}
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={4}
                  className={`contact-textarea${errors.message ? ' has-error' : ''}`}
                  placeholder={c.messagePlaceholder}
                  value={message}
                  maxLength={3000}
                  required
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={
                    errors.message ? 'contact-message-error' : undefined
                  }
                  onChange={(e) => {
                    setMessage(e.target.value);
                    clearFieldError('message');
                  }}
                />
                {errors.message && (
                  <p
                    id="contact-message-error"
                    className="contact-error"
                    role="alert"
                  >
                    {errors.message}
                  </p>
                )}
              </div>

              <div className="contact-actions">
                <button
                  type="submit"
                  className="contact-submit"
                  disabled={isSubmitting || cooldownActive}
                >
                  {isSubmitting && (
                    <span className="contact-spinner" aria-hidden="true" />
                  )}
                  <span>
                    {isSubmitting
                      ? c.submitSending
                      : cooldownActive
                        ? c.submitCooldown
                        : c.submitIdle}
                  </span>
                </button>
              </div>

              {status && (
                <div
                  className={`contact-alert is-${status.type}`}
                  role={status.type === 'error' ? 'alert' : 'status'}
                  aria-live="polite"
                >
                  <span className="contact-alert-icon" aria-hidden="true">
                    {status.type === 'success' ? (
                      <svg
                        viewBox="0 0 24 24"
                        width="17"
                        height="17"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="9.5" />
                        <path d="m8.5 12.2 2.4 2.4 4.8-5.1" />
                      </svg>
                    ) : (
                      <svg
                        viewBox="0 0 24 24"
                        width="17"
                        height="17"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="9.5" />
                        <path d="M12 8v4.5" />
                        <path d="M12 16h.01" />
                      </svg>
                    )}
                  </span>
                  <span>{status.text}</span>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};
