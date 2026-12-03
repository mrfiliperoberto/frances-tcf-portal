import { describe, it, expect, vi } from 'vitest';
import {
  createSessionToken,
  verifySessionToken,
  passwordMatches,
  parseCookies,
  sessionCookie,
  SESSION_COOKIE,
  SESSION_MAX_AGE_S,
  readJsonBody
} from '../server/auth/session.js';
import { createMemoryClient, getRedisConfig, createUpstashClient } from '../server/store/redis.js';
import { pushRecords, pullRecords, validateRecord, SyncInputError } from '../server/sync/syncStore.js';
import { createAuthHandler, MAX_FAILED_LOGINS } from '../api/auth.js';
import { createSyncHandler } from '../api/sync.js';
import { createGeminiHandler } from '../api/gemini.js';
import ttsHandler from '../api/tts.js';
import { createJobsHandler } from '../api/jobs.js';
import remoteProxy from '../remote-proxy.cjs';

const PASSWORD = 'correct horse battery staple';
const ENV = { APP_PASSWORD: PASSWORD, PORTAL_MEMORY_STORE: '1', GEMINI_API_KEY: 'AIzaSyTEST_SERVER_KEY_1234567890' };

function fakeRes() {
  return {
    statusCode: 0,
    headers: {},
    body: undefined,
    headersSent: false,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    end(body) {
      this.body = body;
      this.headersSent = true;
    },
    json() {
      return JSON.parse(this.body);
    }
  };
}

const req = ({ method = 'GET', url = '/', cookie = '', body, ip = '1.2.3.4' } = {}) => ({
  method,
  url,
  headers: { cookie, 'x-forwarded-for': ip },
  body
});

const sessionHeader = (password = PASSWORD, now = Date.now()) => `${SESSION_COOKIE}=${createSessionToken(password, now)}`;

describe('session tokens', () => {
  it('accepts its own token and rejects tampering, other passwords and old tokens', () => {
    const now = Date.UTC(2026, 11, 2);
    const token = createSessionToken(PASSWORD, now);
    expect(verifySessionToken(token, PASSWORD, now + 1000)).toBe(true);
    expect(verifySessionToken(token, 'another password', now)).toBe(false);
    expect(verifySessionToken(token.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A')), PASSWORD, now)).toBe(false);
    expect(verifySessionToken(`v1.${now + 5}.${token.split('.')[2]}`, PASSWORD, now)).toBe(false);
    expect(verifySessionToken(token, PASSWORD, now + (SESSION_MAX_AGE_S + 1) * 1000)).toBe(false);
    expect(verifySessionToken('', PASSWORD, now)).toBe(false);
    expect(verifySessionToken(token, '', now)).toBe(false);
  });

  it('compares passwords and parses cookies', () => {
    expect(passwordMatches(PASSWORD, PASSWORD)).toBe(true);
    expect(passwordMatches('wrong', PASSWORD)).toBe(false);
    expect(passwordMatches(PASSWORD, '')).toBe(false);
    expect(parseCookies('a=1; portal_session=v1.2.x%3D; b')).toEqual({ a: '1', portal_session: 'v1.2.x=' });
    expect(sessionCookie('tok')).toMatch(/HttpOnly; Secure; SameSite=Lax/);
  });

  it('reads JSON bodies from a stream and refuses big ones', async () => {
    const stream = (text) => ({ body: undefined, async *[Symbol.asyncIterator]() { yield Buffer.from(text); } });
    await expect(readJsonBody(stream('{"a":1}'))).resolves.toEqual({ a: 1 });
    await expect(readJsonBody(stream('x'.repeat(50)), 10)).rejects.toMatchObject({ status: 413 });
    await expect(readJsonBody({ body: { b: 2 } })).resolves.toEqual({ b: 2 });
  });
});

describe('/api/auth', () => {
  it('reports the status and signs in with the right password', async () => {
    const handler = createAuthHandler({ env: ENV, store: createMemoryClient(), delayMs: 0 });
    let res = fakeRes();
    await handler(req(), res);
    expect(res.json()).toEqual({ configured: true, authenticated: false, features: { sync: true, gemini: true } });

    res = fakeRes();
    await handler(req({ method: 'POST', body: { action: 'login', password: PASSWORD } }), res);
    expect(res.statusCode).toBe(200);
    const cookie = res.headers['set-cookie'].split(';')[0];
    expect(cookie.startsWith(`${SESSION_COOKIE}=v1.`)).toBe(true);

    res = fakeRes();
    await handler(req({ cookie }), res);
    expect(res.json().authenticated).toBe(true);

    res = fakeRes();
    await handler(req({ method: 'POST', body: { action: 'logout' } }), res);
    expect(res.headers['set-cookie']).toMatch(/Max-Age=0/);
  });

  it('locks an address out after too many wrong passwords', async () => {
    const handler = createAuthHandler({ env: ENV, store: createMemoryClient(), delayMs: 0 });
    for (let i = 0; i < MAX_FAILED_LOGINS; i += 1) {
      const res = fakeRes();
      await handler(req({ method: 'POST', body: { action: 'login', password: 'nope' } }), res);
      expect(res.statusCode).toBe(401);
    }
    const blocked = fakeRes();
    await handler(req({ method: 'POST', body: { action: 'login', password: PASSWORD } }), blocked);
    expect(blocked.statusCode).toBe(429);
    const otherIp = fakeRes();
    await handler(req({ method: 'POST', body: { action: 'login', password: PASSWORD }, ip: '9.9.9.9' }), otherIp);
    expect(otherIp.statusCode).toBe(200);
  });

  it('refuses to log in when the server has no password', async () => {
    const handler = createAuthHandler({ env: {}, store: null, delayMs: 0 });
    const res = fakeRes();
    await handler(req({ method: 'POST', body: { action: 'login', password: 'x' } }), res);
    expect(res.statusCode).toBe(503);
  });
});

describe('sync store (last write wins)', () => {
  const rec = (key, mtime, data = { v: key }, extra = {}) => ({ table: 'flashcards', key, mtime, data, ...extra });

  it('keeps the newest copy, reports stale pushes and pages by cursor', async () => {
    const client = createMemoryClient();
    expect(await pushRecords(client, [rec(1, 100), rec(2, 100), rec(1, 150, { v: 'newer in batch' })])).toMatchObject({ accepted: 2, stale: [] });
    const stale = await pushRecords(client, [rec(1, 120, { v: 'old' }), rec(3, 50)]);
    expect(stale.accepted).toBe(1);
    expect(stale.stale).toEqual([{ table: 'flashcards', key: 1 }]);

    const page1 = await pullRecords(client, { since: 0, limit: 2 });
    expect(page1.records.map((r) => r.key)).toEqual([1, 2]);
    expect(page1.records[0].data).toEqual({ v: 'newer in batch' });
    expect(page1.more).toBe(true);
    const page2 = await pullRecords(client, { since: page1.cursor, limit: 2 });
    expect(page2.records.map((r) => r.key)).toEqual([3]);
    expect(page2.more).toBe(false);
    const empty = await pullRecords(client, { since: page2.cursor });
    expect(empty).toEqual({ records: [], cursor: page2.cursor, more: false });

    // an update moves the record to the end of the log
    await pushRecords(client, [rec(2, 300, { v: 'edited' })]);
    const after = await pullRecords(client, { since: page2.cursor });
    expect(after.records).toHaveLength(1);
    expect(after.records[0]).toMatchObject({ key: 2, mtime: 300, data: { v: 'edited' } });
  });

  it('stores deletions as tombstones and stops a page at the byte budget', async () => {
    const client = createMemoryClient();
    await pushRecords(client, [rec('a', 10, { blob: 'x'.repeat(500) }), rec('b', 10, { blob: 'y'.repeat(500) })]);
    await pushRecords(client, [{ table: 'flashcards', key: 'a', mtime: 20, deleted: true }]);
    const page = await pullRecords(client, { since: 0, maxBytes: 100 });
    expect(page.records).toHaveLength(1);
    expect(page.more).toBe(true);
    const all = await pullRecords(client, { since: 0 });
    expect(all.records.find((r) => r.key === 'a')).toMatchObject({ deleted: true, data: null });
  });

  it('validates input', () => {
    expect(() => validateRecord({ table: 'drop table', key: 1, mtime: 1, data: {} })).toThrow(SyncInputError);
    expect(() => validateRecord({ table: 'x', key: {}, mtime: 1, data: {} })).toThrow(SyncInputError);
    expect(() => validateRecord({ table: 'x', key: 1, mtime: 0, data: {} })).toThrow(SyncInputError);
    expect(() => validateRecord({ table: 'x', key: 1, mtime: 1 })).toThrow(SyncInputError);
    expect(validateRecord({ table: 'x', key: 1, mtime: 1, deleted: true })).toEqual({ table: 'x', key: 1, mtime: 1, deleted: true, data: null });
  });
});

describe('/api/sync', () => {
  it('needs a password on the server and a session', async () => {
    let res = fakeRes();
    await createSyncHandler({ env: {}, store: createMemoryClient() })(req(), res);
    expect(res.statusCode).toBe(503);
    res = fakeRes();
    await createSyncHandler({ env: ENV, store: createMemoryClient() })(req(), res);
    expect(res.statusCode).toBe(401);
    res = fakeRes();
    await createSyncHandler({ env: ENV, store: createMemoryClient() })(req({ cookie: sessionHeader('old password') }), res);
    expect(res.statusCode).toBe(401);
  });

  it('pushes and pulls with a session', async () => {
    const handler = createSyncHandler({ env: ENV, store: createMemoryClient() });
    const cookie = sessionHeader();
    let res = fakeRes();
    await handler(req({ method: 'POST', cookie, body: { records: [{ table: 'dailyProgress', key: '2026-12-02', mtime: 5, data: { date: '2026-12-02' } }] } }), res);
    expect(res.json()).toMatchObject({ accepted: 1 });
    res = fakeRes();
    await handler(req({ cookie, url: '/api/sync?since=0&count=1' }), res);
    expect(res.json()).toMatchObject({ total: 1, more: false, records: [{ key: '2026-12-02' }] });
    res = fakeRes();
    await handler(req({ method: 'POST', cookie, body: { records: [{ table: 'bad name!', key: 1, mtime: 1, data: {} }] } }), res);
    expect(res.statusCode).toBe(400);
  });

  it('answers 503 when no store is connected', async () => {
    const res = fakeRes();
    await createSyncHandler({ env: { APP_PASSWORD: PASSWORD }, store: null })(req({ cookie: sessionHeader() }), res);
    expect(res.statusCode).toBe(503);
    expect(res.json().error).toBe('store-not-configured');
  });
});

describe('/api/gemini', () => {
  it('forwards the call with the server key, only for a session', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ candidates: [] }), { status: 200 }));
    const handler = createGeminiHandler({ env: ENV, fetchImpl });
    let res = fakeRes();
    await handler(req({ method: 'POST', body: { model: 'gemini-3.8-flash', payload: { contents: [] } } }), res);
    expect(res.statusCode).toBe(401);
    expect(fetchImpl).not.toHaveBeenCalled();

    res = fakeRes();
    await handler(req({ method: 'POST', cookie: sessionHeader(), body: { model: 'gemini-3.8-flash', payload: { contents: [] } } }), res);
    expect(res.statusCode).toBe(200);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent');
    expect(init.headers['x-goog-api-key']).toBe(ENV.GEMINI_API_KEY);
  });

  it('rejects odd models and hides the key in upstream errors', async () => {
    const fetchImpl = vi.fn(async () => new Response(`{"error":{"message":"bad key ${ENV.GEMINI_API_KEY}"}}`, { status: 400 }));
    const handler = createGeminiHandler({ env: ENV, fetchImpl });
    let res = fakeRes();
    await handler(req({ method: 'POST', cookie: sessionHeader(), body: { model: '../../evil', payload: {} } }), res);
    expect(res.statusCode).toBe(400);
    res = fakeRes();
    await handler(req({ method: 'POST', cookie: sessionHeader(), body: { model: 'gemini-2.5-flash', payload: {} } }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body).not.toContain(ENV.GEMINI_API_KEY);
    expect(res.body).toContain('[chave-oculta]');
  });
});

describe('open endpoints once a password exists', () => {
  it('jobs and TTS answer 401 without a session when APP_PASSWORD is set', async () => {
    vi.stubEnv('APP_PASSWORD', PASSWORD);
    const jobs = fakeRes();
    await createJobsHandler({ sources: [] })(req({ url: '/api/jobs' }), jobs);
    expect(jobs.statusCode).toBe(401);
    const tts = fakeRes();
    await ttsHandler(req({ url: '/__tts?url=x' }), tts);
    expect(tts.statusCode).toBe(401);
    vi.unstubAllEnvs();
  });

  it('jobs stay open and CDN-cacheable without a password', async () => {
    vi.stubEnv('APP_PASSWORD', '');
    const res = fakeRes();
    const fetchImpl = vi.fn();
    await createJobsHandler({ sources: [{ id: 'x', name: 'X', fetch: async () => ({ jobs: [{ id: 'x:1', title: 'T' }], errors: [] }) }], fetchImpl, region: 'test-open' })(req({ url: '/api/jobs' }), res);
    expect(res.statusCode).toBe(200);
    expect(res.headers['cache-control']).toMatch(/^public/);
    vi.unstubAllEnvs();
  });

  it('jobs are cached privately with a session', async () => {
    vi.stubEnv('APP_PASSWORD', PASSWORD);
    const res = fakeRes();
    await createJobsHandler({ sources: [{ id: 'y', name: 'Y', fetch: async () => ({ jobs: [{ id: 'y:1', title: 'T' }], errors: [] }) }], region: 'test-private' })(
      req({ url: '/api/jobs', cookie: sessionHeader() }),
      res
    );
    expect(res.statusCode).toBe(200);
    expect(res.headers['cache-control']).toBe('private, max-age=3600');
    vi.unstubAllEnvs();
  });
});

describe('store configuration and desktop proxy', () => {
  it('reads either name of the Upstash variables and calls the pipeline endpoint', async () => {
    expect(getRedisConfig({ KV_REST_API_URL: 'https://x.upstash.io/', KV_REST_API_TOKEN: 't' })).toEqual({ url: 'https://x.upstash.io', token: 't' });
    expect(getRedisConfig({ UPSTASH_REDIS_REST_URL: 'https://y.upstash.io', UPSTASH_REDIS_REST_TOKEN: 'u' })).toEqual({ url: 'https://y.upstash.io', token: 'u' });
    expect(getRedisConfig({})).toBeNull();
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify([{ result: 'OK' }, { result: 3 }]), { status: 200 }));
    const client = createUpstashClient({ url: 'https://x.upstash.io', token: 't' }, fetchImpl);
    await expect(client.pipeline([['SET', 'a', 1], ['INCR', 'n']])).resolves.toEqual(['OK', 3]);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://x.upstash.io/pipeline');
    expect(init.headers.Authorization).toBe('Bearer t');
    expect(JSON.parse(init.body)).toEqual([['SET', 'a', '1'], ['INCR', 'n']]);
  });

  it('accepts only an https site address for the desktop proxy', () => {
    expect(remoteProxy.parseRemoteBase('https://my-app.vercel.app/')).toBe('https://my-app.vercel.app');
    expect(remoteProxy.parseRemoteBase('https://my-app.vercel.app/some/path')).toBe('https://my-app.vercel.app');
    expect(remoteProxy.parseRemoteBase('http://my-app.vercel.app')).toBeNull();
    expect(remoteProxy.parseRemoteBase('https://user:pw@my-app.vercel.app')).toBeNull();
    expect(remoteProxy.parseRemoteBase('')).toBeNull();
    expect(remoteProxy.isProxiedPath('/api/sync')).toBe(true);
    expect(remoteProxy.isProxiedPath('/api/jobs')).toBe(false);
  });

  it('runs the desktop local-only when no site is configured', () => {
    const res = { writeHead: vi.fn(), end: vi.fn() };
    expect(remoteProxy.handleRemoteProxy({ method: 'GET' }, res, '/api/auth', null)).toBe(true);
    expect(res.writeHead).toHaveBeenCalledWith(200, expect.any(Object));
    expect(JSON.parse(res.end.mock.calls[0][0])).toMatchObject({ configured: false, authenticated: false });
    const res2 = { writeHead: vi.fn(), end: vi.fn() };
    remoteProxy.handleRemoteProxy({ method: 'POST' }, res2, '/api/sync', null);
    expect(res2.writeHead).toHaveBeenCalledWith(503, expect.any(Object));
    expect(remoteProxy.handleRemoteProxy({ method: 'GET' }, res2, '/api/jobs', null)).toBe(false);
  });
});
