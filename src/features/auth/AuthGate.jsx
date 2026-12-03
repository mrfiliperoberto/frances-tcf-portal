import React, { useCallback, useEffect, useState } from 'react';
import { fetchSessionStatus } from '../../services/sync/authClient';
import { startSync, stopSync } from '../../services/sync/syncEngine';
import { LoginScreen } from './LoginScreen';

/**
 * Decides what the device sees:
 * - the server has a password and this device is not signed in → password screen;
 * - signed in → the app, with progress sync running;
 * - no password on the server, or the server can't be reached (offline) → the app, local only.
 * The app's code is public either way; what the password protects is your data and the APIs.
 */
export function AuthGate({ children }) {
  const [phase, setPhase] = useState('checking'); // checking | locked | open
  const [notice, setNotice] = useState('');

  const open = useCallback((status) => {
    setPhase('open');
    if (status?.authenticated && status.features?.sync) {
      startSync({
        onAuthFailure: () => {
          setNotice('Sua sessão terminou. Entre de novo para continuar sincronizando.');
          setPhase('locked');
        }
      });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchSessionStatus().then((status) => {
      if (cancelled) return;
      if (status.reachable && status.configured && !status.authenticated) setPhase('locked');
      else open(status);
    });
    return () => {
      cancelled = true;
      stopSync();
    };
  }, [open]);

  if (phase === 'checking') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#080C14]" aria-busy="true">
        <img src="/icons/icon-192x192.png" alt="Carregando" className="w-14 h-14 rounded-2xl animate-pulse" />
      </div>
    );
  }
  if (phase === 'locked') {
    return (
      <LoginScreen
        notice={notice}
        onSuccess={(status) => {
          setNotice('');
          open(status);
        }}
      />
    );
  }
  return children;
}

export default AuthGate;
