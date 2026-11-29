// POST /api/diag — uloží anonymní diagnostickou relaci (bez osobních údajů).
import { json, METHOD_NOT_ALLOWED } from './admin/_auth.js';
import { saveSession } from './_diag-store.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  const len = Number(request.headers.get('content-length') || 0);
  if (len > 20000) return json({ ok: false, error: 'too_large' }, 413);

  const origin = request.headers.get('origin') || '';
  if (origin && !/^https:\/\/(www\.)?jakubdigital\.cz$/.test(origin) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    return json({ ok: false, error: 'forbidden' }, 403);
  }

  let body;
  try {
    body = await request.json();
  } catch (error) {
    return json({ ok: false, error: 'invalid_body' }, 400);
  }

  if (!body || typeof body !== 'object' || !body.diagnostic) {
    return json({ ok: false, error: 'invalid_body' }, 400);
  }

  try {
    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    if (typeof caches !== 'undefined' && caches.default) {
      const key = new Request(`https://rate.jakubdigital.cz/diag/${encodeURIComponent(ip)}`);
      if (await caches.default.match(key)) return json({ ok: false, error: 'rate_limited' }, 429);
      await caches.default.put(key, new Response('1', { headers: { 'cache-control': 'max-age=20' } }));
    }
  } catch (error) {}

  const saved = await saveSession(env, body.diagnostic, body.campaignSource || null);
  return json({ ok: saved });
}

export async function onRequest(context) {
  return context.request.method === 'POST' ? onRequestPost(context) : METHOD_NOT_ALLOWED();
}
