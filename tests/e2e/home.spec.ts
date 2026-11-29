import { test, expect } from '@playwright/test';

test('hero buttons link correctly', async ({ page }) => {
  await page.goto('/');
  const hero = page.locator('.kdar-hero');
  await expect(hero).toHaveCount(1);
  await expect(hero.getByRole('heading', { level: 1 })).not.toBeEmpty();
  await expect(hero.getByRole('link', { name: 'Shop now', exact: true })).toHaveAttribute('href', /\/shop\/$/);
  await expect(hero.getByRole('link', { name: 'Our story', exact: true })).toHaveAttribute('href', /\/the-story-of-k-dar\/$/);
});

test('hero keeps the brand pattern layer (hidden behind its image), never a logo', async ({ page }) => {
  await page.goto('/');
  const hero = page.locator('.kdar-hero');
  await expect(hero.getByText('Video goes here')).toBeHidden();
  await expect(hero.locator('.kdar-hero__art')).toHaveCount(1);
  await expect(hero.locator('.kdar-hero__art img, .kdar-hero__art svg, .kdar-logo, .kdar-mark')).toHaveCount(0);
  const text = (await hero.innerText()).toLowerCase();
  expect(text).not.toContain('oud'); // no invented product copy
});

test('new & notable shows the six sample products', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#notable');
  await expect(section.getByRole('heading', { name: 'New & notable' })).toBeVisible();
  await expect(section.locator('.wc-block-product')).toHaveCount(6);
  // The carousel is driven by the "new" tag: every card carries it, so a missing tag cannot show all products.
  await expect(section.locator('.wc-block-product:not(.product_tag-new)')).toHaveCount(0);
});

test('#shop anchor exists and lists products', async ({ page }) => {
  await page.goto('/#shop');
  const shop = page.locator('#shop');
  await expect(shop).toHaveCount(1);
  expect(await shop.locator('.wc-block-product').count()).toBeGreaterThanOrEqual(6);
  await expect(shop.locator('.wc-block-product').first()).toBeVisible();
});

test('editorial split and details tiles carry their images and the draft notice', async ({ page }) => {
  await page.goto('/');
  const split = page.locator('.kdar-split').first();
  await expect(split.getByText('Photo goes here')).toBeHidden();
  await expect(split.getByText('Draft for K.DAR to review')).toBeVisible();
  const tiles = page.locator('.kdar-details');
  await expect(tiles.locator('.kdar-details__tile')).toHaveCount(4);
  await expect(tiles.getByText('Draft for K.DAR to review')).toBeVisible();
});

test('order: hero, notable, shop, split, details, newsletter', async ({ page }) => {
  await page.goto('/');
  const ys: number[] = [];
  for (const sel of ['.kdar-hero', '#notable', '#shop', '.kdar-split', '.kdar-details', '#newsletter']) {
    const b = await page.locator(sel).first().boundingBox();
    expect(b, sel).not.toBeNull();
    ys.push(b!.y);
  }
  expect([...ys].sort((a, b) => a - b)).toEqual(ys);
});

for (const width of [390, 768, 1440]) {
  test(`no horizontal scroll at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.locator('#shop .wc-block-product').first()).toBeVisible();
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over).toBeLessThanOrEqual(0);
  });
}

// ---- New & notable carousel behaviour ----
for (const width of [1440, 390]) {
  test.describe(`carousel at ${width}`, () => {
    test.use({ viewport: { width, height: 900 } });

    const state = (page: import('@playwright/test').Page) =>
      page.evaluate(() => {
        const list = document.querySelector('#notable .wc-block-product-template') as HTMLElement;
        return { x: list.scrollLeft, max: list.scrollWidth - list.clientWidth, w: list.clientWidth };
      });
    const waitScrollSettled = (page: import('@playwright/test').Page) =>
      page.waitForFunction(() => {
        const list = document.querySelector('#notable .wc-block-product-template') as HTMLElement;
        const w = window as any;
        const now = list.scrollLeft;
        const settled = w.__lastX === now;
        w.__lastX = now;
        return settled;
      }, null, { polling: 150 });

    test('dots match the reachable pages; Next and Prev walk them and disable at the ends', async ({ page }, info) => {
      const rtl = info.project.name === 'ar';
      await page.goto('/');
      const dots = page.locator('#notable .kdar-carousel-dots button');
      const next = page.locator('#notable .kdar-carousel-next');
      const prev = page.locator('#notable .kdar-carousel-prev');
      await expect(dots.first()).toBeVisible();
      const { max, w } = await state(page);
      const gap = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#notable .wc-block-product-template')!).columnGap));
      const expected = Math.ceil((max - 1) / (w + gap)) + 1;
      expect(await dots.count()).toBe(expected);
      expect(expected).toBeGreaterThan(1);
      // Start: first dot current, Prev unavailable.
      await expect(dots.nth(0)).toHaveAttribute('aria-current', 'true');
      await expect(prev).toHaveAttribute('aria-disabled', 'true');
      await expect(next).toHaveAttribute('aria-disabled', 'false');
      // Next advances the current dot and scrolls the right way.
      await next.click();
      await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true');
      await waitScrollSettled(page);
      const afterOne = await state(page);
      expect(rtl ? afterOne.x : -afterOne.x).toBeLessThan(0);
      // Walk to the end.
      for (let i = 2; i < expected; i++) {
        await next.click();
        await expect(dots.nth(i)).toHaveAttribute('aria-current', 'true');
      }
      await waitScrollSettled(page);
      const end = await state(page);
      expect(Math.abs(Math.abs(end.x) - end.max)).toBeLessThanOrEqual(2);
      await expect(dots.nth(expected - 1)).toHaveAttribute('aria-current', 'true');
      await expect(next).toHaveAttribute('aria-disabled', 'true');
      await expect(prev).toHaveAttribute('aria-disabled', 'false');
      // Activating a disabled Next does nothing.
      await next.click({ force: true }); // Playwright treats aria-disabled as not actionable
      await expect(dots.nth(expected - 1)).toHaveAttribute('aria-current', 'true');
      // Prev walks back to the start.
      for (let i = expected - 2; i >= 0; i--) {
        await prev.click();
        await expect(dots.nth(i)).toHaveAttribute('aria-current', 'true');
      }
      await expect(prev).toHaveAttribute('aria-disabled', 'true');
      await expect(next).toHaveAttribute('aria-disabled', 'false');
    });

    test('keyboard: Tab to Next and Enter advances; the focused button stays focused', async ({ page }) => {
      await page.goto('/');
      const next = page.locator('#notable .kdar-carousel-next');
      const dots = page.locator('#notable .kdar-carousel-dots button');
      await expect(dots.first()).toBeVisible();
      await next.focus();
      await page.keyboard.press('Enter');
      await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true');
      await expect(next).toBeFocused();
      // Go to the end with the keyboard: Next is aria-disabled but keeps focus.
      const n = await dots.count();
      for (let i = 2; i < n; i++) {
        await page.keyboard.press('Enter');
        await expect(dots.nth(i)).toHaveAttribute('aria-current', 'true');
      }
      await expect(next).toHaveAttribute('aria-disabled', 'true');
      await expect(next).toBeFocused();
    });
  });
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  test('Next scrolls instantly', async ({ page }) => {
    await page.goto('/');
    const next = page.locator('#notable .kdar-carousel-next');
    await expect(next).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('#notable .wc-block-product-template')!).scrollBehavior)).toBe('auto');
    // Click and read the position in the same task: a smooth scroll would still be at 0.
    const x = await page.evaluate(() => {
      (document.querySelector('#notable .kdar-carousel-next') as HTMLElement).click();
      return Math.abs((document.querySelector('#notable .wc-block-product-template') as HTMLElement).scrollLeft);
    });
    expect(x).toBeGreaterThan(100);
  });
});

test('without JavaScript the carousel controls stay hidden and the row scrolls', async ({ browser }, info) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: info.project.use.baseURL, viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page.locator('#notable .kdar-carousel-foot')).toBeHidden();
  const sb = await page.evaluate(() => getComputedStyle(document.querySelector('#notable .wc-block-product-template')!).scrollbarWidth);
  expect(sb).not.toBe('none');
  await ctx.close();
});
