import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const BRAND_DIR = join(__dirname, '..', '..', 'wp-content', 'themes', 'kdar', 'assets', 'brand');
const FILES = ['logo.svg', 'logo-mark.svg', 'pattern-tile.svg', 'logo-light.svg', 'illustration.svg'];
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');

test('brand files are the real artwork', async ({ request }) => {
  for (const f of FILES) {
    const res = await request.get(`/wp-content/themes/kdar/assets/brand/${f}`);
    expect(res.status(), f).toBe(200);
    expect(res.headers()['content-type'], f).toContain('svg');
    const body = await res.body();
    const text = body.toString('utf8');
    expect(text, f).not.toMatch(/>\s*(LOGO|MARK)\s*</);
    expect(sha(body), `${f} served bytes differ from repo copy`).toBe(sha(readFileSync(join(BRAND_DIR, f))));
  }
});

test('logo.svg aria label', async ({ request }) => {
  const res = await request.get('/wp-content/themes/kdar/assets/brand/logo.svg');
  expect(await res.text()).toContain('aria-label="K.DAR House of Senses كيه دار"');
});
