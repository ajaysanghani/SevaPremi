import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { missionConfig } from './config';

/** `checkout` lets a visitor pay for their own submission; `download` opens the PDF. */
export type TokenPurpose = 'checkout' | 'download';

const DAY = 24 * 60 * 60;
const LIFETIME: Record<TokenPurpose, number> = { checkout: 7 * DAY, download: 365 * DAY };

function sign(body: string): string {
  const { linkSecret } = missionConfig();
  if (!linkSecret) throw new Error('Mission links have no signing secret');
  return createHmac('sha256', `mission-link-v1:${linkSecret}`).update(body).digest('base64url');
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function createToken(missionId: string, purpose: TokenPurpose, now = Date.now()): string {
  const expires = Math.floor(now / 1000) + LIFETIME[purpose];
  const body = Buffer.from(JSON.stringify([missionId, purpose, expires])).toString('base64url');
  return `${body}.${sign(body)}`;
}

/** The mission id, or null when the token is forged, expired or for another purpose. */
export function readToken(token: unknown, purpose: TokenPurpose, now = Date.now()): string | null {
  if (typeof token !== 'string' || token.length > 600) return null;
  const [body, signature, extra] = token.split('.');
  if (!body || !signature || extra !== undefined || !safeEqual(signature, sign(body))) return null;
  try {
    const [id, kind, expires] = JSON.parse(Buffer.from(body, 'base64url').toString()) as [
      string,
      string,
      number,
    ];
    return kind === purpose && expires > now / 1000 ? id : null;
  } catch {
    return null;
  }
}

export const downloadPath = (missionId: string) =>
  `/api/mission/download?token=${createToken(missionId, 'download')}`;
