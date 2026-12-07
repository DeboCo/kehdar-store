import { test, expect as baseExpect } from '@playwright/test';

// Product photos (owner, 2026-12-07): "Full notes" is the product image, "Bottle and box" the first gallery photo.
// On cards the second photo crossfades in on hover (mouse devices only); on the product page it follows the first.
// The photos reach the local site only when they were prepared on this machine (dev/build-product-images.py
// --download); without them these tests skip.
const expect = baseExpect.configure({ timeout: 30_000 });
const PRODUCT = '/product/inspired-by-creed-aventus/';

test.beforeEach(async ({ page }) => {
  await page.goto('/shop/');
  const photos = await page.locator('.kdar-shop-grid .kdar-has-photo').count();
  test.skip(photos === 0, 'no product photos imported on this machine');
});

test('cards: white photo tile, whole photo shown, bottle-and-box fades in on hover', async ({ page }) => {
  const card = page.locator('.kdar-shop-grid .wc-block-product').filter({ has: page.locator('.kdar-card__alt') }).first();
  const tile = card.locator('.kdar-has-photo');
  const alt = card.locator('.kdar-card__alt');
  expect(await tile.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(255, 255, 255)');
  expect(await tile.locator('img').first().evaluate((el) => getComputedStyle(el).objectFit)).toBe('contain');
  // The hover photo is decorative: hidden from assistive technology and empty alt.
  await expect(alt).toHaveAttribute('aria-hidden', 'true');
  await expect(alt).toHaveAttribute('alt', '');
  expect(await alt.evaluate((el) => getComputedStyle(el).opacity)).toBe('0');
  await card.hover();
  await expect.poll(() => alt.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  await expect.poll(() => alt.evaluate((el) => getComputedStyle(el).transform)).toContain('matrix(1.04');
});

test('reduced motion: the swap is instant and does not zoom', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  const card = page.locator('.kdar-shop-grid .wc-block-product').filter({ has: page.locator('.kdar-card__alt') }).first();
  const alt = card.locator('.kdar-card__alt');
  expect(await alt.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe('0s');
  await card.hover();
  await expect.poll(() => alt.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  expect(await alt.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
});

test('phone: cards show the notes photo only, and never load the hover photo', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const boxLoads: string[] = [];
  page.on('request', (r) => {
    if (/-box(-\d+x\d+)?\.jpe?g/.test(r.url())) boxLoads.push(r.url());
  });
  await page.goto('/shop/');
  await page.waitForLoadState('networkidle');
  const alt = page.locator('.kdar-shop-grid .kdar-card__alt').first();
  await expect(alt).toBeHidden();
  expect(boxLoads).toEqual([]);
  await ctx.close();
});

test('product page: notes photo first, then bottle and box, in a named photo region', async ({ page }) => {
  await page.goto(PRODUCT);
  const media = page.locator('.kdar-product__media');
  await expect(media).toHaveAttribute('role', 'region');
  await expect(media).toHaveAttribute('aria-label', /photos|صور/i);
  const imgs = media.locator('img');
  await expect(imgs).toHaveCount(2);
  await expect(imgs.nth(0)).toHaveAttribute('src', /-notes/);
  await expect(imgs.nth(1)).toHaveAttribute('src', /-box/);
  await expect(imgs.nth(0)).toHaveAttribute('alt', /notes|مكوّناته/);
  await expect(imgs.nth(1)).toHaveAttribute('alt', /bottle and box|الزجاجة/);
  // Whole photos, never cropped (WooCommerce writes object-fit:cover inline; the theme turns it to contain).
  for (const i of [0, 1]) expect(await imgs.nth(i).evaluate((el) => getComputedStyle(el).objectFit)).toBe('contain');
});

test('product page on a phone: the photos are a swipe row', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(PRODUCT);
  const media = page.locator('.kdar-product__media');
  const s = await media.evaluate((el) => ({ overflow: getComputedStyle(el).overflowX, snap: getComputedStyle(el).scrollSnapType, wider: el.scrollWidth > el.clientWidth }));
  expect(s.overflow).toBe('auto');
  expect(s.snap).toContain('x');
  expect(s.wider).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
