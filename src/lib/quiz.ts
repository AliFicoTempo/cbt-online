import { createHash } from 'node:crypto';
import { asRows, getDatabase } from '@/lib/db';
import {
  calculateCategoryScores,
  calculateDiscScore,
  calculateSubcategoryScores,
  ScoringInputRow,
} from '@/lib/assessment-scoring';
import { Answer, Participant, Question } from '@/types';

interface ParticipantInput {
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
      SELECT q.question_id, qt.type_name AS question_type, q.question_text, q.is_scored,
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
           COALESCE(r.final_score::text, '-') AS final_score,
           COALESCE(r.status_result, '-') AS status_result,
           COALESCE(r.pdf_link, '-') AS result_pdf
    FROM db_participants p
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

export async function saveParticipant(participant: ParticipantInput): Promise<string> {
  const sql = getDatabase();
  const snapshotHash = createHash('sha256').update('live-quiz').digest('hex');
  const rows = asRows<{ participant_id: string }>(await sql`
    WITH participant AS (
      INSERT INTO db_participants (
        nama_lengkap, tempat_lahir, tanggal_lahir, nik_ktp,
        alamat_lengkap, no_telp, email
      ) VALUES (
        ${participant.nama_lengkap}, ${participant.tempat_lahir},
        ${participant.tanggal_lahir}::date, ${participant.nik_ktp}, ${participant.alamat_lengkap},
        ${participant.no_telp}, ${participant.email}
      )
      RETURNING participant_id
    ), test AS (
      INSERT INTO db_participant_test (participant_id, snapshot_storage_key, snapshot_hash)
      SELECT participant_id, 'live-quiz', ${snapshotHash} FROM participant
      RETURNING participant_id
    )
    SELECT participant_id FROM test
  `);
  if (!rows[0]?.participant_id) throw new Error('ID peserta tidak berhasil dibuat oleh database.');
  return rows[0].participant_id;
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
    SELECT status FROM db_participant_test WHERE participant_id = ${userId} LIMIT 1
  `);
  if (testRows.length === 0) throw new Error('Data tes peserta tidak ditemukan.');
  if (testRows[0].status !== 'IN_PROGRESS') throw new Error('Tes peserta sudah selesai.');

  const submittedAnswers = JSON.stringify(answers);
  const answerChecks = asRows<AnswerCheck>(await sql`
    SELECT a.question_id, a.answer_id, a.is_true, q.is_scored
    FROM jsonb_to_recordset(${submittedAnswers}::jsonb) AS submitted(question_id text, answer_id text)
    JOIN db_answer a ON a.question_id = submitted.question_id AND a.answer_id = submitted.answer_id
    JOIN db_question q ON q.question_id = a.question_id
    WHERE q.status = 'PUBLISHED'
  `);
  if (answerChecks.length !== answers.length) {
    throw new Error('Jawaban tidak cocok dengan soal yang tersedia.');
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

  const scoreRows = asRows<ScoringInputRow>(await sql`
    WITH submitted_answers AS (
      SELECT question_id, answer_id
      FROM jsonb_to_recordset(${submittedAnswers}::jsonb) AS submitted(question_id text, answer_id text)
    ), competency_scores AS (
      SELECT s.category_id, s.subcat_id, s.subcat_name,
             SUM(CASE WHEN a.is_true THEN av.subcat_value::numeric ELSE 0 END) AS denominator,
             SUM(CASE WHEN a.is_true AND selected.answer_id IS NOT NULL THEN av.subcat_value::numeric ELSE 0 END) AS numerator
      FROM db_answer_value av
      JOIN db_answer a ON a.answer_id = av.answer_id
      JOIN db_question q ON q.question_id = a.question_id
      JOIN db_subcat s ON s.subcat_id = av.subcat_id
      LEFT JOIN submitted_answers selected
        ON selected.question_id = q.question_id AND selected.answer_id = a.answer_id
      WHERE q.status = 'PUBLISHED'
        AND q.is_scored
        AND lower(btrim(s.subcat_name)) NOT IN ('ekstrovert', 'introvert', 'task oriented', 'people oriented')
      GROUP BY s.category_id, s.subcat_id, s.subcat_name
      HAVING SUM(CASE WHEN a.is_true THEN av.subcat_value::numeric ELSE 0 END) > 0
    ), axis_question_max AS (
      SELECT s.subcat_id, q.question_id, MAX(av.subcat_value)::numeric AS max_value
      FROM db_answer_value av
      JOIN db_answer a ON a.answer_id = av.answer_id
      JOIN db_question q ON q.question_id = a.question_id
      JOIN db_subcat s ON s.subcat_id = av.subcat_id
      WHERE q.status = 'PUBLISHED'
        AND NOT q.is_scored
        AND lower(btrim(s.subcat_name)) IN ('ekstrovert', 'introvert', 'task oriented', 'people oriented')
      GROUP BY s.subcat_id, q.question_id
    ), axis_denominators AS (
      SELECT subcat_id, SUM(max_value) AS denominator
      FROM axis_question_max
      GROUP BY subcat_id
    ), axis_numerators AS (
      SELECT s.subcat_id, SUM(av.subcat_value)::numeric AS numerator
      FROM submitted_answers selected
      JOIN db_answer a
        ON a.question_id = selected.question_id AND a.answer_id = selected.answer_id
      JOIN db_question q ON q.question_id = a.question_id
      JOIN db_answer_value av ON av.answer_id = a.answer_id
      JOIN db_subcat s ON s.subcat_id = av.subcat_id
      WHERE q.status = 'PUBLISHED'
        AND NOT q.is_scored
        AND lower(btrim(s.subcat_name)) IN ('ekstrovert', 'introvert', 'task oriented', 'people oriented')
      GROUP BY s.subcat_id
    )
    SELECT category_id, subcat_id, subcat_name, numerator::text, denominator::text
    FROM competency_scores
    UNION ALL
    SELECT s.category_id, s.subcat_id, s.subcat_name,
           COALESCE(n.numerator, 0)::text AS numerator, d.denominator::text AS denominator
    FROM axis_denominators d
    JOIN db_subcat s ON s.subcat_id = d.subcat_id
    LEFT JOIN axis_numerators n ON n.subcat_id = d.subcat_id
  `);
  const subcategoryScores = calculateSubcategoryScores(scoreRows);
  const categoryScores = calculateCategoryScores(subcategoryScores);
  const discScore = calculateDiscScore(subcategoryScores);

  const transactionResults = await sql.transaction((tx) => [
    tx`
      SELECT status
      FROM db_participant_test
      WHERE participant_id = ${userId}
      FOR UPDATE
    `,
    ...answerChecks.map((answer) => tx`
      INSERT INTO db_participants_answer (participant_id, question_id, answer_id, is_true)
      VALUES (${userId}, ${answer.question_id}, ${answer.answer_id}, ${answer.is_true})
    `),
    ...subcategoryScores.map((subcategory) => tx`
      INSERT INTO db_analizes (participant_id, subcat_id, score_point)
      SELECT ${userId}, ${subcategory.subcat_id}, ${subcategory.score_point.toFixed(2)}
      WHERE EXISTS (
        SELECT 1 FROM db_participant_test
        WHERE participant_id = ${userId} AND status = 'IN_PROGRESS'
      )
    `),
    ...categoryScores.map((category) => tx`
      INSERT INTO db_analizes (participant_id, category_id, score_point)
      SELECT ${userId}, ${category.category_id}, ${category.score_point.toFixed(2)}
      WHERE EXISTS (
        SELECT 1 FROM db_participant_test
        WHERE participant_id = ${userId} AND status = 'IN_PROGRESS'
      )
    `),
    ...(discScore ? [tx`
      INSERT INTO db_disc (
        participant_id, dominance, influence, steadiness, conscientiousness
      )
      SELECT
        ${userId}, ${discScore.dominance.toFixed(2)}, ${discScore.influence.toFixed(2)},
        ${discScore.steadiness.toFixed(2)}, ${discScore.conscientiousness.toFixed(2)}
      WHERE EXISTS (
        SELECT 1 FROM db_participant_test
        WHERE participant_id = ${userId} AND status = 'IN_PROGRESS'
      )
    `] : []),
    tx`
      UPDATE db_participant_test
      SET status = 'COMPLETED', completed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE participant_id = ${userId} AND status = 'IN_PROGRESS'
      RETURNING participant_id
    `,
  ]);
  const completedRows = asRows<{ participant_id: string }>(
    transactionResults[transactionResults.length - 1]
  );
  if (completedRows.length === 0) throw new Error('Tes peserta sudah selesai.');

  return score;
}

export async function getCompletedParticipantScore(userId: string): Promise<string | null> {
  const sql = getDatabase();
  const rows = asRows<{ final_score: string }>(await sql`
    SELECT ROUND(
      COALESCE(
        SUM(CASE WHEN q.is_scored AND pa.is_true THEN 1 ELSE 0 END)::numeric * 100 /
        NULLIF(
          (SELECT COUNT(*) FROM db_question WHERE status = 'PUBLISHED' AND is_scored),
          0
        ),
        0
      ),
      2
    )::text AS final_score
    FROM db_participant_test t
    LEFT JOIN db_participants_answer pa ON pa.participant_id = t.participant_id
    LEFT JOIN db_question q ON q.question_id = pa.question_id
    WHERE t.participant_id = ${userId} AND t.status = 'COMPLETED'
    GROUP BY t.participant_id
  `);
  return rows[0]?.final_score ?? null;
}

export async function getCompletedQuestionAnswerKey(userId: string): Promise<Record<string, string[]>> {
  const sql = getDatabase();
  const rows = asRows<{ question_id: string; answer_id: string }>(await sql`
    SELECT q.question_id, a.answer_id
    FROM db_participant_test t
    JOIN db_question q ON q.status = 'PUBLISHED' AND q.is_scored
    JOIN db_answer a ON a.question_id = q.question_id AND a.is_true
    WHERE t.participant_id = ${userId} AND t.status = 'COMPLETED'
    ORDER BY q.question_id, a.answer_id
  `);

  return rows.reduce<Record<string, string[]>>((answerKey, row) => {
    answerKey[row.question_id] = [...(answerKey[row.question_id] ?? []), row.answer_id];
    return answerKey;
  }, {});
}

export async function getParticipantResult(userId: string) {
  const sql = getDatabase();
  const rows = asRows<{ final_score: string; status_result: string; pdf_link: string }>(await sql`
    SELECT r.final_score::text AS final_score, r.status_result, r.pdf_link
    FROM db_results r
    WHERE r.participant_id = ${userId}
    LIMIT 1
  `);
  return rows[0] ?? null;
}
