import { createHmac, timingSafeEqual } from 'node:crypto';

export const PARTICIPANT_COOKIE_NAME = 'cbt_participant_session';
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('ADMIN_SESSION_SECRET harus diisi dengan minimal 32 karakter.');
  }
  return secret;
}

function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function createParticipantSessionToken(participantId: string): string {
  const expiresAt = Date.now() + SESSION_DURATION_MS;
  const payload = `${participantId}.${expiresAt}`;
  const signature = createHmac('sha256', getSessionSecret()).update(payload).digest('hex');
  return `${payload}.${signature}`;
}

export function isParticipantRequest(request: Request, participantId: string): boolean {
  const cookieHeader = request.headers.get('cookie') ?? '';
  const token = cookieHeader
    .split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${PARTICIPANT_COOKIE_NAME}=`))
    ?.slice(PARTICIPANT_COOKIE_NAME.length + 1);
  if (!token) return false;

  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [tokenParticipantId, expiresAtText, signature] = parts;
  const expiresAt = Number(expiresAtText);
  if (tokenParticipantId !== participantId || !Number.isSafeInteger(expiresAt) || expiresAt <= Date.now()) {
    return false;
  }

  try {
    const expected = createHmac('sha256', getSessionSecret())
      .update(`${tokenParticipantId}.${expiresAtText}`)
      .digest('hex');
    return safeEqual(signature, expected);
  } catch {
    return false;
  }
}
