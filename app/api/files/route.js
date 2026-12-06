import { dbConfigured, sb, signUpload, signDownload, removeObjects, fullUrl, MAX_FILE, MAX_USER } from '../../../lib/supabase';
export const dynamic = 'force-dynamic';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const jwt = req => { const h = req.headers.get('authorization') || ''; return h.startsWith('Bearer ') ? h.slice(7) : null; };
const J = (o, s = 200) => Response.json(o, { status: s });
// GET: list my files. GET ?id=: a short-lived private download link for one of my files.
export async function GET(req) {
  const t = jwt(req); if (!dbConfigured() || !t) return J({ mode: 'local', files: [] });
  const id = new URL(req.url).searchParams.get('id');
  try {
    if (id) {
      if (!UUID.test(id)) return J({ error: 'bad id' }, 400);
      const r = await sb(`stored_files?select=path,name,size_bytes&id=eq.${id}`, {}, t);
      if (r.status === 401) return J({ mode: 'expired' });
      const a = r.ok ? await r.json() : [];
      if (!a[0]) return J({ error: 'File not found.' }, 404);
      const s = await signDownload(a[0].path, t);
      if (!s.ok || !s.j.signedURL) return J({ error: 'Could not prepare the download.' }, 502);
      return J({ mode: 'supabase', url: fullUrl(s.j.signedURL), name: a[0].name, size: a[0].size_bytes });
    }
    const r = await sb('stored_files?select=id,name,size_bytes,created_at&order=created_at.desc&limit=200', {}, t);
    if (r.status === 401) return J({ mode: 'expired', files: [] });
    if (!r.ok) return J({ mode: 'local', files: [], error: 'db read failed' });
    const files = await r.json();
    return J({ mode: 'supabase', files, used: files.reduce((a, f) => a + Number(f.size_bytes), 0), max: MAX_USER, maxFile: MAX_FILE });
  } catch { return J({ mode: 'local', files: [], error: 'db unreachable' }); }
}
// POST {name,size}: reserve a row (the database enforces the quota) and return a one-time private upload link.
export async function POST(req) {
  let b; try { b = await req.json(); } catch { return J({ error: 'bad json' }, 400); }
  const name = typeof b?.name === 'string' ? b.name.replace(/[\u0000-\u001f]/g, '').slice(0, 200) : '', size = Number(b?.size);
  if (!name || !Number.isFinite(size) || size < 1) return J({ error: 'invalid file' }, 400);
  if (size > MAX_FILE) return J({ error: 'too_big', message: `The free storage plan allows files up to ${MAX_FILE / 1048576} MB each.` }, 413);
  const t = jwt(req); if (!dbConfigured() || !t) return J({ mode: 'local' });
  try {
    const id = crypto.randomUUID();
    const me = await fetch(`${process.env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1/user`, { headers: { apikey: process.env.SUPABASE_ANON_KEY || '', authorization: `Bearer ${t}` }, cache: 'no-store' });
    if (me.status === 401) return J({ mode: 'expired' });
    const uid = (await me.json()).id; if (!uid) return J({ error: 'not signed in' }, 401);
    const path = `${uid}/${id}`;
    const r = await sb('stored_files', { method: 'POST', headers: { prefer: 'return=representation' }, body: JSON.stringify({ id, name, path, size_bytes: Math.round(size) }) }, t);
    if (r.status === 401) return J({ mode: 'expired' });
    if (!r.ok) { const e = await r.text(); return J(/row-level security|violates/i.test(e) ? { error: 'quota', message: 'Your stored files would go over the 150 MB account limit. Delete a file in Profile, or use it without saving.' } : { error: 'Could not reserve space.' }, 409); }
    const s = await signUpload(path, t);
    if (!s.ok || !(s.j.url || s.j.signedURL)) { await sb(`stored_files?id=eq.${id}`, { method: 'DELETE' }, t); return J({ error: 'Could not prepare the upload.' }, 502); }
    return J({ mode: 'supabase', id, url: fullUrl(s.j.url || s.j.signedURL) });
  } catch { return J({ mode: 'local', error: 'unreachable' }); }
}
// DELETE ?id= one file, ?all=1 every file. Storage object first, then the row.
export async function DELETE(req) {
  const u = new URL(req.url), id = u.searchParams.get('id'), all = u.searchParams.get('all') === '1';
  if (!all && !(id && UUID.test(id))) return J({ error: 'bad id' }, 400);
  const t = jwt(req); if (!dbConfigured() || !t) return J({ mode: 'local' });
  try {
    const r = await sb(`stored_files?select=id,path${all ? '' : `&id=eq.${id}`}`, {}, t);
    if (r.status === 401) return J({ mode: 'expired' });
    const rows = r.ok ? await r.json() : [];
    if (!rows.length) return J({ mode: 'supabase', deleted: 0 });
    if (rows.length) { const x = await removeObjects(rows.map(f => f.path), t); if (!x.ok) return J({ error: 'Could not remove the stored file. Nothing was deleted.' }, 502); }
    const d = await sb(`stored_files?id=in.(${rows.map(f => f.id).join(',')})`, { method: 'DELETE', headers: { prefer: 'return=representation' } }, t);
    const gone = d.ok ? (await d.json()).length : 0;
    return J({ mode: 'supabase', deleted: gone });
  } catch { return J({ mode: 'local', error: 'unreachable' }); }
}
