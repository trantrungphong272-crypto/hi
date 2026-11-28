import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  createRateLimiter,
  escapeHtml,
  validateContactInput,
} from './src/utils/contact.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Email nhận tin nhắn mặc định
const DEFAULT_RECIPIENT_EMAIL = 'kenbaothu02877@gmail.com';

// Giới hạn tần suất gửi form theo IP: tối đa 5 lần / 10 phút, giãn cách tối thiểu 15 giây
const contactRateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 5,
  minIntervalMs: 15 * 1000,
});

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

async function startServer() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Healthcheck
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Endpoint gửi email liên hệ thực tế qua Resend API (không lộ bí mật ở frontend)
  app.post('/api/contact', async (req: Request, res: Response) => {
    const clientIp = getClientIp(req);
    const rateCheck = contactRateLimiter.check(clientIp);
    if (!rateCheck.allowed) {
      res.setHeader('Retry-After', String(rateCheck.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        message: `Bạn gửi hơi nhanh, vui lòng thử lại sau ${rateCheck.retryAfterSeconds} giây.`,
      });
      return;
    }

    const validation = validateContactInput(req.body);
    if (!validation.valid) {
      res.status(400).json({
        ok: false,
        message: 'Vui lòng kiểm tra lại thông tin đã nhập.',
        fieldErrors: validation.errors,
      });
      return;
    }

    const { name, email, message } = validation.sanitized;
    const apiKey = (process.env.RESEND_API_KEY || '').trim();
    const toEmail =
      (process.env.CONTACT_TO_EMAIL || '').trim() || DEFAULT_RECIPIENT_EMAIL;
    const fromEmail =
      (process.env.RESEND_FROM_EMAIL || '').trim() ||
      'Portfolio Contact <onboarding@resend.dev>';

    if (!apiKey) {
      res.status(400).json({
        ok: false,
        message:
          'Chưa có RESEND_API_KEY. Hãy dán API key từ resend.com vào ô RESEND_API_KEY ở bảng bên trái rồi bấm "Áp dụng".',
      });
      return;
    }

    const htmlBody = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#0b1020;color:#e9eefc;border-radius:12px;">
        <h2 style="margin:0 0 16px;color:#4f8cff;">Tin nhắn mới từ Portfolio</h2>
        <p style="margin:0 0 8px;"><strong>Họ và tên:</strong> ${escapeHtml(name)}</p>
        <p style="margin:0 0 16px;"><strong>E-mail:</strong> ${escapeHtml(email)}</p>
        <div style="padding:16px;background:rgba(255,255,255,0.06);border-radius:8px;white-space:pre-wrap;line-height:1.6;">
          ${escapeHtml(message)}
        </div>
      </div>
    `;

    const textBody = [
      'Tin nhắn mới từ Portfolio',
      `Họ và tên: ${name}`,
      `E-mail: ${email}`,
      '',
      'Nội dung:',
      message,
    ].join('\n');

    try {
      const upstream = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          reply_to: email,
          subject: `[Portfolio] Lời nhắn mới từ ${name}`,
          html: htmlBody,
          text: textBody,
        }),
      });

      if (!upstream.ok) {
        const errData = (await upstream.json().catch(() => null)) as {
          message?: string;
          name?: string;
        } | null;
        const rawErrMsg = errData?.message || '';
        console.error(
          `[contact] Resend API returned ${upstream.status}:`,
          rawErrMsg.slice(0, 300)
        );

        let userMsg =
          'Không thể gửi email lúc này do lỗi từ dịch vụ Resend. Vui lòng thử lại sau.';
        if (upstream.status === 401 || upstream.status === 403) {
          userMsg =
            rawErrMsg.toLowerCase().includes('testing emails')
              ? `Resend đang ở chế độ thử nghiệm: chỉ gửi được đến email đã đăng ký tài khoản Resend (${toEmail}).`
              : 'RESEND_API_KEY không hợp lệ hoặc chưa đủ quyền gửi email. Vui lòng kiểm tra lại key.';
        } else if (upstream.status === 422 && rawErrMsg) {
          userMsg = `Dữ liệu hoặc địa chỉ gửi chưa hợp lệ (${rawErrMsg}).`;
        }

        res.status(502).json({
          ok: false,
          message: userMsg,
        });
        return;
      }

      res.status(200).json({
        ok: true,
        message: 'Đã gửi lời nhắn thành công! Mình sẽ phản hồi sớm nhất.',
      });
    } catch (error) {
      console.error('[contact] Failed to call Resend API:', error);
      res.status(502).json({
        ok: false,
        message:
          'Không thể kết nối tới dịch vụ gửi email. Vui lòng thử lại sau.',
      });
    }
  });

  // Phục vụ frontend (Vite middleware ở dev, static dist ở production)
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
