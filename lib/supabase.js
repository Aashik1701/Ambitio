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

// Storage (private bucket). Every call uses the signed-in user's own token, so row-level security applies.
export const BUCKET = 'finance-files';
export const CHUNK = 41943040;      // 40 MB parts: Supabase free plan allows 50 MB per object
export const MAX_FILE = 524288000;  // one stored file, same as the account limit
export const MAX_USER = 524288000;  // 500 MB per account, set in the database policy too (and 900 MB across all accounts of the 1 GB free plan)
export const partPaths = f => (f.parts > 0 ? Array.from({ length: f.parts }, (_, i) => `${f.path}/${i}`) : [f.path]);
async function raw(path, init, jwt) {
  const r = await fetch(`${base()}${path}`, { ...init, cache: 'no-store', headers: { apikey: KEY(), authorization: `Bearer ${jwt}`, 'content-type': 'application/json', ...(init?.headers || {}) } });
  let j = {}; try { j = await r.json(); } catch {}
  return { ok: r.ok, status: r.status, j };
}
export const authUser = jwt => raw('/auth/v1/user', {}, jwt);
export const signUpload = (path, jwt) => raw(`/storage/v1/object/upload/sign/${BUCKET}/${path}`, { method: 'POST', body: '{}' }, jwt);
export const signDownload = (path, jwt) => raw(`/storage/v1/object/sign/${BUCKET}/${path}`, { method: 'POST', body: JSON.stringify({ expiresIn: 300 }) }, jwt);
export const removeObjects = (paths, jwt) => raw(`/storage/v1/object/${BUCKET}`, { method: 'DELETE', body: JSON.stringify({ prefixes: paths }) }, jwt);
export const rpc = (name, jwt) => raw(`/rest/v1/rpc/${name}`, { method: 'POST', body: '{}' }, jwt);
export const fullUrl = p => `${base()}/storage/v1${p}`;
