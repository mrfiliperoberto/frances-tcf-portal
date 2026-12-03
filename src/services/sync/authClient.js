/**
 * Talks to /api/auth: is there a password, is this device signed in, what the server offers.
 * The last answer is kept in localStorage so the app knows, even offline, whether the Gemini key
 * lives on the server.
 */
export const AUTH_ENDPOINT = '/api/auth';
export const SERVER_FEATURES_KEY = 'portal_server_features';
const STATUS_TIMEOUT_MS = 6000;

export function cachedServerStatus() {
  try {
    return JSON.parse(localStorage.getItem(SERVER_FEATURES_KEY) || 'null');
  } catch {
    return null;
  }
}

function remember(status) {
  try {
    localStorage.setItem(SERVER_FEATURES_KEY, JSON.stringify(status));
  } catch {
    // only a hint for the next start
  }
}

/** True when Gemini calls should go through /api/gemini (signed in and key on the server). */
export function serverGeminiAvailable() {
  const status = cachedServerStatus();
  return Boolean(status?.authenticated && status?.features?.gemini);
}

/**
 * Returns { reachable: false } when the server can't be asked (offline, plain static host),
 * otherwise { reachable: true, configured, authenticated, features }.
 */
export async function fetchSessionStatus({ fetchImpl = fetch } = {}) {
  try {
    const res = await fetchImpl(AUTH_ENDPOINT, {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
      signal: typeof AbortSignal?.timeout === 'function' ? AbortSignal.timeout(STATUS_TIMEOUT_MS) : undefined
    });
    if (!res.ok || !(res.headers.get('content-type') || '').includes('application/json')) return { reachable: false };
    const body = await res.json();
    const status = {
      reachable: true,
      configured: Boolean(body.configured),
      authenticated: Boolean(body.authenticated),
      features: { sync: Boolean(body.features?.sync), gemini: Boolean(body.features?.gemini) },
      remote: body.remote ?? null
    };
    remember(status);
    return status;
  } catch {
    return { reachable: false };
  }
}

async function post(body, fetchImpl) {
  const res = await fetchImpl(AUTH_ENDPOINT, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

/** Signs this device in. Throws an Error with a Portuguese message when it fails. */
export async function login(password, { fetchImpl = fetch } = {}) {
  let result;
  try {
    result = await post({ action: 'login', password }, fetchImpl);
  } catch {
    throw new Error('Sem conexão com o servidor. Verifique a internet.');
  }
  if (!result.res.ok) throw new Error(result.data?.message || `Não foi possível entrar (HTTP ${result.res.status}).`);
  const status = await fetchSessionStatus({ fetchImpl });
  return status.reachable ? status : { reachable: true, configured: true, authenticated: true, features: result.data?.features || {} };
}

export async function logout({ fetchImpl = fetch } = {}) {
  try {
    await post({ action: 'logout' }, fetchImpl);
  } finally {
    remember({ ...(cachedServerStatus() || {}), authenticated: false });
  }
}
