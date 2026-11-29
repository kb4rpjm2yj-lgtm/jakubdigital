// Dočasný diagnostický endpoint — ověří zápis do D1 a vrátí chybu.
import { json, withAuth } from './_auth.js';
import { saveLead } from '../_diag-store.js';

export const onRequestGet = withAuth(async ({ env }) => {
  const out = { hasDB: Boolean(env.DB) };
  try {
    const ok = await saveLead(env, {
      name: 'Debug', email: 'debug@example.com', company: '', phone: '', websiteUrl: '',
      message: 'debug', timing: '', budget: '', source: '', diagnostic: { sessionId: 'debug-session' }
    });
    out.saved = ok;
    const row = await env.DB.prepare('SELECT COUNT(*) AS pocet FROM leads').first();
    out.count = row;
  } catch (error) {
    out.error = String(error && error.message || error);
    out.stack = String(error && error.stack || '').slice(0, 400);
  }
  return json(out);
});
