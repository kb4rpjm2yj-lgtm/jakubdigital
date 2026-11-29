// Cloudflare Pages Function — kontaktní formulář.
// Odešle e-mail přes iCloud SMTP (smtp.mail.me.com:587, STARTTLS) přímo na CONTACT_TO.
// Přihlašovací údaje jsou v Pages env: SMTP_USER, SMTP_PASS; adresy CONTACT_TO, CONTACT_FROM.

import { connect } from 'cloudflare:sockets';
import { saveLead, saveSession } from './_diag-store.js';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff'
    }
  });

const clean = (v, max) => String(v ?? '').replace(/[\u0000\r\n]/g, ' ').trim().slice(0, max);
const b64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));

function responseReader(socket) {
  const reader = socket.readable.getReader();
  const decoder = new TextDecoder();
  return {
    async read(timeout = 10000) {
      let buffer = '';
      const deadline = Date.now() + timeout;
      while (Date.now() < deadline) {
        const left = Math.max(1, deadline - Date.now());
        const result = await Promise.race([
          reader.read(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('smtp_timeout')), left))
        ]);
        if (result.done) break;
        buffer += decoder.decode(result.value, { stream: true });
        if (/(^|\r?\n)\d{3} /.test(buffer)) return buffer;
      }
      throw new Error('smtp_timeout');
    },
    release() {
      try { reader.releaseLock(); } catch {}
    }
  };
}

async function sendCommand(writer, read, command, expect) {
  await writer.write(new TextEncoder().encode(command + '\r\n'));
  const res = await read();
  if (expect && !res.startsWith(expect)) {
    throw new Error('smtp_unexpected:' + res.slice(0, 80));
  }
  return res;
}


// Diagnostická hra: stručný, bezpečně omezený souhrn do e-mailu.
function formatDiagnostic(d) {
  if (!d || typeof d !== 'object') return '';
  const num = (v) => Number.isFinite(Number(v)) ? Number(v) : 0;
  const answers = Array.isArray(d.answers)
    ? d.answers.slice(0, 6).map((a) => `  - Otázka ${num(a.question)} (${clean(a.key, 2)}): ${clean(a.answer, 220)}`).join('\r\n')
    : '';
  const scores = d.scores && typeof d.scores === 'object'
    ? Object.entries(d.scores).slice(0, 10).map(([k, v]) => `${clean(k, 24)}=${num(v)}`).join(', ')
    : '';
  return [
    '',
    '--- 30SEKUNDOVÁ VÝZVA ---',
    `Relace: ${clean(d.sessionId, 60)}`,
    `Test: v${clean(d.version, 10)} · dokončeno: ${d.completed ? 'ano' : 'ne'} · odpovědí: ${num(d.answered)}/4 · čas: ${num(d.durationSec)} s · ${d.noTimer ? 'bez časomíry' : 's časomírou'}`,
    `Hlavní oblast: ${clean(d.primary, 30)}${d.secondary ? ' / ' + clean(d.secondary, 30) : ''}`,
    `Doporučená služba: ${clean(d.recommendedService, 120)}`,
    `Jistota: ${num(d.confidence)} % · rozsah: ${clean(d.scope, 60) || '—'} · překážka: ${clean(d.barrier, 30) || '—'}`,
    `První krok: ${clean(d.firstStep, 160) || '—'}`,
    `Průměrná doba odpovědi: ${num(d.avgLatencyMs)} ms`,
    `Skóre: ${scores || '—'}`,
    'Odpovědi:',
    answers || '  (žádné)'
  ].join('\r\n');
}

async function sendMail(env, data) {
  const user = env.SMTP_USER;
  const pass = env.SMTP_PASS;
  const to = env.CONTACT_TO || 'jakub@jakubdigital.cz';
  const from = env.CONTACT_FROM || `Jakub Digital <${user}>`;
  if (!user || !pass) throw new Error('smtp_not_configured');

  let socket = connect({ hostname: 'smtp.mail.me.com', port: 587 }, { secureTransport: 'starttls' });
  try {
    let stream = responseReader(socket);
    let writer = socket.writable.getWriter();
    await stream.read(); // 220
    await sendCommand(writer, stream.read, 'EHLO jakubdigital.cz', '250');
    await sendCommand(writer, stream.read, 'STARTTLS', '220');

    stream.release();
    try { writer.releaseLock(); } catch {}
    socket = socket.startTls();
    stream = responseReader(socket);
    writer = socket.writable.getWriter();
    await sendCommand(writer, stream.read, 'EHLO jakubdigital.cz', '250');
    await sendCommand(writer, stream.read, 'AUTH LOGIN', '334');
    await sendCommand(writer, stream.read, b64(user), '334');
    await sendCommand(writer, stream.read, b64(pass), '235');

    await sendCommand(writer, stream.read, `MAIL FROM:<${user}>`, '250');
    await sendCommand(writer, stream.read, `RCPT TO:<${to}>`, '250');
    await sendCommand(writer, stream.read, 'DATA', '354');

    const subject = `Poptávka z jakubdigital.cz — ${data.name}${data.company ? " (" + data.company + ")" : ""}`;
    const headers = [
      `From: ${from}`,
      `To: ${to}`,
      `Reply-To: ${data.email}`,
      `Subject: =?UTF-8?B?${b64(subject)}?=`,
      `Date: ${new Date().toUTCString()}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: 8bit'
    ].join('\r\n');
    const body = [
      'NOVÁ POPTÁVKA Z WEBU JAKUBDIGITAL.CZ',
      '===================================',
      '',
      `Typ zákazníka / projektu: ${data.segment}`,
      `Oblasti zájmu: ${data.services}`,
      '',
      'Co potřebuje vyřešit:',
      data.message,
      '',
      `Termín: ${data.timing}`,
      `Rozpočet: ${data.budget}`,
      `Zdroj (odkud přišel): ${data.source}`,
      `Souhlas se zpracováním údajů: ${data.consent}`,
      data.diagnosticText || '',
      '',
      '--- KONTAKT ---',
      `Jméno: ${data.name}`,
      `Firma / organizace: ${data.company}`,
      `E-mail: ${data.email}`,
      `Telefon: ${data.phone}`,
      `Web: ${data.websiteUrl}`,
      '',
      `Odesláno: ${new Date().toLocaleString('cs-CZ', { timeZone: 'Europe/Prague' })} (Europe/Prague)`,
      'Odesláno z formuláře na jakubdigital.cz'
    ].join('\r\n');
    const raw = (headers + '\r\n\r\n' + body)
      .split('\r\n')
      .map((line) => (line.startsWith('.') ? '.' + line : line))
      .join('\r\n');
    await writer.write(new TextEncoder().encode(raw + '\r\n.\r\n'));
    const done = await stream.read();
    if (!done.startsWith('250')) throw new Error('smtp_data_failed');
    await sendCommand(writer, stream.read, 'QUIT', '221').catch(() => {});
    try { await writer.close(); } catch {}
    try { await socket.close(); } catch {}
  } catch (err) {
    try { await socket.close(); } catch {}
    throw err;
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const len = Number(request.headers.get('content-length') || 0);
  if (len > 20000) return json({ ok: false, error: 'too_large' }, 413);

  const origin = request.headers.get('origin') || '';
  const allowed = ['https://jakubdigital.cz', 'https://www.jakubdigital.cz'];
  if (origin && !allowed.includes(origin) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    return json({ ok: false, error: 'forbidden' }, 403);
  }

  let payload;
  try {
    const ct = request.headers.get('content-type') || '';
    if (ct.includes('application/json')) payload = await request.json();
    else payload = Object.fromEntries((await request.formData()).entries());
  } catch {
    return json({ ok: false, error: 'invalid_body' }, 400);
  }

  const name = clean(payload.name, 80);
  const email = clean(payload.email, 120);
  const company = clean(payload.company, 120);
  const phone = clean(payload.phone, 40);
  const segment = clean(payload.segment, 120);
  const timing = clean(payload.timing, 80);
  const budget = clean(payload.budget, 80);
  const source = clean(payload.source, 80);
  const consent = clean(payload.consent, 10);
  const websiteUrl = clean(payload.websiteUrl, 200);
  const diagnosticText = formatDiagnostic(payload.diagnostic);
  const services = Array.isArray(payload.services)
    ? payload.services.map((v) => clean(v, 80)).filter(Boolean).slice(0, 10).join(', ')
    : clean(payload.services, 400);
  const message = String(payload.message ?? '').replace(/\u0000/g, '').trim().slice(0, 5000) || '(bez doplňujícího popisu)';
  const honey = clean(payload.website, 200);
  if (honey) return json({ ok: true });
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return json({ ok: false, error: 'validation' }, 400);
  }
  if (consent !== 'ano') return json({ ok: false, error: 'consent' }, 400);

  // Jednoduchý rate limit proti burstům (per IP, 60 s).
  try {
    const ip = request.headers.get('cf-connecting-ip');
    if (ip && typeof caches !== 'undefined' && caches.default) {
      const key = new Request(`https://rate.jakubdigital.cz/${encodeURIComponent(ip)}`);
      if (await caches.default.match(key)) return json({ ok: false, error: 'rate_limited' }, 429);
      await caches.default.put(key, new Response('1', { headers: { 'cache-control': 'max-age=60' } }));
    }
  } catch {}

  try {
    await sendMail(env, { name, email, company, phone, websiteUrl, segment, timing, budget, source, consent, services, message, diagnosticText });

    // Uložení do D1 (nikdy nesmí rozbít odeslání e-mailu.)
    try {
      const diagnostic = payload.diagnostic && typeof payload.diagnostic === 'object' ? payload.diagnostic : null;
      if (diagnostic) await saveSession(env, diagnostic, source || null);
      globalThis.__dbMarker = await saveLead(env, { name, email, company, phone, websiteUrl, message, timing, budget, source, diagnostic });
    } catch (dbError) {
      console.error('db store failed', dbError && dbError.message);
      try { await env.DB.prepare('INSERT INTO debug_logs (message) VALUES (?1)').bind(String(dbError && dbError.message || dbError).slice(0, 500)).run(); } catch (e) {}
    }

    return json({ ok: true });
  } catch (err) {
    console.error('contact send failed', err && err.message);
    return json({ ok: false, error: 'send_failed' }, 502);
  }
}
