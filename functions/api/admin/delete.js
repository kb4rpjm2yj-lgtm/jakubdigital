// POST /api/admin/delete — smazání poptávky (GDPR). Volitelně i anonymní relace.
import { json, withAuth, METHOD_NOT_ALLOWED } from './_auth.js';

export const onRequestPost = withAuth(async ({ env, request }) => {
  if (!env.DB) return json({ ok: false, error: 'db_not_configured' }, 500);

  const origin = request.headers.get('origin') || '';
  if (origin && !/^https:\/\/(www\.)?jakubdigital\.cz$/.test(origin)) {
    return json({ ok: false, error: 'forbidden' }, 403);
  }

  let body;
  try { body = await request.json(); } catch (error) { return json({ ok: false, error: 'invalid_body' }, 400); }

  const id = Number(body.id || 0);
  if (!id) return json({ ok: false, error: 'invalid_id' }, 400);

  try {
    const lead = await env.DB.prepare('SELECT diagnostic_session_id FROM leads WHERE id = ?1').bind(id).first();
    const result = await env.DB.prepare('DELETE FROM leads WHERE id = ?1').bind(id).run();
    if (body.deleteSession && lead && lead.diagnostic_session_id) {
      await env.DB.prepare('DELETE FROM diagnostic_sessions WHERE id = ?1').bind(lead.diagnostic_session_id).run();
    }
    return json({ ok: true, deleted: result && result.success !== false });
  } catch (error) {
    return json({ ok: false, error: 'db_error' }, 500);
  }
});

export async function onRequest(context) {
  return context.request.method === 'POST' ? onRequestPost(context) : METHOD_NOT_ALLOWED();
}
