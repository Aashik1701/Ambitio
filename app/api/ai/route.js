// Optional AI polish. Tries Groq (GROQ_API_KEY) first, then Gemini (GEMINI_API_KEY). Without a key the UI stays on rules.
const GROQ_MODELS = (process.env.GROQ_MODELS || 'openai/gpt-oss-120b,openai/gpt-oss-20b').split(',').map(x => x.trim()).filter(Boolean);
const hasAi = () => Boolean(process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY);
const MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';
const PROMPTS = {
  marketing: 'You are a content strategist. Using the brand brief, rewrite these post ideas as sharper, specific hooks for this brand, audience and platform. Keep the same count and order, one line each, no emojis. Do not invent facts, prices or results.',
  sales: 'Rewrite this follow-up message template to be warmer and clearer in under 45 words. Keep the placeholders {first_name}, {opener}, {topic} and {next_step} exactly as written. One clear ask. Do not invent facts.',
  sheet: 'You explain a spreadsheet to an HR manager who is not a finance or data person. You are given only a profile: column names and computed numbers, never the rows. Write plain text, max 170 words, in this shape: one sentence saying what this sheet most likely is (say probably when you are guessing from column names); then 4 to 6 short bullets covering what the main columns mean in everyday words, the period and size, the key numbers (use only numbers given, keep the units as given), and anything to double check (blanks, duplicates, negatives, odd ranges). No jargon, no markdown headings, do not invent facts, say clearly when something cannot be told from the profile. Whenever you state a percentage, name the metric it measures (for example "spend down 15.6% vs previous month by amount" or "rows up 5% by count"); never write just "change" or "up/down" without the metric.',
  finance: 'You are a finance analyst. Write a 4-bullet plain-English readout of these totals for a founder. Use only the numbers given.',
  dash: 'You are a sharp data analyst giving a pattern read on a spreadsheet. You get only a profile and aggregate numbers (counts, sums, ranges, shares, correlations) - never rows, cell values or label names. Write 5 to 8 short bullets, plain words, each a real pattern or anomaly the numbers support: trends over time, concentration, outliers, weekday patterns, skew, correlations, data quality. Use only the numbers given, keep units as given, no jargon, no markdown headings, do not invent facts, say "worth a look" for suspicions rather than claims. Whenever you state a percentage, name the metric it measures (for example "spend down 15.6% vs previous month by amount" or "rows up 5% by count"); never write just "change" or "up/down" without the metric.'
};
export async function GET() {
  return Response.json({ ai: hasAi() });
}
export async function POST(req) {
  const key = process.env.GEMINI_API_KEY;
  if (!hasAi()) return Response.json({ mode: 'rules', text: null }, { status: 200 });
  try {
    const { task, input } = await req.json();
    if (!PROMPTS[task] || typeof input !== 'string' || input.length > 8000)
      return Response.json({ error: 'bad request' }, { status: 400 });
    const gk = process.env.GROQ_API_KEY;
    if (gk) for (const model of GROQ_MODELS) {
      try {
        const g = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + gk },
          signal: AbortSignal.timeout(30000),
          body: JSON.stringify({ model, messages: [{ role: 'user', content: PROMPTS[task] + '\n\n' + input }], max_completion_tokens: 1500, temperature: 0.6, reasoning_effort: 'low' })
        });
        if (!g.ok) continue;
        const gj = await g.json();
        const t = gj?.choices?.[0]?.message?.content?.trim();
        if (t) return Response.json({ mode: 'ai', text: t, provider: 'groq' });
      } catch {}
    }
    if (!key) return Response.json({ mode: 'rules', text: null, error: 'model call failed' });
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({ contents: [{ parts: [{ text: PROMPTS[task] + '\n\n' + input }] }], generationConfig: { maxOutputTokens: 1500, thinkingConfig: { thinkingBudget: 0 } } })
    });
    if (!r.ok) return Response.json({ mode: 'rules', text: null, error: 'model call failed' });
    const j = await r.json();
    const text = j?.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || null;
    return Response.json({ mode: 'ai', text, provider: 'gemini' });
  } catch {
    return Response.json({ mode: 'rules', text: null, error: 'failed' });
  }
}
