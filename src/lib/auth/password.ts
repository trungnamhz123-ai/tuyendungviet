import crypto from 'crypto';

const KEY_LEN = 64;

/**
 * Băm mật khẩu bằng scrypt + salt ngẫu nhiên 16 bytes.
 * Định dạng lưu trữ: "<saltHex>:<hashHex>".
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, KEY_LEN).toString('hex');
  return `${salt}:${derived}`;
}

/**
 * Kiểm tra mật khẩu đầu vào với passwordHash đã lưu bằng timingSafeEqual.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash || !storedHash.includes(':')) return false;
  const [salt, hashHex] = storedHash.split(':');
  if (!salt || !hashHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, KEY_LEN);
    const expected = Buffer.from(hashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}
