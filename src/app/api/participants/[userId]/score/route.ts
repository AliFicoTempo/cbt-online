import { NextResponse } from 'next/server';
import { getParticipantFinalScore, getParticipantResult } from '@/lib/quiz';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;
    const participantId = decodeURIComponent(userId);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(participantId)) {
      return NextResponse.json({ success: false, error: 'ID peserta tidak valid.' }, { status: 400 });
    }
    const [final_score, result] = await Promise.all([
      getParticipantFinalScore(participantId),
      getParticipantResult(participantId),
    ]);

    return NextResponse.json(
      {
        success: true,
        data: {
          final_score,
          status_result: result?.status_result ?? null,
          pdf_link: result?.pdf_link ?? null,
        },
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Gagal memuat nilai peserta';
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
