import { defineConfig } from '@playwright/test';

// KDAR_PORT_EN / KDAR_PORT_AR move the local sites (defaults 9400 / 9401) so parallel worktrees do not collide.
const portEn = process.env.KDAR_PORT_EN || '9400';
const portAr = process.env.KDAR_PORT_AR || '9401';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  workers: 1,
  reporter: 'list',
  projects: [
    { name: 'en', use: { baseURL: `http://127.0.0.1:${portEn}` } },
    { name: 'ar', use: { baseURL: `http://127.0.0.1:${portAr}` } },
  ],
  // KDAR_SITE=en|ar (set by dev/run-e2e.mjs) starts only that site; unset starts both. KDAR_NO_SERVER=1 starts none
  // (the sites are already running, e.g. node dev/serve.mjs en).
  webServer: [
    { command: 'npm run dev:en', wait: { stdout: /Ready! WordPress is running/ }, timeout: 540_000, reuseExistingServer: true },
    { command: 'npm run dev:ar', wait: { stdout: /Ready! WordPress is running/ }, timeout: 540_000, reuseExistingServer: true },
  ].filter((_, i) => !process.env.KDAR_NO_SERVER && (!process.env.KDAR_SITE || process.env.KDAR_SITE === ['en', 'ar'][i])),
});
