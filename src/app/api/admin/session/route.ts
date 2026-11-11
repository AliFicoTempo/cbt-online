import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, createAdminSessionToken, safeStringEqual } from '@/lib/admin-auth';
import { asRows, getDatabase } from '@/lib/db';

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
  maxAge: 8 * 60 * 60,
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (
      typeof body?.username !== 'string' ||
      typeof body?.password !== 'string' ||
      body.username.trim() === '' ||
      body.password === '' ||
      body.username.length > 100 ||
      body.password.length > 1024
    ) {
      return NextResponse.json(
        { success: false, error: 'Username atau password admin tidak valid.' },
        { status: 400 }
      );
    }

    const sql = getDatabase();
    const admins = asRows<{ username: string; password_hash: string }>(await sql`
      SELECT username, password_hash
      FROM db_admin
      WHERE admin_slot = 1
      LIMIT 1
    `);
    const admin = admins[0];
    if (
      !admin ||
      !safeStringEqual(body.username.trim(), admin.username) ||
      !(await bcrypt.compare(body.password, admin.password_hash))
    ) {
      return NextResponse.json(
        { success: false, error: 'Username atau password admin salah.' },
        { status: 401 }
      );
    }

    const response = NextResponse.json({ success: true });
    response.cookies.set(ADMIN_COOKIE_NAME, createAdminSessionToken(), cookieOptions);
    return response;
  } catch (error: unknown) {
    console.error('Gagal memverifikasi kredensial admin:', error);
    return NextResponse.json(
      { success: false, error: 'Login admin tidak dapat diproses saat ini.' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_COOKIE_NAME, '', { ...cookieOptions, maxAge: 0 });
  return response;
}
