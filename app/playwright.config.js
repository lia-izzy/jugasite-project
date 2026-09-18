// @ts-check
import { defineConfig, devices } from '@playwright/test';

// Lo smoke test gira sulla build (vite preview), non sul dev server:
// è quella la versione che finisce online (spec §8, collaudatore.md).
export default defineConfig({
  testDir: './test',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173',
  },
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    // profilo mobile su Chromium (non WebKit): un solo browser da installare/mantenere.
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
