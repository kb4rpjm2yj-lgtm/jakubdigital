// Sdílené pomocníky pro administraci (Cloudflare Pages Functions).
// Bezpečnost: heslo je v D1 jen jako SHA-256(sůl + heslo), relace je HMAC podepsaná cookie.

export const json = (body, status = 200, extraHeaders = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...extraHeaders
    }
  });

export const COOKIE_NAME = 'jd_admin';
export const SESSION_TTL = 60 * 60 * 12; // 12 hodin

const enc = new TextEncoder();

function toHex(buffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256(text) {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return toHex(digest);
}

async function hmac(secret, message) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return toHex(signature);
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function getSetting(env, key) {
  if (!env.DB) return null;
  try {
    const row = await env.DB.prepare('SELECT value FROM admin_settings WHERE key = ?1').bind(key).first();
    return row ? row.value : null;
  } catch (error) {
    return null;
  }
}

export async function verifyPassword(env, password) {
  if (!env.DB || typeof password !== 'string' || !password) return false;
  const salt = await getSetting(env, 'admin_salt');
  const hash = await getSetting(env, 'admin_hash');
  if (!salt || !hash) return false;
  const candidate = await sha256(salt + password);
  return safeEqual(candidate, hash);
}

export async function createSessionToken(env) {
  const secret = await getSetting(env, 'session_secret');
  if (!secret) return null;
  const expires = Math.floor(Date.now() / 1000) + SESSION_TTL;
  const signature = await hmac(secret, 'admin:' + expires);
  return `${expires}.${signature}`;
}

export async function isValidSession(request, env) {
  const cookie = request.headers.get('cookie') || '';
  const match = cookie.match(new RegExp('(?:^|;\\s*)' + COOKIE_NAME + '=([^;]+)'));
  if (!match) return false;
  const [expiresRaw, signature] = decodeURIComponent(match[1]).split('.');
  const expires = Number(expiresRaw);
  if (!expires || !signature || expires < Math.floor(Date.now() / 1000)) return false;
  const secret = await getSetting(env, 'session_secret');
  if (!secret) return false;
  const expected = await hmac(secret, 'admin:' + expires);
  return safeEqual(expected, signature);
}

export function sessionCookie(token) {
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_TTL}`;
}

export function clearCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

// Obalí handler kontrolou přihlášení.
export function withAuth(handler) {
  return async (context) => {
    if (!(await isValidSession(context.request, context.env))) {
      return json({ ok: false, error: 'unauthorized' }, 401);
    }
    return handler(context);
  };
}

export const METHOD_NOT_ALLOWED = () => json({ ok: false, error: 'method_not_allowed' }, 405);
