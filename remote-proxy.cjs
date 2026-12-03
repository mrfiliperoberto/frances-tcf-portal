/**
 * Desktop app (server-local.cjs): forwards login, sync and Gemini calls to the deployed site,
 * so the computer shares the same account and cloud progress as the phone.
 *
 * The site's address comes from PORTAL_REMOTE_URL in .env (e.g. https://your-app.vercel.app).
 * It is never committed. Cookies pass through untouched: the session cookie set by the site is
 * stored by the browser for localhost and sent back on the next call.
 */
const https = require('https');

const PROXIED_PATHS = ['/api/auth', '/api/sync', '/api/gemini'];
const FORWARDED_REQUEST_HEADERS = ['accept', 'content-type', 'content-length', 'cookie'];
const FORWARDED_RESPONSE_HEADERS = ['content-type', 'set-cookie', 'cache-control'];
const TIMEOUT_MS = 300000;

/** Returns the site's origin (https only, no path), or null when the value is not usable. */
function parseRemoteBase(value) {
  if (!value || typeof value !== 'string') return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    return url.origin;
  } catch {
    return null;
  }
}

function isProxiedPath(pathname) {
  return PROXIED_PATHS.includes(pathname);
}

/** What /api/auth answers when the desktop has no site configured: the app runs local-only. */
function localOnlyStatus() {
  return { configured: false, authenticated: false, features: { sync: false, gemini: false }, remote: null };
}

function forward(req, res, remoteBase) {
  const target = new URL(req.url, remoteBase);
  const headers = {};
  FORWARDED_REQUEST_HEADERS.forEach((name) => {
    if (req.headers[name] !== undefined) headers[name] = req.headers[name];
  });
  const upstream = https.request(
    target,
    { method: req.method, headers, timeout: TIMEOUT_MS },
    (upstreamRes) => {
      const out = {};
      FORWARDED_RESPONSE_HEADERS.forEach((name) => {
        if (upstreamRes.headers[name] !== undefined) out[name] = upstreamRes.headers[name];
      });
      res.writeHead(upstreamRes.statusCode || 502, out);
      upstreamRes.pipe(res);
    }
  );
  upstream.on('timeout', () => upstream.destroy(new Error('timeout')));
  upstream.on('error', () => {
    if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'remote-unreachable', message: 'Não foi possível falar com o site na internet.' }));
  });
  req.pipe(upstream);
}

/** Handles the request when its path is one of the proxied ones. Returns true if handled. */
function handleRemoteProxy(req, res, pathname, remoteBase) {
  if (!isProxiedPath(pathname)) return false;
  if (!remoteBase) {
    const body = pathname === '/api/auth' && req.method === 'GET'
      ? localOnlyStatus()
      : { error: 'remote-not-configured', message: 'Defina PORTAL_REMOTE_URL no .env do app desktop.' };
    res.writeHead(pathname === '/api/auth' && req.method === 'GET' ? 200 : 503, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    res.end(JSON.stringify(body));
    return true;
  }
  forward(req, res, remoteBase);
  return true;
}

module.exports = { parseRemoteBase, isProxiedPath, localOnlyStatus, handleRemoteProxy, PROXIED_PATHS };
