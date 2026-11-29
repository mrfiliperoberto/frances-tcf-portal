import React, { useEffect, useState } from 'react';
import { NotebookPen, ShieldCheck, ShieldAlert, LifeBuoy } from 'lucide-react';
import { listStudyDiary, proofToBlob } from '../../services/studyProofs';
import { subscribeStudyGate, STUDY_STEPS } from '../../services/studyGate';

const STEP_LABEL = Object.fromEntries(STUDY_STEPS.map((s) => [s.pillar, s.label]));

function formatDay(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
}

function ProofThumb({ proof }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const blob = proofToBlob(proof);
    if (!blob) return undefined;
    const objectUrl = URL.createObjectURL(blob);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [proof]);
  const verified = proof.aiVerdict?.verified;
  return (
    <figure className="w-28 shrink-0 space-y-1">
      <a href={url || undefined} target="_blank" rel="noopener noreferrer" className="block rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 aspect-[3/4]">
        {url && <img src={url} alt={`Caderno — ${STEP_LABEL[proof.pillar]}`} className="w-full h-full object-cover" />}
      </a>
      <figcaption className="text-[10px] leading-tight text-slate-500 dark:text-slate-400">
        <span className="block font-bold text-slate-700 dark:text-slate-200 truncate">{STEP_LABEL[proof.pillar]}</span>
        <span className={`inline-flex items-center gap-0.5 ${verified ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
          {verified ? <ShieldCheck className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
          {verified ? 'verificada pela IA' : 'não verificada'}
        </span>
      </figcaption>
    </figure>
  );
}

/** Diário de estudos: fotos do caderno por dia e passes de emergência usados. */
export function StudyDiary({ initialEntries = null }) {
  const [entries, setEntries] = useState(initialEntries || []);

  useEffect(() => {
    if (initialEntries) return undefined;
    let cancelled = false;
    const load = () => listStudyDiary().then((rows) => !cancelled && setEntries(rows)).catch(() => {});
    load();
    const unsubscribe = subscribeStudyGate(load);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [initialEntries]);

  return (
    <section className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800/80 space-y-4">
      <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100">
        <NotebookPen className="w-4 h-4 text-amber-500" /> Diário de estudos
      </h2>
      {entries.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">As fotos do caderno que comprovam cada etapa aparecem aqui, dia a dia.</p>
      ) : (
        <ol className="space-y-4">
          {entries.map((entry) => (
            <li key={entry.date} className="space-y-2">
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300 capitalize">{formatDay(entry.date)}</p>
              {entry.emergencyPass && (
                <p className="flex items-start gap-1.5 text-xs text-sky-700 dark:text-sky-300">
                  <LifeBuoy className="w-3.5 h-3.5 shrink-0 mt-0.5" /> Passe de emergência: “{entry.emergencyPass.reason}”
                </p>
              )}
              {entry.proofs.length > 0 && (
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {entry.proofs.map((proof) => (
                    <ProofThumb key={proof.id} proof={proof} />
                  ))}
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default StudyDiary;
