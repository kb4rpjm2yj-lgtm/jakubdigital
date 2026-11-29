// GET /api/admin/export — export poptávek do CSV (GDPR přenositelnost).
import { withAuth, METHOD_NOT_ALLOWED } from './_auth.js';

const csvCell = (value) => {
  const text = value === null || value === undefined ? '' : String(value);
  return '"' + text.replace(/"/g, '""').replace(/[\r\n]+/g, ' ') + '"';
};

export const onRequestGet = withAuth(async ({ env }) => {
  if (!env.DB) return new Response('DB not configured', { status: 500 });

  const result = await env.DB.prepare(
    `SELECT l.id, l.created_at, l.name, l.company, l.email, l.phone, l.website, l.message,
            l.desired_timing, l.budget_range, l.source, l.status, l.diagnostic_session_id,
            s.primary_result, s.secondary_result, s.recommended_service, s.confidence, s.route
     FROM leads l LEFT JOIN diagnostic_sessions s ON s.id = l.diagnostic_session_id
     ORDER BY l.id DESC`
  ).all();

  const header = ['id', 'created_at', 'name', 'company', 'email', 'phone', 'website', 'message',
    'timing', 'budget', 'source', 'status', 'session_id', 'primary', 'secondary', 'recommended', 'confidence', 'route'];

  const lines = [header.join(';')];
  (result.results || []).forEach((row) => {
    lines.push([
      row.id, row.created_at, row.name, row.company, row.email, row.phone, row.website, row.message,
      row.desired_timing, row.budget_range, row.source, row.status, row.diagnostic_session_id,
      row.primary_result, row.secondary_result, row.recommended_service, row.confidence, row.route
    ].map(csvCell).join(';'));
  });

  const body = '\uFEFF' + lines.join('\r\n');
  return new Response(body, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="jakubdigital-poptavky-${new Date().toISOString().slice(0, 10)}.csv"`,
      'cache-control': 'no-store'
    }
  });
});

export async function onRequest(context) {
  return context.request.method === 'GET' ? onRequestGet(context) : METHOD_NOT_ALLOWED();
}
