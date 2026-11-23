import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { asRows, getDatabase } from '@/lib/db';
import { isValidPdfVerificationToken } from '@/lib/pdf-verification';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ participantId: string }> }
) {
  try {
    const { participantId } = await params;
    if (!/^USR-\d{6}$/.test(participantId)) {
      return NextResponse.json({ success: false, error: 'Data verifikasi tidak valid.' }, { status: 400 });
    }

    const formData = await request.formData();
    const token = formData.get('verification_token');
    const file = formData.get('file');
    if (typeof token !== 'string' || !isValidPdfVerificationToken(participantId, token)) {
      return NextResponse.json({ success: false, error: 'Kode verifikasi tidak valid.' }, { status: 403 });
    }
    if (!(file instanceof File) || file.size === 0 || file.size > 8 * 1024 * 1024) {
      return NextResponse.json({ success: false, error: 'Pilih file PDF maksimal 8 MB.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length < 5 || buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return NextResponse.json({ success: false, error: 'File yang dipilih bukan PDF yang valid.' }, { status: 400 });
    }

    const sql = getDatabase();
    const rows = asRows<{ pdf_hash: string }>(await sql`
      SELECT pdf_hash FROM db_results WHERE participant_id = ${participantId} LIMIT 1
    `);
    const expectedHash = rows[0]?.pdf_hash;
    if (!expectedHash) {
      return NextResponse.json({ success: false, error: 'Dokumen tidak dapat diverifikasi.' }, { status: 404 });
    }

    const actualHash = createHash('sha256').update(buffer).digest('hex');
    const expected = Buffer.from(expectedHash.toLowerCase(), 'hex');
    const actual = Buffer.from(actualHash, 'hex');
    const verified = expected.length === actual.length && timingSafeEqual(expected, actual);

    return NextResponse.json({
      success: true,
      data: {
        verified,
        message: verified
          ? 'Dokumen cocok dengan SHA-256 yang tersimpan. File ini identik dengan PDF resmi.'
          : 'Dokumen tidak cocok. File mungkin telah berubah atau bukan PDF resmi.',
        actual_hash: actualHash,
      },
    });
  } catch (error: unknown) {
    console.error('PDF verification failed:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Gagal memverifikasi PDF.' },
      { status: 500 }
    );
  }
}
