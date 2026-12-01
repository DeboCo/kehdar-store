import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

// Find Your Scent REST API (plan docs/superpowers/plans/2026-12-01-find-your-scent.md). Runs on the "scent" site:
// the 150 imported K. Scent products plus their matching profiles (dev/blueprint.kscent-local.json).
export const profiles: Record<string, { axes: Record<string, number>; contexts: string[]; evidence: { axes: string[]; contexts: string[]; notes: boolean } }> =
  Object.fromEntries(
    JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'dev', 'data', 'kscent-profiles.json'), 'utf8')).profiles.map((p: { sku: string }) => [p.sku, p]),
  );

test('questions endpoint serves quick and complete sets', async ({ request }) => {
  const q = await (await request.get('/wp-json/kdar/v1/scent/questions?mode=quick')).json();
  expect(q.questions.map((x: { id: string }) => x.id)).toEqual(['Q-0002', 'Q-0001', 'Q-0015', 'Q-0017', 'Q-0016']);
  expect(q.questions[0].text).toBe('What are you shopping for today?');
  expect(q.questions[0].options[0]).toEqual({ id: 'A-00005', text: 'Daily use' });
  expect(q.catalog_size).toBe(150);
  const c = await (await request.get('/wp-json/kdar/v1/scent/questions?mode=complete')).json();
  expect(c.questions).toHaveLength(16);
  expect((await request.get('/wp-json/kdar/v1/scent/questions?mode=nope')).status()).toBe(400);
});
