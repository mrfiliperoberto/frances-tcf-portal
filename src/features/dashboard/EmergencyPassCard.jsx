import React, { useCallback, useEffect, useState } from 'react';
import { LifeBuoy } from 'lucide-react';
import { getEmergencyPassStatus, activateEmergencyPass, countWords, EMERGENCY_PASS_MIN_WORDS, EMERGENCY_PASS_COOLDOWN_DAYS } from '../../services/studyProofs';
import { notifyStudyGateChanged, subscribeStudyGate } from '../../services/studyGate';

function formatDate(dateStr) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

/**
 * "Hoje não consigo seguir a trilha": libera todas as abas só por hoje, exige o motivo e pode ser
 * usado 1 vez a cada 7 dias. Fica registrado no Diário de estudos.
 */
export function EmergencyPassCard({ allStepsDone = false, studyDay = null, onShowToast, initialStatus = null }) {
  const [status, setStatus] = useState(initialStatus);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    getEmergencyPassStatus().then(setStatus).catch(() => {});
  }, []);

  useEffect(() => {
    if (initialStatus) return undefined;
    load();
    return subscribeStudyGate(load);
  }, [initialStatus, load]);

  if (!status || allStepsDone) return null;

  if (status.activeToday) {
    return (
      <p className="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-sm text-sky-800 dark:text-sky-200 flex items-center gap-2">
        <LifeBuoy className="w-4 h-4 shrink-0" /> Passe de emergência ativo hoje: todas as seções estão liberadas até a meia-noite.
      </p>
    );
  }

  const handleUse = async () => {
    setSaving(true);
    setError('');
    try {
      const next = await activateEmergencyPass(reason, { studyDay });
      setStatus(next);
      setOpen(false);
      setReason('');
      notifyStudyGateChanged();
      if (onShowToast) onShowToast('🛟 Passe de emergência usado: tudo liberado por hoje.', 'success');
    } catch (err) {
      setError(err?.message || 'Não foi possível usar o passe.');
    } finally {
      setSaving(false);
    }
  };

  if (!status.available) {
    return (
      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
        <LifeBuoy className="w-3.5 h-3.5" /> Passe de emergência usado em {formatDate(status.lastUsed)}; o próximo fica disponível em {formatDate(status.nextAvailableDate)}.
      </p>
    );
  }

  const words = countWords(reason);
  return (
    <div className="space-y-2">
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 underline flex items-center gap-1.5 cursor-pointer">
          <LifeBuoy className="w-3.5 h-3.5" /> Hoje não consigo seguir a trilha
        </button>
      ) : (
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-3">
          <p className="text-sm text-slate-700 dark:text-slate-200">
            O passe libera todas as seções <strong>só por hoje</strong> e pode ser usado <strong>1 vez a cada {EMERGENCY_PASS_COOLDOWN_DAYS} dias</strong>. Ele fica registrado no seu Diário de estudos.
          </p>
          <label htmlFor="emergency-reason" className="text-xs font-bold text-slate-600 dark:text-slate-300">
            Por que hoje não dá? (mínimo {EMERGENCY_PASS_MIN_WORDS} palavras)
          </label>
          <textarea
            id="emergency-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-sky-500"
          />
          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="px-3 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleUse}
              disabled={saving || words < EMERGENCY_PASS_MIN_WORDS}
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Usar o passe de hoje
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default EmergencyPassCard;
