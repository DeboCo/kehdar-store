import { test, expect as baseExpect, Page } from '@playwright/test';

// The local Playground site answers each REST call in seconds; live answers in well under one.
const expect = baseExpect.configure({ timeout: 60_000 });
test.describe.configure({ timeout: 300_000 });

// The Find Your Scent page (plan Task 5): questions one at a time, results, Show me others, describe-it box.
const PAGE = '/find-your-scent/';
const app = (page: Page) => page.locator('.kdar-scent');
const results = (page: Page) => page.locator('.kdar-scent__result');
const names = async (page: Page) => (await page.locator('.kdar-scent__result .kdar-scent__name').allTextContents()).map((t) => t.trim());

async function open(page: Page) {
  await page.goto(PAGE);
  await expect(app(page).locator('.kdar-scent__question')).toBeVisible();
}
async function quickWork(page: Page) {
  await open(page);
  await app(page).getByRole('button', { name: 'Work or university', exact: true }).click();
  await app(page).getByRole('button', { name: 'Next', exact: true }).click();
  for (let i = 0; i < 4; i++) await app(page).getByRole('button', { name: 'Skip', exact: true }).click();
  await expect(results(page)).toHaveCount(5);
}

for (const [all, specific, steps] of [['All year', 'Summer', 4], ['All day', 'Morning', 6]] as const) {
  test(`${all} replaces specific choices and vice versa without breaking results`, async ({ page }) => {
    await open(page);
    const button = (name: string) => app(page).getByRole('button', { name, exact: true });
    if (all === 'All day') {
      await button('More detail').click();
      await expect(app(page)).toContainText('Question 1 of 16');
    }
    for (let i = 0; i < steps; i++) await button('Skip').click();
    await button(specific).click();
    await button(all).click();
    const selected = app(page).locator('.kdar-scent__chip[aria-pressed="true"]');
    expect.soft(await selected.allTextContents()).toEqual([all]);
    await button(specific).click();
    expect.soft(await selected.allTextContents()).toEqual([specific]);
    await button(all === 'All day' ? 'Night' : 'Winter').click();
    expect.soft(await selected.count()).toBe(2);
    await button(all).click();
    expect.soft(await selected.allTextContents()).toEqual([all]);
    const response = page.waitForResponse(/scent\/match/);
    await button('Show my results now').click();
    expect((await response).status()).toBe(200);
    await expect(results(page)).toHaveCount(5);
  });
}

test('resuming conflicting season picks from a previous version can still finish', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    sessionStorage.setItem('kdar-scent-v1', JSON.stringify({
      v: 1, mode: 'quick', step: 4, shown: { questions: [], chat: [] }, chat: [], last: null,
      answers: { 'Q-0016': { state: 'answered', value: ['A-00026', 'A-00029'] } },
    }));
  });
  await page.reload();
  const response = page.waitForResponse(/scent\/match/);
  await app(page).getByRole('button', { name: 'Next', exact: true }).click();
  expect((await response).status()).toBe(200);
  await expect(results(page)).toHaveCount(5);
});

test('a slider as the first answer offers results without losing keyboard focus', async ({ page }) => {
  await open(page);
  for (let i = 0; i < 2; i++) await app(page).getByRole('button', { name: 'Skip' }).click();
  const slider = app(page).getByRole('slider');
  const now = app(page).getByRole('button', { name: 'Show my results now' });
  await expect(now).toBeHidden();
  await slider.press('ArrowRight');
  await slider.press('ArrowRight');
  await expect(slider).toBeFocused();
  await expect(slider).toHaveValue('60');
  await expect(now).toBeVisible({ timeout: 2000 });
  await now.click();
  await expect(results(page)).toHaveCount(5);
});

test('quick flow shows 5 results with price and Add to Bag', async ({ page }) => {
  await quickWork(page);
  for (const r of await results(page).all()) {
    await expect(r.locator('a[href*="/product/"]').first()).toBeVisible();
    await expect(r).toContainText('EGP 1,000');
    await expect(r.getByRole('button', { name: /add to bag/i })).toBeVisible();
  }
});

test('show me others replaces the batch without repeats', async ({ page }) => {
  await quickWork(page);
  const first = await names(page);
  await app(page).getByRole('button', { name: 'Show me others', exact: true }).click();
  await expect.poll(async () => (await names(page)).join('|')).not.toBe(first.join('|'));
  const second = await names(page);
  expect(second.length).toBeGreaterThan(0);
  expect(second.filter((n) => first.includes(n))).toEqual([]);
});

test('back keeps the earlier answer selected', async ({ page }) => {
  await open(page);
  await app(page).getByRole('button', { name: 'Date or evening out', exact: true }).click();
  await app(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expect(app(page)).toContainText('Question 2 of 5');
  await app(page).getByRole('button', { name: 'Back', exact: true }).click();
  await expect(app(page).getByRole('button', { name: 'Date or evening out', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('switching to More detail keeps answers and shows 16 steps', async ({ page }) => {
  await open(page);
  await app(page).getByRole('button', { name: 'Daily use', exact: true }).click();
  await app(page).getByRole('button', { name: 'Next', exact: true }).click();
  await app(page).getByRole('button', { name: 'More detail', exact: true }).click();
  await expect(app(page)).toContainText('Question 2 of 16');
  await app(page).getByRole('button', { name: 'Back', exact: true }).click();
  await expect(app(page).getByRole('button', { name: 'Daily use', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('phone layout stacks results with the picture on the left', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await quickWork(page);
  const boxes = await results(page).evaluateAll((els) =>
    els.map((el) => {
      const img = el.querySelector('.kdar-scent__media')!.getBoundingClientRect();
      const title = el.querySelector('.kdar-scent__name')!.getBoundingClientRect();
      return { imgRight: img.right, titleLeft: title.left, top: el.getBoundingClientRect().top };
    }),
  );
  for (const b of boxes) expect(b.imgRight).toBeLessThanOrEqual(b.titleLeft + 1);
  for (let i = 1; i < boxes.length; i++) expect(boxes[i].top).toBeGreaterThan(boxes[i - 1].top);
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${width}`).toBeLessThanOrEqual(0);
  }
});

test('the describe-it box returns results or a follow-up question', async ({ page }) => {
  await open(page);
  const box = app(page).getByRole('textbox', { name: /describe what you like/i });
  await box.fill('fresh for work');
  await app(page).getByRole('button', { name: 'Go', exact: true }).click();
  await expect(results(page).first()).toBeVisible();
  await app(page).getByRole('button', { name: 'Start over', exact: true }).click();
  await box.fill('hello');
  await app(page).getByRole('button', { name: 'Go', exact: true }).click();
  await expect(app(page).locator('.kdar-scent__ask')).toBeVisible();
  await expect(app(page).locator('.kdar-scent__ask button').first()).toBeVisible();
});

test('reload resumes; Start over clears', async ({ page }) => {
  await quickWork(page);
  const first = await names(page);
  await page.reload();
  await expect(results(page)).toHaveCount(5);
  expect(await names(page)).toEqual(first);
  await app(page).getByRole('button', { name: 'Start over', exact: true }).click();
  await expect(app(page)).toContainText('Question 1 of 5');
  await page.reload();
  await expect(app(page)).toContainText('Question 1 of 5');
});

test('broken or missing session state starts clean', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(PAGE);
  for (const bad of ['{bad', '{"v":0}', '{"v":1,"answers":"x","shown":5}']) {
    await page.evaluate((v) => sessionStorage.setItem('kdar-scent-v1', v), bad);
    await page.reload();
    await expect(app(page)).toContainText('Question 1 of 5');
  }
  expect(errors).toEqual([]);
});

test('the English page shows no Arabic in the questions flow and results', async ({ page }) => {
  const arabic = /[؀-ۿ]/;
  await open(page);
  expect(await app(page).innerText()).not.toMatch(arabic);
  await app(page).getByRole('button', { name: 'Work or university', exact: true }).click();
  await app(page).getByRole('button', { name: 'Show my results now', exact: true }).click();
  await expect(results(page).first()).toBeVisible();
  expect(await app(page).innerText()).not.toMatch(arabic);
});

test('a recommendation requiring options opens the product instead of adding its parent ID', async ({ page }) => {
  // The imported scent catalog contains only simple products. Supply one options action.
  await page.route('**/scent/match', async route => {
    const response = await route.fetch();
    const body = await response.json();
    body.products[0].link_label = 'Select options';
    await route.fulfill({ response, json: body });
  });
  await quickWork(page);
  const card = results(page).first();
  const url = await card.locator('.kdar-scent__name').getAttribute('href');
  const options = card.getByRole('link', { name: /Select options/ });
  await expect(options).toHaveAttribute('href', url!);
  await expect(card.getByRole('button', { name: /add to bag/i })).toHaveCount(0);
  await options.click();
  await expect(page).toHaveURL(url!);
});

test('a failed cart load stops the add and a manual retry adds exactly once', async ({ page }) => {
  await quickWork(page);
  const add = results(page).first().getByRole('button', { name: /add to bag/i });
  const error = app(page).getByRole('alert', { includeHidden: true });
  let writes = 0;
  page.on('request', req => {
    if (req.url().includes('/cart/add-item')) writes++;
  });
  await page.route('**/wc/store/v1/cart', route => route.fulfill({ status: 503, json: {} }), { times: 1 });
  await add.click();
  await expect(error).toBeVisible({ timeout: 10000 });
  expect(writes).toBe(0);
  await add.click();
  await expect(page.locator('.wc-block-mini-cart__badge').first()).toHaveText('1');
  expect(writes).toBe(1);
  await expect(error).toBeEmpty();
});

test('a rejected add waits for a manual retry and reloads the cart first', async ({ page }) => {
  await quickWork(page);
  const add = results(page).first().getByRole('button', { name: /add to bag/i });
  const calls: string[] = [];
  page.on('request', req => {
    if (/\/wc\/store\/v1\/cart(\/add-item)?$/.test(req.url())) calls.push(req.method());
  });
  await page.route('**/cart/add-item', route => route.fulfill({ status: 403, json: {} }), { times: 1 });
  await add.click();
  await expect(app(page).getByRole('alert')).toBeVisible();
  expect(calls).toEqual(['GET', 'POST']);
  await add.click();
  await expect(page.locator('.wc-block-mini-cart__badge').first()).toHaveText('1');
  // The mini-cart may make its own requests after the successful add.
  expect(calls.slice(2, 4)).toEqual(['GET', 'POST']);
  await expect(app(page).getByRole('alert')).toBeHidden();
});

test('Add to Bag from a result opens the bag with 1 item', async ({ page }) => {
  await quickWork(page);
  await results(page).first().getByRole('button', { name: /add to bag/i }).click();
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.wc-block-mini-cart__badge').first()).toHaveText('1');
});

// ---- Final review fixes ----
test('review: choosing an option keeps focus on it, and Next moves focus to the new question', async ({ page }) => {
  await open(page);
  const chip = app(page).getByRole('button', { name: 'Work or university', exact: true });
  await chip.focus();
  await page.keyboard.press('Space');
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  await expect(app(page).getByRole('button', { name: 'Work or university', exact: true })).toBeFocused();
  await app(page).getByRole('button', { name: 'Next', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(app(page)).toContainText('Question 2 of 5');
  await expect(app(page).locator('h2.kdar-scent__q')).toBeFocused();
});

test('review: More detail skips the venue question for a gift and the notes question for beginners', async ({ page }) => {
  await open(page);
  await app(page).getByRole('button', { name: 'More detail', exact: true }).click();
  await expect(app(page)).toContainText('Question 1 of 16');
  await app(page).getByRole('button', { name: 'Gift', exact: true }).click();
  await app(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expect(app(page)).toContainText('Question 2 of 15');
  await app(page).getByRole('button', { name: 'Beginner', exact: true }).click();
  await app(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expect(app(page)).toContainText('Question 3 of 14');
  // From the third question on (the first two are about the buyer), as in the prototype.
  await expect(app(page)).toContainText('the person you are buying for');
});

test('review: if resuming results fails, the questions and Start over are still there', async ({ page }) => {
  await quickWork(page);
  await page.route('**/kdar/v1/scent/match', (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"down"}' }));
  await page.reload();
  await expect(app(page).locator('.kdar-scent__question')).toBeVisible();
  await expect(app(page).locator('.kdar-scent__error')).not.toBeEmpty();
});

// ---- Deferred minors (2026-12-01) ----
const stored = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('kdar-scent-v1') || 'null'));

test('minors: results start with a summary of the answers, or of the message', async ({ page }) => {
  await quickWork(page);
  await expect(app(page).locator('.kdar-scent__summary')).toHaveText('Based on: Work or university');
  await app(page).getByRole('button', { name: 'Start over', exact: true }).click();
  await app(page).getByRole('textbox', { name: /describe what you like/i }).fill('fresh for work');
  await app(page).getByRole('button', { name: 'Go', exact: true }).click();
  await expect(app(page).locator('.kdar-scent__summary')).toHaveText('Based on: “fresh for work”');
});

test('minors: a favourite we do not stock says so; the question asks for one pick', async ({ page }) => {
  await page.goto(PAGE);
  await page.evaluate(() => sessionStorage.setItem('kdar-scent-v1', JSON.stringify({ v: 1, mode: 'complete', answers: {}, step: 12, shown: { questions: [], chat: [] }, chat: [], last: null })));
  await page.reload();
  await expect(app(page)).toContainText('Add fragrances you already like.');
  await expect(app(page)).toContainText('Pick one');
  await app(page).locator('.kdar-scent__search').fill('zzqq');
  await expect(app(page)).toContainText("We don't have that one yet");
  await app(page).getByRole('button', { name: 'Next', exact: true }).click();
  await expect(app(page)).toContainText('Question 14 of 16');
  expect((await stored(page)).answers['Q-0024']).toEqual({ state: 'skipped', value: null });
});

test('minors: Back and Skip are at least 44 px wide', async ({ page }) => {
  await open(page);
  await app(page).getByRole('button', { name: 'Work or university', exact: true }).click();
  await app(page).getByRole('button', { name: 'Next', exact: true }).click();
  for (const name of ['Back', 'Skip']) {
    expect((await app(page).getByRole('button', { name, exact: true }).boundingBox())!.width).toBeGreaterThanOrEqual(44);
  }
});

test('minors: after a reload, every product on screen counts as shown', async ({ page }) => {
  await quickWork(page);
  await page.evaluate(() => {
    const s = JSON.parse(sessionStorage.getItem('kdar-scent-v1')!);
    s.shown.questions = []; // as if a sold-out product was topped up with one not yet recorded
    sessionStorage.setItem('kdar-scent-v1', JSON.stringify(s));
  });
  await page.reload();
  await expect(results(page)).toHaveCount(5);
  const skus = (await results(page).evaluateAll((els) => els.map((e) => e.getAttribute('data-sku')))).sort();
  await expect.poll(async () => [...(await stored(page)).shown.questions].sort()).toEqual(skus);
});

test('minors: a message sent while results are loading is kept, not lost', async ({ page }) => {
  await open(page);
  await page.route('**/kdar/v1/scent/match', async (route) => {
    await new Promise((r) => setTimeout(r, 4000));
    await route.continue();
  });
  await app(page).getByRole('button', { name: 'Work or university', exact: true }).click();
  await app(page).getByRole('button', { name: 'Show my results now', exact: true }).click();
  const box = app(page).getByRole('textbox', { name: /describe what you like/i });
  await box.fill('fresh for work');
  await app(page).getByRole('button', { name: 'Go', exact: true }).click();
  await expect(results(page)).toHaveCount(5);
  await expect(box).toHaveValue('fresh for work');
  expect((await stored(page)).chat).toEqual([]);
});
