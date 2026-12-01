import { getHealthStatus } from '../src/utils/contactService.ts';
import {
  sendJson,
  type VercelRequestLike,
  type VercelResponseLike,
} from '../src/utils/vercelHttp.ts';

/**
 * Vercel Serverless Function cho GET /api/health.
 */
export default async function handler(
  req: VercelRequestLike,
  res: VercelResponseLike
): Promise<void> {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, { ok: false, message: 'Method Not Allowed' });
    return;
  }

  sendJson(res, 200, getHealthStatus());
}
