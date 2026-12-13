import { test, expect as baseExpect, Page, Locator } from '@playwright/test';

// Playground's PHP is slow: a filter change takes a few seconds to come back.
const expect = baseExpect.configure({ timeout: 45_000 });

// Every product, with the filter bar. LISTING is the search listing (WooCommerce adds "Relevance" to its sort there);
// SHOP is /shop/ ("Explore" in the menu), where the sort offers the store's seven options.
const LISTING = '/?s=&post_type=product';
const SHOP = '/shop/';
const cards = (page: Page) => page.locator('.kdar-shop-grid .wc-block-product');
// Filter names and terms are store data in the site's language (owner copy document): Occasion "Evening" is only on the variable perfume.
const isAr = () => test.info().project.name === 'ar';
const OCC = () => (isAr() ? 'المناسبة' : 'Occasion');
const EVENING = () => (isAr() ? 'مسائي' : 'Evening');
const CLEAR = () => (isAr() ? 'مسح الكل' : 'Clear all');
const card = (page: Page, name: string) => cards(page).filter({ has: page.getByRole('heading', { name }) });
const titles = async (page: Page) => (await cards(page).locator('.wp-block-post-title').allTextContents()).map((t) => t.trim());

async function openFilter(page: Page, label: string) {
  const d = page.locator('.kdar-filter', { has: page.locator('summary', { hasText: new RegExp(`^${label}$`) }) });
  await d.locator('summary').click();
  return d;
}

// The sort box (owner, 2026-12-08): "Sort" over the current choice; seven options in this order on /shop/.
const S = () =>
  isAr()
    ? { sort: 'الترتيب', options: ['الافتراضي', 'الأكثر شعبية', 'السعر: من الأقل إلى الأعلى', 'السعر: من الأعلى إلى الأقل', 'أ – ي', 'الأحدث وصولًا', 'نسبة الخصم'] }
    : { sort: 'Sort', options: ['Default', 'Popularity', 'Price: Low to High', 'Price: High to Low', 'A – Z', 'Newest Arrivals', 'Percentage Discount'] };
const sortBox = (page: Page) => page.locator('.kdar-filters__row > .kdar-sort details.kdar-filter');

async function sortBy(page: Page, label: string) {
  const box = sortBox(page);
  await box.locator('summary').click();
  await box.getByRole('button', { name: label, exact: true }).click();
  await expect(box.locator('.kdar-sort__value')).toHaveText(label);
}

test('focusing the price field without editing keeps the grid usable', async ({ page }, info) => {
  await page.goto(SHOP);
  const price = await openFilter(page, L(info).price);
  const input = price.locator('input[type="text"]').first();
  await input.click();
  await input.press('Tab');
  expect(await page.locator('.kdar-shop-grid').first().getAttribute('aria-busy')).not.toBe('true');
});

test('filter by occasion narrows results, shows a chip and the new count', async ({ page }) => {
  await page.goto(LISTING);
  await expect(cards(page)).toHaveCount(7);
  const occ = await openFilter(page, OCC());
  await occ.getByRole('checkbox', { name: EVENING() }).check();
  await expect(cards(page)).toHaveCount(1);
  await expect(card(page, 'Sample perfume variable')).toBeVisible();
  const chips = page.locator('.wc-block-product-filter-removable-chips__item');
  await expect(chips).toHaveCount(1);
  await expect(chips.first()).toContainText(EVENING());
  await expect(page.locator('.kdar-filters__status .woocommerce-result-count')).toHaveText(isAr() ? 'نتيجة واحدة' : '1 Result');
  await page.keyboard.press('Escape'); // close the open dropdown, which can sit over the status row
  await page.getByRole('button', { name: CLEAR() }).click();
  await expect(cards(page)).toHaveCount(7);
  await expect(chips).toHaveCount(0);
});

test('Gender shows Men, Women and Unisex before any product has one; picking one shows the zero-results state', async ({ page }, info) => {
  await page.goto(LISTING);
  await expect(cards(page)).toHaveCount(7);
  const gender = await openFilter(page, L(info).gender);
  const names = isAr() ? ['رجالي', 'نسائي', 'للجنسين'] : ['Men', 'Women', 'Unisex'];
  await expect(gender.getByRole('checkbox')).toHaveCount(3);
  expect((await gender.locator('.wc-block-product-filter-checkbox-list__text').allTextContents()).map((t) => t.trim())).toEqual(names);
  // No sample product has a gender (the owner assigns them later), so any choice matches nothing.
  await gender.getByRole('checkbox', { name: names[0], exact: true }).check();
  await expect(cards(page)).toHaveCount(0);
  await expect(page.locator('.kdar-shop__empty')).toBeVisible();
  await expect(page.locator('.kdar-shop__empty h2')).not.toBeEmpty();
  await expect(page.locator('.wc-block-product-filter-removable-chips__item').first()).toContainText(names[0]);
  // The Gender box stays in the bar with its three options.
  await expect(page.locator('.kdar-filter', { has: page.locator('summary', { hasText: new RegExp(`^${L(info).gender}$`) }) })).toBeVisible();
  await expect(gender.getByRole('checkbox')).toHaveCount(3);
  await page.keyboard.press('Escape');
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

// Filter labels (owner, 2026-12-08): Sort | Category | Fragrance Family | Gender | Occasion | Price. Size is no longer a
// filter (the owner will show size elsewhere); the bar leaves out any attribute that does not exist.
const L = (info: { project: { name: string } }) => (info.project.name === 'ar'
  ? { sort: 'الترتيب', category: 'الفئة', family: 'العائلة العطرية', gender: 'الجنس', occasion: 'المناسبة', price: 'السعر' }
  : { sort: 'Sort', category: 'Category', family: 'Fragrance Family', gender: 'Gender', occasion: 'Occasion', price: 'Price' });
const barLabels = (page: Page) =>
  page.locator('.kdar-filters__row > *').evaluateAll((els) =>
    els
      .filter((e) => getComputedStyle(e).display !== 'none')
      .map((e) => (e.classList.contains('kdar-sort') ? e.querySelector('.kdar-sort__label')!.textContent!.trim() : e.querySelector(':scope > summary')!.textContent!.trim())),
  );

test('filter bar order is Sort, Category, Fragrance Family, Gender, Occasion, Price; no Size', async ({ page }, info) => {
  const l = L(info);
  for (const path of [LISTING, SHOP]) {
    await page.goto(path);
    const labels = await barLabels(page);
    expect(labels, path).toEqual([l.sort, l.category, l.family, l.gender, l.occasion, l.price]);
    for (const gone of ['Size', 'Shade', 'الحجم', 'الدرجة']) expect(labels, path).not.toContain(gone);
  }
  // The phone Filters button and its full-screen panel are gone.
  await expect(page.locator('.kdar-filters__toggle, .kdar-filters__panel, .kdar-filters__done')).toHaveCount(0);
});

test('the bar is a row of equal-height ink boxes on a pale band', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(SHOP);
  const row = page.locator('.kdar-filters__row');
  expect(await row.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(243, 241, 236)'); // Canvas
  const boxes = await page.locator('.kdar-filters__row details.kdar-filter > summary').evaluateAll((els) =>
    els.filter((e) => (e as HTMLElement).offsetParent !== null).map((e) => {
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      return { top: Math.round(r.top), h: Math.round(r.height), border: `${s.borderTopWidth} ${s.borderTopColor}`, radius: s.borderTopLeftRadius };
    }),
  );
  expect(boxes.length).toBe(6);
  for (const b of boxes) expect(b).toEqual({ top: boxes[0].top, h: boxes[0].h, border: '1px rgb(35, 31, 32)', radius: '0px' });
  expect(boxes[0].h).toBeGreaterThanOrEqual(44);
});

test('sort box: "Sort" over the current choice, a white menu of seven options, a check on the chosen one', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(SHOP);
  const box = sortBox(page);
  const sum = box.locator('summary');
  await expect(sum.locator('.kdar-sort__label')).toHaveText(S().sort);
  await expect(sum.locator('.kdar-sort__value')).toHaveText(S().options[0]);
  // Read as one name, "Sort: Default".
  await expect(sum).toHaveAccessibleName(new RegExp(`^${S().sort}\\s*:\\s*${S().options[0]}$`));
  // The label sits above the choice.
  const lb = (await sum.locator('.kdar-sort__label').boundingBox())!;
  const vb = (await sum.locator('.kdar-sort__value').boundingBox())!;
  expect(lb.y + lb.height).toBeLessThanOrEqual(vb.y + 1);
  const menu = box.locator('.kdar-sort__menu');
  await expect(menu).toBeHidden();
  await sum.click();
  await expect(box).toHaveAttribute('open', '');
  await expect(menu).toBeVisible();
  const m = await menu.evaluate((el) => ({ bg: getComputedStyle(el).backgroundColor, shadow: getComputedStyle(el).boxShadow }));
  expect(m.bg).toBe('rgb(255, 255, 255)');
  expect(m.shadow).not.toBe('none');
  // Under the box.
  const sb = (await sum.boundingBox())!;
  const mb = (await menu.boundingBox())!;
  expect(mb.y).toBeGreaterThanOrEqual(sb.y + sb.height);
  const options = menu.locator('.kdar-sort__option');
  expect((await options.allTextContents()).map((t) => t.trim())).toEqual(S().options);
  for (const h of await options.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(44);
  // One check, on the chosen option, at its end (right in English, left in Arabic).
  const current = menu.locator('.kdar-sort__option[aria-current="true"]');
  await expect(current).toHaveCount(1);
  await expect(current).toHaveText(S().options[0]);
  await expect(menu.locator('.kdar-sort__check')).toHaveCount(1);
  const ob = (await current.boundingBox())!;
  const cb = (await current.locator('.kdar-sort__check').boundingBox())!;
  if (isAr()) expect(cb.x + cb.width / 2).toBeLessThan(ob.x + ob.width / 2);
  else expect(cb.x + cb.width / 2).toBeGreaterThan(ob.x + ob.width / 2);
});

test('sort options change the order of the products', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto(SHOP);
  await expect(cards(page)).toHaveCount(7);
  const o = S().options;
  // Price: High to Low: the variable perfume (up to EGP 3,950) first.
  await sortBy(page, o[3]);
  await expect(page).toHaveURL(/orderby=price-desc/);
  await expect(cards(page).first()).toContainText('Sample perfume variable');
  await expect(sortBox(page).locator('.kdar-sort__option[aria-current="true"]')).toHaveText(o[3]);
  // Price: Low to High: the body mist (from EGP 455 on sale) first.
  await sortBy(page, o[2]);
  await expect(cards(page).first()).toContainText('Sample body mist');
  // A - Z: by name.
  await sortBy(page, o[4]);
  await expect(page).toHaveURL(/orderby=title/);
  await expect(cards(page).first()).toContainText('Sample body lotion');
  // Percentage Discount: the body mist's Red at 30% off, then the rich body lotion at 20% off, then the rest (dev seed).
  await sortBy(page, o[6]);
  await expect(page).toHaveURL(/orderby=discount/);
  await expect.poll(async () => (await titles(page)).slice(0, 2)).toEqual(['Sample body mist', 'Sample rich body lotion']);
  await expect(cards(page)).toHaveCount(7);
  // Default: the store's own order (menu order, then name) is also what a visitor gets without choosing.
  await sortBy(page, o[0]);
  await expect(page).toHaveURL(/orderby=menu_order/);
  const byDefault = await titles(page);
  await page.goto(SHOP);
  await expect(cards(page)).toHaveCount(7);
  expect(await titles(page)).toEqual(byDefault);
});

test('search listing: WooCommerce\'s Relevance comes first, then the store\'s sorts (Default is the search order there)', async ({ page }) => {
  await page.goto(LISTING);
  const box = sortBox(page);
  await box.locator('summary').click();
  const opts = (await box.locator('.kdar-sort__option').allTextContents()).map((t) => t.trim());
  expect(opts).toHaveLength(7);
  expect(S().options).not.toContain(opts[0]);
  expect(opts.slice(1)).toEqual(S().options.slice(1));
  await expect(box.locator('.kdar-sort__value')).toHaveText(opts[0]);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the sort box still sorts (WooCommerce\'s ordering form) and keeps the search', async ({ page }) => {
    await page.goto(LISTING);
    const box = sortBox(page);
    await box.locator('summary').click(); // a native <details>
    await expect(box).toHaveAttribute('open', '');
    await box.getByRole('button', { name: S().options[3], exact: true }).click();
    await page.waitForURL(/orderby=price-desc/);
    expect(new URL(page.url()).searchParams.get('post_type')).toBe('product');
    expect(new URL(page.url()).searchParams.has('s')).toBe(true);
    await expect(cards(page).first()).toContainText('Sample perfume variable');
    await expect(sortBox(page).locator('.kdar-sort__value')).toHaveText(S().options[3]);
  });
});

test('result count reads "N Results" under the band, at its start', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(SHOP);
  const count = page.locator('.kdar-filters__status .woocommerce-result-count');
  await expect(count).toHaveText(isAr() ? '7 نتائج' : '7 Results');
  const rb = (await page.locator('.kdar-filters__row').boundingBox())!;
  const cb = (await count.boundingBox())!;
  expect(cb.y).toBeGreaterThanOrEqual(rb.y + rb.height);
  // Start of the line: left in English, right in Arabic.
  if (isAr()) expect(Math.abs(cb.x + cb.width - (rb.x + rb.width))).toBeLessThan(2);
  else expect(Math.abs(cb.x - rb.x)).toBeLessThan(2);
});

// Every pressable thing at least 44 x 44 (a checkbox counts by its label, its hit area).
const small = async (root: Locator) =>
  root.locator('button, summary, select, a, label, input').evaluateAll((els) => {
    const out: string[] = [];
    for (const el of els as HTMLElement[]) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
      const target = el.matches('input[type=checkbox]') && el.closest('label') ? (el.closest('label') as HTMLElement) : el;
      const t = target.getBoundingClientRect();
      if (t.width < 43.5 || t.height < 43.5) out.push(`${el.tagName.toLowerCase()}.${el.className} ${Math.round(t.width)}x${Math.round(t.height)}`);
    }
    return out;
  });

test('phone: the same row of boxes scrolls sideways; boxes and menu rows are 44px; an open menu is fully on screen', async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(LISTING);
  await expect(cards(page)).toHaveCount(7);
  const row = page.locator('.kdar-filters__row');
  expect(await row.evaluate((el) => ({ wrap: getComputedStyle(el).flexWrap, x: getComputedStyle(el).overflowX, scrolls: el.scrollWidth > el.clientWidth }))).toEqual({ wrap: 'nowrap', x: 'auto', scrolls: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  // One line of boxes, each at least 44px tall.
  const tops = await row.locator('details.kdar-filter > summary').evaluateAll((els) => els.filter((e) => (e as HTMLElement).offsetParent !== null).map((e) => [Math.round(e.getBoundingClientRect().top), e.getBoundingClientRect().height]));
  expect(tops.length).toBe(6);
  for (const [top, h] of tops) {
    expect(top).toBe(tops[0][0]);
    expect(h).toBeGreaterThanOrEqual(44);
  }
  // Open every box in turn, the off-screen ones too: its menu is not clipped by the row, stays inside the screen, and
  // every row in it is finger-sized.
  const boxes = row.locator('details.kdar-filter');
  const n = await boxes.count();
  for (let i = 0; i < n; i++) {
    const d = boxes.nth(i);
    if (!(await d.isVisible())) continue;
    await d.locator(':scope > summary').click();
    await expect(d).toHaveAttribute('open', '');
    const menu = d.locator(':scope > :not(summary)');
    await expect(menu).toBeVisible();
    const fit = await menu.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const first = el.querySelector('button, label, input') as HTMLElement | null;
      const f = (first || el).getBoundingClientRect();
      const hit = document.elementFromPoint(f.left + Math.min(f.width / 2, 20), f.top + f.height / 2);
      return {
        inside: r.left >= 0 && r.top >= 0 && r.right <= document.documentElement.clientWidth && r.bottom <= window.innerHeight,
        onTop: !!hit && el.contains(hit),
      };
    });
    expect(fit, `menu ${i}`).toEqual({ inside: true, onTop: true });
    expect(await small(menu), `menu ${i}`).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(d).not.toHaveAttribute('open', '');
    await expect(d.locator(':scope > summary')).toBeFocused();
  }
});

test('phone: chips and Clear all are finger-sized with a filter applied', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?s=&post_type=product&filter_occasion=evening&query_type_occasion=or');
  await expect(cards(page)).toHaveCount(1);
  const status = page.locator('.kdar-filters__status');
  await expect(status.locator('.wc-block-product-filter-removable-chips__item')).toHaveCount(1);
  await expect(status.getByRole('button', { name: CLEAR() })).toBeVisible();
  expect(await small(status)).toEqual([]);
  expect(await small(page.locator('.kdar-filters__row'))).toEqual([]);
  // The card's category link has a 44 x 44 hit area too.
  expect(await small(cards(page).first().locator('.kdar-card__kind'))).toEqual([]);
});

test('keyboard: Enter or Space opens a box, arrows and Tab move, Escape closes and returns focus', async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(SHOP);
  await expect(cards(page)).toHaveCount(7);
  const box = sortBox(page);
  const sum = box.locator('summary');
  const options = box.locator('.kdar-sort__option');
  await sum.focus();
  await page.keyboard.press('Enter');
  await expect(box).toHaveAttribute('open', '');
  await page.keyboard.press('ArrowDown');
  await expect(options.nth(0)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(options.nth(1)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(options.nth(0)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(sum).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(options.nth(0)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(box).not.toHaveAttribute('open', '');
  await expect(sum).toBeFocused();
  // Space opens a filter; Tab and the arrows move through its options; Escape closes it and returns to its box.
  const cat = page.locator('.kdar-filter', { has: page.locator('summary', { hasText: new RegExp(`^${L(info).category}$`) }) });
  const catSum = cat.locator(':scope > summary');
  await catSum.focus();
  await page.keyboard.press('Space');
  await expect(cat).toHaveAttribute('open', '');
  await page.keyboard.press('Tab');
  await expect(cat.getByRole('checkbox').nth(0)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(cat.getByRole('checkbox').nth(1)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(cat).not.toHaveAttribute('open', '');
  await expect(catSum).toBeFocused();
  // Tabbing away closes an open box.
  await page.keyboard.press('Space');
  await expect(cat).toHaveAttribute('open', '');
  await page.keyboard.press('Shift+Tab');
  await expect(cat).not.toHaveAttribute('open', '');
  // Enter on an option sorts.
  await sum.focus();
  await page.keyboard.press('Enter');
  await options.filter({ hasText: S().options[3] }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/orderby=price-desc/);
  await expect(cards(page).first()).toContainText('Sample perfume variable');
  await expect(sum).toBeFocused();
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

test('desktop dropdown opens one at a time, a click outside or Escape closes it', async ({ page }, info) => {
  const l = L(info);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(LISTING);
  const first = await openFilter(page, l.category);
  await expect(first).toHaveAttribute('open', '');
  await openFilter(page, l.price);
  await expect(first).not.toHaveAttribute('open', '');
  await page.locator('h1').first().click();
  await expect(page.locator('.kdar-filter[open]')).toHaveCount(0);
  await openFilter(page, l.price);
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
  await page.goto('/?s=&post_type=product&filter_occasion=evening&query_type_occasion=or');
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
