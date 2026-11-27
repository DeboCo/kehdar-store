import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  workers: 1,
  reporter: 'list',
  projects: [
    { name: 'en', use: { baseURL: 'http://127.0.0.1:9400' } },
    { name: 'ar', use: { baseURL: 'http://127.0.0.1:9401' } },
  ],
  webServer: [
    { command: 'npm run dev:en', wait: { stdout: /Ready! WordPress is running/ }, timeout: 240_000, reuseExistingServer: true },
    { command: 'npm run dev:ar', wait: { stdout: /Ready! WordPress is running/ }, timeout: 240_000, reuseExistingServer: true },
  ],
});
