import { defineConfig, devices } from '@playwright/test';

/**
 * Requer Supabase local (npx supabase start) e o build do web (pnpm build).
 * O fluxo testa o app sem conta: faça o build com NEXT_PUBLIC_EXIGIR_CADASTRO=false.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: 'http://localhost:3100',
    trace: 'off',
    // O fluxo é escrito em português; sem isto o Chromium do teste (en-US) abriria o app em inglês.
    locale: 'pt-BR',
    // Opcional: navegador já instalado (ex.: PW_CHROMIUM_PATH=/opt/pw-browsers/chromium).
    ...(process.env.PW_CHROMIUM_PATH
      ? { launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH } }
      : {}),
  },
  globalSetup: './e2e/preparar.ts',
  webServer: {
    command: 'npx next start -p 3100',
    url: 'http://localhost:3100',
    reuseExistingServer: true,
    timeout: 60_000,
  },
  projects: [
    { name: 'celular-360', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 780 } } },
  ],
});
