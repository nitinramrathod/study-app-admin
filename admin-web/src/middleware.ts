import { NextResponse, type NextRequest } from 'next/server';
import { AUTH_COOKIE_NAME, verifyAdminSession } from '@/lib/auth';
import { ALL_ADMIN_MODULES, hasModuleAccess, requiredModuleForPath } from '@/lib/rbac';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isAdminPage = pathname.startsWith('/admin');
  const isAdminApi =
    pathname.startsWith('/api/admin') &&
    !pathname.startsWith('/api/admin/login') &&
    !pathname.startsWith('/api/admin/logout') &&
    !pathname.startsWith('/api/admin/me');

  if (!isAdminPage && !isAdminApi) {
    return NextResponse.next();
  }

  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const session = token ? await verifyAdminSession(token) : null;

  if (!session) {
    if (isAdminApi) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const requiredModule = requiredModuleForPath(pathname);
  if (!hasModuleAccess(session.role, session.permissions, requiredModule)) {
    if (isAdminApi) {
      return NextResponse.json(
        { ok: false, error: 'Forbidden: missing module permission' },
        { status: 403 }
      );
    }
    const firstAllowed = ALL_ADMIN_MODULES.find((m) =>
      hasModuleAccess(session.role, session.permissions, m.key)
    );
    const fallbackPath = firstAllowed ? firstAllowed.href : '/login';
    if (pathname !== fallbackPath) {
      return NextResponse.redirect(new URL(fallbackPath, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
