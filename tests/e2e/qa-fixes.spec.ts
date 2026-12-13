import { test, expect as baseExpect, Page } from '@playwright/test';

// Regressions for the QA report of 2026-12-08 (docs: the report's "Fix first" list and launch findings).
// Playground's PHP is slow: cart and checkout calls take a few seconds.
const expect = baseExpect.configure({ timeout: 25_000 });
test.describe.configure({ timeout: 180_000 });

const SHOP = '/shop/';
const SIMPLE = '/product/sample-perfume-simple/';

test('shop: a click in the filter bar that loads nothing leaves the cards usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(SHOP);
  const grid = page.locator('.kdar-shop-grid').first();
  const price = page.locator('.kdar-filter').filter({ has: page.locator('.wp-block-woocommerce-product-filter-price') });
  await price.locator('summary').click();
  // A click in a price box (or on any label) changes nothing until a value is committed: no skeleton.
  await price.getByRole('textbox').first().click();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await expect(grid).not.toHaveAttribute('aria-busy', 'true');
  const first = grid.locator('.wc-block-product a[href*="/product/"]').first();
  expect(await first.evaluate((el) => getComputedStyle(el).pointerEvents)).not.toBe('none');
  // The buttons that only open or close WooCommerce's own filter panel never start the skeleton either.
  await page.evaluate(() => {
    const b = document.createElement('button');
    b.className = 'wc-block-product-filters__apply';
    b.textContent = 'Show results';
    document.querySelector('.kdar-filters')!.appendChild(b);
    b.click();
  });
  await expect(grid).not.toHaveAttribute('aria-busy', 'true');
});

test('collections: a stocked collection shows no empty message; an empty one says it is coming soon', async ({ page, request }) => {
  await page.goto('/product-category/perfumes/');
  await expect(page.locator('.kdar-shop-grid .wc-block-product').first()).toBeVisible();
  await expect(page.getByText(/This collection is coming soon/i)).toHaveCount(0);
  await expect(page.locator('.kdar-filters')).toBeVisible();

  const cats = (await (await request.get('/wp-json/wc/store/v1/products/categories')).json()) as { slug: string; count: number }[];
  const empty = cats.find((c) => c.count === 0 && c.slug !== 'uncategorized');
  test.skip(!empty, 'every category has products on this site');
  await page.goto(`/product-category/${empty!.slug}/`);
  await expect(page.getByRole('heading', { name: /This collection is coming soon/i })).toBeVisible();
});

test('search: a miss names the words and offers a new search, not filters', async ({ page }) => {
  await page.goto('/?s=zzqqq&post_type=product');
  const empty = page.locator('.kdar-shop__empty--search');
  await expect(empty.getByRole('heading', { level: 2 })).toHaveText('No products found for “zzqqq”');
  await expect(page.getByText(/No products match these filters|Remove a filter/i)).toHaveCount(0);
  await expect(empty.getByRole('searchbox', { name: 'Search products' })).toHaveValue('zzqqq');
  await expect(empty.getByRole('link', { name: 'Explore all products' })).toHaveAttribute('href', /\/shop\/$/);
  // A real filter miss keeps the filters' own message.
  await page.goto('/shop/?min_price=9999999');
  await expect(page.getByText('No products match these filters')).toBeVisible();
});

test('checkout: an incomplete Egyptian phone number is refused and no order is made', async ({ page }) => {
  await page.goto(SIMPLE);
  await page.locator('.kdar-product__info').getByRole('button', { name: /add to bag/i }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goto('/checkout/');
  const main = page.locator('main');
  await main.locator('#email').fill('guest@example.com');
  await main.locator('#shipping-first_name').fill('Test');
  await main.locator('#shipping-last_name').fill('Buyer');
  await main.locator('#shipping-address_1').fill('1 Test Street');
  await main.locator('#shipping-city').fill('Nasr City');
  await main.locator('#shipping-state').selectOption('EGC');
  await main.locator('#shipping-phone').fill('010');
  const place = main.locator('.wc-block-components-checkout-place-order-button');
  await expect(place).toBeEnabled();
  await place.click();
  await expect(main.getByText(/phone number is not valid/i).first()).toBeVisible({ timeout: 60_000 });
  expect(page.url()).not.toMatch(/order-received/);
});

async function noticeId(page: Page) {
  return (await page.locator('.woocommerce-store-notice').getAttribute('data-notice-id'))!;
}

test('orders closed: the notice cookie is per notice, and the order route refuses orders', async ({ page, baseURL, request }) => {
  await page.context().addCookies([{ name: 'kdar_store_notice', value: '1', url: baseURL! }]);
  await page.goto('/');
  const id = await noticeId(page);
  // A dismissal of an earlier notice (another id) does not hide the current one.
  await page.context().addCookies([{ name: 'store_noticeoldnotice123', value: 'hidden', url: baseURL! }]);
  await page.reload();
  await expect(page.locator('html')).not.toHaveClass(/kdar-notice-hidden/);
  await page.context().addCookies([{ name: 'store_notice' + id, value: 'hidden', url: baseURL! }]);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/kdar-notice-hidden/);

  // Placing an order while closed: refused by the Store API itself, whatever the page shows.
  const res = await request.post('/wp-json/wc/store/v1/checkout', {
    headers: { Cookie: 'kdar_store_notice=1', 'Content-Type': 'application/json' },
    data: { payment_method: 'cod' },
  });
  expect(res.status()).toBe(403);
  expect((await res.json()).code).toBe('kdar_orders_closed');
});

test('photos: the first shop card loads at once; hover photos wait for a hover', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(SHOP);
  const firstImg = page.locator('.kdar-shop-grid .wc-block-product').first().locator('img:not(.kdar-card__alt)').first();
  test.skip((await firstImg.count()) === 0, 'no product photos on this site');
  await expect(firstImg).toHaveAttribute('loading', 'eager');
  await expect(firstImg).toHaveAttribute('fetchpriority', 'high');
  const alt = page.locator('.kdar-shop-grid .kdar-card__alt').first();
  if (await alt.count()) {
    expect(await alt.getAttribute('src')).toBeNull();
    await alt.locator('xpath=ancestor::*[contains(@class,"wc-block-product")][1]').hover();
    await expect(alt).toHaveAttribute('src', /\S/);
  }
});

// Find Your Scent on a slow connection: answers that arrive after the shopper moved on are dropped.
const Q = (n: number, prefix: string) => ({
  questions: Array.from({ length: n }, (_, i) => ({ id: `Q-9${prefix}${i}`, type: 'single_choice', text: `${prefix} question ${i + 1}`, options: [{ id: `A-${prefix}${i}`, text: `${prefix} answer ${i + 1}` }] })),
});

test('find your scent: a late Quick list does not replace More detail; a failed message stays in the box', async ({ page }) => {
  await page.route('**/kdar/v1/scent/questions?mode=quick*', async (route) => {
    await new Promise((r) => setTimeout(r, 3000));
    await route.fulfill({ json: Q(5, 'quick') });
  });
  await page.route('**/kdar/v1/scent/questions?mode=complete*', (route) => route.fulfill({ json: Q(16, 'complete') }));
  await page.route('**/kdar/v1/scent/match', (route) => route.fulfill({ status: 503, json: { message: 'busy' } }));
  await page.goto('/find-your-scent/');
  const app = page.locator('.kdar-scent');
  await app.getByRole('button', { name: 'More detail', exact: true }).click();
  await expect(app).toContainText('Question 1 of 16');
  await page.waitForTimeout(3500); // the Quick list arrives now
  await expect(app).toContainText('Question 1 of 16');
  await expect(app.getByRole('button', { name: 'More detail', exact: true })).toHaveAttribute('aria-pressed', 'true');

  const box = app.getByRole('textbox', { name: /describe what you like/i });
  await box.fill('fresh for work');
  await app.getByRole('button', { name: 'Go', exact: true }).click();
  await expect(app.locator('.kdar-scent__error')).toHaveText(/try again/i);
  await expect(box).toHaveValue('fresh for work');
});
