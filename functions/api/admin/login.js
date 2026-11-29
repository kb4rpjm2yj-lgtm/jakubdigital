// POST /api/admin/login — přihlášení do administrace poptávek.
import { json, METHOD_NOT_ALLOWED, verifyPassword, createSessionToken, sessionCookie } from './_auth.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  let body;
  try {
    body = await request.json();
  } catch (error) {
    return json({ ok: false, error: 'invalid_body' }, 400);
  }

  const password = String(body.password || '');
  if (password.length < 4) return json({ ok: false, error: 'invalid' }, 400);

  // jednoduchý rate limit proti hádání hesla (per IP, 60 s)
  try {
    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    if (typeof caches !== 'undefined' && caches.default) {
      const key = new Request(`https://rate.jakubdigital.cz/admin-login/${encodeURIComponent(ip)}`);
      if (await caches.default.match(key)) return json({ ok: false, error: 'rate_limited' }, 429);
      await caches.default.put(key, new Response('1', { headers: { 'cache-control': 'max-age=60' } }));
    }
  } catch (error) {}

  const valid = await verifyPassword(env, password);
  if (!valid) return json({ ok: false, error: 'invalid' }, 401);

  const token = await createSessionToken(env);
  if (!token) return json({ ok: false, error: 'not_configured' }, 500);

  return json({ ok: true }, 200, { 'set-cookie': sessionCookie(token) });
}

export async function onRequest(context) {
  return context.request.method === 'POST' ? onRequestPost(context) : METHOD_NOT_ALLOWED();
}
