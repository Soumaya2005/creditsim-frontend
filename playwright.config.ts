import { defineConfig, devices } from '@playwright/test';

/**
 * Tests fonctionnels (bout en bout) de CreditSim.
 * Avant de les lancer, démarrer :
 *   1. le backend  : mvnw.cmd spring-boot:run   (http://localhost:8080)
 *   2. le frontend : npm start                   (http://localhost:4200)
 * Puis : npm run e2e
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env['E2E_URL'] ?? 'http://localhost:4200',
    acceptDownloads: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
});
