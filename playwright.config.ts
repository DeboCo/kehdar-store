import { defineConfig } from '@playwright/test';

const EN = process.env.KDAR_PORT_EN || '9400';
const AR = process.env.KDAR_PORT_AR || '9401';

// With --project=en (or ar), or KDAR_SITE=en|ar (set by dev/run-e2e.mjs), only that site is started (KDAR_NO_SERVER=1 starts none: the sites are already running), so the two languages can run as parallel processes.
const only = process.argv.filter((a) => a.startsWith('--project=')).map((a) => a.slice(10));
const want = (lang: string) =>
  !process.env.KDAR_NO_SERVER && (only.length === 0 || only.includes(lang)) && (!process.env.KDAR_SITE || process.env.KDAR_SITE === lang);

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  workers: 1,
  reporter: 'list',
  projects: [
    { name: 'en', use: { baseURL: `http://127.0.0.1:${EN}` } },
    { name: 'ar', use: { baseURL: `http://127.0.0.1:${AR}` } },
  ],
  webServer: [
    ...(want('en') ? [{ command: 'npm run dev:en', wait: { stdout: /Ready! WordPress is running/ }, timeout: 540_000, reuseExistingServer: true }] : []),
    ...(want('ar') ? [{ command: 'npm run dev:ar', wait: { stdout: /Ready! WordPress is running/ }, timeout: 540_000, reuseExistingServer: true }] : []),
  ],
});
