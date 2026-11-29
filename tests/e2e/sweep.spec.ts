import { test, expect as baseExpect, Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Playground's PHP is slow: every route load takes a few seconds.
const expect = baseExpect.configure({ timeout: 25_000 });

const SIMPLE = '/product/sample-perfume-simple/';
const ADD = /add to cart|إضافة إلى/i;
const ROUTES = [
  '/',
  '/shop/',
  '/product-category/perfumes/',
  '/product-category/cosmetics/',
  '/product-category/gifts/',
  '/product/sample-perfume-variable/',
  '/cart/',
  '/checkout/',
  '/help-centre/',
  '/the-story-of-k-dar/',
  '/?s=&post_type=product',
];

// Cart and checkout are only meaningful with something in the basket.
async function fillCart(page: Page) {
  await page.goto(SIMPLE);
  await page.locator('.kdar-product__info').getByRole('button', { name: ADD }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
}

async function settle(page: Page, route: string) {
  const res = await page.goto(route);
  expect(res?.status(), route).toBe(200);
  await expect(page.locator('main').first()).toBeVisible();
  if (route === '/cart/') await expect(page.locator('main').getByRole('spinbutton')).toBeVisible();
  if (route === '/checkout/') await expect(page.locator('main #radio-control-wc-payment-method-options-cod')).toBeVisible();
  await page.waitForLoadState('networkidle').catch(() => undefined);
}

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const width of [390, 768, 1440]) {
  test(`no horizontal scroll at ${width} on every route`, async ({ page }) => {
    test.setTimeout(400_000);
    await page.setViewportSize({ width, height: 900 });
    await fillCart(page);
    for (const route of ROUTES) {
      await settle(page, route);
      expect(await overflow(page), `${route} at ${width}`).toBeLessThanOrEqual(0);
    }
  });
}

test('ar: no horizontal scroll on shop with long names', async ({ page }, info) => {
  test.skip(info.project.name !== 'ar');
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await settle(page, '/shop/');
    await expect(page.locator('main').getByText('منتج تجريبي باسم طويل جداً').first()).toBeVisible();
    expect(await overflow(page), `/shop/ at ${width}`).toBeLessThanOrEqual(0);
  }
});

for (const width of [390, 1440]) {
  test(`no serious or critical axe violations at ${width}`, async ({ page }) => {
    test.setTimeout(500_000);
    await page.setViewportSize({ width, height: 900 });
    await fillCart(page);
    const found: string[] = [];
    for (const route of ROUTES) {
      await settle(page, route);
      const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
      for (const v of res.violations.filter((x) => x.impact === 'serious' || x.impact === 'critical')) {
        found.push(`${route} ${v.id} (${v.impact}): ${v.nodes.slice(0, 4).map((n) => n.target.join(' ')).join(' | ')} ${v.nodes.length > 4 ? '+' + (v.nodes.length - 4) : ''}`);
      }
    }
    expect(found).toEqual([]);
  });
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('reduced motion shows finished designs', async ({ page }) => {
    test.setTimeout(400_000);
    await fillCart(page);
    for (const route of ROUTES) {
      await settle(page, route);
      await page.waitForTimeout(300);
      const running = await page.evaluate(() =>
        document
          .getAnimations()
          .filter((a) => a.playState === 'running')
          .map((a) => ((a as CSSAnimation).animationName || (a as CSSTransition).transitionProperty || 'unknown') + ' on ' + (((a.effect as KeyframeEffect)?.target as Element)?.className || ''))
      );
      expect(running, route).toEqual([]);
    }
  });
});

test('no console errors on every route', async ({ page }) => {
  test.setTimeout(400_000);
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()} ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`${page.url()} pageerror ${e.message}`));
  await fillCart(page);
  for (const route of ROUTES) await settle(page, route);
  expect(errors).toEqual([]);
});

test('checkout has no postcode field and the order still completes', async ({ page }) => {
  test.setTimeout(180_000);
  await fillCart(page);
  await page.goto('/checkout/');
  const main = page.locator('main');
  await expect(main.locator('#email')).toBeVisible();
  await expect(main.locator('[id*=postcode]')).toHaveCount(0);
  await main.locator('#email').fill('guest@example.com');
  await main.locator('#shipping-first_name').fill('Test');
  await main.locator('#shipping-last_name').fill('Buyer');
  await main.locator('#shipping-address_1').fill('1 Test Street');
  await main.locator('#shipping-city').fill('Nasr City');
  await main.locator('#shipping-phone').fill('01012345678');
  await main.locator('#shipping-state').selectOption('EGC');
  const place = main.locator('.wc-block-components-checkout-place-order-button');
  await expect(place).toBeEnabled();
  await place.click();
  await page.waitForURL(/order-received/, { timeout: 90_000 });
});

// The store notice (shown while the store is closed) wears the brand colours, not WooCommerce purple.
test('store notice: brand colours and a finger-sized Dismiss', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/wp-login.php');
  await page.locator('#user_login').fill('admin');
  await page.locator('#user_pass').fill('password');
  await page.locator('#wp-submit').click();
  await page.waitForURL(/wp-admin/);
  const nonce = await (await page.request.get('/wp-admin/admin-ajax.php?action=rest-nonce')).text();
  const put = (value: string) => page.request.put('/index.php?rest_route=/wc/v3/settings/general/woocommerce_demo_store', { headers: { 'X-WP-Nonce': nonce }, data: { value } });
  const notice = page.locator('.woocommerce-store-notice');
  try {
    expect((await put('yes')).ok()).toBe(true);
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await expect(notice).toBeVisible();
      const css = await notice.evaluate((el) => {
        const s = getComputedStyle(el);
        const a = el.querySelector('.woocommerce-store-notice__dismiss-link') as HTMLElement;
        const r = a.getBoundingClientRect();
        return { bg: s.backgroundColor, color: s.color, top: s.borderTopColor, topW: s.borderTopWidth, link: getComputedStyle(a).color, w: r.width, h: r.height };
      });
      expect(css.bg).toBe('rgb(35, 31, 32)');
      expect(css.color).toBe('rgb(250, 249, 248)');
      expect(css.link).toBe('rgb(250, 249, 248)');
      expect(css.top).toBe('rgb(138, 112, 69)');
      expect(parseFloat(css.topW)).toBeGreaterThan(0);
      expect(parseFloat(css.topW)).toBeLessThanOrEqual(3);
      expect(css.h).toBeGreaterThanOrEqual(43.5);
      expect(css.w).toBeGreaterThanOrEqual(43.5);
      if (width === 1440) await page.screenshot({ path: '.superpowers/sdd/2026-11-27-plan-1-foundation-and-layout/task-9-store-notice-en.png' });
      expect(await overflow(page)).toBeLessThanOrEqual(0);
    }
    const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).include('.woocommerce-store-notice').analyze();
    expect(res.violations).toEqual([]);
  } finally {
    await put('no');
  }
});
