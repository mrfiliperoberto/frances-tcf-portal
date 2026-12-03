import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';

describe('login and sync settings screens', () => {
  it('renders the password screen with its notice', async () => {
    const { LoginScreen } = await import('../src/features/auth/LoginScreen.jsx');
    const html = renderToString(<LoginScreen notice="Sua sessão terminou." />);
    expect(html).toContain('Do Zero ao Canadá');
    expect(html).toContain('type="password"');
    expect(html).toMatch(/autocomplete="current-password"/i);
    expect(html).toContain('Sua sessão terminou.');
  });

  it('shows the sync panel as local-only when this device is not signed in', async () => {
    const { SyncSettingsPanel } = await import('../src/components/common/SyncSettingsPanel.jsx');
    const html = renderToString(<SyncSettingsPanel />);
    expect(html).toContain('Conta e sincronização');
    expect(html).toContain('Este aparelho não está conectado à sua conta');
    expect(html).toContain('Importar backup JSON');
    expect(html).not.toContain('Sair deste aparelho');
  });

  it('offers sync actions when signed in with the cloud store', async () => {
    localStorage.setItem('portal_server_features', JSON.stringify({ authenticated: true, features: { sync: true, gemini: true } }));
    const { SyncSettingsPanel } = await import('../src/components/common/SyncSettingsPanel.jsx');
    const html = renderToString(<SyncSettingsPanel />);
    expect(html).toContain('Sincronizar agora');
    expect(html).toContain('Sair deste aparelho');
    expect(html).toMatch(/As fotos do caderno ficam só no aparelho/);
  });
});
