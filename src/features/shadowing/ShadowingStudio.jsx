import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AudioWaveform,
  Headphones,
  Mic,
  Square,
  Play,
  Volume2,
  EyeOff,
  Eye,
  ChevronLeft,
  ChevronRight,
  Check,
  GitCompare,
  Sparkles,
  Loader2,
  BookmarkPlus,
  Star
} from 'lucide-react';
import { SHADOWING_SENTENCES, SHADOWING_CATEGORIES } from '../../data/shadowingSentences';
import { useAudioRecorder } from '../../hooks/useAudioRecorder';
import { playFrench, stopFrench } from '../../services/ttsService';
import { evaluateShadowingAudio, getGeminiApiKey } from '../../services/geminiService';
import { saveVoiceRecording, setRecordingEvaluation, countRecordingsByWord } from '../../services/voiceRecordings';
import { arrayBufferToBase64 } from '../../services/imageCompress';
import {
  SHADOWING_STEPS,
  SHADOWING_RECORDING_SOURCE,
  MASTERY_SCORE,
  MASTERY_DAYS,
  shadowingWordId,
  deriveStatus,
  pickSentenceOfTheDay,
  summarizeProgress,
  getAllShadowingProgress,
  markShadowingStep,
  recordSoloAttempt,
  recordSoloScore
} from '../../services/shadowingProgress';
import { RecordingHistory } from '../pronunciation/RecordingHistory';
import { InterviewShadowing } from './InterviewShadowing';

const LEVELS = ['Todos', 'A1', 'A2', 'B1', 'B2'];
const LISTEN_TIMES = 3;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const STATUS_STYLE = {
  new: { dot: 'bg-slate-300 dark:bg-slate-600', label: 'Nova' },
  practicing: { dot: 'bg-amber-500', label: 'Praticando' },
  mastered: { dot: 'bg-emerald-500', label: 'Dominada' }
};

function playBlobUrl(url) {
  return new Promise((resolve) => {
    if (!url || typeof Audio === 'undefined') return resolve();
    const audio = new Audio(url);
    audio.onended = () => resolve();
    audio.onerror = () => resolve();
    audio.play().catch(() => resolve());
  });
}

async function blobToBase64(blob) {
  const buffer = typeof blob.arrayBuffer === 'function' ? await blob.arrayBuffer() : await new Response(blob).arrayBuffer();
  return arrayBufferToBase64(buffer);
}

/** Lista "Sua trilha": frases filtradas com o estado de cada uma. */
function SentenceTrail({ sentences, progressById, selectedId, suggestedId, onSelect }) {
  return (
    <ol className="space-y-1.5 max-h-[32rem] overflow-y-auto pr-1">
      {sentences.map((s) => {
        const status = deriveStatus(progressById[s.id]);
        const best = progressById[s.id]?.bestScore;
        const isSelected = s.id === selectedId;
        return (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => onSelect(s.id)}
              className={`card-interactive w-full text-left p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer ${
                isSelected
                  ? 'border-rose-500 bg-rose-500/5 dark:bg-rose-500/10'
                  : 'border-slate-200/70 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${STATUS_STYLE[status].dot}`} title={STATUS_STYLE[status].label} />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {s.level} · {s.category}
                  {s.id === suggestedId && <span className="px-1.5 rounded bg-rose-600 text-white normal-case tracking-normal">Frase do dia</span>}
                </span>
                <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100 line-clamp-2">{s.french}</span>
              </span>
              {Number.isFinite(best) && <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">{best}</span>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function ShadowingStudio({ onAddCard, onShowToast, initialProgress = null }) {
  const [level, setLevel] = useState('Todos');
  const [category, setCategory] = useState('Todas');
  const [progressById, setProgressById] = useState(initialProgress || {});
  const [suggestedId, setSuggestedId] = useState(() =>
    initialProgress ? pickSentenceOfTheDay(SHADOWING_SENTENCES, initialProgress)?.id ?? null : null
  );
  const [selectedId, setSelectedId] = useState(suggestedId);
  const [progressLoaded, setProgressLoaded] = useState(Boolean(initialProgress));
  const [step, setStep] = useState('listen');
  const [hideText, setHideText] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showTranslation, setShowTranslation] = useState(false);
  const [busy, setBusy] = useState(null); // 'listen' | 'chunk-<i>' | 'shadow' | 'compare' | 'evaluate'
  const [listenCount, setListenCount] = useState(0);
  const [heardChunks, setHeardChunks] = useState([]);
  const [shadowTake, setShadowTake] = useState(null); // { url }
  const [soloTake, setSoloTake] = useState(null); // { id, url, blob, mimeType }
  const [evaluation, setEvaluation] = useState(null);
  const [recordCount, setRecordCount] = useState(0);
  const [historyToken, setHistoryToken] = useState(0);
  const [savedToDeck, setSavedToDeck] = useState(false);
  const [mode, setMode] = useState('sentences'); // 'sentences' | 'interviews'

  const pendingRef = useRef(null); // { mode: 'shadow' | 'solo', startedAt }
  const hasApiKey = Boolean(getGeminiApiKey());
  const { isRecording, recordingTime, audioBlob, mimeType, error: recorderError, startRecording, stopRecording, clearRecording } = useAudioRecorder();

  const filtered = useMemo(
    () => SHADOWING_SENTENCES.filter((s) => (level === 'Todos' || s.level === level) && (category === 'Todas' || s.category === category)),
    [level, category]
  );
  const current =
    SHADOWING_SENTENCES.find((s) => s.id === selectedId) ||
    pickSentenceOfTheDay(filtered, progressById) ||
    SHADOWING_SENTENCES[0];
  const summary = useMemo(() => summarizeProgress(SHADOWING_SENTENCES, progressById), [progressById]);
  const record = progressById[current.id];
  const stepsDone = record?.stepsDone || {};

  const refreshProgress = useCallback(async () => {
    try {
      setProgressById(await getAllShadowingProgress());
    } catch (err) {
      console.error('Erro ao carregar o progresso do Shadowing:', err);
    } finally {
      setProgressLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (initialProgress) return;
    refreshProgress();
  }, [initialProgress, refreshProgress]);

  // Frase do dia: calculada ao abrir (com o progresso carregado) e ao mudar o filtro. Fica fixa durante a
  // sessão: gravar uma frase muda o estado dela, mas não pode trocar a frase no meio do treino.
  useEffect(() => {
    if (!progressLoaded) return;
    const pick = pickSentenceOfTheDay(filtered, progressById);
    setSuggestedId(pick ? pick.id : null);
    setSelectedId((prev) => (prev != null && filtered.some((s) => s.id === prev) ? prev : pick ? pick.id : null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressLoaded, filtered]);

  // Troca de frase: zera o que é da sessão
  useEffect(() => {
    stopFrench();
    clearRecording();
    pendingRef.current = null;
    setStep('listen');
    setHideText(false);
    setShowGuide(false);
    setShowTranslation(false);
    setListenCount(0);
    setHeardChunks([]);
    setShadowTake(null);
    setSoloTake(null);
    setEvaluation(null);
    setSavedToDeck(false);
    setBusy(null);
    countRecordingsByWord()
      .then((counts) => setRecordCount(counts.get(shadowingWordId(current.id)) || 0))
      .catch(() => setRecordCount(0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current.id]);

  useEffect(() => () => stopFrench(), []);

  useEffect(() => {
    if (recorderError) onShowToast?.(recorderError, 'error');
  }, [recorderError, onShowToast]);

  const completeStep = useCallback(
    async (stepId) => {
      try {
        const saved = await markShadowingStep(current.id, stepId);
        setProgressById((prev) => ({ ...prev, [current.id]: saved }));
      } catch (err) {
        console.error('Erro ao salvar o passo:', err);
      }
    },
    [current.id]
  );

  // Gravação finalizada: "Sombra" fica só para ouvir; "Sozinho" é salva (vai para o Deck) e conta a tentativa
  useEffect(() => {
    const pending = pendingRef.current;
    if (!audioBlob || !pending) return;
    pendingRef.current = null;
    const url = URL.createObjectURL(audioBlob);
    if (pending.mode === 'shadow') {
      setShadowTake({ url });
      completeStep('shadow');
      return;
    }
    const durationSec = (Date.now() - pending.startedAt) / 1000;
    (async () => {
      try {
        const saved = await saveVoiceRecording({
          wordId: shadowingWordId(current.id),
          word: current.french,
          blob: audioBlob,
          mimeType,
          durationSec,
          source: SHADOWING_RECORDING_SOURCE
        });
        if (!saved) {
          onShowToast?.('Gravação curta demais. Tente de novo falando a frase inteira.', 'error');
          return;
        }
        setSoloTake({ id: saved.id, url, blob: audioBlob, mimeType: saved.mimeType });
        setEvaluation(null);
        const progress = await recordSoloAttempt(current.id);
        setProgressById((prev) => ({ ...prev, [current.id]: progress }));
        setRecordCount((n) => n + 1);
        setHistoryToken((t) => t + 1);
      } catch (err) {
        console.error('Erro ao salvar a gravação:', err);
        onShowToast?.('Não foi possível salvar a gravação.', 'error');
      }
    })();
  }, [audioBlob, mimeType, current.id, current.french, completeStep, onShowToast]);

  const play = (text) => playFrench(text).catch(() => onShowToast?.('Não foi possível tocar o áudio de referência.', 'error'));

  function stopAll() {
    stopFrench();
    if (isRecording) stopRecording();
    setBusy(null);
  }

  // Passo 1: ouvir 3 vezes; na 3ª o texto some
  const handleListen = async () => {
    if (busy) return stopAll();
    setBusy('listen');
    try {
      for (let i = 1; i <= LISTEN_TIMES; i += 1) {
        setListenCount(i);
        setHideText(i === LISTEN_TIMES);
        const result = await play(current.french);
        if (result?.cancelled) return;
        if (i < LISTEN_TIMES) await wait(900);
      }
      await completeStep('listen');
      setStep('chunks');
    } finally {
      setBusy(null);
    }
  };

  // Passo 2: cada bloco
  const handleChunk = async (index) => {
    setBusy(`chunk-${index}`);
    try {
      await play(current.chunks[index]);
      if (!heardChunks.includes(index)) {
        const next = [...heardChunks, index];
        setHeardChunks(next);
        if (next.length === current.chunks.length) completeStep('chunks');
      }
    } finally {
      setBusy(null);
    }
  };

  // Passo 3: grava enquanto o áudio toca (com fones)
  const handleShadow = async () => {
    if (busy === 'shadow') return stopAll();
    setBusy('shadow');
    setShadowTake(null);
    try {
      pendingRef.current = { mode: 'shadow', startedAt: Date.now() };
      await startRecording();
      await wait(250);
      await play(current.french);
      await wait(700);
    } finally {
      stopRecording();
      setBusy(null);
    }
  };

  // Passo 4: grava sozinho
  const handleSoloToggle = async () => {
    if (isRecording) {
      stopRecording();
      return;
    }
    stopFrench();
    setEvaluation(null);
    pendingRef.current = { mode: 'solo', startedAt: Date.now() };
    await startRecording();
  };

  const handleCompare = async () => {
    if (!soloTake) return;
    if (busy === 'compare') return stopAll();
    setBusy('compare');
    try {
      const result = await play(current.french);
      if (result?.cancelled) return;
      await wait(500);
      await playBlobUrl(soloTake.url);
    } finally {
      setBusy(null);
    }
  };

  const handleEvaluate = async () => {
    if (!soloTake || !hasApiKey || busy) return;
    setBusy('evaluate');
    try {
      const result = await evaluateShadowingAudio({
        base64Audio: await blobToBase64(soloTake.blob),
        mimeType: soloTake.mimeType,
        targetSentence: current.french,
        focusPoints: current.focusPoints || []
      });
      setEvaluation(result);
      if (Number.isFinite(result.pronunciationScore)) {
        await setRecordingEvaluation(soloTake.id, { score: result.pronunciationScore, feedback: result.surgicalFeedback || '' });
        const progress = await recordSoloScore(current.id, result.pronunciationScore);
        setProgressById((prev) => ({ ...prev, [current.id]: progress }));
        setHistoryToken((t) => t + 1);
        if (progress.status === 'mastered') onShowToast?.('🏆 Frase dominada!', 'success');
      }
    } catch (err) {
      console.error('[Shadowing] Erro na avaliação:', err);
      onShowToast?.(`Não foi possível avaliar agora: ${err.message || 'erro do Gemini'}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleSaveToDeck = async () => {
    if (savedToDeck || !onAddCard) return;
    await onAddCard({ front: current.french, back: current.portuguese, phonetic: current.phoneticGuide, category: `Shadowing • ${current.level}` });
    setSavedToDeck(true);
  };

  const goRelative = (delta) => {
    const index = filtered.findIndex((s) => s.id === current.id);
    const next = filtered[(index + delta + filtered.length) % filtered.length];
    if (next) setSelectedId(next.id);
  };

  const status = deriveStatus(record);
  const recSec = String(recordingTime % 60).padStart(2, '0');

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="space-y-6">
      {/* Cabeçalho */}
      <header className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800/80 space-y-4">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-rose-600/10 text-rose-600 dark:text-rose-400 border border-rose-600/20">
          <AudioWaveform className="w-3.5 h-3.5" /> Shadowing Studio
        </span>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 dark:text-white">Fale junto, como uma sombra</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Shadowing é imitar o áudio quase ao mesmo tempo, até o ritmo e a melodia saírem naturalmente.{' '}
          {mode === 'sentences' ? (
            <>
              Cada frase tem 4 passos: <strong>ouvir</strong>, repetir em <strong>blocos</strong>, falar como <strong>sombra</strong> e gravar <strong>sozinho</strong>. O áudio de referência é uma voz sintética em francês canadense.
            </>
          ) : (
            <>Nas entrevistas, a voz é real: jogadores da França e do Québec falando no ritmo natural, com trecho repetido e velocidade reduzida.</>
          )}
        </p>
        <div className="inline-flex flex-wrap items-center bg-slate-100 dark:bg-slate-900 p-1 rounded-2xl border border-slate-200 dark:border-slate-800" role="tablist" aria-label="Tipo de prática">
          {[
            { id: 'sentences', label: 'Frases do método' },
            { id: 'interviews', label: '⚽ Entrevistas de jogadores' }
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer transition-all ${
                mode === m.id ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        {mode === 'sentences' && (
        <>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <span className="font-bold text-emerald-600 dark:text-emerald-400">{summary.mastered} dominadas</span>
          <span className="font-bold text-amber-600 dark:text-amber-400">{summary.practicing} praticando</span>
          <span className="text-slate-500 dark:text-slate-400">{summary.new} novas · {summary.total} frases</span>
        </div>
        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex" aria-hidden="true">
          <div className="bg-emerald-500 transition-all duration-700" style={{ width: `${(summary.mastered / summary.total) * 100}%` }} />
          <div className="bg-amber-500 transition-all duration-700" style={{ width: `${(summary.practicing / summary.total) * 100}%` }} />
        </div>
        </>
        )}
      </header>

      {mode === 'interviews' ? (
        <InterviewShadowing onAddCard={onAddCard} onShowToast={onShowToast} />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Trilha */}
        <aside className="order-2 lg:order-1 p-4 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800/80 space-y-3">
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">Sua trilha</h2>
          <div className="flex flex-wrap gap-1.5">
            {LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevel(lvl)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  level === lvl ? 'bg-rose-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Categoria fonética"
            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            {SHADOWING_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat === 'Todas' ? 'Todas as categorias' : cat}</option>
            ))}
          </select>
          {filtered.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">Nenhuma frase com esses filtros.</p>
          ) : (
            <SentenceTrail sentences={filtered} progressById={progressById} selectedId={current.id} suggestedId={suggestedId} onSelect={setSelectedId} />
          )}
        </aside>

        {/* Estúdio */}
        <section className="order-1 lg:order-2 lg:col-span-2 space-y-5">
          <div className="p-5 sm:p-7 rounded-3xl bg-gradient-to-br from-slate-900 via-[#131C31] to-rose-950 text-white border border-slate-800 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
                <span className="px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/30">{current.level}</span>
                <span className="text-slate-300">{current.category}</span>
                <span className="inline-flex items-center gap-1 text-slate-300 normal-case tracking-normal">
                  <span className={`w-2 h-2 rounded-full ${STATUS_STYLE[status].dot}`} /> {STATUS_STYLE[status].label}
                  {Number.isFinite(record?.bestScore) && ` · melhor nota ${record.bestScore}`}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => goRelative(-1)} className="p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer" aria-label="Frase anterior">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => goRelative(1)} className="p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer" aria-label="Próxima frase">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative">
              <p className={`font-display font-bold text-2xl sm:text-3xl leading-snug transition-all duration-500 ${hideText ? 'blur-md select-none' : ''}`}>
                « {current.french} »
              </p>
              {hideText && (
                <span className="absolute inset-0 flex items-center justify-center text-xs font-bold uppercase tracking-widest text-rose-200">
                  Só de ouvido
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <button type="button" onClick={() => setHideText((v) => !v)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-bold cursor-pointer">
                {hideText ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />} {hideText ? 'Mostrar texto' : 'Esconder texto'}
              </button>
              <button type="button" onClick={() => setShowGuide((v) => !v)} className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-bold cursor-pointer">
                {showGuide ? 'Esconder guia fonético' : 'Guia fonético'}
              </button>
              <button type="button" onClick={() => setShowTranslation((v) => !v)} className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-bold cursor-pointer">
                {showTranslation ? 'Esconder tradução' : 'Tradução'}
              </button>
              <button
                type="button"
                onClick={handleSaveToDeck}
                disabled={savedToDeck}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 font-bold cursor-pointer disabled:opacity-60"
              >
                <BookmarkPlus className="w-3.5 h-3.5" /> {savedToDeck ? 'No Deck' : 'Salvar no Deck'}
              </button>
            </div>
            {showGuide && <p className="font-mono text-sm text-rose-200 bg-black/20 rounded-xl px-3 py-2">[{current.phoneticGuide}]</p>}
            {showTranslation && <p className="text-sm italic text-slate-200">🇧🇷 {current.portuguese}</p>}

            {/* Passos */}
            <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SHADOWING_STEPS.map((s, i) => {
                const done = Boolean(stepsDone[s.id]);
                const active = step === s.id;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setStep(s.id)}
                      aria-current={active ? 'step' : undefined}
                      className={`w-full rounded-xl px-3 py-2 text-left border transition-colors cursor-pointer ${
                        active ? 'bg-white text-slate-900 border-white' : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider opacity-70">
                        {done ? <Check className="w-3 h-3 text-emerald-500" /> : `${i + 1}.`} Passo
                      </span>
                      <span className="block text-sm font-bold">{s.label}</span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }} className="rounded-2xl bg-black/25 border border-white/10 p-4 space-y-3">
                {step === 'listen' && (
                  <>
                    <p className="text-sm text-slate-200">Ouça a frase {LISTEN_TIMES} vezes prestando atenção na melodia. Na última, o texto some: tente acompanhar só de ouvido.</p>
                    <div className="flex flex-wrap items-center gap-3">
                      <button type="button" onClick={handleListen} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 font-bold text-sm cursor-pointer">
                        {busy === 'listen' ? <Square className="w-4 h-4 fill-white" /> : <Headphones className="w-4 h-4" />}
                        {busy === 'listen' ? `Ouvindo ${listenCount}/${LISTEN_TIMES}…` : `Ouvir ${LISTEN_TIMES} vezes`}
                      </button>
                      <button type="button" onClick={() => play(current.french)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer">
                        <Volume2 className="w-3.5 h-3.5" /> Ouvir 1 vez
                      </button>
                    </div>
                  </>
                )}

                {step === 'chunks' && (
                  <>
                    <p className="text-sm text-slate-200">Toque em cada bloco, ouça e <strong>repita em voz alta</strong> logo em seguida, copiando o ritmo e as ligações.</p>
                    <div className="flex flex-wrap gap-2">
                      {current.chunks.map((chunk, i) => (
                        <button
                          key={chunk}
                          type="button"
                          onClick={() => handleChunk(i)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold border cursor-pointer transition-colors ${
                            heardChunks.includes(i) ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100' : 'bg-white/5 border-white/15 hover:bg-white/10'
                          }`}
                        >
                          {busy === `chunk-${i}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : heardChunks.includes(i) ? <Check className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          {chunk}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-slate-400">{heardChunks.length}/{current.chunks.length} blocos</p>
                  </>
                )}

                {step === 'shadow' && (
                  <>
                    <p className="text-sm text-slate-200">
                      Coloque <strong>fones de ouvido</strong>. Ao apertar, o áudio toca e você fala <strong>junto</strong>, colado nele, como uma sombra. A gravação para sozinha no fim.
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <button type="button" onClick={handleShadow} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 font-bold text-sm cursor-pointer">
                        {busy === 'shadow' ? <Square className="w-4 h-4 fill-white" /> : <Mic className="w-4 h-4" />}
                        {busy === 'shadow' ? `Gravando junto… 0:${recSec}` : 'Gravar junto com o áudio'}
                      </button>
                      {shadowTake && (
                        <button type="button" onClick={() => playBlobUrl(shadowTake.url)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer">
                          <Play className="w-3.5 h-3.5" /> Ouvir minha sombra
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-slate-400">Repita quantas vezes quiser: esta gravação serve só para você se ouvir e não é salva.</p>
                  </>
                )}

                {step === 'solo' && (
                  <>
                    <p className="text-sm text-slate-200">Agora sem o áudio: grave a frase inteira sozinho. Depois compare com a referência{hasApiKey ? ' e peça a nota da IA' : ''}.</p>
                    <ul className="space-y-1">
                      {(current.focusPoints || []).map((point) => (
                        <li key={point} className="text-xs text-slate-300 flex gap-1.5">
                          <Star className="w-3 h-3 mt-0.5 shrink-0 text-amber-400" /> {point}
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSoloToggle}
                        disabled={busy === 'shadow'}
                        className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer ${isRecording ? 'bg-rose-500 animate-pulse' : 'bg-rose-600 hover:bg-rose-500'}`}
                      >
                        {isRecording ? <Square className="w-4 h-4 fill-white" /> : <Mic className="w-4 h-4" />}
                        {isRecording ? `Parar (0:${recSec})` : soloTake ? 'Gravar de novo' : 'Gravar sozinho'}
                      </button>
                      {soloTake && (
                        <>
                          <button type="button" onClick={handleCompare} className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold cursor-pointer">
                            {busy === 'compare' ? <Square className="w-3.5 h-3.5 fill-white" /> : <GitCompare className="w-3.5 h-3.5" />} Comparar: referência → você
                          </button>
                          {hasApiKey && (
                            <button type="button" onClick={handleEvaluate} disabled={Boolean(busy)} className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold cursor-pointer disabled:opacity-60">
                              {busy === 'evaluate' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />} Avaliar com IA
                            </button>
                          )}
                        </>
                      )}
                    </div>
                    {!hasApiKey && (
                      <p className="text-xs text-amber-300">
                        Sem a chave do Gemini não há nota: compare você mesmo. A frase conta como dominada depois de gravar sozinho em {MASTERY_DAYS} dias diferentes (com a IA, a partir de nota {MASTERY_SCORE}).
                      </p>
                    )}
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {evaluation && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">Avaliação da IA</h3>
                <span className={`px-3 py-1 rounded-xl font-mono font-extrabold ${evaluation.pronunciationScore >= MASTERY_SCORE ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'}`}>
                  {evaluation.pronunciationScore}/100
                </span>
              </div>
              {evaluation.spokenTranscription && (
                <p className="text-sm text-slate-600 dark:text-slate-300"><strong>O que a IA ouviu:</strong> {evaluation.spokenTranscription}</p>
              )}
              {evaluation.surgicalFeedback && <p className="text-sm text-slate-800 dark:text-slate-100">{evaluation.surgicalFeedback}</p>}
              {(evaluation.specificCorrections || []).length > 0 && (
                <ul className="list-disc pl-5 space-y-1 text-sm text-slate-600 dark:text-slate-300">
                  {evaluation.specificCorrections.map((c) => <li key={c}>{c}</li>)}
                </ul>
              )}
              {evaluation.rhythmTip && <p className="text-xs text-slate-500 dark:text-slate-400">Ritmo: {evaluation.rhythmTip}</p>}
            </motion.div>
          )}

          <RecordingHistory
            wordId={shadowingWordId(current.id)}
            word={current.french}
            recordCount={recordCount}
            refreshToken={historyToken}
            onDeleted={() => setRecordCount((n) => Math.max(0, n - 1))}
            onShowToast={onShowToast}
            title="Suas gravações desta frase"
          />
        </section>
      </div>
      )}
    </motion.div>
  );
}

export default ShadowingStudio;
