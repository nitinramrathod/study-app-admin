import { NextResponse, type NextRequest } from 'next/server';
import { AUTH_COOKIE_NAME, signAdminToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  const body = (await request.json()) as { password?: string };
  const expected = process.env.ADMIN_PASSWORD || 'admin123';

  if (!body.password || body.password !== expected) {
    return NextResponse.json({ ok: false, error: 'Invalid password' }, { status: 401 });
  }

  const token = await signAdminToken();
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
