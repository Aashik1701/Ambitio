import { dbConfigured, gotrue, gotruePut } from '../../../lib/supabase';
export const dynamic = 'force-dynamic';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const msg = j => j.msg || j.error_description || j.message || 'Something went wrong';
export async function GET() { return Response.json({ available: dbConfigured() }); }
export async function POST(req) {
  if (!dbConfigured()) return Response.json({ error: 'Sign-in is not set up on this deployment. Use guest mode.' }, { status: 503 });
  let b; try { b = await req.json(); } catch { return Response.json({ error: 'Bad request' }, { status: 400 }); }
  const { mode, email, password, refresh_token, access_token } = b || {};
  try {
    if (mode === 'recover') {
      if (!EMAIL.test(email || '')) return Response.json({ error: 'Enter a valid email address.' }, { status: 400 });
      const o = req.headers.get('origin') || '';
      const r = await gotrue('recover' + (/^https:\/\/[a-z0-9.-]+$/i.test(o) ? '?redirect_to=' + encodeURIComponent(o) : ''), { email });
      if (r.status === 429) return Response.json({ error: 'Too many reset emails just now. Wait a few minutes and try again.' }, { status: 429 });
      return Response.json({ confirm: true, message: 'If that email has an account, a reset link is on its way. Check spam too.' });
    }
    if (mode === 'reset') {
      if (typeof access_token !== 'string' || typeof password !== 'string' || password.length < 6 || password.length > 72)
        return Response.json({ error: 'Choose a password of 6 to 72 characters.' }, { status: 400 });
      const r = await gotruePut('user', { password }, access_token);
      if (!r.ok) return Response.json({ error: /expired|invalid|jwt/i.test(msg(r.j)) ? 'This reset link has expired. Ask for a new one.' : msg(r.j) }, { status: 400 });
      return Response.json({ ok: true, message: 'Password changed. You are signed in.' });
    }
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
