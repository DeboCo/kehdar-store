import { test, expect } from '@playwright/test';

test('hero buttons link correctly', async ({ page }) => {
  await page.goto('/');
  const hero = page.locator('.kdar-hero');
  await expect(hero).toHaveCount(1);
  await expect(hero.getByRole('heading', { level: 1 })).not.toBeEmpty();
  await expect(hero.getByRole('link', { name: 'Shop now', exact: true })).toHaveAttribute('href', /\/shop\/$/);
  await expect(hero.getByRole('link', { name: 'Our story', exact: true })).toHaveAttribute('href', /\/the-story-of-k-dar\/$/);
});

test('hero shows the media slot sign and the brand pattern, never a logo', async ({ page }) => {
  await page.goto('/');
  const hero = page.locator('.kdar-hero');
  await expect(hero.getByText('Video goes here')).toBeVisible();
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
  for (const dot of [await section.locator('.kdar-carousel-dots button').count()]) expect(dot).toBeGreaterThan(0);
});

test('#shop anchor exists and lists products', async ({ page }) => {
  await page.goto('/#shop');
  const shop = page.locator('#shop');
  await expect(shop).toHaveCount(1);
  expect(await shop.locator('.wc-block-product').count()).toBeGreaterThanOrEqual(6);
  await expect(shop.locator('.wc-block-product').first()).toBeVisible();
});

test('editorial split and details tiles carry placeholders and the draft notice', async ({ page }) => {
  await page.goto('/');
  const split = page.locator('.kdar-split').first();
  await expect(split.getByText('Photo goes here')).toBeVisible();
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
