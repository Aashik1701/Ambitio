// Optional AI polish. Needs GEMINI_API_KEY. Without it the UI stays on rules.
const MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';
const PROMPTS = {
  marketing: 'You are a content strategist. Using the brand brief, rewrite these post ideas as sharper, specific hooks for this brand, audience and platform. Keep the same count and order, one line each, no emojis. Do not invent facts, prices or results.',
  sales: 'Rewrite this follow-up message template to be warmer and clearer in under 45 words. Keep the placeholders {first_name}, {opener}, {topic} and {next_step} exactly as written. One clear ask. Do not invent facts.',
  finance: 'You are a finance analyst. Write a 4-bullet plain-English readout of these totals for a founder. Use only the numbers given.'
};
export async function GET() {
  return Response.json({ ai: Boolean(process.env.GEMINI_API_KEY) });
}
export async function POST(req) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return Response.json({ mode: 'rules', text: null }, { status: 200 });
  try {
    const { task, input } = await req.json();
    if (!PROMPTS[task] || typeof input !== 'string' || input.length > 8000)
      return Response.json({ error: 'bad request' }, { status: 400 });
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({ contents: [{ parts: [{ text: PROMPTS[task] + '\n\n' + input }] }], generationConfig: { maxOutputTokens: 1500, thinkingConfig: { thinkingBudget: 0 } } })
    });
    if (!r.ok) return Response.json({ mode: 'rules', text: null, error: 'model call failed' });
    const j = await r.json();
    const text = j?.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || null;
    return Response.json({ mode: 'ai', text });
  } catch {
    return Response.json({ mode: 'rules', text: null, error: 'failed' });
  }
}
