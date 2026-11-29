// GET /api/admin/stats — souhrn pro administraci.
import { json, withAuth, METHOD_NOT_ALLOWED } from './_auth.js';

async function count(env, sql, ...params) {
  try {
    const row = await env.DB.prepare(sql).bind(...params).first();
    return row ? Number(Object.values(row)[0]) || 0 : 0;
  } catch (error) {
    return 0;
  }
}

async function rows(env, sql, ...params) {
  try {
    const result = await env.DB.prepare(sql).bind(...params).all();
    return result.results || [];
  } catch (error) {
    return [];
  }
}

export const onRequestGet = withAuth(async ({ env }) => {
  if (!env.DB) return json({ ok: false, error: 'db_not_configured' }, 500);

  const [
    leadsTotal, leads7, leads30,
    sessionsTotal, sessions7, completed,
    byPrimary, byRoute, leadsByDay, recent
  ] = await Promise.all([
    count(env, 'SELECT COUNT(*) FROM leads'),
    count(env, "SELECT COUNT(*) FROM leads WHERE created_at >= datetime('now','-7 days')"),
    count(env, "SELECT COUNT(*) FROM leads WHERE created_at >= datetime('now','-30 days')"),
    count(env, 'SELECT COUNT(*) FROM diagnostic_sessions'),
    count(env, "SELECT COUNT(*) FROM diagnostic_sessions WHERE created_at >= datetime('now','-7 days')"),
    count(env, "SELECT COUNT(*) FROM diagnostic_sessions WHERE status = 'completed'"),
    rows(env, "SELECT COALESCE(primary_result,'—') AS klic, COUNT(*) AS pocet FROM diagnostic_sessions WHERE created_at >= datetime('now','-90 days') GROUP BY 1 ORDER BY pocet DESC LIMIT 8"),
    rows(env, "SELECT COALESCE(route,'—') AS klic, COUNT(*) AS pocet FROM diagnostic_sessions WHERE created_at >= datetime('now','-90 days') GROUP BY 1 ORDER BY pocet DESC"),
    rows(env, "SELECT substr(created_at,1,10) AS den, COUNT(*) AS pocet FROM leads WHERE created_at >= datetime('now','-14 days') GROUP BY den ORDER BY den"),
    rows(env, `SELECT l.id, l.created_at, l.name, l.email, l.company, l.diagnostic_session_id,
                      s.primary_result, s.confidence, s.route
               FROM leads l LEFT JOIN diagnostic_sessions s ON s.id = l.diagnostic_session_id
               ORDER BY l.id DESC LIMIT 8`)
  ]);

  const completionRate = sessionsTotal ? Math.round((completed / sessionsTotal) * 100) : 0;

  return json({
    ok: true,
    leads: { total: leadsTotal, week: leads7, month: leads30 },
    sessions: { total: sessionsTotal, week: sessions7, completed, completionRate },
    byPrimary, byRoute, leadsByDay, recent
  });
});

export async function onRequest(context) {
  return context.request.method === 'GET' ? onRequestGet(context) : METHOD_NOT_ALLOWED();
}
