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

  const ip = request.headers.get('cf-connecting-ip') || 'unknown';

  // Rate limit: blokuj až po 5 neúspěšných pokusech za 10 minut (počítáno v D1).
  async function failedCount() {
    if (!env.DB) return 0;
    try {
      const row = await env.DB.prepare(
        "SELECT COUNT(*) AS pocet FROM login_attempts WHERE ip = ?1 AND created_at >= datetime('now','-10 minutes')"
      ).bind(ip).first();
      return row ? Number(row.pocet) || 0 : 0;
    } catch (error) { return 0; }
  }
  async function recordFailure() {
    if (!env.DB) return;
    try {
      await env.DB.prepare('INSERT INTO login_attempts (ip) VALUES (?1)').bind(ip).run();
      await env.DB.prepare("DELETE FROM login_attempts WHERE created_at < datetime('now','-1 day')").run();
    } catch (error) {}
  }
  async function clearFailures() {
    if (!env.DB) return;
    try { await env.DB.prepare('DELETE FROM login_attempts WHERE ip = ?1').bind(ip).run(); } catch (error) {}
  }

  if (await failedCount() >= 5) return json({ ok: false, error: 'rate_limited' }, 429);

  const valid = await verifyPassword(env, password);
  if (!valid) {
    await recordFailure();
    return json({ ok: false, error: 'invalid' }, 401);
  }
  await clearFailures();

  const token = await createSessionToken(env);
  if (!token) return json({ ok: false, error: 'not_configured' }, 500);

  return json({ ok: true }, 200, { 'set-cookie': sessionCookie(token) });
}

export async function onRequest(context) {
  return context.request.method === 'POST' ? onRequestPost(context) : METHOD_NOT_ALLOWED();
}
