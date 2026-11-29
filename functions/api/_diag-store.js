// Ukládání diagnostických relací a poptávek do D1.
// Všechna volání jsou v try/catch na straně volajícího – databáze nesmí rozbít odeslání poptávky.

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

function safeJson(value, max = 12000) {
  try {
    const text = JSON.stringify(value ?? null);
    return text && text.length > max ? null : text;
  } catch (error) {
    return null;
  }
}

export async function saveSession(env, diagnostic, campaignSource = null) {
  if (!env || !env.DB || !diagnostic) return false;
  const id = clean(diagnostic.sessionId, 80);
  if (!id) return false;
  try {
    await env.DB.prepare(
      `INSERT INTO diagnostic_sessions
        (id, started_at, completed_at, test_version, mode, status, answered, duration_sec, answers, scores, constructs, confidence, route, primary_result, secondary_result, recommended_service, campaign_source)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17)
       ON CONFLICT(id) DO UPDATE SET
         completed_at = excluded.completed_at,
         status = excluded.status,
         answered = excluded.answered,
         duration_sec = excluded.duration_sec,
         answers = excluded.answers,
         scores = excluded.scores,
         constructs = excluded.constructs,
         confidence = excluded.confidence,
         route = excluded.route,
         primary_result = excluded.primary_result,
         secondary_result = excluded.secondary_result,
         recommended_service = excluded.recommended_service,
         campaign_source = COALESCE(excluded.campaign_source, diagnostic_sessions.campaign_source)`
    ).bind(
      id,
      clean(diagnostic.startedAt, 40) || null,
      clean(diagnostic.completedAt, 40) || null,
      clean(diagnostic.version, 16) || null,
      clean(diagnostic.mode, 16) || null,
      diagnostic.completed ? 'completed' : 'partial',
      Number(diagnostic.answered) || 0,
      Number(diagnostic.durationSec) || 0,
      safeJson(diagnostic.answers),
      safeJson(diagnostic.scores),
      safeJson(diagnostic.constructs),
      Number(diagnostic.confidence) || 0,
      clean(diagnostic.route, 20) || null,
      clean(diagnostic.primary, 30) || null,
      clean(diagnostic.secondary, 30) || null,
      clean(diagnostic.recommendedService, 120) || null,
      clean(campaignSource, 200) || null
    ).run();
    return true;
  } catch (error) {
    console.error('saveSession failed', error && error.message);
    return false;
  }
}

export async function saveLead(env, data) {
  if (!env || !env.DB) return false;
  try {
    const result = await env.DB.prepare(
      `INSERT INTO leads
        (name, company, email, phone, website, message, desired_timing, budget_range, source, privacy_notice_version, diagnostic_session_id, status)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, 'new')`
    ).bind(
      clean(data.name, 120),
      clean(data.company, 160) || null,
      clean(data.email, 160),
      clean(data.phone, 40) || null,
      clean(data.websiteUrl, 200) || null,
      String(data.message ?? '').slice(0, 5000),
      clean(data.timing, 80) || null,
      clean(data.budget, 80) || null,
      clean(data.source, 80) || null,
      '2026-11-29',
      clean(data.diagnostic?.sessionId, 80) || null
    ).run();
    return result && result.success !== false;
  } catch (error) {
    console.error('saveLead failed', error && error.message);
    try {
      await env.DB.prepare('INSERT INTO debug_logs (message) VALUES (?1)')
        .bind('saveLead: ' + String(error && error.message || error).slice(0, 400))
        .run();
    } catch (e) {}
    return false;
  }
}
