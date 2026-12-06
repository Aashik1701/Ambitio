import { dbConfigured } from '../../../lib/supabase';
export const dynamic = 'force-dynamic';
export async function GET() {
  const out = { ok: true, ai: Boolean(process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY), db: dbConfigured() ? 'configured' : 'not configured' };
  if (dbConfigured()) {
    try {
      const r = await fetch(`${process.env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1/health`, { headers: { apikey: process.env.SUPABASE_ANON_KEY || '' }, cache: 'no-store' });
      out.db = r.ok ? 'connected' : 'error ' + r.status;
    } catch { out.db = 'unreachable'; }
  }
  return Response.json(out);
}
