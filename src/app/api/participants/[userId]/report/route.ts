import { NextResponse } from 'next/server';
import { asRows, getDatabase } from '@/lib/db';
import { getCompletedParticipantScore, getParticipantResult } from '@/lib/quiz';
import { generateAiAssessment, isAiReportConfigured } from '@/lib/ai-report';
import { isParticipantRequest } from '@/lib/participant-session';
import { createPdfVerificationToken } from '@/lib/pdf-verification';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 30;

interface ParticipantReportRow {
  participant_id: string;
  nama_lengkap: string;
  nik_ktp: string;
  completed_at: string | null;
}

interface CategoryScoreRow {
  category_id: string;
  category_name: string;
  score_point: string;
}

interface SubcategoryScoreRow {
  category_id: string;
  category_name: string;
  subcat_id: string;
  subcat_name: string;
  score_point: string;
}

interface DiscRow {
  dominance: string;
  influence: string;
  steadiness: string;
  conscientiousness: string;
}


export async function GET(
  _request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;
    const participantId = decodeURIComponent(userId);
    if (!/^USR-\d{6}$/.test(participantId)) {
      return NextResponse.json({ success: false, error: 'ID peserta tidak valid.' }, { status: 400 });
    }
    if (!isParticipantRequest(_request, participantId)) {
      return NextResponse.json({ success: false, error: 'Sesi peserta tidak valid atau telah berakhir.' }, { status: 401 });
    }

    const sql = getDatabase();
    const [participantRows, categoryRows, subcategoryRows, discRows, result, calculatedScore] = await Promise.all([
      sql`
        SELECT p.participant_id, p.nama_lengkap, p.nik_ktp,
               to_char(t.completed_at AT TIME ZONE 'Asia/Jakarta', 'DD/MM/YYYY HH24:MI') AS completed_at
        FROM db_participants p
        JOIN db_participant_test t ON t.participant_id = p.participant_id
        WHERE p.participant_id = ${participantId} AND t.status = 'COMPLETED'
        LIMIT 1
      `,
      sql`
        SELECT DISTINCT ON (a.category_id)
               a.category_id, c.category_name, a.score_point::text AS score_point
        FROM db_analizes a
        JOIN db_category c ON c.category_id = a.category_id
        WHERE a.participant_id = ${participantId} AND a.category_id IS NOT NULL
        ORDER BY a.category_id, a.updated_at DESC, a.created_at DESC, a.analize_id DESC
      `,
      sql`
        SELECT DISTINCT ON (a.subcat_id)
               s.category_id, c.category_name, s.subcat_id, s.subcat_name,
               a.score_point::text AS score_point
        FROM db_analizes a
        JOIN db_subcat s ON s.subcat_id = a.subcat_id
        JOIN db_category c ON c.category_id = s.category_id
        WHERE a.participant_id = ${participantId} AND a.subcat_id IS NOT NULL
        ORDER BY a.subcat_id, a.updated_at DESC, a.created_at DESC, a.analize_id DESC
      `,
      sql`
        SELECT dominance::text AS dominance, influence::text AS influence,
               steadiness::text AS steadiness, conscientiousness::text AS conscientiousness
        FROM db_disc WHERE participant_id = ${participantId} LIMIT 1
      `,
      getParticipantResult(participantId),
      getCompletedParticipantScore(participantId),
    ]);

    const participant = asRows<ParticipantReportRow>(participantRows)[0];
    if (!participant) {
      return NextResponse.json({ success: false, error: 'Data tes peserta yang telah selesai tidak ditemukan.' }, { status: 404 });
    }

    const finalScore = result?.final_score ?? calculatedScore;
    if (finalScore === null) {
      return NextResponse.json({ success: false, error: 'Nilai akhir peserta belum tersedia.' }, { status: 409 });
    }

    const categories = asRows<CategoryScoreRow>(categoryRows).map((row) => ({
      category_id: row.category_id,
      category_name: row.category_name,
      score_point: Number(row.score_point),
    }));
    const subcategories = asRows<SubcategoryScoreRow>(subcategoryRows).map((row) => ({
      category_id: row.category_id,
      category_name: row.category_name,
      subcat_id: row.subcat_id,
      subcat_name: row.subcat_name,
      score_point: Number(row.score_point),
    }));
    const discRow = asRows<DiscRow>(discRows)[0];
    const disc = discRow ? {
      dominance: Number(discRow.dominance),
      influence: Number(discRow.influence),
      steadiness: Number(discRow.steadiness),
      conscientiousness: Number(discRow.conscientiousness),
    } : null;

    let aiAnalysis = null;
    let aiAnalysisError: string | null = null;
    const hasAiInput = categories.length > 0 || subcategories.length > 0 || disc !== null;
    if (!result?.pdf_link && !isAiReportConfigured()) {
      aiAnalysisError = 'AI belum dikonfigurasi. Isi GEMINI_API_KEY dan/atau OPENROUTER_API_KEY di environment Vercel.';
      console.error(`[AI_REPORT] ${participantId}: tidak ada API key provider AI.`);
    }
    if (!result?.pdf_link && isAiReportConfigured() && hasAiInput) {
      try {
        aiAnalysis = await generateAiAssessment({
          categories: categories.map((item) => ({ name: item.category_name, score: item.score_point })),
          subcategories: subcategories.map((item) => ({
            name: item.subcat_name,
            category: item.category_name,
            score: item.score_point,
          })),
          disc,
        });
      } catch (error) {
        aiAnalysisError = error instanceof Error ? error.message : 'Analisis AI gagal dibuat.';
        console.error('AI report generation failed:', error);
      }
    } else if (!result?.pdf_link && isAiReportConfigured() && !hasAiInput) {
      aiAnalysisError = 'Data kategori, subkategori, dan DISC tidak tersedia untuk dianalisis.';
      console.error(`[AI_REPORT] ${participantId}: input analisis kosong. Periksa db_analizes dan db_disc.`);
    }

    return NextResponse.json({
      success: true,
      data: {
        participant: {
          participant_id: participant.participant_id,
          nama_lengkap: participant.nama_lengkap,
          nik_ktp: participant.nik_ktp,
          completed_at: participant.completed_at,
        },
        final_score: finalScore,
        status_result: result?.status_result ?? (Number(finalScore) >= 75 ? 'lulus' : 'gagal'),
        pdf_link: result?.pdf_link ?? null,
        categories,
        subcategories,
        disc,
        ai_analysis: aiAnalysis,
        ai_analysis_error: aiAnalysisError,
        ai_configured: isAiReportConfigured(),
        verification_token: createPdfVerificationToken(participantId),
      },
    });
  } catch (error: unknown) {
    console.error('Gagal memuat data laporan peserta:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Gagal memuat data laporan peserta.' },
      { status: 500 }
    );
  }
}
