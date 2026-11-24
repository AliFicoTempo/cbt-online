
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

/**
 * Hanya data agregat asesmen yang boleh dikirim ke AI.
 * Jangan menambahkan identitas, kontak, nilai akhir, atau status kelulusan.
 */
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

const reportSchema = {
  type: 'OBJECT',
  properties: {
    disc_summary: { type: 'STRING' },
    disc_pros: {
      type: 'ARRAY',
      items: { type: 'STRING' },
    },
    disc_cons: {
      type: 'ARRAY',
      items: { type: 'STRING' },
    },
    strength_text: { type: 'STRING' },
    strength_tagline: { type: 'STRING' },
    weakness_text: { type: 'STRING' },
    weakness_tagline: { type: 'STRING' },
    development_text: { type: 'STRING' },
    development_tagline: { type: 'STRING' },
  },
  required: [
    'disc_summary',
    'disc_pros',
    'disc_cons',
    'strength_text',
    'strength_tagline',
    'weakness_text',
    'weakness_tagline',
    'development_text',
    'development_tagline',
  ],
};

const openRouterReportSchema = {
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
    'disc_summary',
    'disc_pros',
    'disc_cons',
    'strength_text',
    'strength_tagline',
    'weakness_text',
    'weakness_tagline',
    'development_text',
    'development_tagline',
  ],
  additionalProperties: false,
};

const systemInstruction = [
  'Anda adalah analis asesmen kompetensi kerja untuk posisi pengemudi truk, kurir, dan logistik di Indonesia.',
  'Tugas Anda hanya menyusun narasi kelebihan, kekurangan, dan saran pengembangan berdasarkan persentase agregat kategori, subkategori, dan DISC yang diberikan.',
  'Jangan menghitung, mengubah, memperkirakan, atau menyimpulkan nilai akhir peserta.',
  'Jangan menentukan, mengubah, atau menyebut status lulus/gagal. Keputusan nilai dan status sepenuhnya ditentukan oleh sistem di luar AI.',
  'Data yang diberikan hanya berupa metrik agregat; jangan meminta atau menebak identitas, riwayat, kondisi pribadi, atau informasi lain tentang peserta.',
  'Analisis hanya berdasarkan skor yang diberikan. Jangan mengarang perilaku, riwayat, diagnosis, atau fakta pribadi peserta.',
  'Gunakan bahasa Indonesia profesional, spesifik, ringkas, netral, dan dapat dipahami HR serta peserta.',
  'Jangan menyebut profil DISC sebagai diagnosis psikologis atau ukuran mutlak kepribadian.',
  'Jangan membuat keputusan rekrutmen final. Uraikan hasil sebagai indikasi untuk bahan pertimbangan dan wawancara lanjutan.',
  'Persentase lebih tinggi menunjukkan capaian relatif lebih baik pada metrik tersebut; persentase lebih rendah menunjukkan area pengembangan.',
  'Jangan menyebut suatu metrik sebagai kelemahan mutlak hanya karena nilainya paling rendah jika nilainya masih tinggi; jelaskan secara proporsional.',
  'Jika data metrik tidak cukup untuk menyimpulkan sesuatu, nyatakan keterbatasan itu secara jelas.',
  'Keluarkan hanya field yang tercantum dalam skema. Jangan menambahkan nama, alamat, identitas, nilai akhir, atau status peserta.',
  'Kembalikan JSON sesuai skema: ringkasan DISC, 2-3 sisi positif DISC, 2-3 area perhatian DISC, kelebihan, kekurangan, dan saran pengembangan.',
  'Setiap teks harus singkat agar muat dalam laporan PDF satu halaman.',
].join(' ');

const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';
const DEFAULT_GEMINI_FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_OPENROUTER_FALLBACK_MODEL = 'openai/gpt-4o-mini';
const AI_PROVIDER_TIMEOUT_MS = 8_000;
const AI_TOTAL_TIMEOUT_MS = 25_000;
const MAX_OUTPUT_TOKENS = 1100;

function getErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === 'object') {
    const object = payload as Record<string, unknown>;
    const error = object.error;

    if (typeof error === 'string') {
      return error.slice(0, 500);
    }

    if (error && typeof error === 'object' && 'message' in error) {
      const message = (error as { message?: unknown }).message;

      if (typeof message === 'string') {
        return message.slice(0, 500);
      }
    }
  }

  return fallback;
}

async function readJsonResponse(response: Response): Promise<unknown> {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) as unknown : null;
  } catch {
    throw new Error('Provider AI mengembalikan respons yang bukan JSON.');
  }
}

function parseReport(raw: string): AiAssessmentReport {
  let normalized = raw.trim();

  // Mengantisipasi AI mengembalikan JSON dalam Markdown code fence.
  normalized = normalized
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  let parsed: unknown;

  try {
    parsed = JSON.parse(normalized);
  } catch {
    throw new Error('Format JSON analisis AI tidak valid.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Struktur analisis AI tidak valid.');
  }

  const result = parsed as Record<string, unknown>;

  const stringFields = [
    'disc_summary',
    'strength_text',
    'strength_tagline',
    'weakness_text',
    'weakness_tagline',
    'development_text',
    'development_tagline',
  ];

  if (
    stringFields.some(
      (key) =>
        typeof result[key] !== 'string' ||
        !(result[key] as string).trim(),
    )
  ) {
    throw new Error('Struktur teks analisis AI tidak lengkap.');
  }

  for (const key of ['disc_pros', 'disc_cons']) {
    const value = result[key];

    if (
      !Array.isArray(value) ||
      value.length < 2 ||
      value.length > 3 ||
      !value.every(
        (item) =>
          typeof item === 'string' && item.trim().length > 0,
      )
    ) {
      throw new Error(`Daftar ${key} dari AI tidak valid.`);
    }
  }

  return {
    disc_summary: (result.disc_summary as string).trim().slice(0, 700),

    disc_pros: (result.disc_pros as string[])
      .map((item) => item.trim().slice(0, 180)),

    disc_cons: (result.disc_cons as string[])
      .map((item) => item.trim().slice(0, 180)),

    strength_text: (result.strength_text as string).trim().slice(0, 700),
    strength_tagline: (result.strength_tagline as string).trim().slice(0, 180),

    weakness_text: (result.weakness_text as string).trim().slice(0, 700),
    weakness_tagline: (result.weakness_tagline as string).trim().slice(0, 180),

    development_text: (result.development_text as string).trim().slice(0, 700),
    development_tagline: (result.development_tagline as string).trim().slice(0, 180),
  };
}

/**
 * GOOGLE GEMINI
 * Provider utama.
 */
async function callGemini(
  input: AiAssessmentInput,
  model: string,
  timeoutMs: number,
): Promise<AiAssessmentReport> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi.');
  }

  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemInstruction }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: JSON.stringify(input) }],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: reportSchema,
        temperature: 0.35,
        maxOutputTokens: MAX_OUTPUT_TOKENS,
      },
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(timeoutMs),
  });

  const payload = await readJsonResponse(response);

  if (!response.ok) {
    throw new Error(
      `Gemini API ${response.status}: ${getErrorMessage(payload, response.statusText)}`,
    );
  }

  if (!payload || typeof payload !== 'object') {
    throw new Error('Respons Gemini kosong.');
  }

  const candidates = (payload as { candidates?: unknown }).candidates;

  if (!Array.isArray(candidates) || candidates.length === 0) {
    throw new Error('Gemini tidak mengembalikan kandidat laporan.');
  }

  const first = candidates[0];

  if (!first || typeof first !== 'object') {
    throw new Error('Kandidat laporan Gemini tidak valid.');
  }

  const content = (first as { content?: unknown }).content;

  if (!content || typeof content !== 'object') {
    throw new Error('Konten laporan Gemini tidak tersedia.');
  }

  const parts = (content as { parts?: unknown }).parts;

  if (!Array.isArray(parts)) {
    throw new Error('Bagian teks laporan Gemini tidak tersedia.');
  }

  const textPart = parts.find(
    (part) =>
      part &&
      typeof part === 'object' &&
      typeof (part as { text?: unknown }).text === 'string',
  ) as { text: string } | undefined;

  if (!textPart?.text) {
    throw new Error('Gemini tidak mengembalikan teks laporan.');
  }

  return parseReport(textPart.text);
}

/**
 * OPENROUTER
 * Provider cadangan jika Gemini gagal.
 */
async function callOpenRouter(
  input: AiAssessmentInput,
  model: string,
  timeoutMs: number,
): Promise<AiAssessmentReport> {
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY belum dikonfigurasi.');
  }

  const response = await fetch(
    'https://openrouter.ai/api/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://openrouter.ai',
        'X-Title': 'CBT Online',
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content:
              `${systemInstruction} Keluarkan hanya objek JSON yang valid sesuai seluruh field yang diminta.`,
          },
          {
            role: 'user',
            content: JSON.stringify(input),
          },
        ],
        response_format: {
          type: 'json_schema',
          json_schema: {
            name: 'assessment_report',
            strict: true,
            schema: openRouterReportSchema,
          },
        },
        provider: { zdr: true },
        temperature: 0.35,
        max_tokens: MAX_OUTPUT_TOKENS,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    },
  );

  const payload = await readJsonResponse(response);

  if (!response.ok) {
    throw new Error(
      `OpenRouter API ${response.status}: ${getErrorMessage(payload, response.statusText)}`,
    );
  }

  if (!payload || typeof payload !== 'object') {
    throw new Error('Respons OpenRouter kosong.');
  }

  const choices = (payload as { choices?: unknown }).choices;

  if (!Array.isArray(choices) || choices.length === 0) {
    throw new Error('OpenRouter tidak mengembalikan pilihan laporan.');
  }

  const message =
    choices[0] && typeof choices[0] === 'object'
      ? (choices[0] as {
          message?: {
            content?: unknown;
          };
        }).message
      : undefined;

  if (
    typeof message?.content !== 'string' ||
    !message.content.trim()
  ) {
    throw new Error('OpenRouter tidak mengembalikan teks laporan.');
  }

  return parseReport(message.content);
}

/**
 * Memeriksa apakah minimal satu provider AI sudah dikonfigurasi.
 */
export function isAiReportConfigured(): boolean {
  return Boolean(
    process.env.GEMINI_API_KEY ||
    process.env.OPENROUTER_API_KEY,
  );
}

/**
 * Menghasilkan analisis laporan.
 *
 * Urutan:
 * 1. Google Gemini
 * 2. OpenRouter jika Gemini gagal
 */
export async function generateAiAssessment(
  input: AiAssessmentInput,
): Promise<AiAssessmentReport | null> {
  if (!isAiReportConfigured()) {
    return null;
  }

  const failures: string[] = [];
  const deadline = Date.now() + AI_TOTAL_TIMEOUT_MS;

  // Try the configured Gemini model, then a smaller model when it is unavailable.
  if (process.env.GEMINI_API_KEY) {
    const models = [
      process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL,
      process.env.GEMINI_FALLBACK_MODEL || DEFAULT_GEMINI_FALLBACK_MODEL,
    ].filter((model, index, availableModels) => availableModels.indexOf(model) === index);

    for (const model of models) {
      const timeoutMs = Math.min(AI_PROVIDER_TIMEOUT_MS, deadline - Date.now());
      if (timeoutMs <= 0) break;

      try {
        return await callGemini(input, model, timeoutMs);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Kesalahan Gemini tidak diketahui.';

        failures.push(`Gemini (${model}): ${message}`);
        console.warn('Gemini report generation failed:', model, message);
      }
    }
  }

  // ZDR routing keeps report metrics on providers that do not retain request data.
  if (process.env.OPENROUTER_API_KEY) {
    const models = [
      process.env.OPENROUTER_MODEL,
      process.env.OPENROUTER_FALLBACK_MODEL || DEFAULT_OPENROUTER_FALLBACK_MODEL,
    ].filter((model, index, availableModels): model is string =>
      Boolean(model) && availableModels.indexOf(model) === index
    );

    for (const model of models) {
      const timeoutMs = Math.min(AI_PROVIDER_TIMEOUT_MS, deadline - Date.now());
      if (timeoutMs <= 0) break;

      try {
        return await callOpenRouter(input, model, timeoutMs);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Kesalahan OpenRouter tidak diketahui.';

        failures.push(`OpenRouter (${model}): ${message}`);
        console.error('OpenRouter report generation failed:', model, message);
      }
    }
  }

  throw new Error(
    `Analisis AI gagal pada seluruh provider. ${failures.join(' | ')}`,
  );
}
