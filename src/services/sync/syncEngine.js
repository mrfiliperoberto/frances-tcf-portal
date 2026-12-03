/**
 * Progress sync between devices (phone ↔ computer) through /api/sync.
 *
 * Each run: (1) on a device's first run, marks its existing progress to be sent; (2) downloads
 * what changed in the cloud since the last run and saves it locally when it is newer than the
 * local copy (last write wins per record; daily progress merges the steps done on each device);
 * (3) sends the local changes. Runs on start, every 2 minutes while the app is visible, when the
 * app comes back to the foreground or online, and a few seconds after each change.
 */
import { db, ensureDbOpen } from '../db';
import { binaryJsonReplacer, binaryJsonReviver } from '../dbBackup';
import { notifyStudyGateChanged } from '../studyGate';
import { SYNC_TABLES, SYNCED_LOCAL_KEYS, LOCAL_TABLE, outgoingData, incomingRecord } from './syncTables';
import { getDirtyEntries, clearDirty, markDirty, markSyncTransaction, onLocalChange, resetDirty } from './syncTracker';

export const SYNC_ENDPOINT = '/api/sync';
export const SYNC_STATE_KEY = 'portal_sync_state';
export const SYNC_INTERVAL_MS = 2 * 60 * 1000;
export const CHANGE_DELAY_MS = 4000;
const PUSH_MAX_BYTES = 2.5 * 1024 * 1024;
const PUSH_MAX_RECORDS = 200;
const MAX_PULL_PAGES = 100;

export class SyncAuthError extends Error {}

// ---------- persisted state ----------

function readState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SYNC_STATE_KEY) || '{}');
    return { cursor: 0, initialScanDone: false, lastSyncAt: null, local: {}, ...parsed };
  } catch {
    return { cursor: 0, initialScanDone: false, lastSyncAt: null, local: {} };
  }
}

function writeState(patch) {
  const next = { ...readState(), ...patch };
  try {
    localStorage.setItem(SYNC_STATE_KEY, JSON.stringify(next));
  } catch {
    // quota: the next run starts from the old cursor, which is safe (records are idempotent)
  }
  return next;
}

// ---------- status ----------

let status = { state: 'disabled', lastSyncAt: readState().lastSyncAt, error: null, pending: 0, lastApplied: 0 };
const statusListeners = new Set();

function setStatus(patch) {
  status = { ...status, ...patch, pending: getDirtyEntries().length };
  statusListeners.forEach((fn) => fn(status));
}

export function getSyncStatus() {
  return { ...status, pending: getDirtyEntries().length };
}

export function subscribeSyncStatus(fn) {
  statusListeners.add(fn);
  return () => statusListeners.delete(fn);
}

// ---------- network ----------

async function api(fetchImpl, url, init) {
  let res;
  try {
    res = await fetchImpl(url, { credentials: 'same-origin', ...init, headers: { Accept: 'application/json', ...(init?.headers || {}) } });
  } catch (err) {
    const offline = new Error('Sem conexão com o servidor.');
    offline.offline = true;
    offline.cause = err;
    throw offline;
  }
  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  const body = isJson ? await res.json().catch(() => null) : null;
  if (res.status === 401) throw new SyncAuthError(body?.message || 'Sessão expirada.');
  if (!res.ok || !isJson) {
    const err = new Error(body?.message || `Falha na sincronização (HTTP ${res.status}).`);
    err.status = res.status;
    throw err;
  }
  return body;
}

// ---------- local helpers ----------

const tableOf = (name) => (SYNC_TABLES[name] ? db[name] : null);

/** One-time pass on each device: existing progress (made before sync existed) gets sent. */
export async function scanExistingProgress() {
  for (const [name, config] of Object.entries(SYNC_TABLES)) {
    const table = tableOf(name);
    if (!table) continue;
    await table.each((record) => {
      if (config.initial && !config.initial(record) && !record._mtime) return;
      if (config.statusOnly && (!record.status || record.status === 'new')) return;
      const key = record[table.schema.primKey.keyPath];
      if (key !== undefined && key !== null) markDirty(name, key, record._mtime || 1, { notify: false });
    });
  }
  const local = { ...readState().local };
  SYNCED_LOCAL_KEYS.forEach((key) => {
    const value = localStorage.getItem(key);
    if (value !== null && !local[key]) local[key] = { value: null, mtime: 1 };
  });
  writeState({ initialScanDone: true, local });
}

/** localStorage progress entries: compares with the last synced value (no hooks there). */
function localKvChanges(state) {
  const changes = [];
  SYNCED_LOCAL_KEYS.forEach((key) => {
    const value = localStorage.getItem(key);
    const known = state.local[key];
    if (value === null || (known && known.value === value)) return;
    changes.push({ table: LOCAL_TABLE, key, mtime: known?.value === null ? known.mtime : Date.now(), deleted: false, data: { value } });
  });
  return changes;
}

/** Applies a page of cloud records. Returns the table names that changed. */
async function applyRemote(records) {
  const touched = new Set();
  const state = readState();
  const local = { ...state.local };
  const followUps = [];

  for (const record of records) {
    if (record.table === LOCAL_TABLE) {
      const known = local[record.key];
      if (!SYNCED_LOCAL_KEYS.includes(record.key) || (known && known.mtime >= record.mtime)) continue;
      const value = record.data?.value;
      if (typeof value === 'string') {
        localStorage.setItem(record.key, value);
        local[record.key] = { value, mtime: record.mtime };
        touched.add(LOCAL_TABLE);
      }
      continue;
    }
    const table = tableOf(record.table);
    if (!table) continue;
    await db.transaction('rw', table, async (tx) => {
      markSyncTransaction(tx);
      const current = await table.get(record.key);
      const localMtime = current?._mtime || 0;
      if (record.deleted) {
        if (current && localMtime <= record.mtime) {
          await table.delete(record.key);
          touched.add(record.table);
        }
        if (localMtime <= record.mtime) clearDirty(record.table, record.key);
        return;
      }
      if (current && localMtime > record.mtime) return; // local copy is newer: it will be sent
      const { record: next, changed } = incomingRecord(record.table, current, record.data, record.mtime);
      if (changed) {
        // the merge must beat the cloud copy, or the cloud would refuse it as older
        next._mtime = Math.max(Date.now(), record.mtime + 1);
        followUps.push([record.table, record.key, next._mtime]);
      }
      await table.put(next);
      clearDirty(record.table, record.key, record.mtime);
      touched.add(record.table);
    });
  }
  followUps.forEach(([table, key, mtime]) => markDirty(table, key, mtime, { notify: false }));
  writeState({ local });
  return touched;
}

function serializeRecord(entry, value) {
  const record = value === undefined
    ? { table: entry.table, key: entry.key, mtime: entry.mtime, deleted: true }
    : { table: entry.table, key: entry.key, mtime: value._mtime || entry.mtime, deleted: false, data: outgoingData(entry.table, value) };
  return { record, json: JSON.stringify(record, binaryJsonReplacer) };
}

// ---------- one run ----------

async function pull(fetchImpl) {
  let cursor = readState().cursor || 0;
  const touched = new Set();
  let applied = 0;
  for (let page = 0; page < MAX_PULL_PAGES; page += 1) {
    const body = await api(fetchImpl, `${SYNC_ENDPOINT}?since=${cursor}`, { method: 'GET' });
    const records = JSON.parse(JSON.stringify(body.records || []), binaryJsonReviver);
    (await applyRemote(records)).forEach((t) => touched.add(t));
    applied += records.length;
    cursor = Number(body.cursor) || cursor;
    writeState({ cursor });
    if (!body.more) break;
  }
  return { touched, applied };
}

async function push(fetchImpl) {
  const state = readState();
  const batch = [];
  let bytes = 0;
  let sent = 0;

  const send = async () => {
    if (batch.length === 0) return;
    const body = `{"records":[${batch.map((b) => b.json).join(',')}]}`;
    const result = await api(fetchImpl, SYNC_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    // nobody else wrote between our last download and this upload: skip downloading our own copy back
    const current = readState();
    if (result?.seq && result.accepted > 0 && result.seq - result.accepted === current.cursor) writeState({ cursor: result.seq });
    const local = { ...readState().local };
    batch.forEach(({ record }) => {
      if (record.table === LOCAL_TABLE) local[record.key] = { value: record.data.value, mtime: record.mtime };
      else clearDirty(record.table, record.key, record.mtime);
    });
    writeState({ local });
    sent += batch.length;
    batch.length = 0;
    bytes = 0;
  };

  const queue = async (item) => {
    if (batch.length > 0 && (bytes + item.json.length > PUSH_MAX_BYTES || batch.length >= PUSH_MAX_RECORDS)) await send();
    batch.push(item);
    bytes += item.json.length;
  };

  for (const change of localKvChanges(state)) await queue({ record: change, json: JSON.stringify(change) });
  for (const entry of getDirtyEntries()) {
    const table = tableOf(entry.table);
    if (!table) {
      clearDirty(entry.table, entry.key);
      continue;
    }
    const value = await table.get(entry.key);
    await queue(serializeRecord(entry, value));
  }
  await send();
  return sent;
}

let running = null;
let rerun = false;

/**
 * Runs one sync (or joins the one in progress). Resolves to { applied, sent, touched }.
 * Throws SyncAuthError when the session is gone.
 */
export function syncNow({ fetchImpl = fetch } = {}) {
  if (running) {
    rerun = true;
    return running;
  }
  running = (async () => {
    setStatus({ state: 'syncing', error: null });
    try {
      await ensureDbOpen();
      if (!readState().initialScanDone) await scanExistingProgress();
      const { touched, applied } = await pull(fetchImpl);
      const sent = await push(fetchImpl);
      const lastSyncAt = new Date().toISOString();
      writeState({ lastSyncAt });
      setStatus({ state: 'idle', lastSyncAt, error: null, lastApplied: applied });
      if (touched.size > 0) announce(touched);
      return { applied, sent, touched: [...touched] };
    } catch (err) {
      if (err instanceof SyncAuthError) setStatus({ state: 'signed-out', error: err.message });
      else setStatus({ state: err.offline ? 'offline' : 'error', error: err.message });
      throw err;
    }
  })().finally(() => {
    running = null;
    if (rerun) {
      rerun = false;
      scheduleSync(0);
    }
  });
  return running;
}

/** Tells the screens that data came from another device. */
function announce(touched) {
  if (touched.has('dailyProgress')) notifyStudyGateChanged();
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent('portal-sync-applied', { detail: { tables: [...touched] } }));
  }
}

// ---------- scheduling ----------

let started = false;
let timer = null;
let interval = null;
let stopListening = null;
let authFailureHandler = null;

export function scheduleSync(delay = CHANGE_DELAY_MS) {
  if (!started) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    syncNow().catch((err) => {
      if (err instanceof SyncAuthError) {
        stopSync();
        authFailureHandler?.();
      }
    });
  }, delay);
}

/** Starts automatic sync (after login). `onAuthFailure` runs if the session expires. */
export function startSync({ onAuthFailure } = {}) {
  authFailureHandler = onAuthFailure || null;
  if (started) return;
  started = true;
  const offChange = onLocalChange(() => scheduleSync());
  const onVisible = () => {
    if (document.visibilityState === 'visible') scheduleSync(500);
  };
  const onOnline = () => scheduleSync(500);
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onOnline);
  interval = setInterval(() => {
    if (document.visibilityState === 'visible') scheduleSync(0);
  }, SYNC_INTERVAL_MS);
  stopListening = () => {
    offChange();
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('online', onOnline);
  };
  setStatus({ state: 'idle' });
  scheduleSync(0);
}

export function stopSync() {
  started = false;
  clearTimeout(timer);
  clearInterval(interval);
  stopListening?.();
  stopListening = null;
  setStatus({ state: 'disabled' });
}

/** Sends everything again and downloads everything again (repairs a device that got out of step). */
export async function resyncEverything(options) {
  resetDirty();
  writeState({ cursor: 0, initialScanDone: false, local: {} });
  return syncNow(options);
}

/** Forgets this device's sync bookkeeping (on logout). Local data stays. */
export function forgetSyncState() {
  try {
    localStorage.removeItem(SYNC_STATE_KEY);
  } catch {
    // nothing to forget
  }
  resetDirty();
}
