import { test, expect as baseExpect, Page } from '@playwright/test';

const expect = baseExpect.configure({ timeout: 20_000 });
const LISTING = '/?s=&post_type=product';
const cards = (page: Page) => page.locator('.kdar-shop-grid .wc-block-product');

test('an image shows the skeleton until it loads, then fades in', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.route('**/banner-perfumes.webp*', async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto('/product-category/perfumes/', { waitUntil: 'domcontentloaded' });
  const img = page.locator('.kdar-banner img.wp-block-cover__image-background');
  await expect(img).toHaveClass(/kdar-skeleton/);
  // It reserves its final size while it waits.
  const box = await page.locator('.kdar-banner').boundingBox();
  expect(box!.height).toBeGreaterThan(100);
  release();
  await expect(img).not.toHaveClass(/kdar-skeleton/);
  expect(await img.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
});

test('every theme image starts with the skeleton class in the markup and none keep it once loaded', async ({ page }) => {
  await page.goto('/product-category/perfumes/');
  await page.waitForLoadState('load');
  await expect(page.locator('img.kdar-skeleton')).toHaveCount(0);
  const html = await (await page.request.get('/product-category/perfumes/')).text();
  expect(html).toContain('class="wp-block-cover__image-background kdar-skeleton"');
});

test('a filter change shows skeleton cards, then the results', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.goto(LISTING);
  await expect(cards(page)).toHaveCount(7);
  await page.route('**/*filter_shade=rose*', async (route) => {
    await gate;
    await route.continue();
  });
  const d = page.locator('.kdar-filter', { has: page.locator('summary', { hasText: /^Shade$|^الدرجة$|^اللون$/ }) });
  await d.locator('summary').click();
  await d.getByRole('checkbox').first().check();
  const grid = page.locator('.kdar-shop-grid');
  await expect(grid).toHaveAttribute('aria-busy', 'true');
  // The cards keep their size (no jump) and carry the shimmer.
  const before = await cards(page).first().boundingBox();
  expect(before!.height).toBeGreaterThan(100);
  const shimmer = await cards(page).first().evaluate((e) => getComputedStyle(e, '::after').animationName);
  expect(shimmer).toContain('kdar-shimmer');
  release();
  await expect(grid).not.toHaveAttribute('aria-busy', 'true');
  await expect(cards(page)).toHaveCount(1);
});

test('reduced motion: the skeleton is still, not shimmering', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.route('**/banner-perfumes.webp*', async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto('/product-category/perfumes/', { waitUntil: 'domcontentloaded' });
  const img = page.locator('.kdar-banner img.wp-block-cover__image-background');
  await expect(img).toHaveClass(/kdar-skeleton/);
  expect(await img.evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
  release();
});

for (const path of ['/', '/product-category/perfumes/', '/shop/']) {
  test(`no layout shift from the banners and images on ${path}`, async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__cls = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as any[]) if (!e.hadRecentInput) (window as any).__cls += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(path);
    await page.waitForLoadState('load');
    // Scroll through so lazy images load, then settle.
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 120));
      }
    });
    await page.waitForTimeout(800);
    const cls = await page.evaluate(() => (window as any).__cls);
    expect(cls, `CLS on ${path}`).toBeLessThan(0.02);
  });
}
