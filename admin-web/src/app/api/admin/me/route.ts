import { NextResponse, type NextRequest } from 'next/server';
import { AUTH_COOKIE_NAME, verifyAdminSession } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const session = token ? await verifyAdminSession(token) : null;
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({ ok: true, user: session });
}
