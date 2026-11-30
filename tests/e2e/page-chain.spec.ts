import { test, expect as baseExpect, Page, devices } from '@playwright/test';

// Page-to-page scrolling: at the end of a collection page, continued downward input fills a line along the
// "next in the house" band and then opens the band's own link. The destination is read from the band, so these
// tests do not depend on the collection order (Task 11); they use /product-category/perfumes/ as a collection page.
const expect = baseExpect.configure({ timeout: 20_000 });
const START = '/product-category/perfumes/';
const band = (page: Page) => page.locator('.kdar-next');
const bandHref = (page: Page) => band(page).locator('a[href]').first().getAttribute('href');
const progress = (page: Page) => band(page).evaluate((e) => parseFloat(getComputedStyle(e).getPropertyValue('--kdar-chain') || '0') || 0);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function toEnd(page: Page) {
  await page.goto(START);
  await expect(band(page).locator('a[href]')).toBeVisible();
  await expect(page.locator('.kdar-next__progress')).toHaveCount(1); // page-chain.js is running
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(() => page.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 2)).toBe(true);
  await page.mouse.move(400, 300);
  await sleep(450); // rest at the end: the next input is a fresh gesture
}
async function wheelFor(page: Page, ms: number, dy = 100, every = 70) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    await page.mouse.wheel(0, dy);
    await sleep(every);
  }
}
const here = (page: Page) => new URL(page.url()).pathname;

test('continued wheel input at the end opens the next page', async ({ page }) => {
  await toEnd(page);
  const href = new URL((await bandHref(page))!, page.url()).pathname;
  const nav = page.waitForURL((u) => u.pathname === href, { timeout: 15_000 });
  await wheelFor(page, 4000);
  await nav;
  expect(here(page)).toBe(href);
  // The slide ran as a View Transition (this is Chromium).
  expect(await page.evaluate(() => sessionStorage.getItem('kdar-chain-last') + ' ' + sessionStorage.getItem('kdar-chain-dbg'))).toContain('vt');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('a short flick does not navigate and the line settles back', async ({ page }) => {
  await toEnd(page);
  await page.mouse.wheel(0, 120);
  await sleep(1400);
  expect(here(page)).toBe(START);
  expect(await progress(page)).toBe(0);
  // A flick that keeps going for a moment, then fades (small deltas), is not enough either.
  for (const d of [90, 60, 30, 12, 6, 4, 3, 2, 1]) {
    await page.mouse.wheel(0, d);
    await sleep(60);
  }
  await sleep(1200);
  expect(here(page)).toBe(START);
});

test('arriving at the end by scrolling never counts as the gesture', async ({ page }) => {
  await page.goto(START);
  await expect(page.locator('.kdar-next__progress')).toHaveCount(1);
  await page.mouse.move(400, 300);
  // One long continuous scroll that ends at the bottom and keeps going (momentum).
  await wheelFor(page, 3500, 160, 50);
  await sleep(600);
  expect(here(page)).toBe(START);
});

test('scrolling back up resets the progress', async ({ page }) => {
  await toEnd(page);
  await wheelFor(page, 500);
  await expect.poll(() => progress(page), { timeout: 3000 }).toBeGreaterThan(0.1);
  await page.mouse.wheel(0, -120);
  await expect.poll(() => progress(page)).toBe(0);
  await sleep(500);
  expect(here(page)).toBe(START);
});

test('holding the key at the end navigates; one press does not', async ({ page }) => {
  await toEnd(page);
  await page.locator('body').click({ position: { x: 5, y: 5 } }).catch(() => {});
  await page.keyboard.press('ArrowDown');
  await sleep(1500);
  expect(here(page)).toBe(START);
  const href = new URL((await bandHref(page))!, page.url()).pathname;
  const nav = page.waitForURL((u) => u.pathname === href, { timeout: 15_000 });
  const t0 = Date.now();
  while (Date.now() - t0 < 4000 && here(page) === START) {
    await page.keyboard.down('PageDown');
    await sleep(60);
  }
  await nav;
});

test('clicking the band navigates', async ({ page }) => {
  await toEnd(page);
  const href = new URL((await bandHref(page))!, page.url()).pathname;
  await band(page).locator('a[href]').first().click();
  await page.waitForURL((u) => u.pathname === href);
  expect(await page.evaluate(() => sessionStorage.getItem('kdar-chain-last') + ' ' + sessionStorage.getItem('kdar-chain-dbg'))).toContain('vt');
});

test('keyboard: the band link is reachable and Enter follows it', async ({ page }) => {
  await page.goto(START);
  const a = band(page).locator('a[href]').first();
  const href = new URL((await a.getAttribute('href'))!, page.url()).pathname;
  await a.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL((u) => u.pathname === href);
});

test('reduced motion: same gesture, no transition', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await toEnd(page);
  const href = new URL((await bandHref(page))!, page.url()).pathname;
  const nav = page.waitForURL((u) => u.pathname === href, { timeout: 15_000 });
  await wheelFor(page, 4000);
  await nav;
  expect(await page.evaluate(() => sessionStorage.getItem('kdar-chain-last'))).toBeNull();
});

test('an open dialog or the open mini-cart blocks the gesture', async ({ page }) => {
  await toEnd(page);
  await page.evaluate(() => {
    const d = document.createElement('div');
    d.id = 'fake-dialog';
    d.style.cssText = 'position:fixed;inset:0;pointer-events:none';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    document.body.appendChild(d);
  });
  await wheelFor(page, 2500);
  expect(here(page)).toBe(START);
  expect(await progress(page)).toBe(0);
  await page.evaluate(() => document.getElementById('fake-dialog')!.remove());
  await sleep(450);
  const href = new URL((await bandHref(page))!, page.url()).pathname;
  const nav = page.waitForURL((u) => u.pathname === href, { timeout: 15_000 });
  await wheelFor(page, 4000);
  await nav; // and with the dialog gone it works again
});

test('the mini-cart drawer blocks the gesture', async ({ page }) => {
  await toEnd(page);
  await page.locator('.wc-block-mini-cart__button').first().click();
  await expect(page.locator('.wc-block-mini-cart__drawer')).toBeVisible();
  await page.mouse.move(60, 300);
  await wheelFor(page, 2500);
  expect(here(page)).toBe(START);
});

test('Back returns to the page the visitor left, at its scroll position', async ({ page }) => {
  await toEnd(page);
  const y = await page.evaluate(() => window.scrollY);
  const href = new URL((await bandHref(page))!, page.url()).pathname;
  await band(page).locator('a[href]').first().click();
  await page.waitForURL((u) => u.pathname === href);
  await page.goBack();
  await page.waitForURL((u) => u.pathname === START);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(y - 40);
  expect(await progress(page)).toBe(0);
  // Back is a plain traversal: no chain flag left behind to animate the next menu click.
  expect(await page.evaluate(() => sessionStorage.getItem('kdar-chain'))).toBeNull();
});

test('the next page is prefetched once the band comes near', async ({ page }) => {
  await toEnd(page);
  const href = new URL((await bandHref(page))!, page.url()).href;
  await expect.poll(() => page.evaluate((h) => {
    const rules = [...document.querySelectorAll('script[type="speculationrules"]')].some((s) => (s.textContent || '').includes(h));
    const link = [...document.querySelectorAll('link[rel="prefetch"]')].some((l) => (l as HTMLLinkElement).href === h);
    return rules || link;
  }, href)).toBe(true);
});

test('only collection pages run the chain', async ({ page }) => {
  await page.goto('/shop/');
  await expect(page.locator('.kdar-next__progress')).toHaveCount(0);
  await expect(page.locator('script#kdar-chain-vt')).toHaveCount(0);
});

test('New & notable is a collection page with a band to the next one', async ({ page }) => {
  await page.goto('/product-tag/new/');
  const h1 = page.locator('main h1');
  await expect(h1).toHaveText(test.info().project.name === 'ar' ? 'وصل حديثًا' : 'New & notable');
  await expect(page.locator('.kdar-shop-grid .wc-block-product').first()).toBeVisible();
  await expect(band(page).locator('a[href]')).toHaveCount(1);
  await expect(page.locator('.kdar-next__progress')).toHaveCount(1);
});

test('touch: dragging up past the end and holding opens the next page; a quick drag does not', async ({ browser }) => {
  const baseURL = test.info().project.use.baseURL as string;
  const ctx = await browser.newContext({ ...devices['Pixel 5'], baseURL });
  const page = await ctx.newPage();
  try {
    await page.goto(START);
    await expect(page.locator('.kdar-next__progress')).toHaveCount(1);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(() => page.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 2)).toBe(true);
    const cdp = await ctx.newCDPSession(page);
    const touch = (type: string, y: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 200, y }] });
    // A quick drag: well past the distance, but released at once.
    await touch('touchStart', 600);
    for (let y = 600; y > 380; y -= 30) { await touch('touchMove', y); await sleep(12); }
    await touch('touchEnd', 380);
    await sleep(1200);
    expect(here(page)).toBe(START);
    // A held drag.
    const href = new URL((await bandHref(page))!, page.url()).pathname;
    const nav = page.waitForURL((u) => u.pathname === href, { timeout: 15_000 });
    await touch('touchStart', 600);
    for (let y = 600; y > 440; y -= 10) { await touch('touchMove', y); await sleep(25); }
    for (let i = 0; i < 40 && here(page) === START; i++) { await touch('touchMove', 436 - (i % 2)); await sleep(50); }
    await nav;
  } finally {
    await ctx.close();
  }
});

// Screenshot sequence for the task report; runs only with KDAR_SHOTS=<folder>.
test('capture: the chain in three frames', async ({ page }) => {
  test.skip(!process.env.KDAR_SHOTS, 'only when KDAR_SHOTS is set');
  const dir = process.env.KDAR_SHOTS!;
  await toEnd(page);
  const go = wheelFor(page, 4000);
  await expect.poll(() => progress(page), { timeout: 5000 }).toBeGreaterThan(0.5);
  await page.screenshot({ path: `${dir}/task-13-chain-1.png` });
  const t0 = Date.now();
  while (here(page) === START && Date.now() - t0 < 4000) { await sleep(40); }
  await page.screenshot({ path: `${dir}/task-13-chain-2.png` }).catch(() => {});
  await go.catch(() => {});
  await page.waitForLoadState('load');
  await sleep(900);
  await page.screenshot({ path: `${dir}/task-13-chain-3.png` });
});
