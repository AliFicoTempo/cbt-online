import { createHash } from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';
import type { UploadApiResponse } from 'cloudinary';
import { NextResponse } from 'next/server';
import { asRows, getDatabase } from '@/lib/db';
import { getCompletedParticipantScore, getParticipantResult } from '@/lib/quiz';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const participantIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const participantId = formData.get('participant_id');
    const file = formData.get('file');
    if (typeof participantId !== 'string' || !participantIdPattern.test(participantId)) {
      return NextResponse.json({ success: false, error: 'ID peserta tidak valid.' }, { status: 400 });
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

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    if (!cloudName || !apiKey || !apiSecret) {
      throw new Error('CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, dan CLOUDINARY_API_SECRET harus dikonfigurasi.');
    }
    cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await new Promise<UploadApiResponse>((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream(
        {
          folder: 'quiz-result',
          public_id: `${participantId}.pdf`,
          resource_type: 'raw',
          overwrite: true,
          unique_filename: false,
          flags: 'attachment',
        },
        (error, result) => {
          if (error) reject(error);
          else if (!result) reject(new Error('Cloudinary tidak mengembalikan hasil upload.'));
          else resolve(result);
        }
      );
      upload.end(buffer);
    });

    const pdfHash = createHash('sha256').update(buffer).digest('hex');
    const sql = getDatabase();
    const rows = asRows<{ final_score: string; status_result: string; pdf_link: string }>(await sql`
      INSERT INTO db_results (participant_id, final_score, pdf_link, pdf_hash)
      VALUES (${participantId}::uuid, ${finalScore}, ${uploaded.secure_url}, ${pdfHash})
      ON CONFLICT (participant_id) DO UPDATE
      SET final_score = EXCLUDED.final_score,
          pdf_link = EXCLUDED.pdf_link,
          pdf_hash = EXCLUDED.pdf_hash,
          updated_at = CURRENT_TIMESTAMP
      RETURNING final_score::text AS final_score, status_result, pdf_link
    `);

    return NextResponse.json({ success: true, data: rows[0] }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Gagal membuat atau mengunggah PDF hasil tes.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
