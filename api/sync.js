/**
 * /api/sync — the owner's progress, shared by phone and computer. Needs a session.
 *
 * GET  ?since=<seq>&limit=<n> → { records, cursor, more, total? }  (changes after `since`)
 * POST { records: [{ table, key, mtime, deleted, data }] } → { accepted, stale, seq }
 *
 * Storage: Upstash Redis (server/store/redis.js); rules: server/sync/syncStore.js.
 */
import { requirePrivateSession, readJsonBody, sendJson } from '../server/auth/session.js';
import { getStoreClient } from '../server/store/redis.js';
import { pushRecords, pullRecords, countRecords, SyncInputError } from '../server/sync/syncStore.js';

export function createSyncHandler({ env = process.env, store = undefined } = {}) {
  return async function syncHandler(req, res) {
    if (!requirePrivateSession(req, res, env)) return;
    const client = store === undefined ? getStoreClient(env) : store;
    if (!client) {
      sendJson(res, 503, { error: 'store-not-configured', message: 'Conecte o Upstash Redis ao projeto na Vercel (aba Storage).' });
      return;
    }

    try {
      if (req.method === 'GET') {
        const params = new URL(req.url || '/', 'http://localhost').searchParams;
        const result = await pullRecords(client, { since: params.get('since'), limit: params.get('limit') || undefined });
        if (params.get('count') === '1') result.total = await countRecords(client);
        sendJson(res, 200, result);
        return;
      }
      if (req.method === 'POST') {
        const body = await readJsonBody(req);
        sendJson(res, 200, await pushRecords(client, body?.records));
        return;
      }
      res.setHeader('Allow', 'GET, POST');
      sendJson(res, 405, { error: 'method-not-allowed' });
    } catch (err) {
      if (err instanceof SyncInputError) sendJson(res, 400, { error: 'bad-request', message: err.message });
      else if (err?.status === 413) sendJson(res, 413, { error: 'too-large', message: err.message });
      else sendJson(res, 502, { error: 'store-error', message: err?.message || 'Falha no armazenamento.' });
    }
  };
}

const handler = createSyncHandler();
export default handler;
