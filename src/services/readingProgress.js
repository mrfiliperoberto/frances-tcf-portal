import { db, ensureDbOpen } from './db';
import { LIBRARY_BOOKS, FIRST_BOOK_ID, countSentences, chapterLength } from '../data/library';

export const READING_FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'reading', label: 'Lendo' },
  { id: 'unread', label: 'Não lidos' },
  { id: 'finished', label: 'Lidos' }
];

export function emptyReading(bookId) {
  return { bookId, chapterId: null, sentenceIndex: -1, completedChapters: [], openedAt: null, lastReadAt: null, finishedAt: null };
}

/** Estado do livro: não lido (nunca aberto), lendo, lido (todos os capítulos concluídos). */
export function bookStatus(book, record) {
  if (!record || !record.openedAt) return 'unread';
  const done = new Set(record.completedChapters || []);
  return book.chapters.every((ch) => done.has(ch.id)) ? 'finished' : 'reading';
}

/**
 * Porcentagem lida: frases dos capítulos concluídos + frases até o marcador no capítulo atual
 * (se ele não estiver concluído). 0-100, arredondado.
 */
export function bookProgressPercent(book, record) {
  if (!record) return 0;
  const total = countSentences(book);
  if (total === 0) return 0;
  const done = new Set(record.completedChapters || []);
  let read = book.chapters.filter((ch) => done.has(ch.id)).reduce((sum, ch) => sum + chapterLength(ch), 0);
  const current = book.chapters.find((ch) => ch.id === record.chapterId);
  if (current && !done.has(current.id) && record.sentenceIndex >= 0) {
    read += Math.min(record.sentenceIndex + 1, chapterLength(current));
  }
  return Math.min(100, Math.round((read / total) * 100));
}

/** Onde continuar: o capítulo do marcador, ou o primeiro capítulo não concluído. */
export function resumePosition(book, record) {
  const done = new Set(record?.completedChapters || []);
  const marked = book.chapters.find((ch) => ch.id === record?.chapterId);
  if (marked && !done.has(marked.id)) return { chapterId: marked.id, sentenceIndex: Math.max(0, record.sentenceIndex) };
  const next = book.chapters.find((ch) => !done.has(ch.id)) || book.chapters[0];
  return { chapterId: next.id, sentenceIndex: 0 };
}

/**
 * Os outros livros ficam trancados até o primeiro (Le Petit Prince) ser lido até o fim.
 * O próprio primeiro livro nunca é trancado.
 */
export function isBookLocked(book, progressById = {}, books = LIBRARY_BOOKS) {
  if (book.id === FIRST_BOOK_ID) return false;
  const first = books.find((b) => b.id === FIRST_BOOK_ID);
  return Boolean(first) && bookStatus(first, progressById[FIRST_BOOK_ID]) !== 'finished';
}

/** Estante: filtro, busca (título/autor) e ordem (recentes primeiro, depois os não abertos). */
export function shelf(books, progressById, { filter = 'all', query = '', sort = 'recent' } = {}) {
  const q = query.trim().toLowerCase();
  const list = books
    .map((book) => {
      const record = progressById[book.id];
      return { book, record, status: bookStatus(book, record), percent: bookProgressPercent(book, record), locked: isBookLocked(book, progressById, books) };
    })
    .filter((item) => filter === 'all' || item.status === filter)
    .filter((item) => !q || `${item.book.title} ${item.book.author}`.toLowerCase().includes(q));
  if (sort === 'title') return list.sort((a, b) => a.book.title.localeCompare(b.book.title, 'fr'));
  return list.sort((a, b) => String(b.record?.lastReadAt || '').localeCompare(String(a.record?.lastReadAt || '')));
}

/**
 * Lê o progresso de todos os livros. Compatibilidade: quem já tinha concluído o capítulo I de
 * Le Petit Prince na versão antiga (store guidedReading) começa com ele concluído.
 */
export async function getAllReadingProgress() {
  await ensureDbOpen();
  const rows = await db.readingProgress.toArray();
  const byId = Object.fromEntries(rows.map((r) => [r.bookId, r]));
  if (!byId['le-petit-prince']) {
    const legacy = await db.guidedReading.toArray().catch(() => []);
    if (legacy.some((ch) => ch.is_completed)) {
      // openedAt antigo: o livro conta como aberto, mas fica atrás dos lidos recentemente na estante
      byId['le-petit-prince'] = { ...emptyReading('le-petit-prince'), completedChapters: ['chapitre-1'], openedAt: '1970-01-01T00:00:00.000Z' };
    }
  }
  return byId;
}

async function update(bookId, mutate) {
  await ensureDbOpen();
  let saved;
  await db.transaction('rw', db.readingProgress, async () => {
    const current = (await db.readingProgress.get(bookId)) || emptyReading(bookId);
    const next = mutate({ ...current, completedChapters: [...(current.completedChapters || [])] });
    const now = new Date().toISOString();
    next.openedAt = next.openedAt || now;
    next.lastReadAt = now;
    const book = LIBRARY_BOOKS.find((b) => b.id === bookId);
    if (book && bookStatus(book, next) === 'finished') next.finishedAt = next.finishedAt || now;
    else next.finishedAt = null;
    await db.readingProgress.put(next);
    saved = next;
  });
  return saved;
}

/** Marca o livro como aberto (entra em "Lendo"). */
export async function openBook(bookId) {
  return update(bookId, (record) => record);
}

/** Guarda o marcador: a última frase lida/ouvida do capítulo. */
export async function saveBookmark(bookId, chapterId, sentenceIndex) {
  return update(bookId, (record) => ({ ...record, chapterId, sentenceIndex: Math.max(0, Number(sentenceIndex) || 0) }));
}

/** Conclui (ou reabre) um capítulo. */
export async function setChapterCompleted(bookId, chapterId, completed = true) {
  return update(bookId, (record) => {
    const set = new Set(record.completedChapters);
    if (completed) set.add(chapterId);
    else set.delete(chapterId);
    return { ...record, completedChapters: [...set] };
  });
}
