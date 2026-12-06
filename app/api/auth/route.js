import { dbConfigured, gotrue } from '../../../lib/supabase';
export const dynamic = 'force-dynamic';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const msg = j => j.msg || j.error_description || j.message || 'Something went wrong';
export async function GET() { return Response.json({ available: dbConfigured() }); }
export async function POST(req) {
  if (!dbConfigured()) return Response.json({ error: 'Sign-in is not set up on this deployment. Use guest mode.' }, { status: 503 });
  let b; try { b = await req.json(); } catch { return Response.json({ error: 'Bad request' }, { status: 400 }); }
  const { mode, email, password, refresh_token } = b || {};
  try {
    let r;
    if (mode === 'refresh' && typeof refresh_token === 'string') r = await gotrue('token?grant_type=refresh_token', { refresh_token });
    else {
      if (!EMAIL.test(email || '') || typeof password !== 'string' || password.length < 6 || password.length > 72)
        return Response.json({ error: 'Enter a valid email and a password of 6 to 72 characters.' }, { status: 400 });
      if (mode === 'signup') r = await gotrue('signup', { email, password });
      else if (mode === 'login') r = await gotrue('token?grant_type=password', { email, password });
      else return Response.json({ error: 'Bad request' }, { status: 400 });
    }
    if (!r.ok) return Response.json({ error: msg(r.j) }, { status: r.status >= 500 ? 502 : 400 });
    if (!r.j.access_token) return Response.json({ confirm: true, message: 'Account created. Check your email to confirm it, then sign in.' });
    return Response.json({ access_token: r.j.access_token, refresh_token: r.j.refresh_token, email: r.j.user?.email || email });
  } catch { return Response.json({ error: 'Could not reach the sign-in service.' }, { status: 502 }); }
}
