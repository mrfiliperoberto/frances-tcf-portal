import React, { useEffect, useRef, useState } from 'react';
import { Cloud, CloudOff, RefreshCw, LogOut, Upload, Loader2 } from 'lucide-react';
import { getSyncStatus, subscribeSyncStatus, syncNow, resyncEverything, stopSync, forgetSyncState } from '../../services/sync/syncEngine';
import { cachedServerStatus, logout } from '../../services/sync/authClient';
import { importBackupFile } from '../../services/backupImport';

const STATE_LABELS = {
  idle: 'Sincronizado',
  syncing: 'Sincronizando…',
  offline: 'Sem internet: as mudanças ficam guardadas e vão quando a conexão voltar',
  error: 'Erro na sincronização',
  'signed-out': 'Sessão encerrada: entre de novo',
  disabled: 'Sincronização desligada'
};

const formatTime = (iso) => {
  if (!iso) return '';
  const date = new Date(iso);
  return date.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
};

/** "Conta e sincronização" block of the settings window. */
export function SyncSettingsPanel({ onShowToast }) {
  const [status, setStatus] = useState(getSyncStatus);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState(null); // { ok, text }
  const fileInput = useRef(null);
  const server = cachedServerStatus();
  const signedIn = Boolean(server?.authenticated);
  const syncAvailable = signedIn && server?.features?.sync;

  useEffect(() => subscribeSyncStatus(setStatus), []);

  const run = async (label, action) => {
    setBusy(label);
    setMessage(null);
    try {
      await action();
    } catch (err) {
      setMessage({ ok: false, text: err.message || 'Falhou.' });
    } finally {
      setBusy('');
    }
  };

  const handleSync = () =>
    run('sync', async () => {
      const result = await syncNow();
      setMessage({ ok: true, text: `Pronto: ${result.applied} recebido(s), ${result.sent} enviado(s).` });
    });

  const handleResync = () =>
    run('resync', async () => {
      const result = await resyncEverything();
      setMessage({ ok: true, text: `Tudo conferido: ${result.applied} recebido(s), ${result.sent} enviado(s).` });
    });

  const handleLogout = () =>
    run('logout', async () => {
      if (status.pending > 0 && !window.confirm(`${status.pending} mudança(s) ainda não foram enviadas e só vão quando você entrar de novo. Sair mesmo assim?`)) return;
      stopSync();
      await logout();
      forgetSyncState();
      window.location.reload();
    });

  const handleImport = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    run('import', async () => {
      const counts = await importBackupFile(file);
      const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
      setMessage({ ok: true, text: `Backup importado: ${total} registro(s). Recarregue a página para ver tudo.` });
      onShowToast?.('Backup importado.', 'success');
    });
  };

  const Icon = status.state === 'offline' || !syncAvailable ? CloudOff : Cloud;
  const tone =
    status.state === 'error' || status.state === 'signed-out'
      ? 'text-rose-600 dark:text-rose-400'
      : status.state === 'offline' || !syncAvailable
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-emerald-600 dark:text-emerald-400';

  return (
    <section className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2" aria-label="Conta e sincronização">
      <div className="flex items-start gap-2">
        <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${tone}`} aria-hidden="true" />
        <div className="text-xs leading-relaxed min-w-0">
          <p className="font-semibold text-slate-800 dark:text-slate-100">Conta e sincronização</p>
          {syncAvailable ? (
            <p className={tone}>
              {STATE_LABELS[status.state] || status.state}
              {status.state === 'idle' && status.lastSyncAt ? ` às ${formatTime(status.lastSyncAt)}` : ''}
              {status.pending > 0 ? ` • ${status.pending} mudança(s) a enviar` : ''}
            </p>
          ) : (
            <p className="text-amber-700 dark:text-amber-300">
              {signedIn
                ? 'O servidor ainda não tem o banco da nuvem (Upstash). Seu progresso fica só neste aparelho.'
                : 'Este aparelho não está conectado à sua conta. Seu progresso fica só nele.'}
            </p>
          )}
          {status.error && status.state !== 'idle' && <p className="text-rose-600 dark:text-rose-400 break-words">{status.error}</p>}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {syncAvailable && (
          <>
            <button type="button" onClick={handleSync} disabled={Boolean(busy)} className="settings-chip">
              {busy === 'sync' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Sincronizar agora
            </button>
            <button type="button" onClick={handleResync} disabled={Boolean(busy)} className="settings-chip" title="Envia tudo deste aparelho e baixa tudo da nuvem de novo">
              {busy === 'resync' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Conferir tudo
            </button>
          </>
        )}
        <button type="button" onClick={() => fileInput.current?.click()} disabled={Boolean(busy)} className="settings-chip">
          {busy === 'import' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
          Importar backup JSON
        </button>
        {signedIn && (
          <button type="button" onClick={handleLogout} disabled={Boolean(busy)} className="settings-chip text-rose-600 dark:text-rose-400">
            <LogOut className="w-3.5 h-3.5" />
            Sair deste aparelho
          </button>
        )}
        <input ref={fileInput} type="file" accept="application/json,.json" className="hidden" onChange={handleImport} aria-label="Arquivo de backup JSON" />
      </div>

      {message && (
        <p role="status" className={`text-[11px] ${message.ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-400'}`}>
          {message.text}
        </p>
      )}
      <p className="text-[11px] text-slate-400 leading-relaxed">
        Vai para a nuvem: cartões, palavras, revisões, trilha do dia, escrita, leitura, shadowing, gravações de voz e vagas marcadas. As fotos do caderno ficam só no aparelho em que foram tiradas.
      </p>
    </section>
  );
}

export default SyncSettingsPanel;
