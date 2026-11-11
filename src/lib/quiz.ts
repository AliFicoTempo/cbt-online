import { createHash } from 'node:crypto';
import { asRows, getDatabase } from '@/lib/db';
import { Answer, Participant, Question } from '@/types';

interface ParticipantInput {
  user_id: string;
  nama_lengkap: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  nik_ktp: string;
  alamat_lengkap: string;
  no_telp: string;
  email: string;
}

interface SelectedAnswer {
  question_id: string;
  answer_id: string;
}

interface AnswerCheck extends SelectedAnswer {
  is_true: boolean;
  is_scored: boolean;
}

export async function getQuestionsAndAnswers(): Promise<{ questions: Question[]; answers: Answer[] }> {
  const sql = getDatabase();
  const [questionResult, answerResult] = await Promise.all([
    sql`
      SELECT q.question_id, qt.type_name AS question_type, q.question_text,
             COALESCE(q.question_url, '') AS question_image_url
      FROM db_question q
      JOIN db_question_type qt ON qt.type_id = q.type_id
      WHERE q.status = 'PUBLISHED'
      ORDER BY q.question_id
    `,
    sql`
      SELECT a.question_id, a.answer_id, a.answer_text,
             COALESCE(a.answer_url, '') AS answer_image_url, a.is_true
      FROM db_answer a
      JOIN db_question q ON q.question_id = a.question_id
      WHERE q.status = 'PUBLISHED'
      ORDER BY a.question_id, a.answer_id
    `,
  ]);
  const questionRows = asRows<Question>(questionResult);
  const answerRows = asRows<Omit<Answer, 'is_true'> & { is_true: boolean }>(answerResult);

  return {
    questions: questionRows,
    answers: answerRows.map((answer) => ({
      ...answer,
      is_true: answer.is_true ? 'TRUE' : 'FALSE',
    })),
  };
}

export async function getParticipants(): Promise<Participant[]> {
  const sql = getDatabase();
  const rows = asRows<Participant>(await sql`
    SELECT p.participant_id::text AS user_id, p.nama_lengkap, p.tempat_lahir,
           p.tanggal_lahir::text AS tanggal_lahir, p.nik_ktp, p.alamat_lengkap,
           p.no_telp, p.email,
           to_char(p.created_at AT TIME ZONE 'Asia/Jakarta', 'DD/MM/YYYY HH24:MI:SS') AS timestamp,
           COALESCE(r.final_score::text, t.final_score::text, '-') AS final_score,
           CASE
             WHEN r.status_result IS NOT NULL THEN r.status_result
             WHEN t.final_score IS NOT NULL AND t.final_score < 75 THEN 'gagal'
             WHEN t.final_score IS NOT NULL THEN 'lulus'
             ELSE '-'
           END AS status_result,
           COALESCE(r.pdf_link, '-') AS result_pdf
    FROM db_participants p
    LEFT JOIN db_participant_test t ON t.participant_id = p.participant_id
    LEFT JOIN db_results r ON r.participant_id = p.participant_id
    ORDER BY p.created_at DESC
  `);
  return rows;
}

export async function findDuplicateParticipant(
  participant: Pick<ParticipantInput, 'nik_ktp' | 'no_telp' | 'email'>
): Promise<'nik_ktp' | 'no_telp' | 'email' | null> {
  const sql = getDatabase();
  const nikRows = asRows(await sql`SELECT 1 FROM db_participants WHERE nik_ktp = ${participant.nik_ktp} LIMIT 1`);
  if (nikRows.length > 0) return 'nik_ktp';

  const phoneRows = asRows(await sql`SELECT 1 FROM db_participants WHERE no_telp = ${participant.no_telp} LIMIT 1`);
  if (phoneRows.length > 0) return 'no_telp';

  const emailRows = asRows(await sql`SELECT 1 FROM db_participants WHERE lower(email) = lower(${participant.email}) LIMIT 1`);
  return emailRows.length > 0 ? 'email' : null;
}

export async function findArea(areaId: string): Promise<boolean> {
  const sql = getDatabase();
  const rows = asRows(await sql`SELECT 1 FROM db_area WHERE area_id = ${areaId} LIMIT 1`);
  return rows.length > 0;
}

export async function saveParticipant(participant: ParticipantInput): Promise<void> {
  const sql = getDatabase();
  const snapshotHash = createHash('sha256').update('live-quiz').digest('hex');
  await sql`
    WITH participant AS (
      INSERT INTO db_participants (
        participant_id, nama_lengkap, tempat_lahir, tanggal_lahir, nik_ktp,
        alamat_lengkap, no_telp, email
      ) VALUES (
        ${participant.user_id}::uuid, ${participant.nama_lengkap}, ${participant.tempat_lahir},
        ${participant.tanggal_lahir}::date, ${participant.nik_ktp}, ${participant.alamat_lengkap},
        ${participant.no_telp}, ${participant.email}
      )
      RETURNING participant_id
    )
    INSERT INTO db_participant_test (participant_id, snapshot_storage_key, snapshot_hash)
    SELECT participant_id, 'live-quiz', ${snapshotHash} FROM participant
  `;
}

export async function saveParticipantAnswers(
  userId: string,
  answers: SelectedAnswer[]
): Promise<string> {
  if (answers.length > 500 || answers.some((answer) => !answer.question_id || !answer.answer_id)) {
    throw new Error('Data jawaban tidak valid.');
  }
  if (new Set(answers.map((answer) => answer.question_id)).size !== answers.length) {
    throw new Error('Jawaban untuk soal yang sama tidak boleh dikirim lebih dari sekali.');
  }

  const sql = getDatabase();
  const testRows = asRows<{ status: string }>(await sql`
    SELECT status FROM db_participant_test WHERE participant_id = ${userId}::uuid LIMIT 1
  `);
  if (testRows.length === 0) throw new Error('Data tes peserta tidak ditemukan.');
  if (testRows[0].status !== 'IN_PROGRESS') throw new Error('Tes peserta sudah selesai.');

  const answerChecks: AnswerCheck[] = [];
  for (const answer of answers) {
    const rows = asRows<AnswerCheck>(await sql`
      SELECT a.question_id, a.answer_id, a.is_true, q.is_scored
      FROM db_answer a
      JOIN db_question q ON q.question_id = a.question_id
      WHERE a.question_id = ${answer.question_id}
        AND a.answer_id = ${answer.answer_id}
        AND q.status = 'PUBLISHED'
      LIMIT 1
    `);
    if (rows.length === 0) throw new Error('Jawaban tidak cocok dengan soal yang tersedia.');
    answerChecks.push(rows[0]);
  }

  const correctCount = answerChecks.filter((answer) => answer.is_scored && answer.is_true).length;

  const questionCountRows = asRows<{ total: number }>(await sql`
    SELECT COUNT(*)::int AS total
    FROM db_question WHERE status = 'PUBLISHED' AND is_scored
  `);
  const totalScoredQuestions = Number(questionCountRows[0]?.total ?? 0);
  const score = totalScoredQuestions === 0
    ? '0.00'
    : ((correctCount / totalScoredQuestions) * 100).toFixed(2);

  await sql.transaction((tx) => [
    ...answerChecks.map((answer) => tx`
      INSERT INTO db_participants_answer (participant_id, question_id, answer_id, is_true)
      VALUES (${userId}::uuid, ${answer.question_id}, ${answer.answer_id}, ${answer.is_true})
    `),
    tx`
      UPDATE db_participant_test
      SET status = 'COMPLETED', final_score = ${score}::numeric,
          completed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE participant_id = ${userId}::uuid AND status = 'IN_PROGRESS'
    `,
  ]);

  return score;
}

export async function getParticipantFinalScore(userId: string): Promise<string | null> {
  const sql = getDatabase();
  const rows = asRows<{ final_score: string }>(await sql`
    SELECT final_score::text AS final_score
    FROM db_participant_test
    WHERE participant_id = ${userId}::uuid AND status = 'COMPLETED'
    LIMIT 1
  `);
  return rows[0]?.final_score ?? null;
}

export async function getParticipantResult(userId: string) {
  const sql = getDatabase();
  const rows = asRows<{ final_score: string; status_result: string; pdf_link: string }>(await sql`
    SELECT r.final_score::text AS final_score, r.status_result, r.pdf_link
    FROM db_results r
    WHERE r.participant_id = ${userId}::uuid
    LIMIT 1
  `);
  return rows[0] ?? null;
}
