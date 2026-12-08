import { test, expect as baseExpect, Page } from '@playwright/test';

// Playground's PHP is slow: a filter change takes a few seconds to come back.
const expect = baseExpect.configure({ timeout: 45_000 });

// Every product with the filter bar: /shop/ is sectioned by category and has no filters, so the filter tests use the search listing.
const LISTING = '/?s=&post_type=product';
const cards = (page: Page) => page.locator('.kdar-shop-grid .wc-block-product');
// Filter names and terms are store data in the site's language (owner copy document): Occasion "Evening" is only on the variable perfume.
const isAr = () => test.info().project.name === 'ar';
const OCC = () => (isAr() ? 'المناسبة' : 'Occasion');
const EVENING = () => (isAr() ? 'مسائي' : 'Evening');
const CLEAR = () => (isAr() ? 'مسح الكل' : 'Clear all');
const SHOW = () => (isAr() ? 'عرض النتائج' : 'Show results');
const card = (page: Page, name: string) => cards(page).filter({ has: page.getByRole('heading', { name }) });

async function openFilter(page: Page, label: string) {
  const d = page.locator('.kdar-filter', { has: page.locator('summary', { hasText: new RegExp(`^${label}$`) }) });
  await d.locator('summary').click();
  return d;
}

test('filter by size narrows results and shows a chip', async ({ page }, info) => {
  await page.goto(LISTING);
  await expect(cards(page)).toHaveCount(7);
  const size = await openFilter(page, L(info).size);
  await size.getByRole('checkbox', { name: '50 ml' }).check();
  await expect(cards(page)).toHaveCount(1);
  await expect(card(page, 'Sample perfume variable')).toBeVisible();
  const chips = page.locator('.wc-block-product-filter-removable-chips__item');
  await expect(chips).toHaveCount(1);
  await expect(chips.first()).toContainText('50 ml');
  await page.keyboard.press('Escape'); // close the open dropdown, which can sit over the status row
  await page.getByRole('button', { name: CLEAR() }).click();
  await expect(cards(page)).toHaveCount(7);
  await expect(chips).toHaveCount(0);
});

test('zero results state', async ({ page }) => {
  // Reached by URL on purpose: the filter UI hides options that cannot match the current selection (a correct
  // WooCommerce behaviour), so no click path leads to an empty result; the URL is what the filters produce.
  // Size 50 ml is only on the variable perfume, which costs under EGP 5,000: together nothing matches.
  await page.goto('/?s=&post_type=product&filter_size=50-ml&query_type_size=or&min_price=5000&max_price=9999');
  await expect(cards(page)).toHaveCount(0);
  await expect(page.locator('.kdar-shop__empty')).toBeVisible();
  await expect(page.locator('.kdar-shop__empty h2')).not.toBeEmpty();
  await expect(page.locator('.wc-block-product-filter-removable-chips__item').first()).toBeVisible();
  const clear = page.getByRole('button', { name: CLEAR() });
  await expect(clear).toBeVisible();
  await clear.click();
  await expect(cards(page)).toHaveCount(7);
  await expect(page.locator('.kdar-shop__empty')).toHaveCount(0);
});

test('card buttons follow stock and type', async ({ page }) => {
  await page.goto(LISTING);
  await expect(cards(page)).toHaveCount(7);
  await expect(card(page, 'Sample perfume simple').getByRole('button', { name: /add to bag|أضف إلى الحقيبة/i })).toBeVisible();
  await expect(card(page, 'Sample perfume variable').getByRole('link').filter({ hasText: /select options|تحديد أحد الخيارات/i })).toBeVisible();
  const sold = card(page, 'Sample sold out');
  await expect(sold.locator('.kdar-soldout')).toHaveText(/^(Out of Stock|غير متوفر)$/);
  await expect(sold.locator('button:enabled, a.add_to_cart_button, a.product_type_simple')).toHaveCount(0);
  await expect(sold.getByRole('button', { name: /^(Out of Stock|غير متوفر)$/ })).toBeDisabled();
});

test('prices show EGP', async ({ page }, info) => {
  await page.goto(LISTING);
  const price = (await cards(page).first().locator('.wc-block-components-product-price').innerText()).trim();
  if (info.project.name === 'ar') expect(price).toContain('ج.م');
  else {
    expect(price).toMatch(/EGP\s?[\d,]+/);
    expect(price).not.toMatch(/\.\d\d/); // no decimals
  }
});

test('product images are brand placeholders, not the WooCommerce grey picture', async ({ page }) => {
  await page.goto(LISTING);
  await expect(cards(page)).toHaveCount(7);
  await expect(page.locator('.kdar-shop-grid img.woocommerce-placeholder, .kdar-shop-grid img[src*="placeholder"]')).toHaveCount(0);
  const first = cards(page).first().locator('.wc-block-components-product-image');
  // The "Photo goes here" sign is for staff only (2026-12-07); visitors see the pattern alone.
  await expect(first.locator('.kdar-slot__sign')).toHaveCount(0);
  expect(await first.locator('.kdar-slot__art').evaluate((el) => getComputedStyle(el, '::before').maskImage)).toContain('pattern-tile.svg');
  // Stage colour (#eeebe5), not the blue-grey of WooCommerce's placeholder.
  expect(await first.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(238, 235, 229)');
});

test('cards show type line, name, price and button, and no tag on the photo', async ({ page }) => {
  await page.goto(LISTING);
  const c = card(page, 'Sample perfume simple');
  await expect(page.locator('.kdar-card__tag')).toHaveCount(0); // owner, 2026-12-01
  await expect(c.locator('.kdar-card__kind')).not.toBeEmpty();
  await expect(c.locator('.wc-block-components-product-price')).toBeVisible();
});

// Filter labels come from the owner's copy document (Category | Fragrance Family | Occasion | Size | Price). Fragrance Family and
// Occasion exist once the attributes are seeded (Task 11); the bar leaves out any attribute that does not exist yet.
const L = (info: { project: { name: string } }) => (info.project.name === 'ar'
  ? { category: 'الفئة', family: 'العائلة العطرية', occasion: 'المناسبة', size: 'الحجم', price: 'السعر' }
  : { category: 'Category', family: 'Fragrance Family', occasion: 'Occasion', size: 'Size', price: 'Price' });
const canonical = (l: ReturnType<typeof L>) => [l.category, l.family, l.occasion, l.size, l.price];

test('filter bar order is Category, Fragrance Family, Occasion, Size, Price, Sort', async ({ page }, info) => {
  const l = L(info);
  await page.goto(LISTING);
  const labels = await page
    .locator('.kdar-filters__panel > .kdar-filter > summary, .kdar-filters__panel .woocommerce-ordering select')
    .evaluateAll((els) => els.map((e) => (e.tagName === 'SUMMARY' ? e.textContent!.trim() : 'Sort')));
  expect(labels).toEqual([...canonical(l).filter((x) => labels.includes(x)), 'Sort']);
  for (const must of [l.category, l.size, l.price]) expect(labels).toContain(must);
  for (const gone of ['Gender', 'Shade', 'الجنس', 'الدرجة']) expect(labels).not.toContain(gone);
});

test('sort options are New Arrivals, Price: Low to High, Price: High to Low', async ({ page }, info) => {
  await page.goto(LISTING);
  const opts = await page.locator('.woocommerce-ordering select option').allTextContents();
  // LISTING is a search URL, where WooCommerce adds its own "Relevance" first; the document's three follow.
  expect(opts.map((o) => o.trim()).filter((o) => !/^(Relevance|الأكثر صلة|الصلة|الملاءمة)$/.test(o))).toEqual(info.project.name === 'ar'
    ? ['وصل حديثًا', 'السعر: من الأقل إلى الأعلى', 'السعر: من الأعلى إلى الأقل']
    : ['New Arrivals', 'Price: Low to High', 'Price: High to Low']);
});

test('phone filter button opens the panel', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(LISTING);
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
  // Choosing a filter works inside the panel, and the panel stays open.
  await panel.locator('summary', { hasText: new RegExp(`^${L(info).size}$`) }).click();
  await panel.getByRole('checkbox', { name: '50 ml' }).check();
  await expect(cards(page)).toHaveCount(1);
  await expect(panel).toBeVisible();
  // Escape closes and focus returns to the button.
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(toggle).toBeFocused();
  // The chip stays visible outside the panel.
  await expect(page.locator('.wc-block-product-filter-removable-chips__item')).toHaveCount(1);
  // Show results closes it too.
  await toggle.click();
  await panel.getByRole('button', { name: SHOW() }).click();
  await expect(panel).toBeHidden();
});

test('phone panel keeps focus inside: Tab and Shift+Tab wrap', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(LISTING);
  await page.locator('.kdar-filters__toggle').click();
  const panel = page.locator('.kdar-filters__panel');
  const close = panel.locator('.kdar-filters__close');
  const done = panel.locator('.kdar-filters__done');
  await expect(close).toBeFocused();
  const inside = () => page.evaluate(() => !!document.activeElement?.closest('.kdar-filters__panel'));
  // Shift+Tab from Close wraps to the last control (Show results).
  await page.keyboard.press('Shift+Tab');
  await expect(done).toBeFocused();
  // Tab from the last control wraps to Close.
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  // Walk through every control in both directions: focus never leaves the dialog.
  const count = await panel.locator('summary, select, button').count();
  for (let i = 0; i < count + 2; i++) {
    await page.keyboard.press('Tab');
    expect(await inside()).toBe(true);
  }
  for (let i = 0; i < count + 2; i++) {
    await page.keyboard.press('Shift+Tab');
    expect(await inside()).toBe(true);
  }
});

test('phone controls are finger-sized (44 x 44) with a filter applied', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?s=&post_type=product&filter_size=50-ml&query_type_size=or');
  await expect(cards(page)).toHaveCount(1);
  const toggle = page.locator('.kdar-filters__toggle');
  await toggle.click();
  const panel = page.locator('.kdar-filters__panel');
  // Open every dropdown so all their controls are on screen.
  for (const sum of await panel.locator('summary').all()) {
    if (await sum.isVisible()) await sum.click();
  }
  const small = async (root: ReturnType<Page['locator']>) =>
    root.locator('button, summary, select, a, label, input').evaluateAll((els) => {
      const out: string[] = [];
      for (const el of els as HTMLElement[]) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
        // A checkbox is operated through its label, which is its hit area.
        const target = el.matches('input[type=checkbox]') && el.closest('label') ? (el.closest('label') as HTMLElement) : el;
        const t = target.getBoundingClientRect();
        if (t.width < 43.5 || t.height < 43.5) out.push(`${el.tagName.toLowerCase()}.${el.className} ${Math.round(t.width)}x${Math.round(t.height)}`);
      }
      return out;
    });
  expect(await small(panel)).toEqual([]);
  // Chips and Clear all sit outside the panel.
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  const status = page.locator('.kdar-filters__status');
  await expect(status.locator('.wc-block-product-filter-removable-chips__item')).toHaveCount(1);
  await expect(status.getByRole('button', { name: CLEAR() })).toBeVisible();
  expect(await small(status)).toEqual([]);
  expect(await small(toggle)).toEqual([]);
  // The card's category link has a 44 x 44 hit area too.
  expect(await small(cards(page).first().locator('.kdar-card__kind'))).toEqual([]);
});

test('pagination links are finger-sized on a phone', async ({ page }, info) => {
  test.setTimeout(240_000); // admin REST calls are slow on Playground
  // The shop has six products and one page, so build a page whose grid shows two at a time.
  const login = await page.request.post('/wp-login.php', { form: { log: 'admin', pwd: 'password', 'wp-submit': 'Log In' } });
  expect(login.ok()).toBe(true);
  await page.goto('/wp-admin/');
  const nonce = await (await page.request.get('/wp-admin/admin-ajax.php?action=rest-nonce')).text();
  const query =
    '{"perPage":2,"pages":0,"offset":0,"postType":"product","order":"desc","orderBy":"date","search":"","exclude":[],"inherit":false,"taxQuery":{},"isProductCollectionBlock":true,"featured":false,"woocommerceOnSale":false,"woocommerceStockStatus":["instock","outofstock","onbackorder"],"woocommerceAttributes":[],"woocommerceHandPickedProducts":[],"filterable":false,"relatedBy":{"categories":true,"tags":true}}';
  const content = `<!-- wp:woocommerce/product-collection {"queryId":9,"query":${query},"tagName":"div","displayLayout":{"type":"flex","columns":2,"shrinkColumns":true},"dimensions":{"widthType":"fill"},"queryContextIncludes":["collection"],"className":"kdar-shop-grid"} -->
<div class="wp-block-woocommerce-product-collection kdar-shop-grid"><!-- wp:woocommerce/product-template -->
<!-- wp:post-title {"level":3,"isLink":true} /-->
<!-- /wp:woocommerce/product-template -->
<!-- wp:query-pagination {"layout":{"type":"flex","justifyContent":"center"}} -->
<!-- wp:query-pagination-previous /-->
<!-- wp:query-pagination-numbers /-->
<!-- wp:query-pagination-next /-->
<!-- /wp:query-pagination --></div>
<!-- /wp:woocommerce/product-collection -->`;
  const slug = `paging-test-${info.project.name}`;
  const res = await page.request.post('/wp-json/wp/v2/pages', { headers: { 'X-WP-Nonce': nonce }, data: { title: 'Paging test', slug, status: 'publish', content } });
  expect(res.ok(), await res.text()).toBe(true);
  const pageId = (await res.json()).id;
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/${slug}/`);
    const links = page.locator('.kdar-shop-grid .wp-block-query-pagination a');
    await expect(links.first()).toBeVisible();
    const sizes = await links.evaluateAll((els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect();
        return [Math.round(r.width), Math.round(r.height)];
      }),
    );
    expect(sizes.length).toBeGreaterThan(0);
    for (const [w, h] of sizes) {
      expect(w).toBeGreaterThanOrEqual(44);
      expect(h).toBeGreaterThanOrEqual(44);
    }
  } finally {
    // The test page never outlives the test.
    await page.request.delete(`/wp-json/wp/v2/pages/${pageId}?force=true`, { headers: { 'X-WP-Nonce': nonce } });
  }
});

test('disclosure chevron points down when closed and up when open, in both directions', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(LISTING);
  const sum = page.locator('.kdar-filter > summary').first();
  const chev = () =>
    sum.evaluate((el) => {
      const s = getComputedStyle(el, '::after');
      return { transform: s.transform, right: s.borderRightWidth, bottom: s.borderBottomWidth, left: s.borderLeftWidth, top: s.borderTopWidth };
    });
  // The same values on en and ar: a square with right and bottom borders turned 45 degrees is a down chevron.
  const closed = await chev();
  expect([closed.right, closed.bottom, closed.left, closed.top]).toEqual(['1px', '1px', '0px', '0px']);
  expect(closed.transform).toBe('matrix(0.707107, 0.707107, -0.707107, 0.707107, 0, -2)');
  await sum.click();
  await expect(sum.locator('xpath=..')).toHaveAttribute('open', '');
  // Poll through the 0.2 s transition.
  await expect.poll(async () => (await chev()).transform).toBe('matrix(-0.707107, -0.707107, 0.707107, -0.707107, 0, 1)');
});

test('desktop dropdown opens one at a time and Escape closes it', async ({ page }, info) => {
  const l = L(info);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(LISTING);
  await expect(page.locator('.kdar-filters__toggle')).toBeHidden();
  const first = await openFilter(page, l.category);
  await expect(first).toHaveAttribute('open', '');
  await openFilter(page, l.price);
  await expect(first).not.toHaveAttribute('open', '');
  await page.keyboard.press('Escape');
  await expect(page.locator('.kdar-filter[open]')).toHaveCount(0);
  await expect(page.locator('.kdar-filter summary', { hasText: new RegExp(`^${l.price}$`) })).toBeFocused();
});

test('search "mist" finds Sample body mist', async ({ page }) => {
  await page.goto('/?s=mist&post_type=product');
  await expect(page.locator('.kdar-banner')).toHaveCount(0); // DW63
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/mist/i);
  await expect(card(page, 'Sample body mist')).toBeVisible();
  await expect(cards(page)).toHaveCount(1);
});

test('only Perfumes carries a banner (DW63); categories end with the next band', async ({ page }) => {
  await page.goto('/shop/');
  await expect(page.locator('.kdar-banner')).toHaveCount(0);
  await expect(page.locator('.kdar-next')).toHaveCount(0);
  await page.goto('/product-category/perfumes/');
  await expect(page.locator('.kdar-banner').getByRole('heading', { level: 1 })).toHaveText(/Fragrances|عطور/);
  const next = page.locator('.kdar-next');
  await expect(next).toHaveCount(1);
  await expect(next.getByText('Next in the house')).toBeVisible();
  await expect(next.getByRole('link')).toHaveAttribute('href', /\/product-category\/body-mists\/$/);
  await expect(page.locator('.kdar-next__art')).toHaveCount(1);
  await page.goto('/product-category/body-lotions/');
  await expect(page.locator('.kdar-next').getByRole('link')).toHaveAttribute('href', /\/shop\/$/); // the chain ends at the Shop
});

test('other pages no longer carry the interim banner', async ({ page }) => {
  await page.goto('/sample-page/');
  await expect(page.locator('.kdar-banner')).toHaveCount(0);
});

for (const width of [390, 768, 1440]) {
  test(`shop has no horizontal scroll at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/shop/');
    await expect(cards(page)).toHaveCount(7);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over).toBeLessThanOrEqual(0);
    const cols = await page.evaluate(() => getComputedStyle(document.querySelector('.kdar-shop-grid .wc-block-product-template')!).gridTemplateColumns.split(' ').length);
    expect(cols).toBe(width > 960 ? 4 : 2);
  });
}

test('every focusable link and button in a product card has an accessible name', async ({ page }) => {
  await page.goto('/shop/');
  await expect(cards(page)).toHaveCount(7);
  for (const c of await cards(page).all()) {
    // Links that are hidden from assistive technology and out of the tab order (tabindex -1) are not focusable.
    const focusable = c.locator('a[href]:not([tabindex="-1"]), button:not([tabindex="-1"])').filter({ visible: true });
    const n = await focusable.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) await expect(focusable.nth(i)).toHaveAccessibleName(/\S/);
    // The picture link is not a second stop in the tab order: the title names the product.
    await expect(c.locator('.wc-block-components-product-image a')).toHaveAttribute('tabindex', '-1');
    await expect(c.locator('.wc-block-components-product-image a')).toHaveAttribute('aria-hidden', 'true');
  }
});

test('Clear all is a real button, reachable by Tab and operated with Enter, on a phone too', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?s=&post_type=product&filter_size=50-ml&query_type_size=or');
  await expect(cards(page)).toHaveCount(1);
  const clear = page.locator('.kdar-filters__status').getByRole('button', { name: CLEAR() });
  await expect(clear).toBeVisible();
  expect(await clear.evaluate((el) => el.tagName)).toBe('BUTTON');
  // The chip's remove button comes first in the status row; Tab reaches Clear all next.
  await page.locator('.kdar-filters__status .wc-block-product-filter-removable-chips__remove').focus();
  await page.keyboard.press('Tab');
  await expect(clear).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(cards(page)).toHaveCount(7);
});
