import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { getQuestionsAndAnswers } from '@/lib/quiz';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const data = await getQuestionsAndAnswers();
    if (!isAdminRequest(request)) {
      data.answers = data.answers.map((answer) => ({ ...answer, is_true: 'FALSE' }));
    }
    return NextResponse.json(
      {
        success: true,
        data,
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Terjadi kesalahan pada server saat mengambil soal';
    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
      },
      { status: 500 }
    );
  }
}