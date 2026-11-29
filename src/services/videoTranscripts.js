import { db, ensureDbOpen } from './db';

/** Saved transcript of a YouTube video, or null. */
export async function getTranscript(videoId) {
  if (!videoId) return null;
  await ensureDbOpen();
  return (await db.videoTranscripts.get(videoId)) || null;
}

/** Saves (or replaces) the transcript of a video. Returns the stored record. */
export async function saveTranscript(videoId, { segments, model = '', language = 'fr' }) {
  if (!videoId) throw new Error('saveTranscript: videoId é obrigatório.');
  if (!Array.isArray(segments) || segments.length === 0) throw new Error('saveTranscript: transcrição vazia.');
  await ensureDbOpen();
  const record = { videoId, segments, model, language, createdAt: new Date().toISOString() };
  await db.videoTranscripts.put(record);
  return record;
}

export async function deleteTranscript(videoId) {
  await ensureDbOpen();
  await db.videoTranscripts.delete(videoId);
}

/** Index of the segment being spoken at `seconds` (last segment that started), or -1. */
export function findActiveSegment(segments, seconds) {
  if (!Array.isArray(segments) || !Number.isFinite(seconds)) return -1;
  let lo = 0;
  let hi = segments.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (segments[mid].start <= seconds) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found;
}

/** "1:05" / "1:02:03" for a number of seconds. */
export function formatTimestamp(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}
