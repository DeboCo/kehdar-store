import { test, expect as baseExpect } from '@playwright/test';

// The design polish pass of 2026-12-07 (impeccable critique of kehdar.com): the behaviours it added or fixed.
const expect = baseExpect.configure({ timeout: 45_000 });
const LISTING = '/?s=&post_type=product';
const isAr = () => test.info().project.name === 'ar';

test('page load leaves keyboard focus where it is (the bag button used to take it)', async ({ page }) => {
  for (const path of ['/', '/shop/']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => document.activeElement === document.body), path).toBe(true);
  }
});

test('section headings are ink, not the body grey, and use the display face', async ({ page }) => {
  await page.goto('/');
  const h = page.locator('.kdar-section__title').first();
  await expect(h).toBeVisible();
  const s = await h.evaluate((el) => ({ color: getComputedStyle(el).color, font: getComputedStyle(el).fontFamily }));
  expect(s.color).toBe('rgb(35, 31, 32)');
  expect(s.font).toContain('Marcellus');
});

test('orders closed: the notice tops the page, the bag shows a note, checkout shows "opening soon"', async ({ page, baseURL }) => {
  test.setTimeout(180_000);
  await page.context().addCookies([{ name: 'kdar_store_notice', value: '1', url: baseURL! }]);
  await page.goto(LISTING);
  await page.waitForLoadState('networkidle');
  await page.locator('.kdar-shop-grid .wc-block-product .wp-block-button__link').filter({ hasNotText: /sold out|options|نفد|خيارات/i }).first().click();
  const drawer = page.locator('.wc-block-mini-cart__drawer');
  await expect(drawer).toHaveAttribute('aria-hidden', 'false');
  await expect(drawer.locator('.kdar-closed-note')).toHaveCount(1);
  await expect(drawer.locator('.wc-block-mini-cart__footer-checkout')).toBeHidden();
  await page.goto('/checkout/');
  await expect(page.locator('.kdar-closed__title')).toHaveText(isAr() ? 'الطلب أونلاين متاح قريبًا' : 'Online orders open soon');
  await expect(page.locator('.wc-block-components-checkout-place-order-button')).toHaveCount(0);
});

test('phone shop: the filter row has its final shape before scripts run, so the grid does not jump', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // The row is one sideways-scrolling line from the first paint (the head script's kdar-js class decides it, shop.css),
  // not because of shop.js: with shop.js blocked it already has the shape it has once the script runs.
  const shopJs = /\/assets\/js\/shop\.js/;
  const shape = () =>
    page.locator('.kdar-filters__row').evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { wrap: getComputedStyle(el).flexWrap, overflow: getComputedStyle(el).overflowX, top: Math.round(r.top), h: Math.round(r.height) };
    });
  await page.route(shopJs, (route) => route.abort());
  await page.goto('/shop/');
  const before = await shape();
  expect(before).toMatchObject({ wrap: 'nowrap', overflow: 'auto' });
  await page.unroute(shopJs);
  await page.goto('/shop/');
  await page.waitForLoadState('networkidle');
  expect(await shape()).toEqual(before);
  const cls = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let total = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as any[]) if (!e.hadRecentInput) total += e.value;
        }).observe({ type: 'layout-shift', buffered: true });
        setTimeout(() => resolve(total), 500);
      }),
  );
  expect(cls).toBeLessThan(0.1);
});
