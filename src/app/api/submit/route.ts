import { NextResponse } from 'next/server';
import { saveParticipantAnswers } from '@/lib/quiz';
import { isParticipantRequest } from '@/lib/participant-session';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { user_id, answers } = body;
    if (
      typeof user_id !== 'string' ||
      !/^USR-\d{6}$/.test(user_id) ||
      !Array.isArray(answers) ||
      answers.length > 500 ||
      answers.some(
        (answer: unknown) =>
          typeof answer !== 'object' ||
          answer === null ||
          !('question_id' in answer) ||
          !('answer_id' in answer) ||
          typeof answer.question_id !== 'string' ||
          typeof answer.answer_id !== 'string'
      )
    ) {
      return NextResponse.json(
        { success: false, error: 'Data jawaban tidak valid.' },
        { status: 400 }
      );
    }
    if (!isParticipantRequest(request, user_id)) {
      return NextResponse.json({ success: false, error: 'Sesi peserta tidak valid atau telah berakhir.' }, { status: 401 });
    }

    const final_score = await saveParticipantAnswers(
      user_id,
      answers.filter((answer: { answer_id?: string }) => answer.answer_id !== 'timeout')
    );
    return NextResponse.json(
      {
        success: true,
        message: 'Jawaban peserta berhasil disimpan ke PostgreSQL.',
        data: { final_score },
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Gagal menyimpan jawaban peserta ke PostgreSQL';
    const status = [
      'Data jawaban tidak valid.',
      'Jawaban untuk soal yang sama tidak boleh dikirim lebih dari sekali.',
      'Data tes peserta tidak ditemukan.',
      'Tes peserta sudah selesai.',
      'Jawaban tidak cocok dengan soal yang tersedia.',
    ].includes(errorMessage) ? 409 : 500;
    return NextResponse.json({ success: false, error: errorMessage }, { status });
  }
}
