/**
 * Server side of the progress sync: one copy of each record, last write wins.
 *
 * Redis layout (all keys start with "portal:"):
 * - portal:rec:<member>  JSON { table, key, mtime, deleted, data } (data keeps binaries as base64)
 * - portal:log           sorted set; member = JSON [table, key], score = change sequence number
 * - portal:seq           counter that numbers the changes
 * A device asks for everything after the last sequence number it saw (its cursor).
 */
export const SEQ_KEY = 'portal:seq';
export const LOG_KEY = 'portal:log';
export const RECORD_PREFIX = 'portal:rec:';
export const MAX_RECORD_BYTES = 2 * 1024 * 1024;
export const MAX_PUSH_RECORDS = 500;
export const DEFAULT_PULL_LIMIT = 200;
export const PULL_MAX_BYTES = 3 * 1024 * 1024;

const TABLE_PATTERN = /^[A-Za-z_][A-Za-z0-9_]{0,39}$/;

export const memberOf = (table, key) => JSON.stringify([table, key]);
const recordKeyOf = (member) => `${RECORD_PREFIX}${member}`;

export class SyncInputError extends Error {}

/** Checks one incoming record; returns the clean copy or throws SyncInputError. */
export function validateRecord(input) {
  const { table, key, mtime, deleted = false, data = null } = input || {};
  if (typeof table !== 'string' || !TABLE_PATTERN.test(table)) throw new SyncInputError('Tabela inválida.');
  const keyOk = (typeof key === 'string' && key.length > 0 && key.length <= 200) || (typeof key === 'number' && Number.isFinite(key));
  if (!keyOk) throw new SyncInputError('Chave inválida.');
  if (typeof mtime !== 'number' || !Number.isFinite(mtime) || mtime <= 0) throw new SyncInputError('Data de alteração inválida.');
  if (!deleted && (data === null || typeof data !== 'object' || Array.isArray(data))) throw new SyncInputError('Registro sem dados.');
  const clean = { table, key, mtime, deleted: Boolean(deleted), data: deleted ? null : data };
  if (JSON.stringify(clean).length > MAX_RECORD_BYTES) throw new SyncInputError('Registro grande demais.');
  return clean;
}

const parseStored = (raw) => {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

/**
 * Saves the records that are newer than the stored copy.
 * Returns { accepted, stale: [{ table, key }], seq } — stale ones lost to a newer copy.
 */
export async function pushRecords(client, inputs) {
  if (!Array.isArray(inputs)) throw new SyncInputError('Lista de registros ausente.');
  if (inputs.length > MAX_PUSH_RECORDS) throw new SyncInputError('Registros demais numa só requisição.');

  // the same record twice in one batch: keep the newest
  const byMember = new Map();
  inputs.map(validateRecord).forEach((record) => {
    const member = memberOf(record.table, record.key);
    const previous = byMember.get(member);
    if (!previous || record.mtime > previous.mtime) byMember.set(member, record);
  });
  const members = [...byMember.keys()];
  if (members.length === 0) return { accepted: 0, stale: [], seq: null };

  const [existing] = await client.pipeline([['MGET', ...members.map(recordKeyOf)]]);
  const accepted = [];
  const stale = [];
  members.forEach((member, i) => {
    const incoming = byMember.get(member);
    const stored = parseStored(existing?.[i]);
    if (stored && stored.mtime >= incoming.mtime) stale.push({ table: incoming.table, key: incoming.key });
    else accepted.push([member, incoming]);
  });
  if (accepted.length === 0) return { accepted: 0, stale, seq: null };

  const [end] = await client.pipeline([['INCRBY', SEQ_KEY, accepted.length]]);
  const first = Number(end) - accepted.length + 1;
  const writes = accepted.flatMap(([member, record], i) => [
    ['SET', recordKeyOf(member), JSON.stringify(record)],
    ['ZADD', LOG_KEY, first + i, member]
  ]);
  await client.pipeline(writes);
  return { accepted: accepted.length, stale, seq: Number(end) };
}

/**
 * Records changed after `since`, oldest first. Stops at `limit` records or about PULL_MAX_BYTES
 * (always at least one). Returns { records: [{ ...record, seq }], cursor, more }.
 */
export async function pullRecords(client, { since = 0, limit = DEFAULT_PULL_LIMIT, maxBytes = PULL_MAX_BYTES } = {}) {
  const from = Math.max(0, Math.floor(Number(since) || 0));
  const count = Math.min(Math.max(1, Math.floor(Number(limit) || DEFAULT_PULL_LIMIT)), 500);
  const [flat] = await client.pipeline([['ZRANGEBYSCORE', LOG_KEY, `(${from}`, '+inf', 'WITHSCORES', 'LIMIT', 0, count]]);
  const rows = [];
  for (let i = 0; i + 1 < (flat || []).length; i += 2) rows.push({ member: flat[i], seq: Number(flat[i + 1]) });
  if (rows.length === 0) return { records: [], cursor: from, more: false };

  const [values] = await client.pipeline([['MGET', ...rows.map((row) => recordKeyOf(row.member))]]);
  const records = [];
  let bytes = 0;
  let cursor = from;
  for (let i = 0; i < rows.length; i += 1) {
    const raw = values?.[i];
    const size = raw ? raw.length : 0;
    if (records.length > 0 && bytes + size > maxBytes) break;
    const record = parseStored(raw);
    if (record) records.push({ ...record, seq: rows[i].seq });
    bytes += size;
    cursor = rows[i].seq;
  }
  const more = cursor < rows[rows.length - 1].seq || rows.length === count;
  return { records, cursor, more };
}

/** How many records the cloud holds (for the settings screen). */
export async function countRecords(client) {
  const [total] = await client.pipeline([['ZCARD', LOG_KEY]]);
  return Number(total) || 0;
}
