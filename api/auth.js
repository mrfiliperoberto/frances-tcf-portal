/**
 * /api/auth — the owner's login.
 *
 * GET  → { configured, authenticated, features: { sync, gemini } }
 * POST { action: 'login', password } → sets the session cookie
 * POST { action: 'logout' }          → clears it
 *
 * Failed logins are counted per IP in Redis: after MAX_FAILED_LOGINS in LOCKOUT_SECONDS the
 * endpoint answers 429 until the window ends.
 */
import {
  isAuthConfigured,
  getAppPassword,
  passwordMatches,
  createSessionToken,
  sessionCookie,
  clearedSessionCookie,
  hasValidSession,
  readJsonBody,
  sendJson,
  clientIp
} from '../server/auth/session.js';
import { getStoreClient, isStoreConfigured } from '../server/store/redis.js';

export const MAX_FAILED_LOGINS = 10;
export const LOCKOUT_SECONDS = 15 * 60;
const FAILED_DELAY_MS = 600;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function sessionStatus(req, env = process.env) {
  return {
    configured: isAuthConfigured(env),
    authenticated: hasValidSession(req, env),
    features: {
      sync: isStoreConfigured(env),
      gemini: Boolean(env.GEMINI_API_KEY)
    }
  };
}

export function createAuthHandler({ env = process.env, store = undefined, delayMs = FAILED_DELAY_MS } = {}) {
  return async function authHandler(req, res) {
    if (req.method === 'GET' || req.method === 'HEAD') {
      sendJson(res, 200, sessionStatus(req, env));
      return;
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      sendJson(res, 405, { error: 'method-not-allowed' });
      return;
    }

    let body;
    try {
      body = (await readJsonBody(req, 16 * 1024)) || {};
    } catch {
      sendJson(res, 400, { error: 'bad-request' });
      return;
    }

    if (body.action === 'logout') {
      sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearedSessionCookie() });
      return;
    }
    if (body.action !== 'login') {
      sendJson(res, 400, { error: 'bad-request' });
      return;
    }
    if (!isAuthConfigured(env)) {
      sendJson(res, 503, { error: 'auth-not-configured', message: 'Defina APP_PASSWORD nas variáveis do projeto na Vercel.' });
      return;
    }

    const client = store === undefined ? getStoreClient(env) : store;
    const failKey = `portal:login-fail:${clientIp(req)}`;
    if (client) {
      const [failures] = await client.pipeline([['GET', failKey]]);
      if (Number(failures) >= MAX_FAILED_LOGINS) {
        sendJson(res, 429, { error: 'too-many-attempts', message: 'Muitas tentativas. Espere 15 minutos.' });
        return;
      }
    }

    const password = getAppPassword(env);
    if (!passwordMatches(String(body.password || ''), password)) {
      if (client) await client.pipeline([['INCR', failKey], ['EXPIRE', failKey, LOCKOUT_SECONDS]]);
      if (delayMs > 0) await wait(delayMs);
      sendJson(res, 401, { error: 'wrong-password', message: 'Senha incorreta.' });
      return;
    }

    if (client) await client.pipeline([['DEL', failKey]]);
    sendJson(res, 200, { ok: true, ...sessionStatus(req, env), authenticated: true }, { 'Set-Cookie': sessionCookie(createSessionToken(password)) });
  };
}

const handler = createAuthHandler();
export default handler;
