const assert = require('node:assert/strict');
const test = require('node:test');
const { generateAiAssessment } = require('../src/lib/ai-report.ts');

const providerEnvKeys = [
  'GEMINI_API_KEY',
  'GEMINI_MODEL',
  'GEMINI_FALLBACK_MODEL',
  'OPENROUTER_API_KEY',
  'OPENROUTER_MODEL',
  'OPENROUTER_FALLBACK_MODEL',
];
const originalEnv = Object.fromEntries(
  providerEnvKeys.map((key) => [key, process.env[key]])
);
const originalFetch = global.fetch;

const report = {
  disc_summary: 'Ringkasan DISC.',
  disc_pros: ['Kekuatan satu.', 'Kekuatan dua.'],
  disc_cons: ['Area satu.', 'Area dua.'],
  strength_text: 'Kelebihan.',
  strength_tagline: 'Kelebihan ringkas.',
  weakness_text: 'Kekurangan.',
  weakness_tagline: 'Area pengembangan.',
  development_text: 'Saran pengembangan.',
  development_tagline: 'Langkah berikutnya.',
};

const input = {
  categories: [{ name: 'Ketelitian', score: 72 }],
  subcategories: [{ name: 'Pemeriksaan detail', category: 'Ketelitian', score: 72 }],
  disc: { dominance: 30, influence: 20, steadiness: 28, conscientiousness: 22 },
};

function restoreEnvironment() {
  for (const key of providerEnvKeys) {
    if (originalEnv[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = originalEnv[key];
    }
  }
  global.fetch = originalFetch;
}

test('uses the Gemini fallback model when the configured model is unavailable', async (t) => {
  t.after(restoreEnvironment);
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_MODEL = 'gemini-primary-test';
  process.env.GEMINI_FALLBACK_MODEL = 'gemini-fallback-test';
  delete process.env.OPENROUTER_API_KEY;

  const requestedUrls = [];
  global.fetch = async (url) => {
    requestedUrls.push(String(url));
    if (String(url).includes('gemini-primary-test')) {
      return new Response(JSON.stringify({ error: { message: 'Unavailable' } }), { status: 503 });
    }

    return new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify(report) }] } }],
    }), { status: 200 });
  };

  const result = await generateAiAssessment(input);

  assert.deepEqual(result, report);
  assert.equal(requestedUrls.length, 2);
  assert.match(requestedUrls[1], /gemini-fallback-test/);
});

test('uses a ZDR-routed OpenRouter fallback and enforces the report schema', async (t) => {
  t.after(restoreEnvironment);
  delete process.env.GEMINI_API_KEY;
  process.env.OPENROUTER_API_KEY = 'test-key';
  process.env.OPENROUTER_MODEL = 'blocked-free-model';
  process.env.OPENROUTER_FALLBACK_MODEL = 'zdr-test-model';

  const requests = [];
  global.fetch = async (_url, options) => {
    const body = JSON.parse(options.body);
    requests.push(body);

    if (body.model === 'blocked-free-model') {
      return new Response(JSON.stringify({
        error: { message: 'No endpoints found matching your data policy.' },
      }), { status: 404 });
    }

    return new Response(JSON.stringify({
      choices: [{ message: { content: JSON.stringify(report) } }],
    }), { status: 200 });
  };

  const result = await generateAiAssessment(input);

  assert.deepEqual(result, report);
  assert.equal(requests.length, 2);
  assert.equal(requests[1].provider.zdr, true);
  assert.equal(requests[1].response_format.type, 'json_schema');
  assert.equal(requests[1].response_format.json_schema.strict, true);
});
