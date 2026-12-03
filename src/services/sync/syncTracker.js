/**
 * Tracks local changes for the progress sync, with Dexie hooks on the synced tables:
 * - every create/update stamps the record with `_mtime` (ms) and adds it to the "dirty" list;
 * - every delete adds a tombstone to the dirty list;
 * - new records in auto-increment tables get an id unique across devices (time-based), so a card
 *   made on the phone never takes the id of another one made on the computer.
 *
 * Writes that must not travel are not tracked: app seeds (wrapped in `withSyncSuppressed`) and
 * records that just came from the cloud (written in a transaction marked by `markSyncTransaction`).
 * The dirty list lives in localStorage, so changes made offline survive a reload.
 */
import { SYNC_TABLES } from './syncTables';

export const DIRTY_STORAGE_KEY = 'portal_sync_dirty';
const SYNC_TX_FLAG = '__portalSyncApply';

let suppressDepth = 0;
let dirty = null; // Map member → { table, key, mtime }
let flushQueued = false;
const changeListeners = new Set();

export const memberOf = (table, key) => JSON.stringify([table, key]);

function storage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function loadDirty() {
  if (dirty) return dirty;
  dirty = new Map();
  try {
    const raw = storage()?.getItem(DIRTY_STORAGE_KEY);
    const entries = raw ? JSON.parse(raw) : [];
    entries.forEach((entry) => dirty.set(memberOf(entry.table, entry.key), entry));
  } catch {
    // unreadable list: start empty (the next full scan re-marks everything)
  }
  return dirty;
}

function flushDirty() {
  flushQueued = false;
  try {
    storage()?.setItem(DIRTY_STORAGE_KEY, JSON.stringify([...loadDirty().values()]));
  } catch {
    // quota: the in-memory list still works for this session
  }
}

function queueFlush() {
  if (flushQueued) return;
  flushQueued = true;
  queueMicrotask(flushDirty);
}

export function markDirty(table, key, mtime = Date.now(), { notify = true } = {}) {
  const map = loadDirty();
  const member = memberOf(table, key);
  const previous = map.get(member);
  if (!previous || previous.mtime <= mtime) map.set(member, { table, key, mtime });
  queueFlush();
  if (notify) changeListeners.forEach((fn) => fn(table));
}

export function getDirtyEntries() {
  return [...loadDirty().values()];
}

/** After a push: forget entries not changed again since the version that was sent. */
export function clearDirty(table, key, upToMtime = Infinity) {
  const map = loadDirty();
  const member = memberOf(table, key);
  const entry = map.get(member);
  if (entry && entry.mtime <= upToMtime) {
    map.delete(member);
    queueFlush();
  }
}

export function resetDirty() {
  dirty = new Map();
  flushDirty();
}

/** Called after each tracked change (the engine uses it to schedule a sync). */
export function onLocalChange(fn) {
  changeListeners.add(fn);
  return () => changeListeners.delete(fn);
}

/** Runs `fn` without tracking its writes (seeds). */
export async function withSyncSuppressed(fn) {
  suppressDepth += 1;
  try {
    return await fn();
  } finally {
    suppressDepth -= 1;
  }
}

/** Marks a Dexie transaction as "applying cloud data": its writes are not tracked. */
export function markSyncTransaction(tx) {
  if (tx) tx[SYNC_TX_FLAG] = true;
}

const isUntracked = (tx) => suppressDepth > 0 || Boolean(tx?.[SYNC_TX_FLAG] || tx?.parent?.[SYNC_TX_FLAG]);

let lastId = 0;
/** Time-based numeric id: unique across devices in practice and still sorts by creation. */
export function newRecordId(now = Date.now()) {
  let id = now * 1000 + Math.floor(Math.random() * 1000);
  if (id <= lastId) id = lastId + 1;
  lastId = id;
  return id;
}

let installedOn = null;

/** Adds the hooks to the synced tables of `db` (once). */
export function installSyncTracking(db) {
  if (installedOn === db) return;
  installedOn = db;
  Object.entries(SYNC_TABLES).forEach(([name, config]) => {
    const table = db[name];
    if (!table) return;
    const autoIncrement = Boolean(table.schema?.primKey?.auto);
    const keyPath = table.schema?.primKey?.keyPath;

    table.hook('creating', function (primKey, obj, tx) {
      if (isUntracked(tx)) return undefined;
      let key = primKey;
      if (autoIncrement && (key === undefined || key === null)) {
        key = newRecordId();
        if (typeof keyPath === 'string') obj[keyPath] = key;
      }
      if (config.statusOnly && (!obj.status || obj.status === 'new')) return key;
      const now = Date.now();
      obj._mtime = now;
      if (key !== undefined && key !== null) markDirty(name, key, now);
      return key;
    });

    table.hook('updating', function (mods, primKey, _obj, tx) {
      if (isUntracked(tx)) return undefined;
      if (config.statusOnly && !Object.prototype.hasOwnProperty.call(mods, 'status')) return undefined;
      const now = Date.now();
      markDirty(name, primKey, now);
      return { _mtime: now };
    });

    table.hook('deleting', function (primKey, obj, tx) {
      if (isUntracked(tx)) return;
      if (config.statusOnly && (!obj?.status || obj.status === 'new')) return;
      markDirty(name, primKey, Date.now());
    });
  });
}
