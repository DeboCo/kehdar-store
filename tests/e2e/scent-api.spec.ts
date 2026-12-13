import { test, expect, APIRequestContext } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

// Find Your Scent REST API (plan docs/superpowers/plans/2026-12-01-find-your-scent.md). Runs on the "scent" site:
// the 150 imported K. Scent products plus their matching profiles (dev/blueprint.kscent-local.json).
type Profile = { axes: Record<string, number>; contexts: string[]; notes: { top: string[]; heart: string[]; base: string[] }; evidence: { axes: string[]; contexts: string[]; notes: boolean } };
export const profiles: Record<string, Profile> =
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

type Card = { id: number; sku: string; name: string; url: string; price_html: string; notes: string[]; reason: string | null; reason_key: string | null };
type Batch = { products: Card[]; can_request_more: boolean; note?: string };
type Answers = Record<string, { state: 'answered' | 'skipped'; value: unknown }>;
const skip = (...ids: string[]): Answers => Object.fromEntries(ids.map((id) => [id, { state: 'skipped', value: null }]));
const QUICK = ['Q-0002', 'Q-0001', 'Q-0015', 'Q-0017', 'Q-0016'];
const match = async (request: APIRequestContext, body: Record<string, unknown>) =>
  request.post('/wp-json/kdar/v1/scent/match', { data: { mode: 'questions', quiz_mode: 'quick', shown: [], ...body } });
const batch = async (request: APIRequestContext, body: Record<string, unknown>): Promise<Batch> => {
  const res = await match(request, body);
  expect(res.status(), await res.text()).toBe(200);
  return res.json();
};
const meanGap = (a: string, b: string) => {
  const keys = Object.keys(profiles[a].axes);
  return keys.reduce((sum, k) => sum + Math.abs(profiles[a].axes[k] - profiles[b].axes[k]), 0) / keys.length;
};

test('quick answers return 5 distinct in-store perfumes', async ({ request }) => {
  const b = await batch(request, { answers: { ...skip(...QUICK), 'Q-0002': { state: 'answered', value: 'A-00006' } } });
  expect(b.products).toHaveLength(5);
  const skus = b.products.map((p) => p.sku);
  expect(new Set(skus).size).toBe(5);
  for (const p of b.products) {
    expect(p.sku).toMatch(/^PRD-\d{6}$/);
    expect(p.price_html).toContain('1,000');
    expect((await request.get(p.url)).status()).toBe(200);
  }
});

test('show me others never repeats, then says it is exhausted', async ({ request }) => {
  const answers = { ...skip(...QUICK), 'Q-0002': { state: 'answered', value: 'A-00008' } };
  const seen: string[] = [];
  let last: Batch = await batch(request, { answers, shown: seen });
  for (let i = 0; i < 40 && last.products.length; i++) {
    for (const p of last.products) {
      expect(seen).not.toContain(p.sku);
      seen.push(p.sku);
    }
    last = await batch(request, { answers, shown: seen });
  }
  expect(last.products).toHaveLength(0);
  expect(last.note).toBe('exhausted');
  expect(last.can_request_more).toBe(false);
});

test('hot weather filters out perfumes unsuited to heat', async ({ request }) => {
  const b = await batch(request, { answers: { ...skip(...QUICK), 'Q-0017': { state: 'answered', value: ['A-00030'] } } });
  expect(b.products.length).toBeGreaterThan(0);
  for (const p of b.products) expect(profiles[p.sku].axes.high_heat_fit).toBeGreaterThanOrEqual(50);
});

test('light intensity keeps strong perfumes out', async ({ request }) => {
  const b = await batch(request, { answers: { ...skip(...QUICK), 'Q-0015': { state: 'answered', value: 10 } } });
  expect(b.products.length).toBeGreaterThan(0);
  for (const p of b.products) expect(profiles[p.sku].axes.intensity).toBeLessThanOrEqual(40);
});

test('skipping everything still returns a qualified batch', async ({ request }) => {
  const b = await batch(request, { answers: skip(...QUICK) });
  expect(b.products.length).toBeGreaterThan(0);
});

test('favourite is excluded and the closest profiles come first', async ({ request }) => {
  const b = await batch(request, { quiz_mode: 'complete', answers: { 'Q-0024': { state: 'answered', value: 'PRD-100001' } } });
  const skus = b.products.map((p) => p.sku);
  expect(skus).not.toContain('PRD-100001');
  expect(skus.length).toBe(5);
  expect(meanGap(skus[0], 'PRD-100001')).toBeLessThanOrEqual(meanGap(skus[4], 'PRD-100001'));
});

test('a favourite that is the only match is still not suggested back', async ({ request }) => {
  // A note that only one perfume lists: liking it narrows the pool to that perfume, which is also the favourite.
  const owners: Record<string, string[]> = {};
  for (const [sku, p] of Object.entries(profiles)) for (const n of new Set([...p.notes.top, ...p.notes.heart, ...p.notes.base])) (owners[n] ??= []).push(sku);
  const [note, [only]] = Object.entries(owners).find(([, list]) => list.length === 1)!;
  const b = await batch(request, { quiz_mode: 'complete', answers: { 'Q-0022': { state: 'answered', value: [note] }, 'Q-0024': { state: 'answered', value: only } } });
  expect(b.products.map((p) => p.sku)).not.toContain(only);
  expect(['short', 'none', 'exhausted']).toContain(b.note ?? (b.products.length < 5 ? 'short' : 'full'));
});

test('a sold-out product is never suggested', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL });
  const api = ctx.request;
  await api.post('/wp-login.php', { form: { log: 'admin', pwd: 'password' }, maxRedirects: 0 });
  const nonce = (await (await api.get('/wp-admin/admin-ajax.php?action=rest-nonce')).text()).trim();
  const answers = { ...skip(...QUICK), 'Q-0002': { state: 'answered', value: 'A-00005' } };
  const first = (await batch(api, { answers })).products[0];
  const set = (stock: string) => api.put(`/wp-json/wc/v3/products/${first.id}`, { headers: { 'X-WP-Nonce': nonce }, data: { stock_status: stock } });
  expect((await set('outofstock')).status()).toBe(200);
  try {
    const again = await batch(api, { answers });
    expect(again.products.map((p) => p.sku)).not.toContain(first.sku);
  } finally {
    expect((await set('instock')).status()).toBe(200);
    await ctx.close();
  }
});

test('recommendations and favourite choices follow catalog visibility', async ({ request }) => {
  await request.post('/wp-login.php', { form: { log: 'admin', pwd: 'password' }, maxRedirects: 0 });
  const nonce = (await (await request.get('/wp-admin/admin-ajax.php?action=rest-nonce')).text()).trim();
  const answers = skip(...QUICK);
  const first = (await batch(request, { answers })).products[0];
  const set = async (visibility: string) => {
    const response = await request.put(`/wp-json/wc/v3/products/${first.id}`, {
      headers: { 'X-WP-Nonce': nonce }, data: { catalog_visibility: visibility },
    });
    expect(response.status()).toBe(200);
    expect((await response.json()).catalog_visibility).toBe(visibility);
  };
  try {
    for (const visibility of ['hidden', 'search', 'catalog']) {
      await set(visibility);
      const visible = visibility === 'catalog';
      const q = await (await request.get('/wp-json/kdar/v1/scent/questions?mode=complete')).json();
      const favourites = q.questions.find((item: { id: string }) => item.id === 'Q-0024');
      expect.soft(q.catalog_size, visibility).toBe(visible ? 150 : 149);
      expect.soft(favourites.options.some((o: { id: string }) => o.id === first.sku), visibility).toBe(visible);
      const { products } = await batch(request, { answers });
      expect(products).toHaveLength(5);
      expect.soft(products.some(p => p.sku === first.sku), visibility).toBe(visible);
    }
  } finally {
    await set('visible');
  }
});

test('bad input is a 400, never a 500', async ({ request }) => {
  const base = skip(...QUICK);
  const cases: Record<string, unknown>[] = [
    { answers: { ...base, 'Q-9999': { state: 'answered', value: 'A-00005' } } },
    { answers: { ...base, 'Q-0002': { state: 'answered', value: 'A-99999' } } },
    { answers: { ...base, 'Q-0017': { state: 'answered', value: ['A-00030', 'A-00031', 'A-00033'] } } },
    { answers: { ...base, 'Q-0015': { state: 'answered', value: 150 } } },
    { answers: base, shown: ['x'] },
    { answers: base, shown: Array.from({ length: 501 }, (_, i) => `PRD-${String(100000 + i).padStart(6, '0')}`) },
    { answers: base, quiz_mode: 'fast' },
    { answers: 'nope' },
  ];
  for (const body of cases) {
    const res = await match(request, body);
    expect(res.status(), JSON.stringify(body).slice(0, 120)).toBe(400);
  }
});

test('reasons only cite evidenced axes, contexts or notes', async ({ request }) => {
  const runs: Answers[] = [
    { ...skip(...QUICK), 'Q-0002': { state: 'answered', value: 'A-00006' } },
    { ...skip(...QUICK), 'Q-0017': { state: 'answered', value: ['A-00030'] }, 'Q-0015': { state: 'answered', value: 80 } },
  ];
  let cited = 0;
  for (const answers of runs) {
    for (const p of (await batch(request, { answers })).products) {
      if (!p.reason) {
        expect(p.reason_key).toBeNull();
        continue;
      }
      cited++;
      const ev = profiles[p.sku].evidence;
      const ok = ev.axes.includes(p.reason_key!) || ev.contexts.includes(p.reason_key!) || (p.reason_key === 'notes' && ev.notes);
      expect(ok, `${p.sku} ${p.reason_key}`).toBe(true);
    }
  }
  expect(cited).toBeGreaterThan(0);
});

// ---- Chat ("Or describe what you like"): keyword matching, follow-up questions, limits ----
type Chat = Batch & { ask?: string; suggestions?: string[] };
const chat = async (request: APIRequestContext, message: string, previous: string[] = [], shown: string[] = []) =>
  request.post('/wp-json/kdar/v1/scent/match', { data: { mode: 'chat', message, previous, shown } });
const chatOk = async (request: APIRequestContext, message: string, previous: string[] = []): Promise<Chat> => {
  const res = await chat(request, message, previous);
  expect(res.status(), await res.text()).toBe(200);
  return res.json();
};
const WORK = ['OCC-0018', 'OCC-0019', 'OCC-0022', 'OCC-0024'];

test('chat: "fresh for work, not too strong" returns perfumes that are not strong', async ({ request }) => {
  const r = await chatOk(request, 'fresh for work, not too strong');
  expect(r.ask).toBeUndefined();
  expect(r.products.length).toBeGreaterThan(0);
  expect(r.products.length).toBeLessThanOrEqual(5);
  for (const p of r.products) expect(profiles[p.sku].axes.intensity).toBeLessThanOrEqual(60);
});

test('chat: a bare "hello" asks to narrow down', async ({ request }) => {
  const r = await chatOk(request, 'hello');
  expect(r.ask).toBeTruthy();
  expect(r.products ?? []).toHaveLength(0);
});

test('chat: "wedding" alone asks whether you are a guest', async ({ request }) => {
  const r = await chatOk(request, 'wedding');
  expect(r.ask).toBeTruthy();
  expect(r.suggestions).toHaveLength(2);
});

test('chat: "no vanilla" gets the notes reply, not results', async ({ request }) => {
  const r = await chatOk(request, 'something with no vanilla');
  expect(r.ask).toBeTruthy();
  expect(r.products ?? []).toHaveLength(0);
});

test('chat: a follow-up keeps the occasion from the earlier message', async ({ request }) => {
  const r = await chatOk(request, 'something sweet', ['for work']);
  expect(r.products.length).toBeGreaterThan(0);
  for (const p of r.products) expect(profiles[p.sku].contexts.some((c) => WORK.includes(c))).toBe(true);
});

test('chat: input limits are a 400', async ({ request }) => {
  expect((await chat(request, '')).status()).toBe(400);
  expect((await chat(request, 'x'.repeat(2000))).status()).toBe(400);
  expect((await chat(request, 'fresh', ['a', 'b', 'c', 'd'])).status()).toBe(400);
});

// ---- Final review fixes ----
test('review: chat "something for a date" returns results (the Date note does not hijack the occasion)', async ({ request }) => {
  const r = await chatOk(request, 'something for a date');
  expect(r.ask).toBeUndefined();
  expect(r.products.length).toBeGreaterThan(0);
});

test('review: liked/disliked note choices only offer notes some perfume lists', async ({ request }) => {
  const used = new Set(Object.values(profiles).flatMap((p) => [...p.notes.top, ...p.notes.heart, ...p.notes.base]));
  const c = await (await request.get('/wp-json/kdar/v1/scent/questions?mode=complete')).json();
  for (const id of ['Q-0022', 'Q-0023']) {
    const q = c.questions.find((x: { id: string }) => x.id === id);
    expect(q.options.length).toBeGreaterThan(0);
    for (const o of q.options) expect(used.has(o.id), `${id} ${o.id}`).toBe(true);
  }
});

test('review: "I don\'t like vanilla" is read as a dislike', async ({ request }) => {
  const r = await chatOk(request, "I don't like vanilla");
  expect(r.ask).toBeTruthy();
  expect(r.products ?? []).toHaveLength(0);
});

test('review: the suggestion offered after a disliked note gives results', async ({ request }) => {
  const r = await chatOk(request, 'A light scent for work', ['something with no vanilla']);
  expect(r.ask).toBeUndefined();
  expect(r.products.length).toBeGreaterThan(0);
});

// ---- Deferred minors (2026-12-01) ----
test('minors: nested arrays in answers are a clean JSON 400, with no PHP warning', async ({ request }) => {
  for (const answers of [
    { ...skip(...QUICK), 'Q-0017': { state: 'answered', value: [['A-00030']] } },
    { 'Q-0022': { state: 'answered', value: [['x']] } },
  ]) {
    const res = await match(request, { quiz_mode: 'complete', answers });
    const text = await res.text();
    expect(res.status(), text).toBe(400);
    expect(text).not.toMatch(/Warning|Notice|Array to string/);
    expect(() => JSON.parse(text)).not.toThrow();
  }
});

test('minors: the sweetness slider scores by its own value, not by a bucket (as in the prototype)', async ({ request }) => {
  // Sweetness in the data is 25, 50 or 75. 35 and 65 were both bucketed to 50; as given they lean to 25 and to 75.
  const top = async (v: number) => profiles[(await batch(request, { quiz_mode: 'complete', answers: { 'Q-0010': { state: 'answered', value: v } } })).products[0].sku].axes.sweetness;
  expect(await top(35)).toBe(25);
  expect(await top(65)).toBe(75);
});
