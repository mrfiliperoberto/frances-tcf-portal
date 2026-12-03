/**
 * Which local data the progress sync carries between devices, and how.
 *
 * Content tables (cartoonEpisodes, videoLessons) come from the app's seeds on every device and
 * are not synced. jobPostings are refetched by each device; only the ones you acted on
 * (saved, applied, interview, dismissed) travel. Notebook photos stay on the device that took
 * them (they would fill the free cloud quota); their records, with the AI verdict, do travel.
 */

export const SYNC_TABLES = Object.freeze({
  flashcards: {},
  errorLogs: {},
  tcfHistory: {},
  dailyWords: {
    // seed words start untouched on every device; send only the ones you studied or practised
    initial: (r) =>
      Boolean(
        r.estudado || r.studiedAt || r.isMastered || Number(r.reviewCount) > 0 || r.completedReviewDates?.length || r.category === 'Personalizado'
      )
  },
  cartoonSummaries: {},
  guidedReading: { initial: (r) => Boolean(r.is_completed) },
  studySessions: { localOnlyFields: ['notebook_photo_data_url'] },
  dailyProgress: { merge: mergeDailyProgress },
  voiceRecordings: {},
  jobProfile: {},
  jobPostings: { statusOnly: true, initial: (r) => r.status && r.status !== 'new' },
  videoTranscripts: {},
  studyProofs: { localOnlyFields: ['photo'] },
  shadowingProgress: {},
  readingProgress: {},
  writingEntries: {}
});

export const SYNCED_TABLE_NAMES = Object.freeze(Object.keys(SYNC_TABLES));

/** localStorage entries that hold progress (the rest — theme, API key — stay per device). */
export const SYNCED_LOCAL_KEYS = Object.freeze(['zeroAoCanadaState_v2', 'shadowing_interviews_done']);
export const LOCAL_TABLE = '_local';

/** Same day studied on two devices: keep every step done on either one. */
export function mergeDailyProgress(local, remote) {
  const pillars = { ...(local.pillars || {}) };
  Object.entries(remote.pillars || {}).forEach(([id, done]) => {
    pillars[id] = Boolean(done || pillars[id]);
  });
  const finished = [local.finishedAt, remote.finishedAt].filter(Boolean).sort();
  return {
    ...local,
    ...remote,
    pillars,
    finishedAt: finished[0] || null,
    emergencyPass: remote.emergencyPass || local.emergencyPass || undefined,
    createdAt: [local.createdAt, remote.createdAt].filter(Boolean).sort()[0] || remote.createdAt || local.createdAt
  };
}

/** Record copy that goes to the cloud: no local-only fields and no sync bookkeeping. */
export function outgoingData(tableName, record) {
  const config = SYNC_TABLES[tableName] || {};
  const data = { ...record };
  (config.localOnlyFields || []).forEach((field) => delete data[field]);
  delete data._mtime;
  return data;
}

/**
 * What to store locally for a record that came from the cloud.
 * Returns { record, changed } — `changed` when a merge produced something the cloud lacks.
 */
export function incomingRecord(tableName, local, remoteData, remoteMtime) {
  const config = SYNC_TABLES[tableName] || {};
  let record = { ...remoteData };
  let changed = false;
  if (local) {
    (config.localOnlyFields || []).forEach((field) => {
      if (local[field] !== undefined && record[field] === undefined) record[field] = local[field];
    });
    if (config.merge) {
      const merged = config.merge(local, record);
      changed = JSON.stringify(outgoingData(tableName, merged)) !== JSON.stringify(outgoingData(tableName, record));
      record = merged;
    }
  }
  record._mtime = remoteMtime;
  return { record, changed };
}
