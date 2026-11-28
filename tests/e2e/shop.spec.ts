import { test, expect as baseExpect, Page } from '@playwright/test';

// Playground's PHP is slow: a filter change takes a few seconds to come back.
const expect = baseExpect.configure({ timeout: 20_000 });

const cards = (page: Page) => page.locator('.kdar-shop-grid .wc-block-product');
const card = (page: Page, name: string) => cards(page).filter({ has: page.getByRole('heading', { name }) });

async function openFilter(page: Page, label: string) {
  const d = page.locator('.kdar-filter', { has: page.locator('summary', { hasText: new RegExp(`^${label}$`) }) });
  await d.locator('summary').click();
  return d;
}

test('filter by shade narrows results and shows a chip', async ({ page }) => {
  await page.goto('/shop/');
  await expect(cards(page)).toHaveCount(6);
  const shade = await openFilter(page, 'Shade');
  await shade.getByRole('checkbox', { name: 'Rose' }).check();
  await expect(cards(page)).toHaveCount(1);
  await expect(card(page, 'Sample lipstick')).toBeVisible();
  const chips = page.locator('.wc-block-product-filter-removable-chips__item');
  await expect(chips).toHaveCount(1);
  await expect(chips.first()).toContainText('Rose');
  await page.keyboard.press('Escape'); // close the open dropdown, which can sit over the status row
  await page.getByRole('button', { name: 'Clear all' }).click();
  await expect(cards(page)).toHaveCount(6);
  await expect(chips).toHaveCount(0);
});

test('zero results state', async ({ page }) => {
  // Shade Rose is only on the lipstick (Women); Gender Men is only on the simple perfume: together, nothing.
  await page.goto('/shop/?filter_shade=rose&query_type_shade=or&filter_gender=men&query_type_gender=or');
  await expect(cards(page)).toHaveCount(0);
  await expect(page.locator('.kdar-shop__empty')).toBeVisible();
  await expect(page.locator('.kdar-shop__empty h2')).not.toBeEmpty();
  await expect(page.locator('.wc-block-product-filter-removable-chips__item')).toHaveCount(2);
  const clear = page.getByRole('button', { name: 'Clear all' });
  await expect(clear).toBeVisible();
  await clear.click();
  await expect(cards(page)).toHaveCount(6);
  await expect(page.locator('.kdar-shop__empty')).toHaveCount(0);
});

test('card buttons follow stock and type', async ({ page }) => {
  await page.goto('/shop/');
  await expect(cards(page)).toHaveCount(6);
  await expect(card(page, 'Sample perfume simple').getByRole('button', { name: /add to cart|إضافة/i })).toBeVisible();
  await expect(card(page, 'Sample perfume variable').getByRole('link').filter({ hasText: /select options|تحديد أحد الخيارات/i })).toBeVisible();
  const sold = card(page, 'Sample sold out');
  await expect(sold.locator('.kdar-soldout')).toHaveText(/sold out|نفد/i);
  await expect(sold.locator('button:enabled, a.add_to_cart_button, a.product_type_simple')).toHaveCount(0);
  await expect(sold.getByRole('button', { name: /sold out|نفد/i })).toBeDisabled();
});

test('prices show EGP', async ({ page }, info) => {
  await page.goto('/shop/');
  const price = (await cards(page).first().locator('.wc-block-components-product-price').innerText()).trim();
  if (info.project.name === 'ar') expect(price).toContain('ج.م');
  else {
    expect(price).toMatch(/EGP\s?[\d,]+/);
    expect(price).not.toMatch(/\.\d\d/); // no decimals
  }
});

test('product images are brand placeholders, not the WooCommerce grey picture', async ({ page }) => {
  await page.goto('/shop/');
  await expect(cards(page)).toHaveCount(6);
  await expect(page.locator('.kdar-shop-grid img.woocommerce-placeholder, .kdar-shop-grid img[src*="placeholder"]')).toHaveCount(0);
  const first = cards(page).first().locator('.wc-block-components-product-image');
  await expect(first.locator('.kdar-slot__sign')).toBeVisible();
  await expect(first.locator('.kdar-slot__sign')).toHaveText('Photo goes here');
  expect(await first.locator('.kdar-slot__art').evaluate((el) => getComputedStyle(el, '::before').maskImage)).toContain('pattern-tile.svg');
  // Stage colour (#eeebe5), not the blue-grey of WooCommerce's placeholder.
  expect(await first.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(238, 235, 229)');
});

test('cards show tag, type line, name, price and button', async ({ page }) => {
  await page.goto('/shop/');
  const c = card(page, 'Sample perfume simple');
  await expect(c.locator('.kdar-card__tag')).toHaveText(/Men|رجال/);
  await expect(c.locator('.kdar-card__kind')).not.toBeEmpty();
  await expect(c.locator('.wc-block-components-product-price')).toBeVisible();
});

// Gender, Shade and Size are store attribute names (English as entered); Price and Category are WooCommerce's, translated.
const labelsFor = (ar: boolean) => ({ price: ar ? 'السعر' : 'Price', category: ar ? 'التصنيف' : 'Category' });

test('filter bar order is Gender, Price, Shade, Size, Category, Sort', async ({ page }, info) => {
  const L = labelsFor(info.project.name === 'ar');
  await page.goto('/shop/');
  const labels = await page
    .locator('.kdar-filters__panel > .kdar-filter > summary, .kdar-filters__panel .woocommerce-ordering select')
    .evaluateAll((els) => els.map((e) => (e.tagName === 'SUMMARY' ? e.textContent!.trim() : 'Sort')));
  expect(labels).toEqual(['Gender', L.price, 'Shade', 'Size', L.category, 'Sort']);
});

test('home shop has the same filter bar and it filters', async ({ page }, info) => {
  const L = labelsFor(info.project.name === 'ar');
  await page.goto('/');
  const bar = page.locator('#shop .kdar-filters');
  await expect(bar).toHaveCount(1);
  expect(await bar.locator('.kdar-filter > summary').allTextContents()).toEqual(['Gender', L.price, 'Shade', 'Size', L.category]);
  await expect(page.locator('#shop .wc-block-product')).toHaveCount(6);
  await bar.locator('.kdar-filter', { has: page.locator('summary', { hasText: /^Shade$/ }) }).locator('summary').click();
  await bar.getByRole('checkbox', { name: 'Rose' }).check();
  await expect(page.locator('#shop .wc-block-product')).toHaveCount(1);
});

test('phone filter button opens the panel', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/shop/');
  const toggle = page.locator('.kdar-filters__toggle');
  const panel = page.locator('.kdar-filters__panel');
  await expect(toggle).toBeVisible();
  expect((await toggle.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await expect(panel).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(panel).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toHaveAttribute('role', 'dialog');
  await expect(panel).toHaveAttribute('aria-modal', 'true');
  await expect(panel.locator('.kdar-filters__close')).toBeFocused();
  // Choosing a filter works inside the panel.
  await panel.locator('summary', { hasText: /^Shade$/ }).click();
  await panel.getByRole('checkbox', { name: 'Rose' }).check();
  await expect(cards(page)).toHaveCount(1);
  // Escape closes and focus returns to the button.
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(toggle).toBeFocused();
  // The chip stays visible outside the panel.
  await expect(page.locator('.wc-block-product-filter-removable-chips__item')).toHaveCount(1);
  // Show results closes it too.
  await toggle.click();
  await panel.getByRole('button', { name: 'Show results' }).click();
  await expect(panel).toBeHidden();
  // Controls are finger-sized.
  await toggle.click();
  for (const el of [panel.locator('.kdar-filters__close'), panel.locator('summary').first(), panel.locator('select.orderby')]) {
    expect((await el.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
});

test('desktop dropdown opens one at a time and Escape closes it', async ({ page }, info) => {
  const L = labelsFor(info.project.name === 'ar');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/shop/');
  await expect(page.locator('.kdar-filters__toggle')).toBeHidden();
  const gender = await openFilter(page, 'Gender');
  await expect(gender).toHaveAttribute('open', '');
  await openFilter(page, L.price);
  await expect(gender).not.toHaveAttribute('open', '');
  await page.keyboard.press('Escape');
  await expect(page.locator('.kdar-filter[open]')).toHaveCount(0);
  await expect(page.locator('.kdar-filter summary', { hasText: new RegExp(`^${L.price}$`) })).toBeFocused();
});

test('search "lipstick" finds Sample lipstick', async ({ page }) => {
  await page.goto('/?s=lipstick&post_type=product');
  await expect(page.locator('.kdar-banner')).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/lipstick/i);
  await expect(card(page, 'Sample lipstick')).toBeVisible();
  await expect(cards(page)).toHaveCount(1);
});

test('shop, category and search pages carry the banner; categories end with the next band', async ({ page }) => {
  await page.goto('/shop/');
  await expect(page.locator('.kdar-banner')).toHaveCount(1);
  await expect(page.locator('.kdar-next')).toHaveCount(0);
  await page.goto('/product-category/perfumes/');
  await expect(page.locator('.kdar-banner').getByRole('heading', { level: 1 })).toHaveText(/Perfumes|عطور/);
  const next = page.locator('.kdar-next');
  await expect(next).toHaveCount(1);
  await expect(next.getByText('Next in the house')).toBeVisible();
  await expect(next.getByRole('link')).toHaveAttribute('href', /\/product-category\/cosmetics\/$/);
  await expect(page.locator('.kdar-next__art')).toHaveCount(1);
  await page.goto('/product-category/cosmetics/');
  await expect(page.locator('.kdar-next').getByRole('link')).toHaveAttribute('href', /\/product-category\/gifts\/$/);
});

test('other pages no longer carry the interim banner', async ({ page }) => {
  await page.goto('/sample-page/');
  await expect(page.locator('.kdar-banner')).toHaveCount(0);
});

for (const width of [390, 768, 1440]) {
  test(`shop has no horizontal scroll at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/shop/');
    await expect(cards(page)).toHaveCount(6);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over).toBeLessThanOrEqual(0);
    const cols = await page.evaluate(() => getComputedStyle(document.querySelector('.kdar-shop-grid .wc-block-product-template')!).gridTemplateColumns.split(' ').length);
    expect(cols).toBe(width > 960 ? 4 : 2);
  });
}
