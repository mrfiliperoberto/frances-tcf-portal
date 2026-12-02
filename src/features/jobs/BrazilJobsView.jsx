import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { isBrazilJob, LEVEL_LABELS } from '../../services/jobs/jobClassifier';
import { isNewToday } from '../../services/jobs/jobsService';
import { JobPost } from './JobPost';

const PAGE_SIZE = 25;
const LEVELS = ['all', 'internship', 'entry', 'mid', 'unspecified', 'senior'];
const CONTRACTS = ['all', 'CLT', 'PJ', 'Estágio'];

export const DEFAULT_BRAZIL_FILTERS = Object.freeze({ area: 'all', level: 'all', contract: 'all', source: 'all', onlyNew: false, query: '', sort: 'recent' });

const fold = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** Vagas brasileiras (remotas no Brasil) filtradas e ordenadas (função pura, testável). */
export function buildBrazilFeed(classified, filters = DEFAULT_BRAZIL_FILTERS, now = new Date()) {
  const { area = 'all', level = 'all', contract = 'all', source = 'all', onlyNew = false, query = '', sort = 'recent' } = filters;
  const words = fold(query).split(/\s+/).filter(Boolean);
  const rows = classified
    .filter((job) => isBrazilJob(job) && job.status !== 'dismissed')
    .filter((job) => area === 'all' || job.area === area)
    .filter((job) => level === 'all' || job.level === level)
    .filter((job) => contract === 'all' || job.contract === contract)
    .filter((job) => source === 'all' || job.source === source)
    .filter((job) => !onlyNew || isNewToday(job, now))
    .filter((job) => {
      if (!words.length) return true;
      const haystack = fold(`${job.title} ${job.company} ${job.area}`);
      return words.every((w) => haystack.includes(w));
    });
  const byDate = (a, b) => String(b.postedAt || b.firstSeenAt).localeCompare(String(a.postedAt || a.firstSeenAt));
  return rows.sort(sort === 'relevance' ? (a, b) => b.score - a.score || byDate(a, b) : byDate);
}

/** [área, quantidade] das vagas brasileiras não descartadas, da maior para a menor. */
export function brazilAreaCounts(classified) {
  const counts = new Map();
  classified
    .filter((job) => isBrazilJob(job) && job.status !== 'dismissed')
    .forEach((job) => counts.set(job.area || 'Outras áreas', (counts.get(job.area || 'Outras áreas') || 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

const pill = (active) =>
  `px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
    active ? 'bg-emerald-700 text-white shadow-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
  }`;

/** Aba "Brasil": vagas home office para trabalhar do Brasil (hoje, do Quero Home). */
export function BrazilJobsView({ classified, onStatusChange, refreshing = false }) {
  const [filters, setFilters] = useState(DEFAULT_BRAZIL_FILTERS);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const areas = useMemo(() => brazilAreaCounts(classified), [classified]);
  const feed = useMemo(() => buildBrazilFeed(classified, filters), [classified, filters]);
  const total = areas.reduce((sum, [, n]) => sum + n, 0);
  const sources = useMemo(() => {
    const counts = new Map();
    classified.filter((j) => isBrazilJob(j) && j.status !== 'dismissed').forEach((j) => counts.set(j.sourceName, { id: j.source, count: (counts.get(j.sourceName)?.count || 0) + 1 }));
    return [...counts.entries()].sort((a, b) => b[1].count - a[1].count);
  }, [classified]);
  const newCount = useMemo(() => classified.filter((j) => isBrazilJob(j) && j.status !== 'dismissed' && isNewToday(j)).length, [classified]);

  const update = (patch) => {
    setFilters((f) => ({ ...f, ...patch }));
    setLimit(PAGE_SIZE);
  };

  return (
    <div className="space-y-4">
      <section className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/30 text-sm text-slate-700 dark:text-slate-200 space-y-1">
        <p>
          🏠 <strong>Vagas 100% remotas para trabalhar do Brasil</strong> (CLT, PJ e estágio), publicadas nos últimos 30 dias. {total} vaga(s)
          {newCount > 0 ? `, ${newCount} nova(s) hoje` : ''}.
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Uma renda remota enquanto você se prepara para o Canadá. Estas vagas ficam fora do Feed, que mostra só o que leva ao Canadá.
        </p>
      </section>

      <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
        <Search className="w-4 h-4 text-slate-400" aria-hidden="true" />
        <input
          type="search"
          value={filters.query}
          onChange={(e) => update({ query: e.target.value })}
          placeholder="Buscar cargo ou empresa (ex.: desenvolvedor, suporte, Stefanini)"
          className="w-full bg-transparent text-sm text-slate-800 dark:text-slate-100 outline-none placeholder:text-slate-400"
          aria-label="Buscar vagas no Brasil"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Área">
        <button type="button" className={pill(filters.area === 'all')} aria-pressed={filters.area === 'all'} onClick={() => update({ area: 'all' })}>
          {`Todas as áreas (${total})`}
        </button>
        {areas.map(([area, count]) => (
          <button key={area} type="button" className={pill(filters.area === area)} aria-pressed={filters.area === area} onClick={() => update({ area })}>
            {`${area} (${count})`}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {LEVELS.map((l) => (
          <button key={l} type="button" className={pill(filters.level === l)} aria-pressed={filters.level === l} onClick={() => update({ level: l })}>
            {l === 'all' ? 'Todos os níveis' : l === 'internship' ? 'Estágio' : LEVEL_LABELS[l]}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {CONTRACTS.map((c) => (
          <button key={c} type="button" className={pill(filters.contract === c)} aria-pressed={filters.contract === c} onClick={() => update({ contract: c })}>
            {c === 'all' ? 'Qualquer contrato' : c}
          </button>
        ))}
        <button type="button" className={pill(filters.onlyNew)} aria-pressed={filters.onlyNew} onClick={() => update({ onlyNew: !filters.onlyNew })}>
          🆕 Só novas
        </button>
        <select
          value={filters.source}
          onChange={(e) => update({ source: e.target.value })}
          className="ml-auto px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200"
          aria-label="Fonte das vagas no Brasil"
        >
          <option value="all">Todas as fontes</option>
          {sources.map(([name, { id, count }]) => (
            <option key={id} value={id}>{`${name} (${count})`}</option>
          ))}
        </select>
        <select
          value={filters.sort}
          onChange={(e) => update({ sort: e.target.value })}
          className="px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200"
          aria-label="Ordenar vagas no Brasil"
        >
          <option value="recent">Mais recentes</option>
          <option value="relevance">Mais relevantes para o meu perfil</option>
        </select>
      </div>

      {feed.length === 0 ? (
        <div className="p-10 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500 dark:text-slate-400">
          {refreshing ? 'Buscando vagas…' : total === 0 ? 'Nenhuma vaga do Brasil ainda. Clique em Atualizar.' : 'Nenhuma vaga com esses filtros.'}
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{`${feed.length} vaga(s) com esses filtros`}</p>
          {feed.slice(0, limit).map((job) => (
            <JobPost key={job.id} job={job} isNew={isNewToday(job)} onStatusChange={onStatusChange} />
          ))}
          {feed.length > limit && (
            <button
              type="button"
              onClick={() => setLimit((n) => n + PAGE_SIZE)}
              className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              {`Mostrar mais (${feed.length - limit} restantes)`}
            </button>
          )}
        </div>
      )}

      <p className="text-[11px] text-slate-400 text-center">
        Fontes: Coluna Tech Vagas, Vagas Remotas e Quero Home. "Candidatar-se" abre a página de vagas da empresa quando o site informa; senão, abre o anúncio, que leva até ela. A mesma vaga em dois sites aparece uma vez só.
      </p>
    </div>
  );
}

export default BrazilJobsView;
