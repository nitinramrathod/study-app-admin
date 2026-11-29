import { SignJWT, jwtVerify } from 'jose';

export const AUTH_COOKIE_NAME = 'mg_admin_token';

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET || 'dev-only-math-guru-secret-change-in-prod';
  return new TextEncoder().encode(secret);
}

export async function signAdminToken(): Promise<string> {
  return new SignJWT({ role: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecretKey());
}

export async function verifyAdminToken(token: string): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload.role === 'admin';
  } catch {
    return false;
  }
}
