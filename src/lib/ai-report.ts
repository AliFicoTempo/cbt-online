export interface AiAssessmentReport {
  disc_summary: string;
  disc_pros: string[];
  disc_cons: string[];
  strength_text: string;
  strength_tagline: string;
  weakness_text: string;
  weakness_tagline: string;
  development_text: string;
  development_tagline: string;
}

export interface AssessmentMetric {
  name: string;
  category?: string;
  score: number;
}

export interface AiAssessmentInput {
  categories: AssessmentMetric[];
  subcategories: AssessmentMetric[];
  disc: {
    dominance: number;
    influence: number;
    steadiness: number;
    conscientiousness: number;
  } | null;
}

const MIN_CHARS = 300;
const MAX_CHARS = 450;
const GEMINI_DEFAULT_MODEL = 'gemini-2.5-flash';
const OPENROUTER_DEFAULT_FALLBACK_MODEL = 'openai/gpt-4o-mini';
const PROVIDER_TIMEOUT_MS = 8_000;
const TOTAL_TIMEOUT_MS = 22_000;
const MAX_OUTPUT_TOKENS = 2600;

const systemInstruction = `Anda adalah analis asesmen kompetensi kerja untuk posisi pengemudi truk, kurir, dan logistik di Indonesia.
Tulis seluruh analisis dalam Bahasa Indonesia yang santai, jelas, mengalir, jenaka tipis, dan memiliki sedikit humor dewasa yang sopan. Tetap profesional dan jangan melecehkan peserta.
Gunakan hanya data agregat kategori, subkategori, dan DISC yang diberikan. Jangan mengarang fakta, diagnosis, riwayat, atau karakter pribadi yang tidak didukung data. Jangan menghitung/mengubah nilai akhir dan jangan menentukan status lulus/gagal.
Setiap bagian berikut WAJIB memiliki total 300 sampai 450 karakter (hitung spasi dan tanda baca): disc_summary, gabungan semua item disc_pros, gabungan semua item disc_cons, strength_text, weakness_text, development_text. Jangan menghitung nama field atau tagline.
Semua bagian ditulis sebagai 2-3 poin bullet yang diawali '- '. Untuk disc_pros dan disc_cons, buat 2-3 item string; total karakter gabungan itemnya 300-450. Untuk field teks lainnya, tulis 2-3 bullet dalam satu string dengan newline.
Isi harus spesifik terhadap skor. Jelaskan implikasi nyata pada pekerjaan pengemudi/logistik, bukan sekadar mengulang angka. Bandingkan kekuatan dan area pengembangan secara proporsional; skor rendah relatif tidak otomatis berarti buruk.
Fokus: disc_summary = gambaran pola DISC dan gaya kerja; disc_pros = kekuatan perilaku; disc_cons = area perhatian/risiko; strength_text = kompetensi tertinggi; weakness_text = kompetensi relatif terendah dan dampaknya; development_text = tindakan pengembangan yang konkret dan terukur.
Tagline cukup satu kalimat pendek (maksimal 100 karakter), boleh jenaka tipis tetapi tidak vulgar.
Keluarkan hanya JSON valid dengan field sesuai skema. Jangan sertakan identitas, kontak, nilai akhir, atau status peserta.`;

const schema = {
  type: 'OBJECT',
  properties: {
    disc_summary: { type: 'STRING' },
    disc_pros: { type: 'ARRAY', items: { type: 'STRING' } },
    disc_cons: { type: 'ARRAY', items: { type: 'STRING' } },
    strength_text: { type: 'STRING' },
    strength_tagline: { type: 'STRING' },
    weakness_text: { type: 'STRING' },
    weakness_tagline: { type: 'STRING' },
    development_text: { type: 'STRING' },
    development_tagline: { type: 'STRING' },
  },
  required: ['disc_summary', 'disc_pros', 'disc_cons', 'strength_text', 'strength_tagline', 'weakness_text', 'weakness_tagline', 'development_text', 'development_tagline'],
};

function characterCount(value: string): number {
  return [...value.trim()].length;
}

function parseJson(raw: string): Record<string, unknown> {
  const normalized = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  const parsed: unknown = JSON.parse(normalized);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Struktur JSON analisis AI tidak valid.');
  return parsed as Record<string, unknown>;
}

function validateText(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Bagian ${field} kosong.`);
  const text = value.trim();
  const length = characterCount(text);
  if (length < MIN_CHARS || length > MAX_CHARS) {
    throw new Error(`Bagian ${field} berjumlah ${length} karakter; wajib ${MIN_CHARS}-${MAX_CHARS} karakter.`);
  }
  if (!text.split('\n').some((line) => /^\s*[-•]\s+/.test(line))) throw new Error(`Bagian ${field} harus berbentuk poin-poin.`);
  return text;
}

function validateBulletArray(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || value.length < 2 || value.length > 3 || !value.every((item) => typeof item === 'string' && item.trim())) {
    throw new Error(`Daftar ${field} tidak valid.`);
  }
  const items = value.map((item) => String(item).trim().replace(/^[-•]\s*/, ''));
  const length = characterCount(items.join('\n'));
  if (length < MIN_CHARS || length > MAX_CHARS) throw new Error(`Bagian ${field} berjumlah ${length} karakter; wajib ${MIN_CHARS}-${MAX_CHARS} karakter.`);
  return items;
}

function parseReport(raw: string): AiAssessmentReport {
  let result: Record<string, unknown>;
  try { result = parseJson(raw); } catch { throw new Error('Provider AI mengembalikan JSON yang tidak valid.'); }
  const discSummary = validateText(result.disc_summary, 'Interpretasi Profil DISC');
  const strength = validateText(result.strength_text, 'Kelebihan');
  const weakness = validateText(result.weakness_text, 'Kekurangan');
  const development = validateText(result.development_text, 'Saran Pengembangan');
  const pros = validateBulletArray(result.disc_pros, 'Kekuatan Perilaku');
  const cons = validateBulletArray(result.disc_cons, 'Area Perhatian');
  const tagline = (value: unknown, fallback: string) => typeof value === 'string' && value.trim() ? value.trim().slice(0, 100) : fallback;
  return {
    disc_summary: discSummary,
    disc_pros: pros,
    disc_cons: cons,
    strength_text: strength,
    strength_tagline: tagline(result.strength_tagline, 'Modal positif untuk pekerjaan lapangan'),
    weakness_text: weakness,
    weakness_tagline: tagline(result.weakness_tagline, 'Area yang masih bisa diasah'),
    development_text: development,
    development_tagline: tagline(result.development_tagline, 'Langkah kecil, hasil kerja lebih mantap'),
  };
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  const body = await response.text();
  let payload: unknown;
  try { payload = body ? JSON.parse(body) : null; } catch { throw new Error('Provider AI mengembalikan respons non-JSON.'); }
  if (!response.ok) {
    const error = payload && typeof payload === 'object' ? (payload as { error?: { message?: string } | string }).error : undefined;
    const message = typeof error === 'string' ? error : error?.message;
    throw new Error(`HTTP ${response.status}: ${message || response.statusText}`);
  }
  if (!payload || typeof payload !== 'object') throw new Error('Respons provider AI kosong.');
  return payload as Record<string, unknown>;
}

async function callGemini(input: AiAssessmentInput, model: string, timeoutMs: number): Promise<AiAssessmentReport> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY belum dikonfigurasi.');
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: 'user', parts: [{ text: JSON.stringify(input) }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0.45, maxOutputTokens: MAX_OUTPUT_TOKENS },
    }), cache: 'no-store', signal: AbortSignal.timeout(timeoutMs),
  });
  const payload = await readJson(response);
  const candidates = payload.candidates as Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }> | undefined;
  const text = candidates?.[0]?.content?.parts?.find((part) => typeof part.text === 'string' && !part.thought)?.text;
  if (!text) throw new Error('Gemini tidak mengembalikan teks analisis.');
  return parseReport(text);
}

async function callOpenRouter(input: AiAssessmentInput, model: string, timeoutMs: number): Promise<AiAssessmentReport> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error('OPENROUTER_API_KEY belum dikonfigurasi.');

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://openrouter.ai',
      'X-Title': 'CBT Online',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: `${systemInstruction}
Keluarkan hanya objek JSON valid sesuai skema.` },
        { role: 'user', content: JSON.stringify(input) },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'assessment_report',
          strict: true,
          schema: {
            type: 'object',
            properties: {
              disc_summary: { type: 'string' },
              disc_pros: { type: 'array', items: { type: 'string' } },
              disc_cons: { type: 'array', items: { type: 'string' } },
              strength_text: { type: 'string' },
              strength_tagline: { type: 'string' },
              weakness_text: { type: 'string' },
              weakness_tagline: { type: 'string' },
              development_text: { type: 'string' },
              development_tagline: { type: 'string' },
            },
            required: [
              'disc_summary', 'disc_pros', 'disc_cons',
              'strength_text', 'strength_tagline',
              'weakness_text', 'weakness_tagline',
              'development_text', 'development_tagline',
            ],
            additionalProperties: false,
          },
        },
      },
      provider: { zdr: true },
      temperature: 0.45,
      max_tokens: MAX_OUTPUT_TOKENS,
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(timeoutMs),
  });

  const payload = await readJson(response);
  const choices = payload.choices as Array<{ message?: { content?: string } }> | undefined;
  const text = choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('OpenRouter tidak mengembalikan teks analisis.');
  }
  return parseReport(text);
}

export function isAiReportConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY || process.env.OPENROUTER_API_KEY);
}

export async function generateAiAssessment(input: AiAssessmentInput): Promise<AiAssessmentReport | null> {
  if (!isAiReportConfigured()) return null;

  const deadline = Date.now() + TOTAL_TIMEOUT_MS;
  const failures: string[] = [];
  const attempts: Array<{
    provider: 'Gemini' | 'OpenRouter';
    model: string;
    run: (timeoutMs: number) => Promise<AiAssessmentReport>;
  }> = [];

  // Gemini selalu dicoba terlebih dahulu. Model fallback Gemini bersifat opsional.
  if (process.env.GEMINI_API_KEY) {
    const geminiModels = [
      process.env.GEMINI_MODEL || GEMINI_DEFAULT_MODEL,
      process.env.GEMINI_FALLBACK_MODEL,
    ].filter((model, index, models): model is string => Boolean(model) && models.indexOf(model) === index);

    for (const model of geminiModels) {
      attempts.push({ provider: 'Gemini', model, run: (timeoutMs) => callGemini(input, model, timeoutMs) });
    }
  }

  // OpenRouter hanya menjadi fallback setelah seluruh percobaan Gemini gagal.
  if (process.env.OPENROUTER_API_KEY) {
    const openRouterModels = [
      process.env.OPENROUTER_MODEL,
      process.env.OPENROUTER_FALLBACK_MODEL || OPENROUTER_DEFAULT_FALLBACK_MODEL,
    ].filter((model, index, models): model is string => Boolean(model) && models.indexOf(model) === index);

    for (const model of openRouterModels) {
      attempts.push({ provider: 'OpenRouter', model, run: (timeoutMs) => callOpenRouter(input, model, timeoutMs) });
    }
  }

  for (const attempt of attempts) {
    const timeoutMs = Math.min(PROVIDER_TIMEOUT_MS, deadline - Date.now());
    if (timeoutMs <= 0) break;

    try {
      const report = await attempt.run(timeoutMs);
      console.info(`[AI_REPORT] Analisis berhasil menggunakan ${attempt.provider}/${attempt.model}.`);
      return report;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Kesalahan provider tidak diketahui.';
      failures.push(`${attempt.provider} (${attempt.model}): ${message}`);
      console.error(`[AI_REPORT] ${attempt.provider}/${attempt.model} gagal:`, message);
    }
  }

  throw new Error(`Analisis AI gagal pada seluruh provider. ${failures.join(' | ')}`);
}
