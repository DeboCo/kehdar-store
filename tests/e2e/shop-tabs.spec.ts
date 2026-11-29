import { test, expect, Page } from '@playwright/test';

// /shop/ is a sectioned page: banner, a sticky category tab bar, then Perfumes, Cosmetics and Gifts sections.
// The seed has 3 perfumes, 3 cosmetics and 1 gift.
const SEED: Record<string, number> = { perfumes: 3, cosmetics: 3, gifts: 1 };

const bar = (page: Page) => page.locator('nav[aria-label="Product categories"]');
const tab = (page: Page, slug: string) => bar(page).locator(`a[href="#cat-${slug}"]`);
const heading = (page: Page, slug: string) => page.locator(`h2#cat-${slug}`);
const section = (page: Page, slug: string) => page.locator('.kdar-cat-section', { has: heading(page, slug) });
const rect = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => {
  const r = e.getBoundingClientRect();
  return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
});
const current = (page: Page) => bar(page).locator('a[aria-current="true"]');
const jump = (page: Page, slug: string) => heading(page, slug).evaluate((e) => { window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 140); });

test('/shop/ has the tab bar and one section per category, in order', async ({ page }) => {
  await page.goto('/shop/');
  const nav = bar(page);
  await expect(nav).toHaveCount(1);
  await expect(nav.locator('a')).toHaveCount(3);
  const hrefs = await nav.locator('a').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  expect(hrefs).toEqual(['#cat-perfumes', '#cat-cosmetics', '#cat-gifts']);
  const labels = (await nav.locator('a').allInnerTexts()).map((t) => t.trim());
  if (test.info().project.name === 'en') expect(labels).toEqual(['Perfumes', 'Cosmetics', 'Gifts']);
  const names = await page.locator('.kdar-cat-section h2').allInnerTexts();
  expect(names.map((t) => t.trim())).toEqual(labels);
  for (const [slug, n] of Object.entries(SEED)) {
    await expect(section(page, slug).locator('.wc-block-product'), slug).toHaveCount(n);
    const more = section(page, slug).locator('.kdar-cat-section__more a');
    await expect(more).toHaveAttribute('href', new RegExp(`/product-category/${slug}/$`));
    if (test.info().project.name === 'en') await expect(more).toHaveText(/^View all /);
  }
  // Same cards and button rules as the other listings.
  await expect(page.locator('.kdar-shop-grid .wc-block-product')).toHaveCount(7);
  await expect(section(page, 'perfumes').getByRole('button', { name: /sold out|نفد/i })).toBeDisabled();
});

test('/shop/ has no filter bar, count or sort; category pages still do', async ({ page }) => {
  await page.goto('/shop/');
  await expect(page.locator('.kdar-cat-section').first()).toBeVisible();
  await expect(page.locator('.kdar-filters, .wp-block-woocommerce-product-filters, .wc-block-catalog-sorting, .wc-block-product-results-count')).toHaveCount(0);
  await page.goto('/product-category/perfumes/');
  await expect(page.locator('.kdar-filters')).toHaveCount(1);
  await expect(page.locator('.kdar-tabs')).toHaveCount(0);
});

test('the tab for the section in view is marked, and follows scrolling', async ({ page }) => {
  await page.goto('/shop/');
  await expect(current(page)).toHaveCount(1);
  await jump(page, 'cosmetics');
  await expect(current(page)).toHaveCount(1);
  await expect(tab(page, 'cosmetics')).toHaveAttribute('aria-current', 'true');
  await expect(tab(page, 'perfumes')).not.toHaveAttribute('aria-current', /.*/);
  await expect(tab(page, 'gifts')).not.toHaveAttribute('aria-current', /.*/);
  await jump(page, 'perfumes');
  await expect(tab(page, 'perfumes')).toHaveAttribute('aria-current', 'true');
  await expect(current(page)).toHaveCount(1);
  await jump(page, 'gifts');
  await expect(tab(page, 'gifts')).toHaveAttribute('aria-current', 'true');
  await expect(current(page)).toHaveCount(1);
});

test('the active tab is ink with a gold underline, never gold text', async ({ page }) => {
  await page.goto('/shop/');
  await jump(page, 'cosmetics');
  const a = tab(page, 'cosmetics');
  await expect(a).toHaveAttribute('aria-current', 'true');
  // Poll through the 0.2 s colour transition.
  await expect.poll(() => a.evaluate((e) => getComputedStyle(e).color)).toBe('rgb(35, 31, 32)');
  await expect.poll(() => a.evaluate((e) => getComputedStyle(e).boxShadow)).toContain('rgb(138, 112, 69)');
});

test('clicking a tab scrolls the heading in below the bar and focuses it', async ({ page }) => {
  await page.goto('/shop/');
  await tab(page, 'gifts').click();
  await expect(heading(page, 'gifts')).toBeFocused();
  await expect(tab(page, 'gifts')).toHaveAttribute('aria-current', 'true');
  // Smooth scrolling settles; then the heading is fully below the bar.
  await expect.poll(async () => {
    const [h, b] = [await rect(page, 'h2#cat-gifts'), await rect(page, '.kdar-tabs')];
    return h.top >= b.bottom - 1 && h.bottom <= (page.viewportSize()!.height);
  }, { timeout: 10_000 }).toBe(true);
});

test.describe('reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('the jump is instant', async ({ page }) => {
    await page.goto('/shop/');
    await tab(page, 'cosmetics').click();
    // No animation: the heading is already in place on the next frame.
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const [h, b] = [await rect(page, 'h2#cat-cosmetics'), await rect(page, '.kdar-tabs')];
    expect(h.top).toBeGreaterThanOrEqual(b.bottom - 1);
    expect(h.top).toBeLessThan(b.bottom + 60);
    await expect(heading(page, 'cosmetics')).toBeFocused();
  });
});

test('the bar stays pinned directly under the header and never covers it', async ({ page }) => {
  await page.goto('/shop/');
  const header = 'header.wp-block-template-part';
  await page.evaluate(() => window.scrollTo(0, 1500));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
  const [h, b] = [await rect(page, header), await rect(page, '.kdar-tabs')];
  // The header scrolls away with the page (it is not sticky), so the bar pins to the top of the screen;
  // if the header ever becomes sticky, the bar must sit exactly under it.
  expect(Math.abs(b.top - Math.max(0, h.bottom))).toBeLessThanOrEqual(2);
  expect(b.top).toBeGreaterThanOrEqual(h.bottom - 2);
  const topmost = await page.evaluate(() => { const r = document.querySelector('.kdar-tabs')!.getBoundingClientRect(); return document.elementFromPoint(r.left + 5, r.top + 5)?.closest('.kdar-tabs') !== null; });
  expect(topmost).toBe(true);
  // And back at the top the bar sits in flow, below the banner.
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(async () => (await rect(page, '.kdar-tabs')).top).toBeGreaterThan(100);
});

test('the headings are not hidden under the bar when reached by a hash link', async ({ page }) => {
  await page.goto('/shop/#cat-cosmetics');
  await expect.poll(async () => {
    const [h, b] = [await rect(page, 'h2#cat-cosmetics'), await rect(page, '.kdar-tabs')];
    return h.top >= b.bottom;
  }).toBe(true);
});

test('phone: tabs are at least 44 x 44, no horizontal page scroll, strip follows the active tab', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/shop/');
  for (const slug of Object.keys(SEED)) {
    const r = await rect(page, `.kdar-tabs a[href="#cat-${slug}"]`);
    expect(r.width, slug).toBeGreaterThanOrEqual(44);
    expect(r.height, slug).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const rects = await Promise.all(Object.keys(SEED).map((s) => rect(page, `.kdar-tabs a[href="#cat-${s}"]`)));
  if (info.project.name === 'ar') {
    // Right to left: Perfumes (first) is the rightmost tab.
    expect(rects[0].left).toBeGreaterThan(rects[1].left);
    expect(rects[1].left).toBeGreaterThan(rects[2].left);
  } else {
    expect(rects[0].left).toBeLessThan(rects[1].left);
    expect(rects[1].left).toBeLessThan(rects[2].left);
  }
  // Pinned on a phone too.
  await page.evaluate(() => window.scrollTo(0, 1800));
  await expect.poll(async () => Math.abs((await rect(page, '.kdar-tabs')).top)).toBeLessThanOrEqual(2);
  // Whichever tab is active is inside the strip.
  await jump(page, 'gifts');
  const a = tab(page, 'gifts');
  await expect(a).toHaveAttribute('aria-current', 'true');
  await expect.poll(async () => {
    const [t, s] = [await rect(page, '.kdar-tabs a[href="#cat-gifts"]'), await rect(page, '.kdar-tabs .wp-block-navigation__container')];
    return t.left >= s.left - 1 && t.right <= s.right + 1;
  }).toBe(true);
});

test('the tabs work as plain links without JavaScript', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: test.info().project.use.baseURL });
  const page = await ctx.newPage();
  await page.goto('/shop/');
  await expect(bar(page).locator('a')).toHaveCount(3);
  await tab(page, 'gifts').click();
  await expect(page).toHaveURL(/#cat-gifts$/);
  await ctx.close();
});
