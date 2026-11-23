import { createHmac, timingSafeEqual } from 'node:crypto';

function getVerificationSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('ADMIN_SESSION_SECRET harus diisi dengan minimal 32 karakter.');
  }
  return secret;
}

export function createPdfVerificationToken(participantId: string): string {
  return createHmac('sha256', getVerificationSecret())
    .update(`cbt-pdf-verification:${participantId}`)
    .digest('hex')
    .slice(0, 32);
}

export function isValidPdfVerificationToken(participantId: string, token: string): boolean {
  if (!/^[a-f0-9]{32}$/i.test(token)) return false;
  try {
    const expected = createPdfVerificationToken(participantId);
    const actualBuffer = Buffer.from(token.toLowerCase(), 'hex');
    const expectedBuffer = Buffer.from(expected, 'hex');
    return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
  } catch {
    return false;
  }
}
