import React, { useMemo, useState } from 'react';
import { Bell, BellOff, BellRing, ExternalLink, MapPin, Radar, Hand } from 'lucide-react';
import { FRANCOPHONE_PROVINCES, FCIP_COMMUNITIES, FCIP_URL, targetCareersUrl } from '../../../server/jobs/targetCompanies';
import { OFFICIAL_LINKS } from '../../services/jobs/searchLinks';
import { followedTargetIds, targetStats, TARGET_COMPANIES } from '../../services/jobs/targets';
import { timeAgo } from '../../services/jobs/jobsService';
import { notificationsSupported } from '../../services/jobs/targetAlerts';

const PROVINCE_FILTERS = ['all', 'NB', 'ON', 'MB', 'NS', 'AB', 'BC'];

const pill = (active) =>
  `px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
    active ? 'bg-red-700 text-white shadow-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
  }`;

/** "Contratando" first (most alerts), then the ones with any posting, then the rest by name. */
export function sortTargets(targets, stats) {
  return [...targets].sort((a, b) => {
    const sa = stats.get(a.id) || {};
    const sb = stats.get(b.id) || {};
    return (sb.alerts || 0) - (sa.alerts || 0) || (sb.total || 0) - (sa.total || 0) || a.name.localeCompare(b.name);
  });
}

function monitorLabel(target) {
  if (!target.monitor) return { icon: Hand, text: 'Sem API pública: confira o site', auto: false };
  return { icon: Radar, text: 'Monitorada a cada atualização', auto: true };
}

/**
 * "Empresas-alvo": employers outside Québec that hire bilingual staff (Mobilité francophone),
 * with their hiring status, follow toggles (alerts) and a short guide by province.
 */
export function TargetCompaniesView({ classified, profile, newTargetIds = new Set(), onToggleFollow, onToggleNotify, onShowCompany, now = new Date() }) {
  const [province, setProvince] = useState('all');
  const stats = useMemo(() => targetStats(classified, profile), [classified, profile]);
  const followed = followedTargetIds(profile);
  const list = sortTargets(
    TARGET_COMPANIES.filter((t) => province === 'all' || t.provinces.includes(province)),
    stats
  );
  const hiring = TARGET_COMPANIES.filter((t) => (stats.get(t.id)?.alerts || 0) > 0).length;
  const canNotify = notificationsSupported();

  return (
    <div className="space-y-5">
      {/* Resumo + notificação */}
      <section className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800/80 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">🎯 Empresas-alvo para a Mobilidade Francófona</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {TARGET_COMPANIES.length} empregadores com escritórios fora do Québec que contratam quem fala francês e inglês.
              Siga as que interessam: quando uma delas publicar uma vaga da sua área fora do Québec, aparece um alerta aqui e no menu.
            </p>
          </div>
          <p className="text-sm font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
            {hiring > 0 ? `${hiring} contratando agora` : 'Nenhuma contratando na sua área agora'}
          </p>
        </div>
        {canNotify && (
          <button
            type="button"
            onClick={onToggleNotify}
            aria-pressed={Boolean(profile.notifyTargets)}
            className={`${pill(profile.notifyTargets)} inline-flex items-center gap-1.5`}
          >
            {profile.notifyTargets ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
            {profile.notifyTargets ? 'Notificações do sistema ligadas' : 'Ligar notificações do sistema'}
          </button>
        )}
      </section>

      {/* Filtro por província */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por província">
        {PROVINCE_FILTERS.map((code) => (
          <button key={code} type="button" aria-pressed={province === code} className={pill(province === code)} onClick={() => setProvince(code)}>
            {code === 'all' ? 'Todas as províncias' : code}
          </button>
        ))}
      </div>

      {/* Empresas */}
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {list.map((target) => {
          const s = stats.get(target.id) || { total: 0, outsideQuebec: 0, alerts: 0, latestAt: null };
          const isFollowed = followed.has(target.id);
          const hasNew = newTargetIds.has(target.id);
          const monitor = monitorLabel(target);
          const MonitorIcon = monitor.icon;
          const careers = targetCareersUrl(target);
          return (
            <li
              key={target.id}
              className={`p-4 rounded-2xl border space-y-2.5 ${
                s.alerts > 0 && isFollowed
                  ? 'bg-emerald-500/5 border-emerald-500/40'
                  : 'bg-white dark:bg-[#111827] border-slate-200/80 dark:border-slate-800/80'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                    {target.name}
                    {hasNew && <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold">🆕 Nova vaga</span>}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {target.sector} • sede em {target.hq}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleFollow(target.id)}
                  aria-pressed={isFollowed}
                  title={isFollowed ? 'Parar de seguir (sem alertas)' : 'Seguir (receber alertas)'}
                  className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition ${
                    isFollowed ? 'bg-red-700 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isFollowed ? <BellRing className="w-3 h-3" /> : <BellOff className="w-3 h-3" />}
                  {isFollowed ? 'Seguindo' : 'Seguir'}
                </button>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300">{target.why}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <MapPin className="w-3 h-3 shrink-0" /> {target.cities}
              </p>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 border-t border-dashed border-slate-200 dark:border-slate-800">
                {monitor.auto ? (
                  <span className={`text-xs font-bold ${s.alerts > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>
                    {s.alerts > 0
                      ? `✅ Contratando: ${s.alerts} vaga(s) da sua área fora do Québec`
                      : s.total > 0
                        ? `${s.total} vaga(s) encontrada(s), nenhuma da sua área fora do Québec`
                        : 'Nenhuma vaga encontrada na última atualização'}
                    {s.latestAt ? ` • última ${timeAgo(s.latestAt, now)}` : ''}
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                    <MonitorIcon className="w-3 h-3" /> {monitor.text}
                  </span>
                )}
                <span className="ml-auto flex items-center gap-3">
                  {s.total > 0 && (
                    <button type="button" onClick={() => onShowCompany(target.name)} className="text-xs font-bold text-slate-700 dark:text-slate-200 underline cursor-pointer">
                      Ver vagas
                    </button>
                  )}
                  {careers && (
                    <a href={careers} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-red-700 dark:text-red-400 inline-flex items-center gap-1">
                      <ExternalLink className="w-3 h-3" /> Carreiras
                    </a>
                  )}
                </span>
              </div>
              {monitor.auto && (
                <p className="text-[10px] text-slate-400 inline-flex items-center gap-1">
                  <MonitorIcon className="w-3 h-3" /> {monitor.text}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      {/* Guia por província */}
      <section className="p-5 rounded-3xl bg-amber-500/5 border border-amber-500/30 space-y-4">
        <div className="space-y-1">
          <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">🇨🇦 Onde procurar: províncias para a Mobilidade Francófona</h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Vale uma oferta de emprego em qualquer província ou território <strong>fora do Québec</strong>, com francês oral (compreensão e
            expressão) no nível NCLC 5 ou mais; o empregador não precisa de LMIA. Confira sempre as regras atuais no IRCC.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {FRANCOPHONE_PROVINCES.map((p) => (
            <div key={p.code} className="p-3 rounded-2xl bg-white/70 dark:bg-slate-900/60 border border-amber-500/20 space-y-1">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {p.name} <span className="text-[11px] font-medium text-slate-400">({p.code})</span>
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">{p.highlight}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">📍 {p.communities}</p>
            </div>
          ))}
        </div>
        <div className="p-3 rounded-2xl bg-white/70 dark:bg-slate-900/60 border border-amber-500/20 space-y-1">
          <p className="text-sm font-bold text-slate-900 dark:text-white">Projeto-piloto de imigração em comunidades francófonas</p>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Caminho para a residência permanente com oferta de emprego numa destas 6 comunidades: {FCIP_COMMUNITIES.join(', ')}.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {[...OFFICIAL_LINKS, { label: 'Piloto das comunidades francófonas (IRCC)', url: FCIP_URL }].map((link) => (
            <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-red-700 dark:text-red-400 underline inline-flex items-center gap-1">
              <ExternalLink className="w-3 h-3" /> {link.label}
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

export default TargetCompaniesView;
