import { SignJWT, jwtVerify } from 'jose';
import { ALL_MODULE_KEYS, type AdminModuleKey, type AdminRole } from '@/lib/rbac';

export const AUTH_COOKIE_NAME = 'mg_admin_token';

export interface AdminSession {
  userId: string;
  username: string;
  name: string;
  role: AdminRole;
  permissions: AdminModuleKey[];
}

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET || 'dev-only-math-guru-secret-change-in-prod';
  return new TextEncoder().encode(secret);
}

export async function signAdminToken(session?: Partial<AdminSession>): Promise<string> {
  const payload: AdminSession = {
    userId: session?.userId || 'superadmin',
    username: session?.username || 'superadmin',
    name: session?.name || 'Super Admin',
    role: session?.role || 'SUPER_ADMIN',
    permissions: session?.permissions || ALL_MODULE_KEYS,
  };

  return new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecretKey());
}

export async function verifyAdminSession(token: string): Promise<AdminSession | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (payload.role === 'admin') {
      return {
        userId: 'superadmin',
        username: 'superadmin',
        name: 'Super Admin',
        role: 'SUPER_ADMIN',
        permissions: ALL_MODULE_KEYS,
      };
    }
    if (typeof payload.role === 'string' && Array.isArray(payload.permissions)) {
      return {
        userId: String(payload.userId || 'admin'),
        username: String(payload.username || 'admin'),
        name: String(payload.name || 'Admin'),
        role: payload.role as AdminRole,
        permissions: payload.permissions as AdminModuleKey[],
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function verifyAdminToken(token: string): Promise<boolean> {
  return (await verifyAdminSession(token)) !== null;
}
