import React, { useState } from 'react';
import { Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { login } from '../../services/sync/authClient';

/** Password screen shown on a device that is not signed in yet. */
export function LoginScreen({ onSuccess, notice = '' }) {
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setError('');
    try {
      const status = await login(password);
      setPassword('');
      onSuccess?.(status);
    } catch (err) {
      setError(err.message || 'Não foi possível entrar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-[#080C14] text-slate-900 dark:text-slate-100">
      <form
        onSubmit={submit}
        className="w-full max-w-sm p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xl space-y-4"
        aria-labelledby="login-title"
      >
        <div className="flex items-center gap-3">
          <img src="/icons/icon-192x192.png" alt="" className="w-11 h-11 rounded-2xl" />
          <div>
            <h1 id="login-title" className="text-base font-extrabold">
              Do Zero ao Canadá
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">App pessoal. Entre com a sua senha.</p>
          </div>
        </div>

        {notice && <p className="p-3 rounded-xl text-xs bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300">{notice}</p>}

        <div>
          <label htmlFor="portal-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Senha
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="portal-password"
              type={show ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              autoFocus
              className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
            >
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!password || busy}
          className="w-full py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
        >
          {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
          {busy ? 'Entrando…' : 'Entrar'}
        </button>

        <p className="text-[11px] text-slate-400 leading-relaxed">
          Este aparelho fica conectado por até 400 dias. Seu progresso é salvo na sua nuvem e aparece no celular e no computador.
        </p>
      </form>
    </div>
  );
}

export default LoginScreen;
