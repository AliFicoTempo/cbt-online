import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { asRows, getDatabase } from '@/lib/db';
import { getCompletedParticipantScore, getParticipantResult } from '@/lib/quiz';
import { uploadResultPdf } from '@/lib/google-drive';
import { isParticipantRequest } from '@/lib/participant-session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const participantIdPattern = /^USR-\d{6}$/;

export async function POST(request: Request) {
  try {
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) {
      return NextResponse.json({ success: false, error: 'Permintaan upload tidak berasal dari aplikasi CBT Online.' }, { status: 403 });
    }
    const formData = await request.formData();
    const participantId = formData.get('participant_id');
    const file = formData.get('file');
    if (typeof participantId !== 'string' || !participantIdPattern.test(participantId)) {
      return NextResponse.json({ success: false, error: 'ID peserta tidak valid.' }, { status: 400 });
    }
    if (!isParticipantRequest(request, participantId)) {
      return NextResponse.json({ success: false, error: 'Sesi peserta tidak valid atau telah berakhir.' }, { status: 401 });
    }
    if (!(file instanceof File) || file.type !== 'application/pdf' || file.size === 0 || file.size > 8 * 1024 * 1024) {
      return NextResponse.json(
        { success: false, error: 'File hasil harus berupa PDF dan berukuran maksimal 8 MB.' },
        { status: 400 }
      );
    }

    const [existingResult, finalScore] = await Promise.all([
      getParticipantResult(participantId),
      getCompletedParticipantScore(participantId),
    ]);
    if (existingResult) {
      return NextResponse.json({
        success: true,
        data: {
          final_score: existingResult.final_score,
          status_result: existingResult.status_result,
          pdf_link: existingResult.pdf_link,
        },
      });
    }
    if (finalScore === null) {
      return NextResponse.json(
        { success: false, error: 'Tes peserta belum selesai atau tidak ditemukan.' },
        { status: 409 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length < 5 || buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return NextResponse.json({ success: false, error: 'Isi file bukan dokumen PDF yang valid.' }, { status: 400 });
    }
    const pdfHash = createHash('sha256').update(buffer).digest('hex');
    const uploaded = await uploadResultPdf(participantId, buffer);
    const sql = getDatabase();
    const rows = asRows<{ final_score: string; status_result: string; pdf_link: string }>(await sql`
      INSERT INTO db_results (participant_id, final_score, pdf_link, pdf_hash)
      VALUES (${participantId}, ${finalScore}, ${uploaded.webViewLink}, ${pdfHash})
      ON CONFLICT (participant_id) DO NOTHING
      RETURNING final_score::text AS final_score, status_result, pdf_link
    `);

    if (rows.length > 0) {
      return NextResponse.json({ success: true, data: rows[0] }, { status: 201 });
    }

    const concurrentResult = await getParticipantResult(participantId);
    if (concurrentResult) {
      return NextResponse.json({
        success: true,
        data: {
          final_score: concurrentResult.final_score,
          status_result: concurrentResult.status_result,
          pdf_link: concurrentResult.pdf_link,
        },
      });
    }
    throw new Error('PDF berhasil diunggah, tetapi hasil tidak berhasil disimpan ke database.');
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Gagal membuat atau mengunggah PDF hasil tes.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
