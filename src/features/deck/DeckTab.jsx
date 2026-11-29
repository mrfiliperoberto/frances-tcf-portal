import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Layers,
  RotateCcw,
  Trophy,
  Mic,
  Search,
  Volume2,
  Eye,
  ChevronDown,
  ChevronUp,
  Plus,
  Calculator,
  Headphones,
  PartyPopper,
  CalendarClock
} from 'lucide-react';
import {
  loadVault,
  vaultStats,
  filterVault,
  reviewVaultEntry,
  SOURCE_LABELS,
  STATUS_LABELS
} from '../../services/progressVault';
import { getRecordingsByIds } from '../../services/voiceRecordings';
import { RecordingHistory } from '../pronunciation/RecordingHistory';
import { playFrench } from '../../services/ttsService';

const PAGE_SIZE = 20;

const STATUS_FILTERS = [
  { id: 'all', label: 'Todas' },
  { id: 'due', label: 'Revisar hoje' },
  { id: 'reviewing', label: 'Revisando' },
  { id: 'mastered', label: 'Dominadas' },
  { id: 'recorded', label: 'Com gravação' }
];

const RATINGS = [
  { quality: 1, label: 'Errei', className: 'bg-rose-600 hover:bg-rose-500' },
  { quality: 3, label: 'Difícil', className: 'bg-amber-600 hover:bg-amber-500' },
  { quality: 4, label: 'Bom', className: 'bg-sky-600 hover:bg-sky-500' },
  { quality: 5, label: 'Fácil', className: 'bg-emerald-600 hover:bg-emerald-500' }
];

function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = String(dateStr).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

function speak(term, onShowToast) {
  playFrench(term).catch(() => onShowToast?.('Não foi possível tocar o áudio.', 'error'));
}

function StatTile({ icon: Icon, label, value, accent }) {
  return (
    <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800/80">
      <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        <span>{label}</span>
        <Icon className={`w-4 h-4 ${accent}`} />
      </div>
      <p className="mt-1 text-3xl font-extrabold font-mono text-slate-900 dark:text-white">{value}</p>
    </div>
  );
}

function SourceBadges({ sources }) {
  return (
    <span className="flex flex-wrap gap-1">
      {sources.map((s) => (
        <span key={s} className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
          {SOURCE_LABELS[s] || s}
        </span>
      ))}
    </span>
  );
}

/** Revisão do dia: uma ficha por vez, revela a tradução e avalia (SM-2). */
export function ReviewSession({ queue, onRate, onShowToast }) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const entry = queue[index];

  useEffect(() => {
    setRevealed(false);
  }, [index]);

  if (queue.length === 0) {
    return (
      <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800/80 text-center space-y-2">
        <PartyPopper className="w-8 h-8 mx-auto text-emerald-500" />
        <p className="font-display font-bold text-xl text-slate-900 dark:text-white">Nada para revisar hoje</p>
        <p className="text-sm text-slate-500 dark:text-slate-400">As próximas revisões aparecem nas fichas abaixo, com a data.</p>
      </div>
    );
  }

  if (!entry) {
    return (
      <div className="p-6 rounded-3xl bg-emerald-600/10 border border-emerald-500/30 text-center space-y-2">
        <PartyPopper className="w-8 h-8 mx-auto text-emerald-500" />
        <p className="font-display font-bold text-xl text-slate-900 dark:text-white">Revisão de hoje concluída!</p>
        <p className="text-sm text-slate-600 dark:text-slate-300">{queue.length} {queue.length === 1 ? 'ficha revisada' : 'fichas revisadas'}.</p>
      </div>
    );
  }

  const handleRate = async (quality) => {
    setBusy(true);
    try {
      await onRate(entry, quality);
    } finally {
      setBusy(false);
      setIndex((i) => i + 1);
    }
  };

  return (
    <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-[#131C31] to-rose-950 text-white border border-slate-800 space-y-5">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-bold uppercase tracking-widest text-rose-300">Revisão do dia</span>
        <span className="font-mono text-slate-300">{index + 1} / {queue.length}</span>
      </div>
      <div className="h-1 rounded-full bg-white/10 overflow-hidden">
        <div className="h-full bg-rose-500 transition-all duration-500" style={{ width: `${(index / queue.length) * 100}%` }} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={entry.key}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="text-center space-y-3 py-2"
        >
          <SourceBadgesDark sources={entry.sources} />
          <p className="font-display font-bold text-3xl sm:text-4xl leading-tight">{entry.term}</p>
          <button
            type="button"
            onClick={() => speak(entry.term, onShowToast)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" /> Ouvir
          </button>
          {revealed ? (
            <div className="space-y-1">
              {entry.ipa && <p className="font-mono text-rose-300 text-sm">{entry.ipa}</p>}
              <p className="text-lg text-slate-100">{entry.translation || '—'}</p>
              {entry.recordingCount > 0 && (
                <p className="text-xs text-slate-400">
                  {entry.recordingCount} {entry.recordingCount === 1 ? 'gravação sua' : 'gravações suas'}
                  {entry.bestScore != null ? ` · melhor nota ${entry.bestScore}/100` : ''}
                </p>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-slate-900 text-sm font-bold cursor-pointer"
            >
              <Eye className="w-4 h-4" /> Mostrar tradução
            </button>
          )}
        </motion.div>
      </AnimatePresence>

      {revealed && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {RATINGS.map((r) => (
            <button
              key={r.quality}
              type="button"
              disabled={busy}
              onClick={() => handleRate(r.quality)}
              className={`py-2.5 rounded-xl text-sm font-bold text-white cursor-pointer disabled:opacity-60 ${r.className}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SourceBadgesDark({ sources }) {
  return (
    <span className="flex flex-wrap justify-center gap-1">
      {sources.map((s) => (
        <span key={s} className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-white/10 text-slate-200">
          {SOURCE_LABELS[s] || s}
        </span>
      ))}
    </span>
  );
}

/** Evolução da pronúncia: nota média das gravações por mês (uma série, barras finas). */
export function PronunciationTrend({ monthly }) {
  const hasScores = monthly.some((m) => m.avgScore != null);
  return (
    <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800/80 space-y-3">
      <div>
        <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">Nota média da sua pronúncia</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">Gravações avaliadas pela IA, por mês (0 a 100).</p>
      </div>
      {hasScores ? (
        <>
          <div className="flex items-end gap-3 h-32 border-b border-slate-200 dark:border-slate-800" role="img" aria-label="Nota média por mês">
            {monthly.map((m) => (
              <div key={m.key} className="flex-1 h-full flex flex-col justify-end items-center gap-1 group" title={`${m.label}: ${m.avgScore ?? 'sem nota'}${m.recordings ? ` · ${m.recordings} gravações` : ''}`}>
                {m.avgScore != null && (
                  <span className="text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity">{m.avgScore}</span>
                )}
                <div
                  className="w-full max-w-[22px] rounded-t-[4px] bg-indigo-500 dark:bg-indigo-400 group-hover:bg-indigo-600 dark:group-hover:bg-indigo-300 transition-colors"
                  style={{ height: m.avgScore != null ? `${Math.max(4, m.avgScore)}%` : '0%' }}
                />
              </div>
            ))}
          </div>
          <div className="flex gap-3">
            {monthly.map((m) => (
              <span key={m.key} className="flex-1 text-center text-[10px] uppercase text-slate-500 dark:text-slate-400">{m.label}</span>
            ))}
          </div>
          <table className="sr-only">
            <caption>Nota média da pronúncia por mês</caption>
            <tbody>
              {monthly.map((m) => (
                <tr key={m.key}><th>{m.label}</th><td>{m.avgScore ?? 'sem nota'}</td><td>{m.recordings} gravações</td></tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Grave palavras na Biblioteca de Pronúncia e peça a avaliação da IA: a sua evolução aparece aqui mês a mês.
        </p>
      )}
    </div>
  );
}

/** Ficha de progresso: palavra, de onde veio, revisão e a linha do tempo das gravações. */
export function VaultEntryCard({ entry, onShowToast, onRecordingDeleted }) {
  const [open, setOpen] = useState(false);
  const loadRecordings = useCallback(() => getRecordingsByIds(entry.recordingIds), [entry.recordingIds]);
  const statusClass = {
    new: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    reviewing: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    mastered: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
  }[entry.status];

  return (
    <li className="card-interactive rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800/80 hover:border-rose-500/40 dark:hover:border-rose-500/40">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full text-left p-4 flex items-start gap-3 cursor-pointer"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-display font-bold text-lg text-slate-900 dark:text-white">{entry.term}</span>
            {entry.ipa && <span className="font-mono text-xs text-rose-600 dark:text-rose-400">{entry.ipa}</span>}
          </div>
          {entry.translation && <p className="text-sm text-slate-600 dark:text-slate-300 truncate">{entry.translation}</p>}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${statusClass}`}>{STATUS_LABELS[entry.status]}</span>
            {entry.due && <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-rose-600 text-white">Revisar hoje</span>}
            <SourceBadges sources={entry.sources} />
          </div>
        </div>
        <div className="shrink-0 text-right space-y-1">
          {entry.recordingCount > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-200">
              <Mic className="w-3.5 h-3.5 text-rose-500" /> {entry.recordingCount}
            </span>
          )}
          {entry.bestScore != null && <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">melhor {entry.bestScore}</p>}
          {open ? <ChevronUp className="w-4 h-4 ml-auto text-slate-400" /> : <ChevronDown className="w-4 h-4 ml-auto text-slate-400" />}
        </div>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => speak(entry.term, onShowToast)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" /> Ouvir referência
            </button>
            {entry.nextReview && entry.status !== 'mastered' && (
              <span className="inline-flex items-center gap-1">
                <CalendarClock className="w-3.5 h-3.5" /> Próxima revisão: {formatShortDate(entry.nextReview)}
              </span>
            )}
            {entry.firstScore != null && entry.lastScore != null && entry.recordingCount > 1 && (
              <span>
                Nota: 1ª {entry.firstScore} → última {entry.lastScore}
              </span>
            )}
          </div>
          {entry.recordingCount > 0 ? (
            <RecordingHistory
              wordId={entry.pronunciationId ?? entry.key}
              word={entry.term}
              recordCount={entry.recordingCount}
              loadRecordings={loadRecordings}
              defaultOpen
              title="Suas gravações"
              onDeleted={onRecordingDeleted}
              onShowToast={onShowToast}
            />
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ainda sem gravações. Grave esta palavra na Biblioteca de Pronúncia ou no Shadowing: elas aparecem aqui, com data e hora.
            </p>
          )}
        </div>
      )}
    </li>
  );
}

function AddCardForm({ onAddCard, onAdded }) {
  const [open, setOpen] = useState(false);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    await onAddCard?.({ front: front.trim(), back: back.trim(), category: 'Personalizado' });
    setFront('');
    setBack('');
    setOpen(false);
    onAdded?.();
  };
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" /> Nova ficha
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="w-full p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
      <input value={front} onChange={(e) => setFront(e.target.value)} placeholder="Em francês (ex.: avoir hâte de)" className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100" />
      <input value={back} onChange={(e) => setBack(e.target.value)} placeholder="Tradução" className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100" />
      <div className="flex gap-2">
        <button type="submit" className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer">Salvar</button>
        <button type="button" onClick={() => setOpen(false)} className="px-3 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer">Cancelar</button>
      </div>
    </form>
  );
}

function GoalPlanner() {
  const [hoursPerWeek, setHoursPerWeek] = useState(7);
  const hoursPerDay = (hoursPerWeek / 7).toFixed(1).replace('.0', '');
  const monthsB1 = Math.max(2, Math.round(150 / (hoursPerWeek * 4.3)));
  const monthsB2 = Math.max(4, Math.round(290 / (hoursPerWeek * 4.3)));
  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Quantas horas por semana você consegue estudar? Veja a previsão para <strong>NCLC 5</strong> (Mobilité francophone) e <strong>NCLC 7</strong> (Express Entry).
      </p>
      <div className="flex justify-between text-sm font-semibold">
        <span className="text-slate-700 dark:text-slate-300">Dedicação semanal</span>
        <span className="text-rose-500 font-extrabold font-mono">{hoursPerWeek} h/sem (~{hoursPerDay} h/dia)</span>
      </div>
      <input type="range" min="3" max="20" value={hoursPerWeek} onChange={(e) => setHoursPerWeek(parseInt(e.target.value, 10))} className="w-full accent-rose-600 cursor-pointer" aria-label="Horas por semana" />
      <div className="grid sm:grid-cols-2 gap-2">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
          <span className="text-xs font-bold text-blue-500 uppercase">B1 · NCLC 5</span>
          <span className="text-sm font-extrabold font-mono text-blue-500">~{monthsB1} meses</span>
        </div>
        <div className="p-3 rounded-xl bg-rose-500/5 border border-rose-500/20 flex items-center justify-between">
          <span className="text-xs font-bold text-rose-500 uppercase">B2 · NCLC 7+</span>
          <span className="text-sm font-extrabold font-mono text-rose-500">~{monthsB2} meses</span>
        </div>
      </div>
    </div>
  );
}

function ImmersionHabits({ onToggleDailyStep, onShowToast }) {
  const onChange = (e) => {
    if (e.target.checked) {
      onToggleDailyStep?.(4, true);
      onShowToast?.('🍁 Hábito de imersão registrado!');
    }
  };
  const habits = [
    'Ouvir 10 min do app Ohdio (Radio-Canada)',
    'Narrar em voz alta 3 coisas que estou fazendo agora',
    'Ler 1 notícia rápida no La Presse ou Le Devoir'
  ];
  return (
    <div className="space-y-1.5 text-sm">
      {habits.map((h) => (
        <label key={h} className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-900/60 cursor-pointer">
          <input type="checkbox" onChange={onChange} className="rounded border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer" />
          <span className="text-slate-700 dark:text-slate-300">{h}</span>
        </label>
      ))}
    </div>
  );
}

/**
 * Deck SM-2: o cofre do seu progresso. Fila única de revisão do dia, fichas por palavra/frase com
 * as suas gravações e a evolução da pronúncia.
 */
export function DeckTab({ onAddCard, onReviewed, onToggleDailyStep, onShowToast, initialEntries = null }) {
  const [entries, setEntries] = useState(initialEntries || []);
  const [loading, setLoading] = useState(!initialEntries);
  const [queue, setQueue] = useState(() => (initialEntries || []).filter((e) => e.due));
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [source, setSource] = useState('all');
  const [visible, setVisible] = useState(PAGE_SIZE);

  const reload = useCallback(
    async ({ resetQueue = false } = {}) => {
      try {
        const next = await loadVault();
        setEntries(next);
        if (resetQueue) setQueue(next.filter((e) => e.due));
      } catch (err) {
        console.error('Erro ao carregar o Deck:', err);
        onShowToast?.('Não foi possível carregar o Deck.', 'error');
      } finally {
        setLoading(false);
      }
    },
    [onShowToast]
  );

  useEffect(() => {
    if (initialEntries) return;
    reload({ resetQueue: true });
  }, [initialEntries, reload]);

  useEffect(() => setVisible(PAGE_SIZE), [query, status, source]);

  const stats = useMemo(() => vaultStats(entries), [entries]);
  const filtered = useMemo(() => filterVault(entries, { query, status, source }), [entries, query, status, source]);
  const usedSources = useMemo(() => Object.keys(SOURCE_LABELS).filter((s) => entries.some((e) => e.sources.includes(s))), [entries]);

  const handleRate = async (entry, quality) => {
    try {
      // Grava direto pelo id da ficha (o handler antigo do App podia cair no cartão errado por índice)
      await reviewVaultEntry(entry, quality);
      onReviewed?.();
    } catch (err) {
      console.error('Erro ao revisar:', err);
      onShowToast?.('Não foi possível salvar esta revisão.', 'error');
    }
    reload();
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="space-y-6">
      <header className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800/80 space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-rose-600/10 text-rose-600 dark:text-rose-400 border border-rose-600/20">
          <Layers className="w-3.5 h-3.5" /> Deck SM-2
        </span>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 dark:text-white">O cofre do seu progresso</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
          Tudo o que você estuda vira uma ficha: as palavras do Dicionário, os cartões salvos nas outras seções e as suas gravações de voz. Revise o que vence hoje e acompanhe a evolução da sua pronúncia.
        </p>
      </header>

      <div className="stagger-children grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile icon={RotateCcw} label="Revisar hoje" value={stats.dueToday} accent="text-rose-500" />
        <StatTile icon={Layers} label="Revisando" value={stats.reviewing} accent="text-sky-500" />
        <StatTile icon={Trophy} label="Dominadas" value={stats.mastered} accent="text-emerald-500" />
        <StatTile icon={Mic} label="Gravações no mês" value={stats.recordingsThisMonth} accent="text-indigo-500" />
      </div>

      <div className="grid lg:grid-cols-5 gap-5 items-start">
        <div className="lg:col-span-3">
          {loading ? (
            <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800/80 text-sm text-slate-500">Carregando a revisão…</div>
          ) : (
            <ReviewSession queue={queue} onRate={handleRate} onShowToast={onShowToast} />
          )}
        </div>
        <div className="lg:col-span-2">
          <PronunciationTrend monthly={stats.monthly} />
        </div>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">Suas fichas ({stats.total})</h2>
          <AddCardForm onAddCard={onAddCard} onAdded={() => reload()} />
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800/80 space-y-3">
          <label className="relative block">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar palavra ou tradução…"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatus(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                  status === f.id ? 'bg-rose-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {f.label}
              </button>
            ))}
            {usedSources.length > 1 && (
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                aria-label="Origem"
                className="ml-auto px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 border-0"
              >
                <option value="all">Todas as origens</option>
                {usedSources.map((s) => (
                  <option key={s} value={s}>{SOURCE_LABELS[s]}</option>
                ))}
              </select>
            )}
          </div>
        </div>

        {!loading && filtered.length === 0 ? (
          <p className="p-6 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800/80 text-sm text-slate-500 dark:text-slate-400 text-center">
            {entries.length === 0
              ? 'Seu cofre ainda está vazio. Estude a Palavra do Dia, salve frases nas outras seções ou grave a sua voz na Biblioteca de Pronúncia.'
              : 'Nenhuma ficha com esses filtros.'}
          </p>
        ) : (
          <ul className="stagger-children space-y-2">
            {filtered.slice(0, visible).map((entry) => (
              <VaultEntryCard key={entry.key} entry={entry} onShowToast={onShowToast} onRecordingDeleted={() => reload()} />
            ))}
          </ul>
        )}
        {filtered.length > visible && (
          <div className="text-center">
            <button
              type="button"
              onClick={() => setVisible((v) => v + PAGE_SIZE)}
              className="px-5 py-2.5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Mostrar mais ({filtered.length - visible})
            </button>
          </div>
        )}
      </section>

      <div className="grid lg:grid-cols-2 gap-3">
        <details className="group p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800/80">
          <summary className="flex items-center gap-2 cursor-pointer text-sm font-bold text-slate-800 dark:text-slate-100 list-none">
            <Calculator className="w-4 h-4 text-rose-500" /> Planejador de meta (NCLC)
            <ChevronDown className="w-4 h-4 ml-auto transition-transform group-open:rotate-180" />
          </summary>
          <div className="pt-3"><GoalPlanner /></div>
        </details>
        <details className="group p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800/80">
          <summary className="flex items-center gap-2 cursor-pointer text-sm font-bold text-slate-800 dark:text-slate-100 list-none">
            <Headphones className="w-4 h-4 text-blue-500" /> Hábitos de imersão
            <ChevronDown className="w-4 h-4 ml-auto transition-transform group-open:rotate-180" />
          </summary>
          <div className="pt-3"><ImmersionHabits onToggleDailyStep={onToggleDailyStep} onShowToast={onShowToast} /></div>
        </details>
      </div>
    </motion.div>
  );
}

export default DeckTab;
