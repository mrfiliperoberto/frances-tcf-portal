/**
 * Seção de Escrita: roteiro de cada dia, correção dos exercícios e contagem de palavras
 * (funções puras; o progresso salvo fica em services/writingProgress.js).
 */
import { WRITING_FINAL_DAY, WRITING_STAGES, WRITING_UNITS } from '../data/writingCourse';

export const TOTAL_WRITING_DAYS = 365;
export const DAYS_PER_UNIT = 7;

/** Tamanho das tarefas do TCF (unidades de prática das tarefas 1, 2 e 3). */
const UNIT_WORDS = { u47: [60, 120], u48: [120, 150], u49: [120, 180] };

/** Roteiro da semana: exercícios do dia, tema e tipo (os dias 5 e 6 reescrevem os textos dos dias 1 e 2). */
const WEEK = [
  { kind: 'learn', label: 'Aprender a regra', exercises: [0, 1], prompt: 0 },
  { kind: 'practice', label: 'Praticar', exercises: [2, 3], prompt: 1 },
  { kind: 'practice', label: 'Praticar', exercises: [4, 5], prompt: 2 },
  { kind: 'dictation', label: 'Ditado', exercises: [], prompt: 3 },
  { kind: 'rewrite', label: 'Revisar e reescrever', exercises: [0, 2, 4], prompt: 0, rewriteOffset: 4 },
  { kind: 'rewrite', label: 'Revisar e reescrever', exercises: [1, 3, 5], prompt: 1, rewriteOffset: 4 },
  { kind: 'weekly', label: 'Produção da semana', exercises: [], prompt: 'weekly' }
];

export const DAY_KIND_LABELS = Object.freeze({
  learn: 'Aprender',
  practice: 'Praticar',
  dictation: 'Ditado',
  rewrite: 'Reescrever',
  weekly: 'Produção da semana',
  final: 'Simulado final'
});

export const clampDay = (day) => Math.min(TOTAL_WRITING_DAYS, Math.max(1, Math.round(Number(day) || 1)));

export function stageById(id) {
  return WRITING_STAGES.find((s) => s.id === id) || WRITING_STAGES[0];
}

/** Primeiro e último dia de cada etapa (derivados das unidades). */
export function stageRanges(units = WRITING_UNITS) {
  return WRITING_STAGES.map((stage) => {
    const indexes = units.map((u, i) => (u.stage === stage.id ? i : -1)).filter((i) => i >= 0);
    const first = indexes[0] * DAYS_PER_UNIT + 1;
    const last = stage.id === WRITING_STAGES.at(-1).id ? TOTAL_WRITING_DAYS : (indexes.at(-1) + 1) * DAYS_PER_UNIT;
    return { ...stage, firstDay: first, lastDay: last };
  });
}

/**
 * O que fazer no dia: unidade, etapa, tipo, exercícios, ditado, tema, faixa de palavras
 * e (dias 5 e 6) o dia cujo texto deve ser reescrito.
 */
export function dayPlan(dayInput) {
  const day = clampDay(dayInput);
  if (day === WRITING_FINAL_DAY.day) {
    const stage = stageById(4);
    return {
      day,
      kind: 'final',
      label: DAY_KIND_LABELS.final,
      stage,
      unit: null,
      unitNumber: null,
      dayInUnit: null,
      title: WRITING_FINAL_DAY.title,
      rule: WRITING_FINAL_DAY.rule,
      examples: [],
      exercises: [],
      dictation: [],
      prompt: WRITING_FINAL_DAY.prompt,
      words: WRITING_FINAL_DAY.words,
      rewriteOf: null
    };
  }
  const unitIndex = Math.floor((day - 1) / DAYS_PER_UNIT);
  const unit = WRITING_UNITS[unitIndex];
  const dayInUnit = ((day - 1) % DAYS_PER_UNIT) + 1;
  const step = WEEK[dayInUnit - 1];
  const stage = stageById(unit.stage);
  const baseWords = UNIT_WORDS[unit.id] || stage.words;
  const words = step.kind === 'weekly' && !UNIT_WORDS[unit.id] ? [Math.round(baseWords[0] * 1.5), Math.round(baseWords[1] * 1.5)] : baseWords;
  return {
    day,
    kind: step.kind,
    label: step.label,
    stage,
    unit,
    unitNumber: unitIndex + 1,
    dayInUnit,
    title: unit.title,
    rule: unit.rule,
    examples: unit.examples,
    exercises: step.exercises.map((i) => ({ ...unit.exercises[i], key: `${unit.id}-${i}` })),
    dictation: step.kind === 'dictation' ? unit.examples.map((e) => e.fr) : [],
    prompt: step.prompt === 'weekly' ? unit.weekly : unit.prompts[step.prompt],
    words,
    rewriteOf: step.rewriteOffset ? day - step.rewriteOffset : null
  };
}

/* ---------------- correção dos exercícios ---------------- */

const stripAccents = (text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Minúsculas, apóstrofos e aspas unificados, espaços e pontuação final ignorados. */
export function normalizeAnswer(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[’`´]/g, "'")
    .replace(/[«»“”"]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([?!;:,.])/g, '$1')
    .replace(/\s*'\s*/g, "'")
    .replace(/[.!?…;:,\s]+$/g, '')
    .trim();
}

/** Exercício aberto (sem resposta única): o prompt começa com "(". O aluno compara com o exemplo. */
export const isOpenExercise = (exercise) => /^\(/.test(String(exercise?.prompt || '').trim());

/**
 * 'correct' | 'accents' (certo, mas faltam ou sobram acentos) | 'wrong' | 'empty'.
 * Aceita a resposta inteira ou só a lacuna (___) preenchida.
 */
export function checkAnswer(exercise, input) {
  const value = normalizeAnswer(input);
  if (!value) return 'empty';
  const candidates = [value];
  if (String(exercise.prompt).includes('___')) candidates.push(normalizeAnswer(exercise.prompt.replace('___', input)));
  const answers = (exercise.answers || []).map(normalizeAnswer);
  if (candidates.some((c) => answers.includes(c))) return 'correct';
  const loose = answers.map(stripAccents);
  if (candidates.some((c) => loose.includes(stripAccents(c)))) return 'accents';
  return 'wrong';
}

/** Ditado: compara a frase digitada com a original. */
export function checkDictation(sentence, input) {
  return checkAnswer({ prompt: sentence, answers: [sentence] }, input);
}

/* ---------------- texto ---------------- */

/** Palavras do texto ("l'homme" conta como uma). */
export function countWords(text) {
  return String(text || '')
    .split(/\s+/)
    .filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

/** 'short' | 'ok' | 'long' para a faixa [min, max]. */
export function wordStatus(count, [min, max]) {
  if (count < min) return 'short';
  if (count > max) return 'long';
  return 'ok';
}

/** Mínimo para concluir o dia: 60% do mínimo da faixa (o texto pode ficar curto num dia corrido). */
export const minWordsToComplete = ([min]) => Math.max(5, Math.ceil(min * 0.6));

/* ---------------- progresso ---------------- */

/** Próximo dia a fazer: o primeiro dia ainda não concluído (365 quando tudo foi feito). */
export function nextWritingDay(entries = []) {
  const done = new Set(entries.filter((e) => e?.completedAt).map((e) => e.day));
  for (let day = 1; day <= TOTAL_WRITING_DAYS; day += 1) {
    if (!done.has(day)) return day;
  }
  return TOTAL_WRITING_DAYS;
}

/** Estatísticas: dias concluídos, palavras escritas, média de erros nos últimos textos corrigidos. */
export function writingStats(entries = []) {
  const done = entries.filter((e) => e?.completedAt);
  const corrected = done.filter((e) => e.feedback).sort((a, b) => String(a.completedAt).localeCompare(String(b.completedAt)));
  const avg = (list) => (list.length ? list.reduce((sum, e) => sum + (e.feedback.corrections?.length || 0), 0) / list.length : null);
  const recent = corrected.slice(-5);
  const previous = corrected.slice(-10, -5);
  return {
    daysDone: done.length,
    words: done.reduce((sum, e) => sum + (e.wordCount || 0), 0),
    avgErrorsRecent: avg(recent),
    avgErrorsPrevious: avg(previous),
    byStage: stageRanges().map((s) => ({
      id: s.id,
      done: done.filter((e) => e.day >= s.firstDay && e.day <= s.lastDay).length,
      total: s.lastDay - s.firstDay + 1
    }))
  };
}
