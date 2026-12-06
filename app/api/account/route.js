import { dbConfigured, sb, authUser, removeObjects, rpc, partPaths } from '../../../lib/supabase';
export const dynamic = 'force-dynamic';
const jwt = req => { const h = req.headers.get('authorization') || ''; return h.startsWith('Bearer ') ? h.slice(7) : null; };
const J = (o, s = 200) => Response.json(o, { status: s });
// GET: everything the profile page shows.
export async function GET(req) {
  const t = jwt(req); if (!dbConfigured() || !t) return J({ mode: 'local' });
  try {
    const u = await authUser(t); if (u.status === 401 || u.status === 403) return J({ mode: 'expired' });
    if (!u.ok) return J({ error: 'Could not read your account.' }, 502);
    const [r, f] = await Promise.all([sb('runs?select=id,tab,title,summary,created_at,has_inputs&order=created_at.desc&limit=200', {}, t), sb('stored_files?select=id,name,size_bytes,created_at&order=created_at.desc&limit=200', {}, t)]);
    return J({ mode: 'supabase', email: u.j.email, created_at: u.j.created_at, last_sign_in_at: u.j.last_sign_in_at, runs: r.ok ? await r.json() : [], files: f.ok ? await f.json() : [] });
  } catch { return J({ error: 'unreachable' }, 502); }
}
// DELETE {scope}: runs | files | all (runs and files) | account (all, then the login itself). Checks the result of each step.
export async function DELETE(req) {
  let b; try { b = await req.json(); } catch { b = {}; }
  const scope = b.scope; if (!['runs', 'files', 'all', 'account'].includes(scope)) return J({ error: 'bad scope' }, 400);
  const t = jwt(req); if (!dbConfigured() || !t) return J({ mode: 'local' });
  try {
    const out = { mode: 'supabase', runs: 0, files: 0, account: false };
    if (scope !== 'runs') {
      const r = await sb('stored_files?select=id,path,parts', {}, t);
      if (r.status === 401) return J({ mode: 'expired' });
      const rows = r.ok ? await r.json() : null; if (!rows) return J({ error: 'Could not list your files. Nothing was deleted.' }, 502);
      if (rows.length) {
        const all = rows.flatMap(partPaths);
        for (let i = 0; i < all.length; i += 100) { const x = await removeObjects(all.slice(i, i + 100), t); if (!x.ok) return J({ error: 'Could not remove stored files. Nothing else was deleted.' }, 502); }
        const d = await sb(`stored_files?user_id=not.is.null`, { method: 'DELETE', headers: { prefer: 'return=representation' } }, t);
        out.files = d.ok ? (await d.json()).length : 0;
      }
    }
    if (scope !== 'files') {
      const d = await sb(`runs?user_id=not.is.null`, { method: 'DELETE', headers: { prefer: 'return=representation' } }, t);
      if (d.status === 401) return J({ mode: 'expired' });
      out.runs = d.ok ? (await d.json()).length : 0;
    }
    if (scope === 'account') { const a = await rpc('delete_my_account', t); if (!a.ok) return J({ error: 'Your data was deleted but the login could not be removed.', ...out }, 502); out.account = true; }
    return J(out);
  } catch { return J({ error: 'unreachable' }, 502); }
}
