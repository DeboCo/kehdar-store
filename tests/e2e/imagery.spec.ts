import { test, expect, Page } from '@playwright/test';

// The chosen mood imagery (task 8b): hero, category/house banners, story, tiles and the Gifts next band.

const HOUSE = '/the-story-of-k-dar/';
const IMG = 'img.wp-block-cover__image-background';

// Several page loads per test on the slow local Playground sites.
test.setTimeout(240_000);

function bannerImg(page: Page) {
  return page.locator(`.kdar-banner ${IMG}`);
}

async function expectServed(page: Page, src: string | null, endsWith: string) {
  expect(src, endsWith).not.toBeNull();
  expect(src!.split('?')[0].endsWith(endsWith), `${src} ends with ${endsWith}`).toBe(true);
  const res = await page.request.get(src!);
  expect(res.status(), src!).toBe(200);
  expect(res.headers()['content-type']).toContain('image/webp');
}

test('home hero shows the hero image', async ({ page }) => {
  await page.goto('/');
  const img = page.locator(`.kdar-hero ${IMG}`);
  await expect(img).toHaveCount(1);
  await expectServed(page, await img.getAttribute('src'), 'assets/images/hero.webp');
  await expect(page.getByText('Video goes here')).toBeHidden();
  await expect(page.locator('.kdar-hero .kdar-hero__art')).toBeHidden();
});

test('category banners use their own images', async ({ page }) => {
  for (const [slug, file] of [['perfumes', 'banner-perfumes'], ['cosmetics', 'banner-cosmetics'], ['gifts', 'banner-gifts']]) {
    await page.goto(`/product-category/${slug}/`);
    const img = bannerImg(page);
    await expect(img, slug).toHaveCount(1);
    await expectServed(page, await img.getAttribute('src'), `assets/images/${file}.webp`);
    await expect(page.locator('.kdar-banner__art')).toBeHidden();
  }
  // Any other category, and the shop, keep the pattern layer.
  for (const path of ['/product-category/uncategorized/', '/shop/']) {
    await page.goto(path);
    await expect(page.locator('.kdar-banner')).toHaveCount(1);
    await expect(bannerImg(page)).toHaveCount(0);
    await expect(page.locator('.kdar-banner__art')).toBeVisible();
  }
});

test('the House page banner shows the house image', async ({ page }) => {
  await page.goto(HOUSE);
  const img = bannerImg(page);
  await expect(img).toHaveCount(1);
  await expectServed(page, await img.getAttribute('src'), 'assets/images/banner-house.webp');
});

test('home K.SCENT intro shows the closed box; the perfumes tile shows its banner; the other tiles keep the pattern', async ({ page }) => {
  await page.goto('/');
  const box = page.locator(`.kdar-ksent ${IMG}`);
  await expect(box).toHaveCount(1);
  await expectServed(page, await box.getAttribute('src'), 'assets/images/next-gifts.webp');
  await expect(page.locator('.kdar-ksent').getByText('Photo goes here')).toBeHidden();
  const tiles = page.locator('.kdar-tile');
  await expect(tiles).toHaveCount(4);
  await expectServed(page, await tiles.nth(0).locator(IMG).getAttribute('src'), 'assets/images/banner-perfumes.webp');
  for (const i of [1, 2, 3]) {
    await expect(tiles.nth(i).locator(IMG)).toHaveCount(0);
    await expect(tiles.nth(i).locator('.kdar-tile__art')).toHaveCount(1);
  }
});

test('gift images have descriptive alt text', async ({ page }) => {
  await page.goto('/product-category/gifts/');
  await expect(bannerImg(page)).toHaveAttribute('alt', 'K.SCENT gift box, open, with two perfume bottles');
  await page.goto('/product-category/cosmetics/');
  await expect(page.locator(`.kdar-next ${IMG}`)).toHaveAttribute('alt', 'K.SCENT gift box, closed');
});

test('mood images are decorative (alt="")', async ({ page }) => {
  const cases: Array<[string, string]> = [
    ['/', `.kdar-hero ${IMG}, .kdar-split ${IMG}, .kdar-tile ${IMG}`],
    ['/product-category/perfumes/', `.kdar-banner ${IMG}`],
    ['/product-category/cosmetics/', `.kdar-banner ${IMG}`],
    [HOUSE, `.kdar-banner ${IMG}`],
  ];
  for (const [path, sel] of cases) {
    await page.goto(path);
    const imgs = page.locator(sel);
    expect(await imgs.count(), path).toBeGreaterThan(0);
    for (const alt of await imgs.evaluateAll((els) => els.map((e) => e.getAttribute('alt')))) expect(alt, path).toBe('');
  }
});

test('next band to Gifts shows the closed box', async ({ page }) => {
  await page.goto('/product-category/cosmetics/');
  const next = page.locator('.kdar-next');
  await expect(next.getByRole('link')).toHaveAttribute('href', /\/product-category\/gifts\/$/);
  await expectServed(page, await next.locator(IMG).getAttribute('src'), 'assets/images/next-gifts.webp');
  await expect(next.locator('.kdar-next__art')).toBeHidden();
  // The band that leads to another category keeps the pattern layer and no image.
  await page.goto('/product-category/perfumes/');
  await expect(page.locator('.kdar-next img')).toHaveCount(0);
  await expect(page.locator('.kdar-next__art')).toBeVisible();
});

test('light images carry the dim overlay', async ({ page }) => {
  const checks: Array<[string, string, number]> = [
    ['/', '.kdar-hero', 0.4],
    ['/product-category/perfumes/', '.kdar-banner', 0.4],
    ['/product-category/cosmetics/', '.kdar-banner', 0.6],
    ['/product-category/gifts/', '.kdar-banner', 0.6],
    [HOUSE, '.kdar-banner', 0.6],
  ];
  for (const [path, sel, min] of checks) {
    await page.goto(path);
    const dim = page.locator(`${sel} > .wp-block-cover__background`).first();
    await expect(dim, path).toHaveClass(/has-ink-background-color/);
    const o = await dim.evaluate((el) => parseFloat(getComputedStyle(el).opacity));
    expect(o, `${path} dim`).toBeGreaterThanOrEqual(min);
  }
});

test('below-the-fold images are lazy; hero and banner images are not, and have fetchpriority=high', async ({ page }) => {
  await page.goto('/');
  const hero = page.locator(`.kdar-hero ${IMG}`);
  await expect(hero).toHaveAttribute('fetchpriority', 'high');
  expect(await hero.getAttribute('loading')).not.toBe('lazy');
  await expect(hero).toHaveAttribute('width', '2400');
  await expect(hero).toHaveAttribute('height', '1029');
  const below = page.locator(`.kdar-split ${IMG}, .kdar-tile ${IMG}`);
  expect(await below.count()).toBe(2);
  for (const l of await below.evaluateAll((els) => els.map((e) => e.getAttribute('loading')))) expect(l).toBe('lazy');

  for (const path of ['/product-category/gifts/', HOUSE]) {
    await page.goto(path);
    const b = bannerImg(page);
    await expect(b, path).toHaveAttribute('fetchpriority', 'high');
    expect(await b.getAttribute('loading')).not.toBe('lazy');
  }
  await page.goto('/product-category/cosmetics/');
  const next = page.locator(`.kdar-next ${IMG}`);
  await expect(next).toHaveAttribute('loading', 'lazy');
  await expect(next).not.toHaveAttribute('fetchpriority', 'high');
});

for (const width of [390, 768, 1440]) {
  test(`no horizontal scroll at ${width}px on the pages with imagery`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', '/product-category/perfumes/', '/product-category/cosmetics/', '/product-category/gifts/', HOUSE]) {
      await page.goto(path);
      await page.waitForLoadState('load');
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over, `${path} @${width}`).toBeLessThanOrEqual(0);
    }
  });
}
