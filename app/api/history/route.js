import { dbConfigured, sb } from '../../../lib/supabase';
export const dynamic = 'force-dynamic';
const TABS = ['marketing', 'sales', 'hr', 'finance'];
const jwt = req => { const h = req.headers.get('authorization') || ''; return h.startsWith('Bearer ') ? h.slice(7) : null; };
// Guests (no token) are stored in the browser. Signed-in users are stored in Supabase, one row set per user.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function GET(req) {
  const t = jwt(req);
  const id = new URL(req.url).searchParams.get('id');
  if (id) {
    if (!UUID.test(id)) return Response.json({ error: 'bad id' }, { status: 400 });
    if (!dbConfigured() || !t) return Response.json({ mode: 'local' });
    try {
      const r = await sb(`runs?select=tab,payload&id=eq.${id}`, {}, t);
      if (r.status === 401) return Response.json({ mode: 'expired' });
      const a = r.ok ? await r.json() : [];
      return Response.json(a[0] ? { mode: 'supabase', tab: a[0].tab, payload: a[0].payload } : { mode: 'supabase', payload: null });
    } catch { return Response.json({ mode: 'local', error: 'db unreachable' }); }
  }
  if (!dbConfigured() || !t) return Response.json({ mode: 'local', runs: [] });
  try {
    const r = await sb('runs?select=id,tab,title,summary,created_at,has_inputs&order=created_at.desc&limit=20', {}, t);
    if (r.status === 401) return Response.json({ mode: 'expired', runs: [] });
    if (!r.ok) return Response.json({ mode: 'local', runs: [], error: 'db read failed' });
    return Response.json({ mode: 'supabase', runs: await r.json() });
  } catch { return Response.json({ mode: 'local', runs: [], error: 'db unreachable' }); }
}
export async function POST(req) {
  let b; try { b = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  const ok = b && TABS.includes(b.tab) && typeof b.title === 'string' && typeof b.summary === 'string' && b.title.length <= 120 && b.summary.length <= 400 && (b.payload === undefined || (b.payload && typeof b.payload === 'object' && JSON.stringify(b.payload).length <= 150000));
  if (!ok) return Response.json({ error: 'invalid run' }, { status: 400 });
  const t = jwt(req);
  if (!dbConfigured() || !t) return Response.json({ mode: 'local' });
  try {
    const r = await sb('runs', { method: 'POST', headers: { prefer: 'return=minimal' }, body: JSON.stringify({ tab: b.tab, title: b.title, summary: b.summary, payload: b.payload ?? null, has_inputs: !!b.payload }) }, t);
    if (r.status === 401) return Response.json({ mode: 'expired' });
    return Response.json(r.ok ? { mode: 'supabase' } : { mode: 'local', error: 'db write failed' });
  } catch { return Response.json({ mode: 'local', error: 'db unreachable' }); }
}
export async function DELETE(req) {
  const id = new URL(req.url).searchParams.get('id');
  if (!id || !UUID.test(id)) return Response.json({ error: 'bad id' }, { status: 400 });
  const t = jwt(req);
  if (!dbConfigured() || !t) return Response.json({ mode: 'local' });
  try {
    const r = await sb(`runs?id=eq.${id}`, { method: 'DELETE', headers: { prefer: 'return=representation' } }, t);
    if (r.status === 401) return Response.json({ mode: 'expired' });
    if (!r.ok) return Response.json({ mode: 'local', error: 'db delete failed' });
    const a = await r.json();
    return Response.json({ mode: 'supabase', deleted: a.length });
  } catch { return Response.json({ mode: 'local', error: 'db unreachable' }); }
}
