import { NextResponse, type NextRequest } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { hashPassword } from '@/lib/password';
import {
  ROLE_DEFAULT_PERMISSIONS,
  type AdminModuleKey,
  type AdminRole,
} from '@/lib/rbac';
import { AdminUser } from '@/models/AdminUser';

export async function GET() {
  try {
    await connectToDatabase();
    const users = await AdminUser.find({}, { passwordHash: 0 })
      .sort({ createdAt: -1 })
      .lean();
    return NextResponse.json({ ok: true, users });
  } catch (err) {
    console.error('GET /api/admin/users error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      id?: string;
      username?: string;
      name?: string;
      password?: string;
      role?: AdminRole;
      permissions?: AdminModuleKey[];
      isActive?: boolean;
    };

    const username = body.username?.trim().toLowerCase();
    const name = body.name?.trim();
    const role: AdminRole = body.role || 'EDITOR';
    const permissions =
      Array.isArray(body.permissions) && body.permissions.length > 0
        ? body.permissions
        : ROLE_DEFAULT_PERMISSIONS[role];

    if (!username || !name) {
      return NextResponse.json(
        { ok: false, error: 'Username and display name are required' },
        { status: 400 }
      );
    }
    if (username === 'superadmin') {
      return NextResponse.json(
        { ok: false, error: '"superadmin" is reserved for the root Super Admin' },
        { status: 400 }
      );
    }

    await connectToDatabase();

    if (body.id) {
      const updates: Record<string, unknown> = {
        username,
        name,
        role,
        permissions,
        isActive: body.isActive ?? true,
      };
      if (body.password && body.password.trim().length >= 4) {
        updates.passwordHash = hashPassword(body.password.trim());
      }
      const updated = await AdminUser.findByIdAndUpdate(
        body.id,
        { $set: updates },
        { new: true, projection: { passwordHash: 0 } }
      ).lean();
      if (!updated) {
        return NextResponse.json({ ok: false, error: 'Admin user not found' }, { status: 404 });
      }
      return NextResponse.json({ ok: true, user: updated });
    }

    if (!body.password || body.password.trim().length < 4) {
      return NextResponse.json(
        { ok: false, error: 'Password must be at least 4 characters' },
        { status: 400 }
      );
    }

    const existing = await AdminUser.findOne({ username }).lean();
    if (existing) {
      return NextResponse.json(
        { ok: false, error: 'Username already exists' },
        { status: 409 }
      );
    }

    const created = await AdminUser.create({
      username,
      name,
      passwordHash: hashPassword(body.password.trim()),
      role,
      permissions,
      isActive: body.isActive ?? true,
    });

    return NextResponse.json({
      ok: true,
      user: {
        _id: created._id,
        username: created.username,
        name: created.name,
        role: created.role,
        permissions: created.permissions,
        isActive: created.isActive,
      },
    });
  } catch (err) {
    console.error('POST /api/admin/users error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to save admin user' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as { id?: string; isActive?: boolean };
    if (!body.id || typeof body.isActive !== 'boolean') {
      return NextResponse.json({ ok: false, error: 'Missing id or isActive' }, { status: 400 });
    }
    await connectToDatabase();
    const updated = await AdminUser.findByIdAndUpdate(
      body.id,
      { $set: { isActive: body.isActive } },
      { new: true, projection: { passwordHash: 0 } }
    ).lean();
    if (!updated) return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
    return NextResponse.json({ ok: true, user: updated });
  } catch (err) {
    console.error('PATCH /api/admin/users error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ ok: false, error: 'Missing id' }, { status: 400 });
    await connectToDatabase();
    await AdminUser.findByIdAndDelete(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/admin/users error:', err);
    return NextResponse.json({ ok: false, error: 'Database error' }, { status: 500 });
  }
}
