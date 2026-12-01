import {
  extractClientIp,
  handleContactSubmission,
} from '../src/utils/contactService.ts';
import {
  readJsonBody,
  sendJson,
  type VercelRequestLike,
  type VercelResponseLike,
} from '../src/utils/vercelHttp.ts';

/**
 * Vercel Serverless Function cho endpoint POST /api/contact.
 * Xử lý gửi tin nhắn liên hệ tới email của chủ website.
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
