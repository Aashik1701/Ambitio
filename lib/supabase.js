// Server-only. Plain fetch to Supabase, no extra dependency.
const KEY = () => process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
export const dbConfigured = () => Boolean(process.env.SUPABASE_URL && KEY());
const base = () => process.env.SUPABASE_URL.replace(/\/$/, '');
// PostgREST call. `jwt` is the signed-in user's access token (needed by row-level security).
export async function sb(path, init = {}, jwt) {
  const key = KEY();
  return fetch(`${base()}/rest/v1/${path}`, {
    ...init, cache: 'no-store',
    headers: { apikey: key, ...(jwt ? { authorization: `Bearer ${jwt}` } : key.startsWith('sb_') ? {} : { authorization: `Bearer ${key}` }), 'content-type': 'application/json', ...(init.headers || {}) }
  });
}
// GoTrue (Supabase Auth) call.
export async function gotrue(path, body) {
  const r = await fetch(`${base()}/auth/v1/${path}`, { method: 'POST', cache: 'no-store', headers: { apikey: KEY(), 'content-type': 'application/json' }, body: JSON.stringify(body) });
  let j = {}; try { j = await r.json(); } catch {}
  return { ok: r.ok, status: r.status, j };
}

export async function gotruePut(path, body, jwt) {
  const r = await fetch(`${base()}/auth/v1/${path}`, { method: 'PUT', cache: 'no-store', headers: { apikey: KEY(), authorization: `Bearer ${jwt}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  let j = {}; try { j = await r.json(); } catch {}
  return { ok: r.ok, status: r.status, j };
}
