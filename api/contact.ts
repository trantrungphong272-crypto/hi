import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  extractClientIp,
  handleContactSubmission,
} from '../src/utils/contactService.ts';

const MAX_BODY_BYTES = 16 * 1024;

interface VercelRequestLike extends IncomingMessage {
  body?: unknown;
}

interface VercelResponseLike extends ServerResponse {
  status?: (code: number) => VercelResponseLike;
  json?: (body: unknown) => void;
}

function sendJson(
  res: VercelResponseLike,
  statusCode: number,
  payload: unknown,
  extraHeaders?: Record<string, string>
): void {
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) {
      res.setHeader(key, value);
    }
  }
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const nextRes = res.status(statusCode);
    if (typeof nextRes?.json === 'function') {
      nextRes.json(payload);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: VercelRequestLike): Promise<unknown> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      return JSON.parse(req.body);
    }
    if (Buffer.isBuffer(req.body)) {
      return JSON.parse(req.body.toString('utf8'));
    }
    return req.body;
  }

  return await new Promise<unknown>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer | string) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });

    req.on('error', reject);
  });
}

/**
 * Vercel Serverless Function cho endpoint POST /api/contact.
 * Dùng chung logic kiểm tra & gửi email qua Resend với server.ts.
 */
export default async function handler(
  req: VercelRequestLike,
  res: VercelResponseLike
): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, {
      ok: false,
      message: 'Method Not Allowed',
    });
    return;
  }

  let body: unknown;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, {
        ok: false,
        message: 'Nội dung gửi lên quá lớn.',
      });
      return;
    }
    sendJson(res, 400, {
      ok: false,
      message: 'Dữ liệu JSON gửi lên không hợp lệ.',
    });
    return;
  }

  const clientIp = extractClientIp(
    req.headers as Record<string, string | string[] | undefined>,
    req.socket?.remoteAddress
  );

  const result = await handleContactSubmission({
    body,
    clientIp,
  });

  sendJson(res, result.status, result.payload, result.headers);
}
