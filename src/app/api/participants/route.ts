import { NextResponse } from 'next/server';
import { createParticipantSessionToken, PARTICIPANT_COOKIE_NAME } from '@/lib/participant-session';
import { isAdminRequest } from '@/lib/admin-auth';
import { findArea, findDuplicateParticipant, getParticipants, saveParticipant } from '@/lib/quiz';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ success: false, error: 'Akses admin diperlukan.' }, { status: 401 });
  }

  try {
    const participants = await getParticipants();
    return NextResponse.json(
      { success: true, data: participants, timestamp: new Date().toISOString() },
      { status: 200 }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Gagal memuat data peserta dari PostgreSQL';
    return NextResponse.json({ success: false, error: errorMessage }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ success: false, error: 'Data peserta tidak valid.' }, { status: 400 });
    }
    const {
      nama_lengkap,
      tempat_lahir,
      tanggal_lahir,
      nik_ktp,
      alamat_lengkap,
      no_telp,
      email,
    } = body;

    if (
      !nama_lengkap || !tempat_lahir || !tanggal_lahir ||
      !nik_ktp || !alamat_lengkap || !no_telp || !email
    ) {
      return NextResponse.json(
        { success: false, error: 'Semua field data diri wajib diisi.' },
        { status: 400 }
      );
    }

    if (
      [nama_lengkap, tempat_lahir, alamat_lengkap, email].some(
        (value) => typeof value !== 'string' || value.trim() === ''
      )
    ) {
      return NextResponse.json(
        { success: false, error: 'Nama, tempat lahir, alamat, dan email tidak boleh kosong.' },
        { status: 400 }
      );
    }

    const nikKtp = String(nik_ktp).trim();
    const phoneNumber = String(no_telp).trim();
    const emailAddress = String(email).trim();
    const dateOfBirth = String(tanggal_lahir).trim();
    const dateParts = dateOfBirth.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const parsedDate = dateParts
      ? new Date(Date.UTC(Number(dateParts[1]), Number(dateParts[2]) - 1, Number(dateParts[3])))
      : null;

    if (!/^\d{16}$/.test(nikKtp)) {
      return NextResponse.json(
        { success: false, error: 'NIK KTP harus terdiri tepat dari 16 digit angka.' },
        { status: 400 }
      );
    }

    if (!/^62\d{10,12}$/.test(phoneNumber)) {
      return NextResponse.json(
        { success: false, error: 'Nomor telepon harus berupa 12–14 digit angka dan diawali 62.' },
        { status: 400 }
      );
    }

    if (
      !parsedDate ||
      parsedDate.getUTCFullYear() !== Number(dateParts?.[1]) ||
      parsedDate.getUTCMonth() + 1 !== Number(dateParts?.[2]) ||
      parsedDate.getUTCDate() !== Number(dateParts?.[3])
    ) {
      return NextResponse.json(
        { success: false, error: 'Tanggal lahir harus berupa tanggal kalender yang valid tanpa waktu.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAddress)) {
      return NextResponse.json(
        { success: false, error: 'Format email tidak valid.' },
        { status: 400 }
      );
    }

    const participant = {
      nama_lengkap: String(nama_lengkap).trim(),
      tempat_lahir: String(tempat_lahir).trim(),
      tanggal_lahir: dateOfBirth,
      nik_ktp: nikKtp,
      alamat_lengkap: String(alamat_lengkap).trim(),
      no_telp: phoneNumber,
      email: emailAddress,
    };

    const duplicateField = await findDuplicateParticipant(participant);
    if (duplicateField) {
      const duplicateMessages = {
        nik_ktp: 'NIK KTP sudah terdaftar.',
        no_telp: 'Nomor telepon sudah terdaftar.',
        email: 'Email sudah terdaftar.',
      };
      return NextResponse.json(
        {
          success: false,
          error: `${duplicateMessages[duplicateField]} Peserta tidak dapat mengikuti tes kembali.`,
          duplicateField,
        },
        { status: 409 }
      );
    }

    if (!(await findArea(nikKtp.slice(0, 6)))) {
      return NextResponse.json(
        { success: false, error: 'Enam digit awal NIK tidak terdaftar pada data area.' },
        { status: 400 }
      );
    }

    try {
      const participantId = await saveParticipant(participant);
      const response = NextResponse.json(
        { success: true, message: 'Data peserta berhasil disimpan ke PostgreSQL', data: { participant_id: participantId } },
        { status: 201 }
      );
      response.cookies.set(PARTICIPANT_COOKIE_NAME, createParticipantSessionToken(participantId), {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 8 * 60 * 60,
      });
      return response;
    } catch (error: unknown) {
      const constraint = typeof error === 'object' && error !== null && 'constraint' in error
        ? String(error.constraint)
        : '';
      let duplicateConstraint = constraint === 'uq_participants_nik'
        ? 'nik_ktp'
        : constraint === 'uq_participants_no_telp'
          ? 'no_telp'
          : constraint === 'uq_participants_email_lower'
            ? 'email'
            : null;
      if (!duplicateConstraint && typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
        duplicateConstraint = await findDuplicateParticipant(participant);
      }
      if (!duplicateConstraint) throw error;

      const duplicateMessages = {
        nik_ktp: 'NIK KTP sudah terdaftar.',
        no_telp: 'Nomor telepon sudah terdaftar.',
        email: 'Email sudah terdaftar.',
      };
      return NextResponse.json(
        {
          success: false,
          error: `${duplicateMessages[duplicateConstraint]} Peserta tidak dapat mengikuti tes kembali.`,
          duplicateField: duplicateConstraint,
        },
        { status: 409 }
      );
    }

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Gagal menyimpan data peserta ke PostgreSQL';
    return NextResponse.json({ success: false, error: errorMessage }, { status: 500 });
  }
}
