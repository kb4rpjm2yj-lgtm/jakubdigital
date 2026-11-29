// GET /api/admin/leads — seznam poptávek včetně dat z diagnostické hry.
import { json, withAuth, METHOD_NOT_ALLOWED } from './_auth.js';

function parseJson(text) {
  if (!text) return null;
  try { return JSON.parse(text); } catch (error) { return null; }
}

export const onRequestGet = withAuth(async ({ env, request }) => {
  if (!env.DB) return json({ ok: false, error: 'db_not_configured' }, 500);

  const url = new URL(request.url);
  const id = Number(url.searchParams.get('id') || 0);
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') || 50)));

  try {
    if (id) {
      const lead = await env.DB.prepare(
        `SELECT l.*, s.answers, s.scores, s.constructs, s.primary_result, s.secondary_result,
                s.recommended_service, s.confidence, s.route, s.mode, s.answered, s.duration_sec,
                s.test_version, s.started_at, s.completed_at, s.status AS session_status
         FROM leads l LEFT JOIN diagnostic_sessions s ON s.id = l.diagnostic_session_id
         WHERE l.id = ?1`
      ).bind(id).first();
      if (!lead) return json({ ok: false, error: 'not_found' }, 404);
      lead.answers = parseJson(lead.answers);
      lead.scores = parseJson(lead.scores);
      lead.constructs = parseJson(lead.constructs);
      return json({ ok: true, lead });
    }

    const result = await env.DB.prepare(
      `SELECT l.id, l.created_at, l.name, l.email, l.company, l.phone, l.status,
              l.desired_timing, l.budget_range, l.source, l.diagnostic_session_id,
              s.primary_result, s.confidence, s.route
       FROM leads l LEFT JOIN diagnostic_sessions s ON s.id = l.diagnostic_session_id
       ORDER BY l.id DESC LIMIT ?1`
    ).bind(limit).all();

    const leads = (result.results || []).map((row) => ({ ...row }));
    return json({ ok: true, leads });
  } catch (error) {
    return json({ ok: false, error: 'db_error' }, 500);
  }
});

export async function onRequest(context) {
  return context.request.method === 'GET' ? onRequestGet(context) : METHOD_NOT_ALLOWED();
}
