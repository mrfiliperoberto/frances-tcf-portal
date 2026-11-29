import { db, ensureDbOpen } from './db';
import { formatDateYYYYMMDD } from './sm2Algorithm';

/** Os 4 passos do método, na ordem. */
export const SHADOWING_STEPS = [
  { id: 'listen', label: 'Ouvir', hint: 'Ouça a frase 3 vezes; na 3ª, sem o texto.' },
  { id: 'chunks', label: 'Blocos', hint: 'Repita bloco por bloco.' },
  { id: 'shadow', label: 'Sombra', hint: 'Grave falando junto com o áudio.' },
  { id: 'solo', label: 'Sozinho', hint: 'Grave sem o áudio e compare.' }
];

/** Nota da IA que conta como "dominada". */
export const MASTERY_SCORE = 85;
/** Sem nota da IA: dias diferentes com o passo "Sozinho" feito para contar como dominada. */
export const MASTERY_DAYS = 3;

export const SHADOWING_RECORDING_SOURCE = 'shadowing';
/** wordId das gravações do Shadowing (as do Deck são unidas pelo texto da frase). */
export const shadowingWordId = (sentenceId) => `shadow-${sentenceId}`;

export function emptyProgress(sentenceId) {
  return {
    sentenceId,
    status: 'new',
    stepsDone: { listen: false, chunks: false, shadow: false, solo: false },
    attempts: 0,
    bestScore: null,
    lastScore: null,
    soloDays: [],
    lastPracticedAt: null,
    masteredAt: null
  };
}

/** Estado derivado: dominada com nota >= MASTERY_SCORE ou com o passo final feito em MASTERY_DAYS dias. */
export function deriveStatus(record) {
  if (!record) return 'new';
  if ((Number.isFinite(record.bestScore) && record.bestScore >= MASTERY_SCORE) || (record.soloDays || []).length >= MASTERY_DAYS) {
    return 'mastered';
  }
  const anyStep = Object.values(record.stepsDone || {}).some(Boolean);
  return anyStep || record.attempts > 0 ? 'practicing' : 'new';
}

/**
 * Frase do dia: dentro do nível escolhido (na ordem da lista), a primeira em prática que não foi
 * praticada hoje; senão a primeira nova; senão a primeira não dominada; senão a primeira.
 */
export function pickSentenceOfTheDay(sentences, progressById = {}, { today = formatDateYYYYMMDD(new Date()) } = {}) {
  if (!sentences.length) return null;
  const statusOf = (s) => deriveStatus(progressById[s.id]);
  const practicedToday = (s) => String(progressById[s.id]?.lastPracticedAt || '').slice(0, 10) === today;
  return (
    sentences.find((s) => statusOf(s) === 'practicing' && !practicedToday(s)) ||
    sentences.find((s) => statusOf(s) === 'new') ||
    sentences.find((s) => statusOf(s) !== 'mastered') ||
    sentences[0]
  );
}

/** Resumo para a trilha: quantas novas / em prática / dominadas. */
export function summarizeProgress(sentences, progressById = {}) {
  const counts = { new: 0, practicing: 0, mastered: 0 };
  sentences.forEach((s) => {
    counts[deriveStatus(progressById[s.id])] += 1;
  });
  return { ...counts, total: sentences.length };
}

export async function getAllShadowingProgress() {
  await ensureDbOpen();
  const rows = await db.shadowingProgress.toArray();
  return Object.fromEntries(rows.map((r) => [r.sentenceId, r]));
}

async function update(sentenceId, mutate) {
  await ensureDbOpen();
  let saved;
  await db.transaction('rw', db.shadowingProgress, async () => {
    const current = (await db.shadowingProgress.get(sentenceId)) || emptyProgress(sentenceId);
    const next = mutate({ ...current, stepsDone: { ...current.stepsDone }, soloDays: [...(current.soloDays || [])] });
    next.lastPracticedAt = new Date().toISOString();
    const status = deriveStatus(next);
    if (status === 'mastered' && !next.masteredAt) next.masteredAt = next.lastPracticedAt;
    next.status = status;
    await db.shadowingProgress.put(next);
    saved = next;
  });
  return saved;
}

/** Marca um passo do método como feito para a frase. */
export async function markShadowingStep(sentenceId, stepId) {
  if (!SHADOWING_STEPS.some((s) => s.id === stepId)) throw new Error(`Passo desconhecido: ${stepId}`);
  return update(sentenceId, (record) => {
    record.stepsDone[stepId] = true;
    return record;
  });
}

/** Registra uma gravação do passo "Sozinho": conta a tentativa e o dia (sem nota). */
export async function recordSoloAttempt(sentenceId, { today = formatDateYYYYMMDD(new Date()) } = {}) {
  return update(sentenceId, (record) => {
    record.stepsDone.solo = true;
    record.attempts = (record.attempts || 0) + 1;
    if (!record.soloDays.includes(today)) record.soloDays.push(today);
    return record;
  });
}

/** Guarda a nota da IA (0-100) de uma tentativa. Só é chamada quando a IA realmente avaliou. */
export async function recordSoloScore(sentenceId, score) {
  const value = Number(score);
  if (!Number.isFinite(value)) throw new Error('Nota inválida.');
  return update(sentenceId, (record) => {
    record.lastScore = value;
    record.bestScore = Number.isFinite(record.bestScore) ? Math.max(record.bestScore, value) : value;
    return record;
  });
}
