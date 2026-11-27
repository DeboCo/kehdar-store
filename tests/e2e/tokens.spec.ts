import { test, expect } from '@playwright/test';

test('design tokens are exposed on body', async ({ page }) => {
  await page.goto('/');
  const v = await page.evaluate(() => {
    const cs = getComputedStyle(document.body);
    return {
      ink: cs.getPropertyValue('--wp--preset--color--ink').trim(),
      accent: cs.getPropertyValue('--wp--preset--color--accent').trim(),
      paper: cs.getPropertyValue('--wp--preset--color--paper').trim(),
      bg: cs.backgroundColor,
    };
  });
  expect(v.ink).toBe('#231f20');
  expect(v.accent).toBe('#8a7045');
  expect(v.paper).toBe('#faf9f8');
  expect(v.bg).toBe('rgb(250, 249, 248)');
});

test('self-hosted brand font actually loads', async ({ page }, info) => {
  await page.goto('/');
  const family = info.project.name === 'ar' ? 'IBM Plex Sans Arabic' : 'Montserrat';
  const sample = info.project.name === 'ar' ? 'مرحبا' : 'Hello';
  const faces = await page.evaluate(async ([f, s]) => {
    const list = await document.fonts.load(`16px "${f}"`, s);
    return list.map(x => ({ family: x.family, status: x.status }));
  }, [family, sample]);
  expect(faces.length).toBeGreaterThan(0);
  for (const f of faces) expect(f.status).toBe('loaded');
});

test('no requests to Google Fonts', async ({ page }) => {
  const hits: string[] = [];
  page.on('request', r => /fonts\.(googleapis|gstatic)\.com/.test(r.url()) && hits.push(r.url()));
  await page.goto('/');
  expect(hits).toEqual([]);
});
