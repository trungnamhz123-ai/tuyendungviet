import crypto from 'crypto';

function getSessionSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.MONGODB_URI ||
    'tuyendungviet_dev_session_secret_2026'
  );
}

export interface SessionTokenPayload {
  role: string;
  iat: number;
  exp: number;
}

/**
 * Tạo token phiên đăng nhập có chữ ký HMAC-SHA256.
 */
export function signSessionToken(role: string, ttlSeconds = 86400 * 7): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionTokenPayload = {
    role,
    iat: now,
    exp: now + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

/**
 * Xác thực chữ ký và hạn sử dụng của session token.
 */
export function verifySessionToken(token?: string | null): SessionTokenPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  try {
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionTokenPayload;
    if (!parsed?.role || typeof parsed.exp !== 'number') return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}
