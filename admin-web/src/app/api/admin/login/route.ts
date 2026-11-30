import { NextResponse, type NextRequest } from 'next/server';
import { AUTH_COOKIE_NAME, signAdminToken } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { verifyPassword } from '@/lib/password';
import { ALL_MODULE_KEYS, type AdminModuleKey } from '@/lib/rbac';
import { AdminUser } from '@/models/AdminUser';

export async function POST(request: NextRequest) {
  const body = (await request.json()) as { username?: string; password?: string };
  const username = (body.username || 'superadmin').trim().toLowerCase();
  const password = body.password || '';
  const superPassword = process.env.ADMIN_PASSWORD || 'admin123';

  if (!password) {
    return NextResponse.json({ ok: false, error: 'Password is required' }, { status: 400 });
  }

  let token: string | null = null;

  // 1. Check built-in Super Admin credentials
  if (username === 'superadmin' && password === superPassword) {
    token = await signAdminToken({
      userId: 'superadmin',
      username: 'superadmin',
      name: 'Super Admin',
      role: 'SUPER_ADMIN',
      permissions: ALL_MODULE_KEYS,
    });
  } else {
    // 2. Check database AdminUser
    await connectToDatabase();
    const user = await AdminUser.findOne({ username }).lean();
    if (user && user.isActive && verifyPassword(password, user.passwordHash)) {
      token = await signAdminToken({
        userId: String(user._id),
        username: user.username,
        name: user.name,
        role: user.role,
        permissions: (user.permissions || ['overview']) as AdminModuleKey[],
      });
    }
  }

  if (!token) {
    return NextResponse.json({ ok: false, error: 'Invalid username or password' }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
}
