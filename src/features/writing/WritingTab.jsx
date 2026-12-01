import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { PenLine, Volume2, ChevronLeft, ChevronRight, ChevronDown, CheckCircle2, Sparkles, Layers, RotateCcw, Map as MapIcon, History, Check } from 'lucide-react';
import { useFrenchAudio } from '../../hooks/useFrenchAudio';
import { WRITING_UNITS } from '../../data/writingCourse';
import {
  DAY_KIND_LABELS,
  DAYS_PER_UNIT,
  TOTAL_WRITING_DAYS,
  checkAnswer,
  checkDictation,
  clampDay,
  countWords,
  dayPlan,
  isOpenExercise,
  minWordsToComplete,
  nextWritingDay,
  stageRanges,
  wordStatus,
  writingStats
} from '../../services/writingCourse';
import { completeWritingDay, listWritingEntries, saveWritingEntry } from '../../services/writingProgress';
import { correctWritingText, getGeminiApiKey } from '../../services/geminiService';
import { addErrorToDeck } from '../../services/db';

const card = 'rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800/80 shadow-xs';
const RESULT_STYLE = {
  correct: 'text-emerald-700 dark:text-emerald-400',
  self: 'text-emerald-700 dark:text-emerald-400',
  accents: 'text-amber-700 dark:text-amber-400',
  wrong: 'text-red-700 dark:text-red-400'
};

function SpeakButton({ text, onSpeak, label = 'Ouvir' }) {
  return (
    <button
      type="button"
      onClick={() => onSpeak(text)}
      className="shrink-0 p-1.5 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-700/10 dark:text-slate-400 dark:hover:text-red-400 transition cursor-pointer"
      aria-label={`${label}: ${text}`}
      title={label}
    >
      <Volume2 className="w-4 h-4" />
    </button>
  );
}

/** Um exercício: resposta, conferir, resultado (com "minha resposta também está certa"). */
export function ExerciseItem({ index, exercise, saved, onSave }) {
  const [answer, setAnswer] = useState(saved?.answer || '');
  const [revealed, setRevealed] = useState(Boolean(saved));
  const open = isOpenExercise(exercise);
  const result = saved?.result;

  useEffect(() => {
    setAnswer(saved?.answer || '');
    setRevealed(Boolean(saved));
  }, [exercise.key, saved]);

  const check = () => {
    if (open) {
      setRevealed(true);
      onSave({ answer, result: answer.trim() ? 'self' : 'shown' });
      return;
    }
    onSave({ answer, result: checkAnswer(exercise, answer) });
    setRevealed(true);
  };

  return (
    <li className="space-y-2">
      <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
        {index + 1}. {exercise.instruction}
      </p>
      <p className="text-sm font-semibold text-slate-900 dark:text-white">{exercise.prompt}</p>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && check()}
          lang="fr"
          spellCheck={false}
          autoComplete="off"
          placeholder="Sua resposta em francês"
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-700/40"
          aria-label={`Resposta do exercício ${index + 1}`}
        />
        <button
          type="button"
          onClick={check}
          className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold cursor-pointer"
        >
          {open ? 'Ver exemplo' : 'Conferir'}
        </button>
      </div>
      {revealed && result && (
        <div className="text-xs space-y-1">
          {result === 'correct' && <p className={RESULT_STYLE.correct}>✅ Certo!</p>}
          {result === 'self' && <p className={RESULT_STYLE.self}>✅ Marcada como certa.</p>}
          {result === 'accents' && <p className={RESULT_STYLE.accents}>⚠️ Quase: confira os acentos. Esperado: <strong lang="fr">{exercise.answers[0]}</strong></p>}
          {(result === 'wrong' || result === 'empty' || result === 'shown') && (
            <p className={RESULT_STYLE.wrong}>
              {open ? '💡 Exemplo de resposta: ' : '❌ Resposta esperada: '}
              <strong lang="fr">{exercise.answers[0]}</strong>
            </p>
          )}
          {open && result === 'self' && (
            <p className="text-slate-500 dark:text-slate-400">
              💡 Exemplo: <strong lang="fr">{exercise.answers[0]}</strong>
            </p>
          )}
          {!open && (result === 'wrong' || result === 'accents') && answer.trim() && (
            <button type="button" onClick={() => onSave({ answer, result: 'self' })} className="font-bold text-slate-600 dark:text-slate-300 underline cursor-pointer">
              Minha resposta também está certa
            </button>
          )}
        </div>
      )}
    </li>
  );
}

/** Ditado: ouvir e escrever a frase. */
function DictationItem({ index, sentence, saved, onSave, onSpeak }) {
  const [answer, setAnswer] = useState(saved?.answer || '');
  useEffect(() => setAnswer(saved?.answer || ''), [sentence, saved]);
  const result = saved?.result;
  return (
    <li className="space-y-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onSpeak(sentence)}
          className="px-3 py-1.5 rounded-xl bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Volume2 className="w-3.5 h-3.5" /> Ouvir frase {index + 1}
        </button>
        {result && <span className={`text-xs font-bold ${RESULT_STYLE[result] || RESULT_STYLE.wrong}`}>{result === 'correct' ? '✅ Certo' : result === 'accents' ? '⚠️ Acentos' : '❌ Confira'}</span>}
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onSave({ answer, result: checkDictation(sentence, answer) })}
          lang="fr"
          spellCheck={false}
          autoComplete="off"
          placeholder="Escreva o que ouviu"
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-700/40"
          aria-label={`Ditado ${index + 1}`}
        />
        <button
          type="button"
          onClick={() => onSave({ answer, result: checkDictation(sentence, answer) })}
          className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold cursor-pointer"
        >
          Conferir
        </button>
      </div>
      {result && result !== 'correct' && (
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Frase original: <strong lang="fr">{sentence}</strong>
        </p>
      )}
    </li>
  );
}

/** Correção da IA: nota, resumo, erros (cada um pode ir para o Deck) e texto corrigido. */
export function FeedbackPanel({ feedback, onSpeak, onSaveError, savedErrors = new Set() }) {
  if (!feedback) return null;
  return (
    <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/30 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-emerald-600" /> Correção da IA
        </p>
        <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400">{`${feedback.score}/10`}</span>
      </div>
      {feedback.summary && <p className="text-sm text-slate-700 dark:text-slate-200">{feedback.summary}</p>}
      {feedback.corrections.length > 0 ? (
        <ul className="space-y-2">
          {feedback.corrections.map((c, i) => (
            <li key={`${c.original}-${i}`} className="p-3 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 space-y-1">
              <p className="text-sm">
                <span className="line-through text-red-700 dark:text-red-400" lang="fr">{c.original}</span>
                {' → '}
                <span className="font-bold text-emerald-700 dark:text-emerald-400" lang="fr">{c.corrected}</span>
              </p>
              {c.explanation && <p className="text-xs text-slate-600 dark:text-slate-300">{c.explanation}</p>}
              <button
                type="button"
                disabled={savedErrors.has(i)}
                onClick={() => onSaveError(c, i)}
                className="text-[11px] font-bold text-red-700 dark:text-red-400 inline-flex items-center gap-1 cursor-pointer disabled:text-slate-400 disabled:cursor-default"
              >
                <Layers className="w-3 h-3" /> {savedErrors.has(i) ? 'No Deck SM-2' : 'Salvar no Deck SM-2'}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-emerald-700 dark:text-emerald-400 font-bold">Nenhum erro encontrado. Parabéns!</p>
      )}
      {feedback.correctedText && (
        <div className="space-y-1">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
            Texto corrigido <SpeakButton text={feedback.correctedText} onSpeak={onSpeak} label="Ouvir o texto corrigido" />
          </p>
          <p className="text-sm text-slate-800 dark:text-slate-100 whitespace-pre-line" lang="fr">{feedback.correctedText}</p>
        </div>
      )}
      {feedback.tip && <p className="text-xs text-slate-600 dark:text-slate-300">💡 {feedback.tip}</p>}
    </div>
  );
}

/** Mapa do curso: etapas, unidades e os 7 dias de cada uma. */
export function CourseMap({ doneDays, currentDay, selectedDay, onPick }) {
  const ranges = stageRanges();
  const dot = (day) =>
    `w-7 h-7 rounded-lg text-[10px] font-bold cursor-pointer transition ${
      doneDays.has(day)
        ? 'bg-emerald-600 text-white'
        : day === currentDay
          ? 'bg-red-700 text-white'
          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
    } ${day === selectedDay ? 'ring-2 ring-offset-1 ring-red-700 dark:ring-offset-slate-900' : ''}`;
  return (
    <div className="space-y-5">
      {ranges.map((stage) => (
        <section key={stage.id} className="space-y-2">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Etapa {stage.id} · {stage.title} <span className="text-xs font-bold text-slate-400">({stage.level} · dias {stage.firstDay}–{stage.lastDay})</span>
          </h3>
          <ul className="space-y-1.5">
            {WRITING_UNITS.map((unit, i) => ({ unit, i })).filter(({ unit }) => unit.stage === stage.id).map(({ unit, i }) => (
              <li key={unit.id} className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3">
                <span className="sm:w-72 shrink-0 text-xs text-slate-700 dark:text-slate-200 truncate">
                  <strong>{i + 1}.</strong> {unit.title}
                </span>
                <span className="flex flex-wrap gap-1">
                  {Array.from({ length: DAYS_PER_UNIT }, (_, k) => i * DAYS_PER_UNIT + k + 1).map((day) => (
                    <button key={day} type="button" className={dot(day)} onClick={() => onPick(day)} aria-label={`Dia ${day}`} title={`Dia ${day}`}>
                      {day}
                    </button>
                  ))}
                </span>
              </li>
            ))}
            {stage.id === ranges.at(-1).id && (
              <li className="flex items-center gap-3">
                <span className="sm:w-72 text-xs text-slate-700 dark:text-slate-200"><strong>Final.</strong> Simulado das 3 tarefas do TCF</span>
                <button type="button" className={dot(TOTAL_WRITING_DAYS)} onClick={() => onPick(TOTAL_WRITING_DAYS)} aria-label={`Dia ${TOTAL_WRITING_DAYS}`}>
                  {TOTAL_WRITING_DAYS}
                </button>
              </li>
            )}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function WritingTab({ onShowToast }) {
  const { speakText } = useFrenchAudio();
  const speak = useCallback((text) => speakText(text), [speakText]);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [day, setDay] = useState(1);
  const [text, setText] = useState('');
  const [showRule, setShowRule] = useState(true);
  const [correcting, setCorrecting] = useState(false);
  const [savedErrors, setSavedErrors] = useState(() => new Set());
  const saveTimer = useRef(null);
  const topRef = useRef(null);

  const byDay = useMemo(() => new Map(entries.map((e) => [e.day, e])), [entries]);
  const entry = byDay.get(day) || null;
  const plan = useMemo(() => dayPlan(day), [day]);
  const currentDay = useMemo(() => nextWritingDay(entries), [entries]);
  const stats = useMemo(() => writingStats(entries), [entries]);
  const doneDays = useMemo(() => new Set(entries.filter((e) => e.completedAt).map((e) => e.day)), [entries]);
  const words = countWords(text);
  const status = wordStatus(words, plan.words);
  const hasKey = Boolean(getGeminiApiKey());

  const upsertLocal = (saved) => setEntries((prev) => [...prev.filter((e) => e.day !== saved.day), saved]);

  useEffect(() => {
    listWritingEntries()
      .then((list) => {
        setEntries(list);
        setDay(nextWritingDay(list));
      })
      .catch((err) => console.error('Erro ao carregar a Escrita:', err))
      .finally(() => setLoading(false));
  }, []);

  // Troca de dia: carrega o rascunho do dia e mostra a regra só no dia de aprender.
  useEffect(() => {
    setText(byDay.get(day)?.text || '');
    setShowRule(dayPlan(day).kind === 'learn' || dayPlan(day).kind === 'final');
    setSavedErrors(new Set());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, loading]);

  // Rascunho salvo automaticamente.
  const onTextChange = (value) => {
    setText(value);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveWritingEntry(day, { text: value }).then(upsertLocal).catch((err) => console.error('Erro ao salvar rascunho:', err));
    }, 700);
  };
  useEffect(() => () => clearTimeout(saveTimer.current), []);

  const goTo = (target) => {
    clearTimeout(saveTimer.current);
    if (text !== (entry?.text || '')) saveWritingEntry(day, { text }).then(upsertLocal).catch(() => {});
    setDay(clampDay(target));
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const saveExercise = async (key, value) => {
    const saved = await saveWritingEntry(day, { exercises: { ...(entry?.exercises || {}), [key]: value } });
    upsertLocal(saved);
  };
  const saveDictation = async (index, value) => {
    const saved = await saveWritingEntry(day, { dictation: { ...(entry?.dictation || {}), [index]: value } });
    upsertLocal(saved);
  };

  const correct = async () => {
    setCorrecting(true);
    try {
      const feedback = await correctWritingText({
        text,
        prompt: plan.prompt.fr,
        level: plan.stage.level,
        focus: plan.unit?.focus || 'as 3 tarefas do TCF',
        rule: plan.rule
      });
      upsertLocal(await saveWritingEntry(day, { text, feedback }));
      setSavedErrors(new Set());
    } catch (err) {
      if (onShowToast) onShowToast(`Não foi possível corrigir agora: ${err.message}`, 'error');
    } finally {
      setCorrecting(false);
    }
  };

  const complete = async () => {
    const saved = await completeWritingDay(day, { text });
    upsertLocal(saved);
    if (onShowToast) onShowToast(`✍️ Dia ${day} da Escrita concluído! ${saved.wordCount} palavras.`, 'success');
  };

  const saveError = async (c, index) => {
    try {
      await addErrorToDeck({ original: c.original, corrected: c.corrected, explanation: c.explanation || 'Correção da Escrita', source: 'Escrita' });
      setSavedErrors((prev) => new Set(prev).add(index));
      if (onShowToast) onShowToast('Erro salvo no Deck SM-2 para revisar.', 'success');
    } catch (err) {
      if (onShowToast) onShowToast(`Não foi possível salvar no Deck: ${err.message}`, 'error');
    }
  };

  if (loading) return <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">Carregando a Escrita…</div>;

  const rewriteEntry = plan.rewriteOf ? byDay.get(plan.rewriteOf) : null;
  const canComplete = words >= minWordsToComplete(plan.words);
  const trend =
    stats.avgErrorsRecent !== null && stats.avgErrorsPrevious !== null
      ? stats.avgErrorsRecent < stats.avgErrorsPrevious
        ? `📉 Menos erros: ${stats.avgErrorsRecent.toFixed(1)} por texto (antes ${stats.avgErrorsPrevious.toFixed(1)})`
        : `${stats.avgErrorsRecent.toFixed(1)} erros por texto nos últimos 5 corrigidos`
      : null;
  const recent = entries.filter((e) => e.completedAt).sort((a, b) => String(b.completedAt).localeCompare(String(a.completedAt))).slice(0, 6);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 font-sans" ref={topRef}>
      {/* Cabeçalho */}
      <header className={`${card} p-5 sm:p-6 space-y-4`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-red-700 text-white flex items-center justify-center shadow-sm" aria-hidden="true">
              <PenLine className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-xl sm:text-2xl text-slate-900 dark:text-white">Escrita</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">Do zero ao TCF: uma frase hoje, um texto completo no fim do ano.</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-extrabold text-slate-900 dark:text-white">
              {stats.daysDone} de {TOTAL_WRITING_DAYS} dias
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{stats.words} palavras escritas</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {stageRanges().map((s) => {
            const st = stats.byStage.find((b) => b.id === s.id);
            const pct = Math.round((st.done / st.total) * 100);
            const active = plan.stage.id === s.id;
            return (
              <div key={s.id} className={`p-2.5 rounded-2xl border ${active ? 'border-red-700/50 bg-red-700/5' : 'border-slate-200/70 dark:border-slate-800'}`}>
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Etapa {s.id} · {s.level}
                </p>
                <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">{s.title}</p>
                <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-emerald-600" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
        {trend && <p className="text-xs text-slate-600 dark:text-slate-300">{trend}</p>}
      </header>

      {/* Navegação entre os dias */}
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => goTo(day - 1)} disabled={day <= 1} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-40">
          <ChevronLeft className="w-4 h-4" /> <span className="hidden sm:inline">Dia anterior</span>
        </button>
        <div className="text-center">
          <p className="text-sm font-extrabold text-slate-900 dark:text-white">Dia {day}</p>
          {day !== currentDay && (
            <button type="button" onClick={() => goTo(currentDay)} className="text-[11px] font-bold text-red-700 dark:text-red-400 underline cursor-pointer">
              Ir para o dia de hoje ({currentDay})
            </button>
          )}
        </div>
        <button type="button" onClick={() => goTo(day + 1)} disabled={day >= TOTAL_WRITING_DAYS} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-40">
          <span className="hidden sm:inline">Próximo dia</span> <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* A lição do dia */}
      <article className={`${card} p-5 sm:p-6 space-y-5`}>
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
            Etapa {plan.stage.id} · {plan.stage.level}
            {plan.unitNumber ? ` · Unidade ${plan.unitNumber} · Dia ${plan.dayInUnit}/${DAYS_PER_UNIT}` : ''} · {DAY_KIND_LABELS[plan.kind]}
          </p>
          <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">{plan.title}</h2>
          {entry?.completedAt && (
            <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Dia concluído
            </p>
          )}
        </div>

        {/* Regra */}
        <section className="rounded-2xl bg-amber-500/5 border border-amber-500/30">
          <button type="button" onClick={() => setShowRule((v) => !v)} aria-expanded={showRule} className="w-full p-4 flex items-center justify-between gap-2 text-left cursor-pointer">
            <span className="text-sm font-extrabold text-slate-900 dark:text-white">📘 A regra{plan.unit ? `: ${plan.unit.focus}` : ''}</span>
            <ChevronDown className={`w-4 h-4 text-slate-500 transition ${showRule ? 'rotate-180' : ''}`} />
          </button>
          {showRule && (
            <div className="px-4 pb-4 space-y-3">
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{plan.rule}</p>
              {plan.examples.length > 0 && (
                <ul className="space-y-1.5">
                  {plan.examples.map((example) => (
                    <li key={example.fr} className="flex items-start gap-2">
                      <SpeakButton text={example.fr} onSpeak={speak} />
                      <span>
                        <span className="block text-sm font-semibold text-slate-900 dark:text-white" lang="fr">{example.fr}</span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400">{example.pt}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>

        {/* Exercícios */}
        {plan.exercises.length > 0 && (
          <section className="space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">✏️ Exercícios</h3>
            <ol className="space-y-4">
              {plan.exercises.map((exercise, i) => (
                <ExerciseItem key={exercise.key} index={i} exercise={exercise} saved={entry?.exercises?.[exercise.key]} onSave={(value) => saveExercise(exercise.key, value)} />
              ))}
            </ol>
          </section>
        )}

        {/* Ditado */}
        {plan.dictation.length > 0 && (
          <section className="space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">🎧 Ditado</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Ouça cada frase (quantas vezes quiser) e escreva exatamente o que ouviu, com acentos.</p>
            <ol className="space-y-4">
              {plan.dictation.map((sentence, i) => (
                <DictationItem key={sentence} index={i} sentence={sentence} saved={entry?.dictation?.[i]} onSave={(value) => saveDictation(i, value)} onSpeak={speak} />
              ))}
            </ol>
          </section>
        )}

        {/* Reescrita: o texto de 4 dias atrás */}
        {plan.rewriteOf && (
          <section className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 space-y-2">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4" /> Reescreva o texto do dia {plan.rewriteOf}
            </h3>
            {rewriteEntry?.text ? (
              <>
                <p className="text-xs text-slate-500 dark:text-slate-400">Seu texto original. Reescreva-o abaixo corrigindo os erros e acrescentando 1 ou 2 frases.</p>
                <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line" lang="fr">{rewriteEntry.text}</p>
                {rewriteEntry.feedback?.corrections?.length > 0 && (
                  <ul className="text-xs text-slate-600 dark:text-slate-300 list-disc pl-5">
                    {rewriteEntry.feedback.corrections.map((c, i) => (
                      <li key={i}>
                        <span className="line-through">{c.original}</span> → <strong>{c.corrected}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">Você não escreveu no dia {plan.rewriteOf}. Escreva sobre o tema abaixo.</p>
            )}
          </section>
        )}

        {/* Produção escrita */}
        <section className="space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">📝 {plan.kind === 'weekly' ? 'Produção da semana' : plan.kind === 'final' ? 'Simulado' : 'Escreva'}</h3>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-white whitespace-pre-line" lang="fr">{plan.prompt.fr}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{plan.prompt.pt}</p>
          </div>
          <textarea
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            lang="fr"
            spellCheck={false}
            rows={plan.words[1] > 120 ? 12 : 7}
            placeholder="Écrivez ici…"
            className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm leading-relaxed text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-700/40"
            aria-label="Seu texto em francês"
          />
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-xs font-bold ${status === 'ok' ? 'text-emerald-700 dark:text-emerald-400' : status === 'long' ? 'text-amber-700 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}
            >
              {words} palavras · meta {plan.words[0]}–{plan.words[1]}
            </span>
            <span className="ml-auto flex flex-wrap gap-2">
              {hasKey ? (
                <button
                  type="button"
                  onClick={correct}
                  disabled={correcting || words < 3}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" /> {correcting ? 'Corrigindo…' : entry?.feedback ? 'Corrigir de novo' : 'Corrigir com IA'}
                </button>
              ) : (
                <span className="text-[11px] text-slate-500 dark:text-slate-400 self-center">Configure a chave Gemini (⚙️ IA) para a correção automática.</span>
              )}
              <button
                type="button"
                onClick={complete}
                disabled={!canComplete}
                title={canComplete ? undefined : `Escreva pelo menos ${minWordsToComplete(plan.words)} palavras`}
                className="px-3.5 py-2 rounded-xl bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" /> {entry?.completedAt ? 'Salvar de novo' : 'Concluir o dia'}
              </button>
            </span>
          </div>
          {!hasKey && (
            <ul className="text-xs text-slate-600 dark:text-slate-300 list-disc pl-5 space-y-0.5">
              <li>Releia: toda frase tem sujeito e verbo conjugado?</li>
              <li>Confira o foco do dia{plan.unit ? ` (${plan.unit.focus})` : ''} em pelo menos duas frases.</li>
              <li>Acentos, concordância (feminino/plural) e pontuação.</li>
            </ul>
          )}
          <FeedbackPanel feedback={entry?.feedback} onSpeak={speak} onSaveError={saveError} savedErrors={savedErrors} />
          {entry?.completedAt && day < TOTAL_WRITING_DAYS && (
            <button type="button" onClick={() => goTo(day + 1)} className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
              Ir para o dia {day + 1} <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </section>
      </article>

      {/* Mapa do curso e histórico */}
      <details className={`${card} p-5 group`}>
        <summary className="cursor-pointer list-none flex items-center justify-between gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
          <span className="inline-flex items-center gap-2"><MapIcon className="w-4 h-4 text-red-700" /> Mapa do curso (365 dias)</span>
          <ChevronDown className="w-4 h-4 text-slate-500 transition group-open:rotate-180" />
        </summary>
        <div className="pt-4">
          <CourseMap doneDays={doneDays} currentDay={currentDay} selectedDay={day} onPick={goTo} />
        </div>
      </details>

      {recent.length > 0 && (
        <details className={`${card} p-5 group`}>
          <summary className="cursor-pointer list-none flex items-center justify-between gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
            <span className="inline-flex items-center gap-2"><History className="w-4 h-4 text-red-700" /> Seus últimos textos</span>
            <ChevronDown className="w-4 h-4 text-slate-500 transition group-open:rotate-180" />
          </summary>
          <ul className="pt-4 space-y-2">
            {recent.map((e) => (
              <li key={e.day}>
                <button type="button" onClick={() => goTo(e.day)} className="w-full text-left p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 hover:border-red-700/40 cursor-pointer">
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    Dia {e.day} · {e.wordCount} palavras{e.feedback ? ` · ${e.feedback.score}/10 · ${e.feedback.corrections.length} erro(s)` : ''}
                  </p>
                  <p className="text-sm text-slate-800 dark:text-slate-100 truncate" lang="fr">{e.text}</p>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </motion.div>
  );
}

export default WritingTab;
