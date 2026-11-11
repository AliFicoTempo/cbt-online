import { createHmac, timingSafeEqual } from 'node:crypto';

export const ADMIN_COOKIE_NAME = 'cbt_admin_session';

function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('ADMIN_SESSION_SECRET harus diisi dengan minimal 32 karakter.');
  }
  return secret;
}

export function safeStringEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function createAdminSessionToken(): string {
  const expiresAt = Date.now() + 8 * 60 * 60 * 1000;
  const signature = createHmac('sha256', getSessionSecret()).update(String(expiresAt)).digest('hex');
  return `${expiresAt}.${signature}`;
}

export function isAdminRequest(request: Request): boolean {
  const cookieHeader = request.headers.get('cookie') ?? '';
  const token = cookieHeader
    .split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${ADMIN_COOKIE_NAME}=`))
    ?.slice(ADMIN_COOKIE_NAME.length + 1);
  if (!token) return false;

  const [expiresAt, signature] = token.split('.');
  if (!expiresAt || !signature || Number(expiresAt) <= Date.now()) return false;
  const expected = createHmac('sha256', getSessionSecret()).update(expiresAt).digest('hex');
  return safeStringEqual(signature, expected);
}
