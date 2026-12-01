import { test, expect, Page } from '@playwright/test';

// /shop/ is a sectioned page: banner, a sticky category tab bar, then one section per collection (owner copy document): Perfumes, Body Mists, Body Lotions, Personalized Beauty.
// The seed has 3 perfumes, 2 body mists, 1 body lotion and 1 personalized beauty product.
const SEED: Record<string, number> = { perfumes: 3, 'body-mists': 2, 'body-lotions': 1, 'personalized-beauty': 1 };
const ORDER = Object.keys(SEED);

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
  await expect(nav.locator('a')).toHaveCount(4);
  const hrefs = await nav.locator('a').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  expect(hrefs).toEqual(ORDER.map((slug) => `#cat-${slug}`));
  const labels = (await nav.locator('a').allInnerTexts()).map((t) => t.trim());
  if (test.info().project.name === 'en') expect(labels).toEqual(['Perfumes', 'Body Mists', 'Body Lotions', 'Personalized Beauty']);
  else expect(labels).toEqual(['العطور', 'معطرات الجسم', 'لوشن الجسم', 'العناية المخصصة']);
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
  await expect(section(page, 'perfumes').getByRole('button', { name: /out of stock|غير متوفر/i })).toBeDisabled();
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
  await jump(page, 'body-mists');
  await expect(current(page)).toHaveCount(1);
  await expect(tab(page, 'body-mists')).toHaveAttribute('aria-current', 'true');
  await expect(tab(page, 'perfumes')).not.toHaveAttribute('aria-current', /.*/);
  await expect(tab(page, 'personalized-beauty')).not.toHaveAttribute('aria-current', /.*/);
  await jump(page, 'perfumes');
  await expect(tab(page, 'perfumes')).toHaveAttribute('aria-current', 'true');
  await expect(current(page)).toHaveCount(1);
  await jump(page, 'personalized-beauty');
  await expect(tab(page, 'personalized-beauty')).toHaveAttribute('aria-current', 'true');
  await expect(current(page)).toHaveCount(1);
});

test('the active tab is ink with a gold underline, never gold text', async ({ page }) => {
  await page.goto('/shop/');
  await jump(page, 'body-mists');
  const a = tab(page, 'body-mists');
  await expect(a).toHaveAttribute('aria-current', 'true');
  // Poll through the 0.2 s colour transition.
  await expect.poll(() => a.evaluate((e) => getComputedStyle(e).color)).toBe('rgb(35, 31, 32)');
  await expect.poll(() => a.evaluate((e) => getComputedStyle(e).boxShadow)).toContain('rgb(138, 112, 69)');
});

test('clicking a tab scrolls the heading in below the bar and focuses it', async ({ page }) => {
  await page.goto('/shop/');
  // Record every tab that is ever current: a jump must not step through the tabs in between.
  await page.evaluate(() => {
    (window as any).__seen = [];
    new MutationObserver((ms) => ms.forEach((m) => { const t = m.target as HTMLElement; if (t.getAttribute('aria-current') === 'true') (window as any).__seen.push(t.getAttribute('href')); }))
      .observe(document.querySelector('.kdar-tabs')!, { attributes: true, subtree: true, attributeFilter: ['aria-current'] });
  });
  await tab(page, 'personalized-beauty').click();
  await expect(heading(page, 'personalized-beauty')).toBeFocused();
  // Smooth scrolling settles; then the heading is fully below the bar.
  await expect.poll(async () => {
    const [h, b] = [await rect(page, 'h2#cat-personalized-beauty'), await rect(page, '.kdar-tabs')];
    return h.top >= b.bottom - 1 && h.bottom <= (page.viewportSize()!.height);
  }, { timeout: 10_000 }).toBe(true);
  await expect(tab(page, 'personalized-beauty')).toHaveAttribute('aria-current', 'true');
  await expect(current(page)).toHaveCount(1);
  expect(await page.evaluate(() => (window as any).__seen)).toEqual(['#cat-personalized-beauty']);
});

for (const vp of [{ width: 1440, height: 900 }, { width: 1440, height: 1600 }]) {
  test(`at the very bottom of the page the last section is current (${vp.width}x${vp.height})`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto('/shop/');
    // The page must really scroll, or this test would pass without the bottom rule doing anything.
    expect(await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight + 50)).toBe(true);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(tab(page, 'personalized-beauty')).toHaveAttribute('aria-current', 'true');
    await expect(current(page)).toHaveCount(1);
  });
}

test('on a page that does not scroll, the first tab is current and a click keeps the clicked tab current', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/shop/');
  // A window taller than the whole page: nothing scrolls.
  // Sized from the page itself, so it does not depend on how tall the page happens to be.
  const full = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width: 1440, height: full + 300 });
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
  await expect(tab(page, 'perfumes')).toHaveAttribute('aria-current', 'true');
  await expect(current(page)).toHaveCount(1);
  await tab(page, 'body-mists').click();
  await page.waitForTimeout(3300); // longer than the click lock's safety net
  await expect(tab(page, 'body-mists')).toHaveAttribute('aria-current', 'true');
  await expect(current(page)).toHaveCount(1);
});

test.describe('reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('the jump is instant', async ({ page }) => {
    await page.goto('/shop/');
    await tab(page, 'body-mists').click();
    // No animation: the heading is already in place on the next frame.
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const [h, b] = [await rect(page, 'h2#cat-body-mists'), await rect(page, '.kdar-tabs')];
    expect(h.top).toBeGreaterThanOrEqual(b.bottom - 1);
    expect(h.top).toBeLessThan(b.bottom + 60);
    await expect(heading(page, 'body-mists')).toBeFocused();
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
  await page.goto('/shop/#cat-body-mists');
  await expect.poll(async () => {
    const [h, b] = [await rect(page, 'h2#cat-body-mists'), await rect(page, '.kdar-tabs')];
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
});

test('phone 320: the strip scrolls, and follows the active tab in the reading direction', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/shop/');
  const strip = '.kdar-tabs .wp-block-navigation__container';
  // Force the overflow (Arabic labels are narrower and may fit even at 320 px).
  await page.addStyleTag({ content: '.kdar-tabs .wp-block-navigation-item__content { min-width: 120px; }' });
  const overflow = await page.locator(strip).evaluate((e) => e.scrollWidth - e.clientWidth);
  expect(overflow, 'the three tabs must overflow the strip at 320 px for this test to mean anything').toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await page.locator(strip).evaluate((e) => e.scrollLeft)).toBe(0);
  await jump(page, 'personalized-beauty');
  await expect(tab(page, 'personalized-beauty')).toHaveAttribute('aria-current', 'true');
  await expect.poll(async () => {
    const [t, s] = [await rect(page, '.kdar-tabs a[href="#cat-personalized-beauty"]'), await rect(page, strip)];
    return t.left >= s.left - 1 && t.right <= s.right + 1;
  }).toBe(true);
  const left = await page.locator(strip).evaluate((e) => e.scrollLeft);
  if (info.project.name === 'ar') expect(left).toBeLessThan(0);
  else expect(left).toBeGreaterThan(0);
});

test('the tabs work as plain links without JavaScript', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: test.info().project.use.baseURL });
  const page = await ctx.newPage();
  await page.goto('/shop/');
  await expect(bar(page).locator('a')).toHaveCount(4);
  await tab(page, 'personalized-beauty').click();
  await expect(page).toHaveURL(/#cat-personalized-beauty$/);
  await ctx.close();
});

// Last on purpose: it unpublishes the gift for a moment. The en and ar projects run on separate Playground
// sites (separate databases), and each project runs its specs one at a time, so this cannot race another spec or project.
test('a category with no products has no tab and no section', async ({ page }) => {
  test.setTimeout(360_000); // saving a product is slow on Playground: two saves at up to 120 s each, plus the rest
  const login = await page.request.post('/wp-login.php', { form: { log: 'admin', pwd: 'password', 'wp-submit': 'Log In' } });
  expect(login.ok()).toBe(true);
  await page.goto('/wp-admin/');
  const nonce = await (await page.request.get('/wp-admin/admin-ajax.php?action=rest-nonce')).text();
  const headers = { 'X-WP-Nonce': nonce };
  const found = await (await page.request.get('/wp-json/wp/v2/product?search=personalized&status=publish', { headers })).json();
  expect(found.length).toBe(1);
  const id = found[0].id;
  try {
    const res = await page.request.post(`/wp-json/wp/v2/product/${id}`, { headers, data: { status: 'draft' }, timeout: 120_000 });
    expect(res.ok(), await res.text()).toBe(true);
    await page.goto('/shop/');
    await expect(bar(page).locator('a')).toHaveCount(3);
    await expect(tab(page, 'personalized-beauty')).toHaveCount(0);
    await expect(heading(page, 'personalized-beauty')).toHaveCount(0);
    await expect(page.locator('.kdar-cat-section')).toHaveCount(3);
  } finally {
    const restore = await page.request.post(`/wp-json/wp/v2/product/${id}`, { headers, data: { status: 'publish' }, timeout: 120_000 });
    expect(restore.ok(), 'the gift must be published again').toBeTruthy();
  }
  await page.goto('/shop/');
  await expect(tab(page, 'personalized-beauty')).toHaveCount(1);
});
