import { describe, it, expect, vi } from 'vitest';
import { createMemoryClient } from '../server/store/redis.js';
import { createSyncHandler } from '../api/sync.js';
import { createSessionToken, SESSION_COOKIE } from '../server/auth/session.js';
import { pushRecords, pullRecords } from '../server/sync/syncStore.js';

const PASSWORD = 'pw';
const ENV = { APP_PASSWORD: PASSWORD };

/** fetch that sends /api/sync calls to the real handler over an in-memory store. */
function serverFetch(store) {
  const handler = createSyncHandler({ env: ENV, store });
  const cookie = `${SESSION_COOKIE}=${createSessionToken(PASSWORD)}`;
  return vi.fn(async (url, init = {}) => {
    const res = {
      statusCode: 0,
      headers: {},
      body: '',
      setHeader(n, v) {
        this.headers[n.toLowerCase()] = v;
      },
      end(b) {
        this.body = b;
      }
    };
    await handler({ method: init.method || 'GET', url, headers: { cookie }, body: init.body ? JSON.parse(init.body) : undefined }, res);
    return new Response(res.body, { status: res.statusCode, headers: { 'content-type': res.headers['content-type'] || 'application/json' } });
  });
}

async function boot() {
  const dbMod = await import('../src/services/db.js');
  await dbMod.initDatabase();
  const engine = await import('../src/services/sync/syncEngine.js');
  const tracker = await import('../src/services/sync/syncTracker.js');
  return { dbMod, db: dbMod.db, engine, tracker };
}

describe('sync tracking', () => {
  it('does not track the app seeds, tracks your changes and gives new records unique ids', async () => {
    const { dbMod, db, tracker } = await boot();
    expect(tracker.getDirtyEntries()).toEqual([]);
    expect(await db.flashcards.count()).toBeGreaterThan(0);
    const seedCard = await db.flashcards.toCollection().first();
    expect(seedCard.id).toBeLessThan(1000);
    expect(seedCard._mtime).toBeUndefined();

    const created = await dbMod.addFlashcard({ front: 'bonjour', back: 'olá', category: 'Teste' });
    const newId = created?.id ?? (await db.flashcards.where('category').equals('Teste').first()).id;
    expect(newId).toBeGreaterThan(1e15);
    const stored = await db.flashcards.get(newId);
    expect(stored._mtime).toBeGreaterThan(0);

    await db.flashcards.update(seedCard.id, { isMastered: true });
    await db.dailyWords.toCollection().first().then((w) => db.dailyWords.delete(w.id));
    const dirty = tracker.getDirtyEntries();
    expect(dirty.map((d) => d.table).sort()).toEqual(['dailyWords', 'flashcards', 'flashcards']);
    expect(JSON.parse(localStorage.getItem(tracker.DIRTY_STORAGE_KEY) || '[]').length).toBeGreaterThanOrEqual(2);
    db.close();
  });

  it('tracks only the job postings you acted on', async () => {
    const { db, tracker } = await boot();
    const jobs = await import('../src/services/jobsStore.js');
    await jobs.upsertJobPostings([{ id: 'r:1', source: 'r', title: 'A', postedAt: new Date().toISOString() }, { id: 'r:2', source: 'r', title: 'B', postedAt: new Date().toISOString() }]);
    await jobs.upsertJobPostings([{ id: 'r:1', source: 'r', title: 'A (updated)', postedAt: new Date().toISOString() }]);
    expect(tracker.getDirtyEntries()).toEqual([]);
    await jobs.setJobPostingStatus('r:2', 'saved');
    expect(tracker.getDirtyEntries()).toEqual([expect.objectContaining({ table: 'jobPostings', key: 'r:2' })]);
    db.close();
  });
});

describe('sync engine', () => {
  it('sends local changes, then forgets them; nothing comes back as an echo', async () => {
    const store = createMemoryClient();
    const fetchImpl = serverFetch(store);
    const { dbMod, db, engine, tracker } = await boot();
    await dbMod.setDailyPillarCompleted('dictionary', { dateStr: '2026-12-02' }).catch(async () => {
      // pillar ids differ: use the first one the app knows
      const { EMPTY_PILLARS } = dbMod;
      await dbMod.setDailyPillarCompleted(Object.keys(EMPTY_PILLARS)[0], { dateStr: '2026-12-02' });
    });
    localStorage.setItem('zeroAoCanadaState_v2', JSON.stringify({ studyStreak: 7 }));

    const first = await engine.syncNow({ fetchImpl });
    expect(first.sent).toBeGreaterThanOrEqual(2);
    expect(tracker.getDirtyEntries()).toEqual([]);
    const cloud = await pullRecords(store, { since: 0 });
    expect(cloud.records.map((r) => r.table)).toEqual(expect.arrayContaining(['dailyProgress', '_local', 'flashcards']));
    expect(cloud.records.find((r) => r.table === 'dailyProgress').data._mtime).toBeUndefined();

    const second = await engine.syncNow({ fetchImpl });
    expect(second).toMatchObject({ sent: 0, applied: 0 });
    expect(engine.getSyncStatus().state).toBe('idle');
    db.close();
  });

  it('applies newer cloud records, keeps newer local ones and merges the day steps', async () => {
    const store = createMemoryClient();
    const fetchImpl = serverFetch(store);
    const { db, engine, tracker } = await boot();
    await engine.syncNow({ fetchImpl }); // first run: initial scan + empty cloud

    const later = Date.now() + 60_000;
    await db.dailyProgress.put({ date: '2026-12-02', pillars: { a: true, b: false }, finishedAt: null, createdAt: '2026-12-02T10:00:00Z' });
    await db.tcfHistory.put({ id: 5, date: 'local', score: 1 });
    await pushRecords(store, [
      { table: 'dailyProgress', key: '2026-12-02', mtime: later, data: { date: '2026-12-02', pillars: { a: false, b: true }, finishedAt: null, createdAt: '2026-12-02T09:00:00Z' } },
      { table: 'tcfHistory', key: 5, mtime: 10, data: { id: 5, date: 'older cloud copy', score: 0 } },
      { table: 'writingEntries', key: 3, mtime: later, data: { day: 3, text: 'Bonjour' } },
      { table: '_local', key: 'zeroAoCanadaState_v2', mtime: later, data: { value: '{"studyStreak":9}' } },
      { table: '_local', key: 'user_gemini_api_key', mtime: later, data: { value: 'AIza-should-not-arrive' } }
    ]);

    const events = [];
    window.dispatchEvent = vi.fn((e) => events.push(e));
    globalThis.CustomEvent = globalThis.CustomEvent || class { constructor(type, init) { this.type = type; this.detail = init?.detail; } };
    await engine.syncNow({ fetchImpl });

    const day = await db.dailyProgress.get('2026-12-02');
    expect(day.pillars).toEqual({ a: true, b: true });
    expect(day.createdAt).toBe('2026-12-02T09:00:00Z');
    expect((await db.tcfHistory.get(5)).date).toBe('local');
    expect((await db.writingEntries.get(3)).text).toBe('Bonjour');
    expect(localStorage.getItem('zeroAoCanadaState_v2')).toBe('{"studyStreak":9}');
    expect(localStorage.getItem('user_gemini_api_key')).toBeNull();

    // the merged day went back to the cloud; the newer local TCF entry too
    const cloud = await pullRecords(store, { since: 0 });
    expect(cloud.records.find((r) => r.table === 'dailyProgress').data.pillars).toEqual({ a: true, b: true });
    expect(cloud.records.find((r) => r.table === 'tcfHistory' && r.key === 5).data.date).toBe('local');
    expect(tracker.getDirtyEntries()).toEqual([]);
    expect(events.some((e) => e.type === 'portal-sync-applied')).toBe(true);
    db.close();
  });

  it('applies deletions from the cloud and keeps notebook photos on the device', async () => {
    const store = createMemoryClient();
    const fetchImpl = serverFetch(store);
    const { db, engine } = await boot();
    const photo = new Uint8Array([1, 2, 3]).buffer;
    const proofId = await db.studyProofs.add({ date: '2026-12-02', pillar: 'a', photo, mimeType: 'image/jpeg', createdAt: 'x' });
    const recId = await db.voiceRecordings.add({ wordId: 'w', recordedAt: 'now', source: 'pronunciation', audio: new Uint8Array([9, 8]).buffer });
    window.dispatchEvent = vi.fn();
    await engine.syncNow({ fetchImpl });

    const cloud = await pullRecords(store, { since: 0 });
    const proof = cloud.records.find((r) => r.table === 'studyProofs');
    expect(proof.data.photo).toBeUndefined();
    const recording = cloud.records.find((r) => r.table === 'voiceRecordings');
    expect(recording.data.audio).toEqual({ __type: 'ArrayBuffer', encoding: 'base64', data: 'CQg=' });

    await pushRecords(store, [
      { table: 'studyProofs', key: proofId, mtime: Date.now() + 1000, data: { ...proof.data, aiVerdict: { verified: true } } },
      { table: 'voiceRecordings', key: recId, mtime: Date.now() + 1000, deleted: true }
    ]);
    await engine.syncNow({ fetchImpl });
    const local = await db.studyProofs.get(proofId);
    expect(local.aiVerdict).toEqual({ verified: true });
    expect(new Uint8Array(local.photo)).toEqual(new Uint8Array([1, 2, 3]));
    expect(await db.voiceRecordings.get(recId)).toBeUndefined();
    db.close();
  });

  it('a fresh device receives the binary audio intact', async () => {
    const store = createMemoryClient();
    await pushRecords(store, [
      { table: 'voiceRecordings', key: 1764600000000123, mtime: 50, data: { id: 1764600000000123, wordId: 'w', recordedAt: 'r', audio: { __type: 'ArrayBuffer', encoding: 'base64', data: 'AQID' } } }
    ]);
    const { db, engine, tracker } = await boot();
    window.dispatchEvent = vi.fn();
    await engine.syncNow({ fetchImpl: serverFetch(store) });
    const rec = await db.voiceRecordings.get(1764600000000123);
    expect(rec.audio).toBeInstanceOf(ArrayBuffer);
    expect(new Uint8Array(rec.audio)).toEqual(new Uint8Array([1, 2, 3]));
    expect(tracker.getDirtyEntries()).toEqual([]);
    db.close();
  });

  it('reports a signed-out state on 401 and offline on network errors', async () => {
    const { db, engine } = await boot();
    const unauthorized = vi.fn(async () => new Response('{"message":"Entre com a sua senha."}', { status: 401, headers: { 'content-type': 'application/json' } }));
    await expect(engine.syncNow({ fetchImpl: unauthorized })).rejects.toBeInstanceOf(engine.SyncAuthError);
    expect(engine.getSyncStatus().state).toBe('signed-out');
    const offline = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(engine.syncNow({ fetchImpl: offline })).rejects.toMatchObject({ offline: true });
    expect(engine.getSyncStatus().state).toBe('offline');
    db.close();
  });
});

describe('backup import', () => {
  it('restores a JSON export and marks it to be synced', async () => {
    const { db, tracker } = await boot();
    const { parseBackup, importBackup } = await import('../src/services/backupImport.js');
    const text = JSON.stringify({
      name: 'ZeroAoCanadaDB',
      stores: {
        tcfHistory: { keyPath: 'id', records: [{ key: 77, value: { id: 77, date: 'x', score: 3 } }] },
        cartoonEpisodes: { keyPath: 'id', records: [{ key: 'c_s1_01', value: { id: 'c_s1_01', title: 'ignored' } }] },
        voiceRecordings: { keyPath: 'id', records: [{ key: 9, value: { id: 9, wordId: 'w', audio: { __type: 'ArrayBuffer', encoding: 'base64', data: 'AQ==' } } }] }
      }
    });
    const counts = await importBackup(parseBackup(text));
    expect(counts).toEqual({ tcfHistory: 1, voiceRecordings: 1 });
    expect((await db.voiceRecordings.get(9)).audio).toBeInstanceOf(ArrayBuffer);
    expect(tracker.getDirtyEntries().map((d) => d.table).sort()).toEqual(['tcfHistory', 'voiceRecordings']);
    expect(() => parseBackup('{"no":"stores"}')).toThrow(/backup/);
    expect(() => parseBackup('not json')).toThrow(/JSON/);
    db.close();
  });
});
