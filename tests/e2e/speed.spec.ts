import { test, expect as baseExpect } from '@playwright/test';

// The speed pass of 2026-12-08 (inc/speed.php, inc/closed.php, the cover srcset in functions.php, scent.css).
const expect = baseExpect.configure({ timeout: 45_000 });

test('home, shop and the (block) bag load no jQuery, classic WooCommerce scripts or emoji script', async ({ page }) => {
  for (const path of ['/', '/shop/', '/cart/']) {
    const scripts: string[] = [];
    page.on('request', (r) => { if (r.resourceType() === 'script') scripts.push(r.url()); });
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    page.removeAllListeners('request');
    expect(scripts.filter((u) => /jquery|blockui|js-cookie|\/woocommerce(\.min)?\.js|add-to-cart(\.min)?\.js|wp-emoji/.test(u)), path).toEqual([]);
  }
});

test('the hero offers smaller copies of its picture (srcset)', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto('/');
  const hero = page.locator('.kdar-hero img.wp-block-cover__image-background');
  await expect(hero).toBeVisible();
  const a = await hero.evaluate((img: HTMLImageElement) => ({ srcset: img.srcset, sizes: img.sizes, current: img.currentSrc, done: img.complete && img.naturalWidth > 0 }));
  expect(a.srcset).toMatch(/hero-800w\.webp 800w/);
  expect(a.srcset).toMatch(/hero\.webp 2400w/);
  expect(a.sizes).toContain('100vw');
  expect(a.done).toBe(true);
});

test('store notice is in the page from the first paint, stays hidden once dismissed, and Dismiss works without jQuery', async ({ page, baseURL }) => {
  await page.context().addCookies([{ name: 'kdar_store_notice', value: '1', url: baseURL! }]);
  const res = await page.goto('/');
  const html = await res!.text();
  expect(html).toMatch(/class="woocommerce-store-notice[^"]*"[^>]*>/);
  expect(html).not.toMatch(/woocommerce-store-notice[^>]*display:\s*none/);
  const notice = page.locator('.woocommerce-store-notice');
  await expect(notice).toBeVisible();
  await page.waitForLoadState('networkidle');
  await notice.locator('.woocommerce-store-notice__dismiss-link').click();
  await expect(notice).toBeHidden();
  await page.goto('/shop/');
  await expect(page.locator('html')).toHaveClass(/kdar-notice-hidden/);
  await expect(page.locator('.woocommerce-store-notice')).toBeHidden();
});

// Audit follow-ups of 2026-12-08 (F37, F44).
test('phone: the collection buttons row fades on the side that has more buttons', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/shop/');
  const list = page.locator('.kdar-colrow__list');
  await expect(list).toBeVisible();
  const scrolls = await list.evaluate((el) => el.scrollWidth > el.clientWidth + 2);
  if (!scrolls) {
    await expect(list).not.toHaveClass(/has-more/);
    return;
  }
  await expect(list).toHaveClass(/has-more-end/);
  await expect(list).not.toHaveClass(/has-more-start/);
  expect(await list.evaluate((el) => getComputedStyle(el).maskImage || getComputedStyle(el).webkitMaskImage)).toContain('gradient');
  await list.evaluate((el) => { el.scrollLeft = (document.documentElement.dir === 'rtl' ? -1 : 1) * el.scrollWidth; });
  await expect(list).toHaveClass(/has-more-start/);
  await expect(list).not.toHaveClass(/has-more-end/);
});

test('home text links have a 44px tall tap area and the line does not move', async ({ page }) => {
  await page.goto('/');
  for (const sel of ['.kdar-section__more a', '.kdar-heritage__link a']) {
    const a = page.locator(sel).first();
    await expect(a).toBeVisible();
    const box = (await a.boundingBox())!;
    expect(box.height, sel).toBeGreaterThanOrEqual(43.5);
    const p = (await a.locator('xpath=..').boundingBox())!;
    expect(p.height, sel + ' line').toBeLessThan(36);
  }
});
