const assert = require('node:assert/strict');
const test = require('node:test');
const { generateAiAssessment } = require('../src/lib/ai-report.ts');

const envKeys = ['GEMINI_API_KEY', 'GEMINI_MODEL', 'GEMINI_FALLBACK_MODEL', 'OPENROUTER_API_KEY', 'OPENROUTER_MODEL', 'OPENROUTER_FALLBACK_MODEL'];
const originalEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
const originalFetch = global.fetch;
const longBullet = (lead) => `- ${lead}: capaian ini mendukung pekerjaan pengemudi dan logistik. Pertahankan saat rute berubah, target meningkat, atau koordinasi menuntut keputusan yang tenang dan terukur.`;
const report = {
  disc_summary: `${longBullet('Pola perilaku menunjukkan kombinasi yang cukup seimbang') }\n${longBullet('Dalam pekerjaan harian, kecenderungan ini membantu peserta')}`,
  disc_pros: [longBullet('Kekuatan perilaku pertama').replace(/^- /, ''), longBullet('Kekuatan perilaku kedua').replace(/^- /, '')],
  disc_cons: [longBullet('Area perhatian pertama').replace(/^- /, ''), longBullet('Area perhatian kedua').replace(/^- /, '')],
  strength_text: `${longBullet('Kelebihan utama terlihat pada kompetensi yang paling kuat') }\n${longBullet('Capaian tersebut dapat diterapkan dengan konsisten')}`,
  strength_tagline: 'Modal positif untuk kerja lapangan.',
  weakness_text: `${longBullet('Area yang perlu ditingkatkan berada pada indikator terendah') }\n${longBullet('Dampaknya dapat dikurangi melalui latihan terarah')}`,
  weakness_tagline: 'Masih bisa diasah.',
  development_text: `${longBullet('Latih indikator melalui simulasi kerja terjadwal') }\n${longBullet('Evaluasi hasil latihan secara berkala bersama atasan')}`,
  development_tagline: 'Latihan terarah, bukan sekadar wacana.',
};
const input = { categories: [{ name: 'Ketelitian', score: 72 }], subcategories: [{ name: 'Pemeriksaan detail', category: 'Ketelitian', score: 72 }], disc: { dominance: 30, influence: 20, steadiness: 28, conscientiousness: 22 } };
function restore() { for (const key of envKeys) { if (originalEnv[key] === undefined) delete process.env[key]; else process.env[key] = originalEnv[key]; } global.fetch = originalFetch; }

test('Gemini uses configured fallback model when primary fails', async (t) => {
  t.after(restore);
  process.env.GEMINI_API_KEY = 'test-key'; process.env.GEMINI_MODEL = 'gemini-primary-test'; process.env.GEMINI_FALLBACK_MODEL = 'gemini-fallback-test';
  delete process.env.OPENROUTER_API_KEY;
  const urls = [];
  global.fetch = async (url) => { urls.push(String(url)); if (String(url).includes('gemini-primary-test')) return new Response(JSON.stringify({ error: { message: 'Unavailable' } }), { status: 503 }); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(report) }] } }] }), { status: 200 }); };
  const result = await generateAiAssessment(input);
  assert.deepEqual(result, report); assert.equal(urls.length, 2); assert.match(urls[1], /gemini-fallback-test/);
});

test('Gemini ignores thought parts and parses the generated report', async (t) => {
  t.after(restore);
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_MODEL = 'gemini-thought-test';
  delete process.env.OPENROUTER_API_KEY;
  global.fetch = async () => new Response(JSON.stringify({
    candidates: [{
      content: {
        parts: [
          { text: 'Internal reasoning that is not JSON.', thought: true },
          { text: JSON.stringify(report) },
        ],
      },
    }],
  }), { status: 200 });

  const result = await generateAiAssessment(input);
  assert.deepEqual(result, report);
});

test('OpenRouter is used as fallback and validates the 300-450 character sections', async (t) => {
  t.after(restore);
  process.env.GEMINI_API_KEY = 'gemini-key'; process.env.GEMINI_MODEL = 'gemini-fail-test';
  process.env.OPENROUTER_API_KEY = 'openrouter-key'; process.env.OPENROUTER_MODEL = 'openrouter-test-model';
  const requests = [];
  global.fetch = async (url, options) => {
    requests.push(String(url));
    if (String(url).includes('generativelanguage')) { const invalid = structuredClone(report); invalid.strength_text = '- Respons terlalu singkat.'; return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(invalid) }] } }] }), { status: 200 }); }
    const body = JSON.parse(options.body);
    assert.equal(body.model, 'openrouter-test-model');
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(report) } }] }), { status: 200 });
  };
  const result = await generateAiAssessment(input);
  assert.deepEqual(result, report);
  assert.equal(requests.length, 2);
  for (const field of ['disc_summary', 'strength_text', 'weakness_text', 'development_text']) assert.ok([...result[field]].length >= 300 && [...result[field]].length <= 450);
});

test('rejects AI text outside the character limit and tries fallback', async (t) => {
  t.after(restore);
  process.env.GEMINI_API_KEY = 'test-key'; process.env.GEMINI_MODEL = 'short-output'; process.env.GEMINI_FALLBACK_MODEL = 'valid-output'; delete process.env.OPENROUTER_API_KEY;
  global.fetch = async (url) => {
    const short = String(url).includes('short-output');
    const payload = structuredClone(report);
    if (short) payload.strength_text = '- Terlalu singkat.';
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] }), { status: 200 });
  };
  const result = await generateAiAssessment(input);
  assert.deepEqual(result, report);
});
