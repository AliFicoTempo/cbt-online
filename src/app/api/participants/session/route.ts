import { NextResponse } from 'next/server';
import { asRows, getDatabase } from '@/lib/db';
import { createParticipantSessionToken, PARTICIPANT_COOKIE_NAME } from '@/lib/participant-session';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) {
      return NextResponse.json({ success: false, error: 'Permintaan sesi tidak valid.' }, { status: 403 });
    }

    const body = await request.json();
    const participantId = typeof body?.participant_id === 'string' ? body.participant_id.trim() : '';
    const nik = typeof body?.nik_ktp === 'string' ? body.nik_ktp.trim() : '';
    const phone = typeof body?.no_telp === 'string' ? body.no_telp.replace(/\D/g, '') : '';
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    if (
      typeof participantId !== 'string' || !/^USR-\d{6}$/.test(participantId) ||
      typeof nik !== 'string' || !/^\d{16}$/.test(nik) ||
      typeof phone !== 'string' || !/^62\d{10,12}$/.test(phone) ||
      typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json({ success: false, error: 'Data pemulihan sesi tidak valid.' }, { status: 400 });
    }

    const sql = getDatabase();
    const rows = asRows<{ participant_id: string }>(await sql`
      SELECT participant_id
      FROM db_participants
      WHERE participant_id = ${participantId}
        AND nik_ktp = ${nik}
        AND no_telp = ${phone}
        AND lower(email) = lower(${email})
      LIMIT 1
    `);
    if (!rows[0]) {
      return NextResponse.json({ success: false, error: 'Data peserta tidak cocok. Sesi tidak dapat dipulihkan.' }, { status: 401 });
    }

    const response = NextResponse.json({ success: true });
    response.cookies.set(PARTICIPANT_COOKIE_NAME, createParticipantSessionToken(participantId), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 8 * 60 * 60,
    });
    return response;
  } catch (error: unknown) {
    console.error('Participant session restore failed:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Sesi peserta gagal dipulihkan.' },
      { status: 500 }
    );
  }
}
