/**
 * Progresso da seção de Escrita: um registro por dia do curso (store `writingEntries`).
 * { day, text, wordCount, exercises: { [key]: { answer, result } }, dictation: { [i]: {...} },
 *   feedback: { score, summary, corrections[], correctedText, tip } | null,
 *   createdAt, updatedAt, completedAt }
 */
import { db, ensureDbOpen } from './db';
import { countWords } from './writingCourse';

export async function listWritingEntries() {
  await ensureDbOpen();
  return db.writingEntries.toArray();
}

export async function getWritingEntry(day) {
  await ensureDbOpen();
  return (await db.writingEntries.get(day)) || null;
}

/** Salva parte do dia (rascunho, exercícios, correção). Não muda `completedAt`. */
export async function saveWritingEntry(day, patch) {
  await ensureDbOpen();
  return db.transaction('rw', db.writingEntries, async () => {
    const now = new Date().toISOString();
    const current = (await db.writingEntries.get(day)) || { day, text: '', exercises: {}, dictation: {}, feedback: null, createdAt: now, completedAt: null };
    const next = { ...current, ...patch, day, updatedAt: now };
    next.wordCount = countWords(next.text);
    await db.writingEntries.put(next);
    return next;
  });
}

/** Marca o dia como concluído (mantém a data da primeira conclusão). */
export async function completeWritingDay(day, patch = {}) {
  const current = await getWritingEntry(day);
  return saveWritingEntry(day, { ...patch, completedAt: current?.completedAt || new Date().toISOString() });
}
