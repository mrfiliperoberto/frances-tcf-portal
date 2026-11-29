import { db, ensureDbOpen, EMPTY_PILLARS } from './db';
import { formatDateYYYYMMDD } from './sm2Algorithm';

/** Minimum days between two emergency passes (rolling window). */
export const EMERGENCY_PASS_COOLDOWN_DAYS = 7;
/** Minimum number of words in the emergency-pass reason. */
export const EMERGENCY_PASS_MIN_WORDS = 4;

/**
 * Saves the notebook photo that proves a study step.
 * `photo` is an ArrayBuffer (JPEG); `aiVerdict` is { verified, handwritten, mentionsTopic, feedback }
 * or null when no AI check ran.
 */
export async function saveStudyProof({ pillar, photo, mimeType = 'image/jpeg', width = null, height = null, aiVerdict = null, dateStr = formatDateYYYYMMDD(new Date()) }) {
  if (!Object.prototype.hasOwnProperty.call(EMPTY_PILLARS, pillar)) throw new Error(`Etapa desconhecida: ${pillar}`);
  if (!(photo instanceof ArrayBuffer) || photo.byteLength === 0) throw new Error('Foto do caderno ausente.');
  await ensureDbOpen();
  const record = { date: dateStr, pillar, photo, mimeType, width, height, size: photo.byteLength, aiVerdict, createdAt: new Date().toISOString() };
  const id = await db.studyProofs.add(record);
  return { ...record, id };
}

/** Proofs of a given local date, in creation order. */
export async function listProofsForDate(dateStr = formatDateYYYYMMDD(new Date())) {
  await ensureDbOpen();
  const rows = await db.studyProofs.where('date').equals(dateStr).toArray();
  return rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** Study diary: the last `days` dates that have proofs or an emergency pass, newest first. */
export async function listStudyDiary({ days = 14, today = formatDateYYYYMMDD(new Date()) } = {}) {
  await ensureDbOpen();
  const proofs = await db.studyProofs.where('date').belowOrEqual(today).reverse().sortBy('date');
  const progress = await db.dailyProgress.where('date').belowOrEqual(today).toArray();
  const byDate = new Map();
  proofs.forEach((p) => {
    if (!byDate.has(p.date)) byDate.set(p.date, { date: p.date, proofs: [], emergencyPass: null });
    byDate.get(p.date).proofs.push(p);
  });
  progress.forEach((p) => {
    if (!p.emergencyPass) return;
    if (!byDate.has(p.date)) byDate.set(p.date, { date: p.date, proofs: [], emergencyPass: null });
    byDate.get(p.date).emergencyPass = p.emergencyPass;
  });
  const byCreation = (a, b) => a.createdAt.localeCompare(b.createdAt) || (a.id ?? 0) - (b.id ?? 0);
  byDate.forEach((entry) => entry.proofs.sort(byCreation));
  return [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, days);
}

/** Blob URL helper for displaying a stored proof photo (caller must revoke it). */
export function proofToBlob(proof) {
  if (!proof?.photo) return null;
  return new Blob([proof.photo], { type: proof.mimeType || 'image/jpeg' });
}

const addDays = (dateStr, n) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d + n);
  return formatDateYYYYMMDD(date);
};

/**
 * Emergency pass availability: { available, lastUsed, nextAvailableDate, activeToday }.
 * Passes are stored on dailyProgress records ({ emergencyPass: { reason, usedAt } }).
 */
export async function getEmergencyPassStatus(today = formatDateYYYYMMDD(new Date())) {
  await ensureDbOpen();
  const windowStart = addDays(today, -(EMERGENCY_PASS_COOLDOWN_DAYS - 1));
  const recent = await db.dailyProgress.where('date').between(windowStart, today, true, true).toArray();
  const used = recent.filter((r) => r.emergencyPass).sort((a, b) => b.date.localeCompare(a.date));
  const last = used[0] || null;
  return {
    activeToday: Boolean(last && last.date === today),
    available: !last,
    lastUsed: last ? last.date : null,
    nextAvailableDate: last ? addDays(last.date, EMERGENCY_PASS_COOLDOWN_DAYS) : today
  };
}

export function countWords(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

/** Uses today's emergency pass (unlocks everything for today). Throws when not allowed. */
export async function activateEmergencyPass(reason, { today = formatDateYYYYMMDD(new Date()), studyDay = null } = {}) {
  if (countWords(reason) < EMERGENCY_PASS_MIN_WORDS) {
    throw new Error(`Escreva o motivo com pelo menos ${EMERGENCY_PASS_MIN_WORDS} palavras.`);
  }
  const status = await getEmergencyPassStatus(today);
  if (status.activeToday) return status;
  if (!status.available) {
    throw new Error(`O próximo passe de emergência fica disponível em ${status.nextAvailableDate}.`);
  }
  await db.transaction('rw', db.dailyProgress, async () => {
    const existing = await db.dailyProgress.get(today);
    const now = new Date().toISOString();
    await db.dailyProgress.put({
      ...(existing || {}),
      date: today,
      studyDay: existing?.studyDay ?? studyDay,
      pillars: { ...EMPTY_PILLARS, ...(existing?.pillars || {}) },
      finishedAt: existing?.finishedAt ?? null,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      emergencyPass: { reason: String(reason).trim(), usedAt: now }
    });
  });
  return getEmergencyPassStatus(today);
}
