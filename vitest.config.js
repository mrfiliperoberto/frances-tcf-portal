import { defineConfig } from 'vitest/config';

// Config separada do vite.config.js para não carregar o plugin PWA nos testes.
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{js,jsx}'],
    setupFiles: ['tests/setup.js'],
    restoreMocks: true,
    // Os testes de renderização SSR importam o app inteiro (seeds de 180 dias, lista de empresas,
    // Alerta de Vagas). Com a suíte rodando em paralelo, a 1ª importação pode passar de 5 s.
    testTimeout: 20000
  }
});
