import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactPlayer from 'react-player';
import { Mic, Square, RotateCcw, Repeat, Gauge, CheckCircle2, Circle, Flag, Trophy } from 'lucide-react';
import { SHADOWING_INTERVIEWS, INTERVIEW_ACCENTS } from '../../data/shadowingInterviews';
import { YOUTUBE_PLAYER_CONFIG, seekPlayer, readPlayerTime } from '../../services/youtubeConfig';
import { useAudioRecorder } from '../../hooks/useAudioRecorder';
import { TranscriptPanel } from '../video/TranscriptPanel';

const DONE_KEY = 'shadowing_interviews_done';
const LEVELS = ['Todos', 'A2', 'B1', 'B2'];
const SPEEDS = [0.75, 1];

export const INTERVIEW_STEPS = [
  { title: 'Assista', text: 'Veja a entrevista inteira com as legendas em francês, sem pausar. Só entenda o assunto.' },
  { title: 'Escolha um trecho', text: 'Pegue 10 a 20 segundos de uma resposta. Marque o início (A) e o fim (B).' },
  { title: 'Fale junto', text: 'Ligue “Repetir trecho” e fale por cima do jogador, imitando ritmo e melodia. Comece em 0,75×.' },
  { title: 'Grave e compare', text: 'Grave sua voz dizendo o trecho sozinho e ouça logo depois do original.' }
];

export function formatClock(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '--:--';
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Filtra as entrevistas por sotaque e nível. */
export function filterInterviews(list, accent, level) {
  return list.filter((v) => (accent === 'all' || v.accent === accent) && (level === 'Todos' || v.level === level));
}

function readDone() {
  try {
    const parsed = JSON.parse(localStorage.getItem(DONE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Shadowing com entrevistas reais de jogadores em francês: vídeo com legendas, trecho A–B repetido,
 * velocidade reduzida, transcrição sincronizada (Gemini) e gravação da própria voz.
 */
export function InterviewShadowing({ onAddCard, onShowToast }) {
  const [accent, setAccent] = useState('all');
  const [level, setLevel] = useState('Todos');
  const [selectedId, setSelectedId] = useState(SHADOWING_INTERVIEWS[0].id);
  const [done, setDone] = useState(() => (typeof window === 'undefined' ? [] : readDone()));
  const [time, setTime] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [loopA, setLoopA] = useState(null);
  const [loopB, setLoopB] = useState(null);
  const [looping, setLooping] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const playerRef = useRef(null);
  const topRef = useRef(null);
  const { isRecording, recordingTime, audioUrl, error: recError, startRecording, stopRecording, clearRecording } = useAudioRecorder();

  const list = useMemo(() => filterInterviews(SHADOWING_INTERVIEWS, accent, level), [accent, level]);
  const current = SHADOWING_INTERVIEWS.find((v) => v.id === selectedId) || SHADOWING_INTERVIEWS[0];
  const videoUrl = `https://www.youtube.com/watch?v=${current.youtubeId}`;
  const isDone = done.includes(current.id);
  const loopReady = loopA !== null && loopB !== null && loopB > loopA;

  useEffect(() => {
    setLoopA(null);
    setLoopB(null);
    setLooping(false);
    setTime(0);
    setVideoError(false);
    clearRecording?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current.id]);

  const handleTimeUpdate = useCallback(
    (event) => {
      const t = readPlayerTime(event);
      if (typeof t !== 'number') return;
      setTime((prev) => (Math.abs(prev - t) >= 0.25 ? t : prev));
      if (looping && loopReady && t >= loopB) seekPlayer(playerRef.current, loopA);
    },
    [looping, loopReady, loopA, loopB]
  );

  const seek = (seconds) => seekPlayer(playerRef.current, Math.max(0, seconds));

  const markA = () => {
    setLoopA(time);
    if (loopB !== null && loopB <= time) setLoopB(null);
  };
  const markB = () => {
    if (loopA === null || time <= loopA) {
      onShowToast?.('Marque o início (A) antes do fim (B).', 'error');
      return;
    }
    setLoopB(time);
    setLooping(true);
    seek(loopA);
  };

  const toggleDone = () => {
    const next = isDone ? done.filter((id) => id !== current.id) : [...done, current.id];
    setDone(next);
    try {
      localStorage.setItem(DONE_KEY, JSON.stringify(next));
    } catch {
      // armazenamento indisponível: fica só nesta sessão
    }
    if (!isDone) onShowToast?.('🎙️ Entrevista praticada!', 'success');
  };

  const choose = (id) => {
    setSelectedId(id);
    topRef.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
  };

  const chip = (on) =>
    `px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
      on ? 'bg-rose-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
    }`;
  const ctrl = 'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors';

  return (
    <div className="space-y-5" ref={topRef}>
      {/* Vídeo escolhido */}
      <section className="p-5 sm:p-7 rounded-3xl bg-zinc-950 border border-zinc-800 text-white space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400 block mb-1">
              {current.accent === 'quebec' ? '🇨🇦 Québec / Canadá' : '🇫🇷 França'} · {current.level} · {current.duration}
            </span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl">{current.player}</h2>
            <p className="text-sm text-zinc-400">{current.context}</p>
          </div>
          <button
            type="button"
            onClick={toggleDone}
            className={`${ctrl} ${isDone ? 'bg-emerald-600 text-white' : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'}`}
          >
            {isDone ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
            {isDone ? 'Praticada' : 'Marcar como praticada'}
          </button>
        </div>
        <p className="text-sm text-zinc-300">💡 {current.tip}</p>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
          <div className="xl:col-span-2 space-y-3">
            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black border border-zinc-800">
              {videoError ? (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
                  <p className="text-sm text-zinc-300">O canal não permite tocar este vídeo dentro do app.</p>
                  <a href={videoUrl} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-600 text-white text-xs font-bold">
                    Abrir no YouTube
                  </a>
                </div>
              ) : (
              <ReactPlayer
                ref={playerRef}
                key={current.youtubeId}
                src={videoUrl}
                url={videoUrl}
                width="100%"
                height="100%"
                controls
                playbackRate={speed}
                onTimeUpdate={handleTimeUpdate}
                onError={() => setVideoError(true)}
                config={YOUTUBE_PLAYER_CONFIG}
              />
              )}
            </div>

            {/* Controles de shadowing */}
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => seek(time - 5)} className={`${ctrl} bg-zinc-800 hover:bg-zinc-700`} title="Voltar 5 segundos">
                <RotateCcw className="w-3.5 h-3.5" /> 5 s
              </button>
              <span className="inline-flex items-center rounded-xl bg-zinc-800 p-0.5" role="group" aria-label="Velocidade">
                <Gauge className="w-3.5 h-3.5 mx-2 text-zinc-400" />
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeed(s)}
                    aria-pressed={speed === s}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${speed === s ? 'bg-white text-zinc-900' : 'text-zinc-300 hover:text-white'}`}
                  >
                    {String(s).replace('.', ',')}×
                  </button>
                ))}
              </span>
              <span className="w-px h-6 bg-zinc-800 mx-1 hidden sm:block" aria-hidden="true" />
              <button type="button" onClick={markA} className={`${ctrl} bg-zinc-800 hover:bg-zinc-700`}>
                <Flag className="w-3.5 h-3.5 text-sky-400" /> A {loopA !== null ? formatClock(loopA) : 'início'}
              </button>
              <button type="button" onClick={markB} className={`${ctrl} bg-zinc-800 hover:bg-zinc-700`}>
                <Flag className="w-3.5 h-3.5 text-rose-400" /> B {loopB !== null ? formatClock(loopB) : 'fim'}
              </button>
              <button
                type="button"
                disabled={!loopReady}
                onClick={() => {
                  setLooping((v) => !v);
                  if (!looping) seek(loopA);
                }}
                aria-pressed={looping}
                className={`${ctrl} disabled:opacity-40 disabled:cursor-default ${looping && loopReady ? 'bg-rose-600 text-white' : 'bg-zinc-800 hover:bg-zinc-700'}`}
              >
                <Repeat className="w-3.5 h-3.5" /> Repetir trecho
              </button>
              <span className="ml-auto text-xs font-mono text-zinc-500 tabular-nums">{formatClock(time)}</span>
            </div>

            {/* Gravação */}
            <div className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={isRecording ? stopRecording : startRecording}
                className={`${ctrl} ${isRecording ? 'bg-rose-600 text-white animate-pulse' : 'bg-white text-zinc-900 hover:bg-zinc-200'}`}
              >
                {isRecording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5" />}
                {isRecording ? `Parar (${formatClock(recordingTime)})` : 'Gravar minha voz'}
              </button>
              {audioUrl && !isRecording && <audio src={audioUrl} controls className="h-9 max-w-full flex-1 min-w-[12rem]" />}
              {!audioUrl && !isRecording && (
                <span className="text-xs text-zinc-400">Diga o trecho sozinho, sem o vídeo, e compare com o original.</span>
              )}
              {recError && <span className="text-xs text-rose-300">Não foi possível usar o microfone.</span>}
            </div>
          </div>

          <TranscriptPanel videoUrl={videoUrl} currentTime={time} onSeek={seek} onAddCard={onAddCard} onShowToast={onShowToast} />
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {INTERVIEW_STEPS.map((s, i) => (
            <li key={s.title} className="p-3 rounded-xl bg-white/5 border border-white/10">
              <span className="text-[11px] font-bold uppercase tracking-widest text-rose-300">
                {i + 1}. {s.title}
              </span>
              <p className="mt-1 text-xs text-zinc-300 leading-relaxed">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Lista de entrevistas */}
      <section className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800/80 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
            Entrevistas
            <span className="text-xs font-sans font-semibold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-amber-500" /> {done.length}/{SHADOWING_INTERVIEWS.length} praticadas
            </span>
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {INTERVIEW_ACCENTS.map((a) => (
              <button key={a.id} type="button" onClick={() => setAccent(a.id)} className={chip(accent === a.id)}>
                {a.label}
              </button>
            ))}
            <span className="w-px bg-slate-200 dark:bg-slate-800 mx-1" aria-hidden="true" />
            {LEVELS.map((l) => (
              <button key={l} type="button" onClick={() => setLevel(l)} className={chip(level === l)}>
                {l}
              </button>
            ))}
          </div>
        </div>

        {list.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Nenhuma entrevista com esses filtros.</p>
        ) : (
          <ul className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
            {list.map((v) => {
              const active = v.id === current.id;
              return (
                <li key={v.id}>
                  <button
                    type="button"
                    onClick={() => choose(v.id)}
                    aria-current={active ? 'true' : undefined}
                    className={`card-interactive card-press w-full text-left rounded-2xl overflow-hidden border cursor-pointer ${
                      active ? 'border-rose-500 ring-2 ring-rose-500/30' : 'border-slate-200 dark:border-slate-800'
                    } bg-slate-50 dark:bg-slate-900`}
                  >
                    <span className="relative block aspect-video bg-slate-200 dark:bg-slate-800">
                      <img
                        src={`https://i.ytimg.com/vi/${v.youtubeId}/mqdefault.jpg`}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-white text-[10px] font-mono">{v.duration}</span>
                      {done.includes(v.id) && (
                        <span className="absolute top-1.5 left-1.5 p-1 rounded-full bg-emerald-600 text-white">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </span>
                    <span className="block p-3">
                      <span className="block font-bold text-sm text-slate-900 dark:text-white">{v.player}</span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">{v.context}</span>
                      <span className="mt-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                        <span className="px-1.5 py-0.5 rounded bg-rose-600/10 text-rose-600 dark:text-rose-400">{v.level}</span>
                        <span className="text-slate-500 dark:text-slate-400">{v.accent === 'quebec' ? '🇨🇦 Québec' : '🇫🇷 França'}</span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

export default InterviewShadowing;
