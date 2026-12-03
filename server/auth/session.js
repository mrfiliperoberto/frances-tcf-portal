/**
 * Single-user access control for the deployed app.
 *
 * The owner sets APP_PASSWORD in the Vercel project settings. Logging in with it sets an
 * HttpOnly cookie that holds a signed timestamp (no data). The signing key is derived from the
 * password, so changing the password signs every device out.
 *
 * Without APP_PASSWORD (local dev, desktop app's own server) the open endpoints (jobs, TTS) stay
 * open, and the private ones (sync, Gemini) answer 503.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'portal_session';
/** Browsers cap cookie lifetime at 400 days; the session lasts as long as that. */
export const SESSION_MAX_AGE_S = 400 * 24 * 60 * 60;
const TOKEN_VERSION = 'v1';

export function getAppPassword(env = process.env) {
  const value = env.APP_PASSWORD;
  return typeof value === 'string' && value.length > 0 ? value : '';
}

export function isAuthConfigured(env = process.env) {
  return getAppPassword(env).length > 0;
}

function signingKey(password) {
  return createHmac('sha256', 'portal-session-key').update(password).digest();
}

function sign(payload, password) {
  return createHmac('sha256', signingKey(password)).update(payload).digest('base64url');
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Constant-time password check (lengths are hashed first so they do not leak). */
export function passwordMatches(candidate, password) {
  if (!password || typeof candidate !== 'string') return false;
  const hash = (text) => createHmac('sha256', 'portal-password').update(text).digest();
  return timingSafeEqual(hash(candidate), hash(password));
}

export function createSessionToken(password, now = Date.now()) {
  const payload = `${TOKEN_VERSION}.${now}`;
  return `${payload}.${sign(payload, password)}`;
}

export function verifySessionToken(token, password, now = Date.now()) {
  if (!password || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== TOKEN_VERSION) return false;
  const issuedAt = Number(parts[1]);
  if (!Number.isFinite(issuedAt) || issuedAt > now + 60_000) return false;
  if (now - issuedAt > SESSION_MAX_AGE_S * 1000) return false;
  return safeEqual(parts[2], sign(`${parts[0]}.${parts[1]}`, password));
}

export function parseCookies(header) {
  const cookies = {};
  String(header || '')
    .split(';')
    .forEach((part) => {
      const index = part.indexOf('=');
      if (index < 0) return;
      const name = part.slice(0, index).trim();
      if (!name) return;
      try {
        cookies[name] = decodeURIComponent(part.slice(index + 1).trim());
      } catch {
        cookies[name] = part.slice(index + 1).trim();
      }
    });
  return cookies;
}

export function sessionCookie(token) {
  return `${SESSION_COOKIE}=${token}; Path=/; Max-Age=${SESSION_MAX_AGE_S}; HttpOnly; Secure; SameSite=Lax`;
}

export function clearedSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}

export function hasValidSession(req, env = process.env, now = Date.now()) {
  const password = getAppPassword(env);
  if (!password) return false;
  const token = parseCookies(req?.headers?.cookie)[SESSION_COOKIE];
  return verifySessionToken(token, password, now);
}

export function sendJson(res, status, body, headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  Object.entries(headers).forEach(([name, value]) => res.setHeader(name, value));
  res.end(JSON.stringify(body));
}

/**
 * For endpoints that hold private data (sync, Gemini): needs APP_PASSWORD and a valid session.
 * Sends the error response and returns false when access is denied.
 */
export function requirePrivateSession(req, res, env = process.env) {
  if (!isAuthConfigured(env)) {
    sendJson(res, 503, { error: 'auth-not-configured', message: 'Defina APP_PASSWORD no servidor para usar este recurso.' });
    return false;
  }
  if (!hasValidSession(req, env)) {
    sendJson(res, 401, { error: 'unauthorized', message: 'Entre com a sua senha.' });
    return false;
  }
  return true;
}

/**
 * For endpoints that are open when the app has no password (jobs, TTS): once APP_PASSWORD is
 * set they need a session too. Returns false (after answering 401) when access is denied.
 */
export function requireSessionIfConfigured(req, res, env = process.env) {
  if (!isAuthConfigured(env)) return true;
  if (hasValidSession(req, env)) return true;
  sendJson(res, 401, { error: 'unauthorized', message: 'Entre com a sua senha.' });
  return false;
}

/** Reads a JSON body (Vercel may have parsed it already). Rejects bodies over `limit` bytes. */
export async function readJsonBody(req, limit = 4 * 1024 * 1024) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') return JSON.parse(req.body || 'null');
    if (Buffer.isBuffer(req.body)) return JSON.parse(req.body.toString('utf-8') || 'null');
    return req.body;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) {
      const err = new Error('Corpo da requisição grande demais.');
      err.status = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf-8');
  return text ? JSON.parse(text) : null;
}

/** Client address for rate limiting (Vercel sets x-forwarded-for). */
export function clientIp(req) {
  const forwarded = String(req?.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  return forwarded || req?.socket?.remoteAddress || 'unknown';
}
