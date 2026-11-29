/**
 * Cofre de progresso (Deck SM-2): junta numa "ficha" por palavra/frase tudo o que o app sabe sobre ela:
 * - cartões SM-2 (`flashcards`), inclusive os do Caderno de Erros;
 * - palavras estudadas do Dicionário Diário (`dailyWords`, ciclo 15-30-45);
 * - gravações de voz (`voiceRecordings`), da Biblioteca de Pronúncia e de outras seções.
 *
 * As fichas são derivadas (nada novo é gravado): a mesma palavra vinda de lugares diferentes
 * vira uma ficha só, unida pelo texto normalizado.
 */
import { db, ensureDbOpen, isDailyWordDue, reviewFlashcard, completeDailyWordReview } from './db';
import { isCardDue, formatDateYYYYMMDD } from './sm2Algorithm';
import { listRecordingSummaries, PRONUNCIATION_LIBRARY_SOURCE } from './voiceRecordings';
import { PRONUNCIATION_DICT } from '../data/pronunciationDict';
import { SHADOWING_SENTENCES } from '../data/shadowingSentences';

export const SOURCE_LABELS = {
  dictionary: 'Dicionário',
  pronunciation: 'Pronúncia',
  shadowing: 'Shadowing',
  reading: 'Leitura',
  errors: 'Caderno de erros',
  tcf: 'TCF',
  ai: 'Corretor IA',
  video: 'Vídeos',
  deck: 'Deck'
};

export const STATUS_LABELS = { new: 'Nova', reviewing: 'Revisando', mastered: 'Dominada' };

/** Texto usado para unir a mesma palavra vinda de seções diferentes. Mantém os acentos. */
export function normalizeTerm(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[«»"“”„]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s.,;:!?¡¿'’-]+|[\s.,;:!?¡¿-]+$/g, '')
    .trim();
}

/** De qual seção veio um cartão SM-2 (pela categoria gravada nele). */
export function flashcardSource(card) {
  const category = String(card?.category || '');
  const text = `${category} ${card?.context || ''}`;
  if (/shadowing/i.test(text)) return 'shadowing';
  if (/\bTCF\b/.test(text)) return 'tcf';
  if (/Camille|Corretor/i.test(text)) return 'ai';
  if (card?.isFromErrorLog || /^Caderno de Erros/i.test(category)) return 'errors';
  if (/Dicionário/i.test(category)) return 'dictionary';
  if (/Leitura|Petit Prince/i.test(category)) return 'reading';
  if (/Pronúncia/i.test(category)) return 'pronunciation';
  if (/Transcrição|Cartoon|Vídeo/i.test(text)) return 'video';
  return 'deck';
}

/** Origem de uma gravação de voz (campo `source` do registro). */
export function recordingSource(recording) {
  const source = String(recording?.source || PRONUNCIATION_LIBRARY_SOURCE);
  if (source === PRONUNCIATION_LIBRARY_SOURCE) return 'pronunciation';
  if (/shadowing/i.test(source)) return 'shadowing';
  return SOURCE_LABELS[source] ? source : 'pronunciation';
}

/** Próxima data pendente de um cartão SM-2 (ciclo 15-30-45 ou nextReviewDate). */
function flashcardNextReview(card) {
  if (card.isMastered) return null;
  if (Array.isArray(card.reviewDates) && card.reviewDates.length > 0) {
    const rep = Math.max(0, Number(card.repetition) || 0);
    return card.reviewDates[Math.min(rep, card.reviewDates.length - 1)] || null;
  }
  return card.nextReviewDate ? String(card.nextReviewDate).slice(0, 10) : null;
}

function emptyEntry(key, term) {
  return {
    key,
    term,
    translation: '',
    ipa: '',
    level: '',
    sources: [],
    flashcardId: null,
    dailyWordId: null,
    pronunciationId: null,
    status: 'new',
    due: false,
    dueFrom: [],
    nextReview: null,
    recordings: [],
    recordingIds: [],
    recordingCount: 0,
    firstScore: null,
    lastScore: null,
    bestScore: null,
    lastActivity: null
  };
}

const STATUS_RANK = { new: 0, reviewing: 1, mastered: 2 };
const laterIso = (a, b) => (!a ? b || null : !b ? a : a > b ? a : b);
const earlierDate = (a, b) => (!a ? b || null : !b ? a : a < b ? a : b);

/**
 * Monta as fichas a partir dos registros crus. Função pura (testável sem banco).
 * - dailyWords: só entram as palavras já estudadas (o Dicionário tem centenas de palavras-semente).
 * - status: a ficha fica com o estado mais avançado entre as fontes (dominada > revisando > nova).
 * - due: há revisão pendente hoje (Dicionário ou SM-2); `dueFrom` diz de qual fonte.
 */
export function buildVault({ flashcards = [], dailyWords = [], recordings = [], pronunciationDict = PRONUNCIATION_DICT, shadowingSentences = SHADOWING_SENTENCES, today = formatDateYYYYMMDD(new Date()) } = {}) {
  const entries = new Map();
  const dictById = new Map(pronunciationDict.map((item) => [String(item.id), item]));
  const dictByTerm = new Map(pronunciationDict.map((item) => [normalizeTerm(item.word), item]));
  const shadowById = new Map(shadowingSentences.map((item) => [`shadow-${item.id}`, item]));

  const entryFor = (term) => {
    const key = normalizeTerm(term);
    if (!key) return null;
    if (!entries.has(key)) entries.set(key, emptyEntry(key, String(term).trim()));
    return entries.get(key);
  };
  const addSource = (entry, source) => {
    if (!entry.sources.includes(source)) entry.sources.push(source);
  };
  const raiseStatus = (entry, status) => {
    if (STATUS_RANK[status] > STATUS_RANK[entry.status]) entry.status = status;
  };
  const fill = (entry, { translation, ipa, level }) => {
    if (!entry.translation && translation) entry.translation = translation;
    if (!entry.ipa && ipa) entry.ipa = ipa;
    if (!entry.level && level) entry.level = level;
  };

  dailyWords.forEach((word) => {
    const studied = Boolean(word.studiedAt || word.estudado || word.isMastered);
    if (!studied) return;
    const entry = entryFor(word.word || word.palavra);
    if (!entry) return;
    entry.dailyWordId = word.id;
    addSource(entry, 'dictionary');
    fill(entry, { translation: word.translation || word.traducao, ipa: word.ipa || word.fonetica_ipa, level: word.level || word.nivel });
    raiseStatus(entry, word.isMastered ? 'mastered' : 'reviewing');
    if (isDailyWordDue(word, today)) {
      entry.due = true;
      entry.dueFrom.push('dictionary');
    }
    const pending = (word.reviewDates || []).filter((d) => typeof d === 'string').sort()[0];
    entry.nextReview = earlierDate(entry.nextReview, pending);
    entry.lastActivity = laterIso(entry.lastActivity, word.ultima_revisao || word.studiedAt);
  });

  flashcards.forEach((card) => {
    const entry = entryFor(card.front);
    if (!entry) return;
    entry.flashcardId = card.id;
    addSource(entry, flashcardSource(card));
    fill(entry, { translation: String(card.back || '').split('\n')[0], ipa: card.phonetic });
    const reviewed = Boolean(card.lastReviewedAt) || Number(card.repetition) > 0;
    raiseStatus(entry, card.isMastered ? 'mastered' : reviewed ? 'reviewing' : 'new');
    if (isCardDue(card, today)) {
      entry.due = true;
      entry.dueFrom.push('flashcard');
    }
    entry.nextReview = earlierDate(entry.nextReview, flashcardNextReview(card));
    entry.lastActivity = laterIso(entry.lastActivity, card.lastReviewedAt || card.createdAt);
  });

  recordings.forEach((rec) => {
    const dictItem = dictById.get(String(rec.wordId)) || dictByTerm.get(normalizeTerm(rec.word));
    const entry = entryFor(rec.word || dictItem?.word);
    if (!entry) return;
    addSource(entry, recordingSource(rec));
    if (dictItem) {
      entry.pronunciationId = entry.pronunciationId ?? dictItem.id;
      fill(entry, { translation: dictItem.translation, ipa: dictItem.ipa, level: dictItem.level });
    }
    const sentence = shadowById.get(String(rec.wordId));
    if (sentence) fill(entry, { translation: sentence.portuguese, ipa: sentence.phoneticGuide, level: sentence.level });
    raiseStatus(entry, 'reviewing');
    entry.recordings.push(rec);
    entry.lastActivity = laterIso(entry.lastActivity, rec.recordedAt);
  });

  entries.forEach((entry) => {
    entry.recordings.sort((a, b) => String(b.recordedAt).localeCompare(String(a.recordedAt)));
    entry.recordingIds = entry.recordings.map((r) => r.id);
    entry.recordingCount = entry.recordings.length;
    const scored = entry.recordings.filter((r) => Number.isFinite(r.score));
    if (scored.length > 0) {
      entry.lastScore = scored[0].score;
      entry.firstScore = scored[scored.length - 1].score;
      entry.bestScore = Math.max(...scored.map((r) => r.score));
    }
    if (entry.status === 'mastered') entry.due = false;
  });

  return [...entries.values()].sort(
    (a, b) => Number(b.due) - Number(a.due) || String(b.lastActivity || '').localeCompare(String(a.lastActivity || ''))
  );
}

/** Números do painel: fila de hoje, em revisão, dominadas, gravações no mês e nota média por mês. */
export function vaultStats(entries, { now = new Date(), months = 6 } = {}) {
  const monthKey = (iso) => String(iso || '').slice(0, 7);
  const thisMonth = monthKey(now.toISOString());
  const recordings = entries.flatMap((e) => e.recordings);

  const monthly = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const inMonth = recordings.filter((r) => monthKey(r.recordedAt) === key);
    const scores = inMonth.map((r) => r.score).filter(Number.isFinite);
    monthly.push({
      key,
      label: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
      recordings: inMonth.length,
      avgScore: scores.length ? Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length) : null
    });
  }

  return {
    dueToday: entries.filter((e) => e.due).length,
    reviewing: entries.filter((e) => e.status === 'reviewing').length,
    mastered: entries.filter((e) => e.status === 'mastered').length,
    total: entries.length,
    recordingsThisMonth: recordings.filter((r) => monthKey(r.recordedAt) === thisMonth).length,
    monthly
  };
}

/** Filtros da lista de fichas. */
export function filterVault(entries, { query = '', status = 'all', source = 'all' } = {}) {
  const q = normalizeTerm(query);
  return entries.filter((e) => {
    if (status === 'due' && !e.due) return false;
    if (status === 'recorded' && e.recordingCount === 0) return false;
    if (['new', 'reviewing', 'mastered'].includes(status) && e.status !== status) return false;
    if (source !== 'all' && !e.sources.includes(source)) return false;
    if (q && !e.key.includes(q) && !normalizeTerm(e.translation).includes(q)) return false;
    return true;
  });
}

/** Lê o banco e monta as fichas. */
export async function loadVault({ today = formatDateYYYYMMDD(new Date()) } = {}) {
  await ensureDbOpen();
  const [flashcards, dailyWords, recordings] = await Promise.all([
    db.flashcards.toArray(),
    db.dailyWords.toArray(),
    listRecordingSummaries()
  ]);
  return buildVault({ flashcards, dailyWords, recordings, today });
}

/**
 * Revisa uma ficha da fila de hoje. `quality` segue o SM-2 (1 errei, 3 difícil, 4 bom, 5 fácil).
 * - Cartão SM-2 pendente: reviewFlashcard.
 * - Palavra do Dicionário pendente: "Errei" não conclui a etapa (ela volta amanhã); as outras concluem.
 */
export async function reviewVaultEntry(entry, quality, { today = formatDateYYYYMMDD(new Date()), rateFlashcard = reviewFlashcard } = {}) {
  const done = [];
  if (entry.dueFrom.includes('flashcard') && entry.flashcardId != null) {
    await rateFlashcard(entry.flashcardId, quality);
    done.push('flashcard');
  }
  if (entry.dueFrom.includes('dictionary') && entry.dailyWordId != null && quality >= 3) {
    await completeDailyWordReview(entry.dailyWordId, today);
    done.push('dictionary');
  }
  return done;
}
