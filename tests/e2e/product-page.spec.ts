import { test as base, expect as baseExpect, type Page } from '@playwright/test';

// Product page laid out like a fine-fragrance house page (spec docs/superpowers/specs/2026-12-13-product-page-layout-design.md):
// photos left with the detail sections under them, the details column right; one column on phones.
const test = base;
const expect = baseExpect.configure({ timeout: 25_000 });
const SIMPLE = '/product/sample-perfume-simple/';
const isAr = (info: { project: { name: string } }) => info.project.name === 'ar';

let nonce = '';
async function login(page: Page) {
  await page.goto('/wp-login.php');
  await page.fill('#user_login', 'admin');
  await page.fill('#user_pass', 'password');
  // Wait for the login to land, or the nonce below is issued to a logged-out visitor and every write is refused.
  await Promise.all([page.waitForURL(/\/wp-admin\//), page.click('#wp-submit')]);
  await page.goto('/wp-admin/admin-ajax.php?action=rest-nonce');
  nonce = (await page.locator('body').innerText()).trim();
}
async function api(page: Page, method: string, path: string, body?: unknown) {
  return page.evaluate(
    async ([m, u, b, n]) => {
      const r = await fetch(u as string, { method: m as string, headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': n as string }, body: b ? JSON.stringify(b) : undefined });
      return { ok: r.ok, status: r.status, json: await r.json() };
    },
    [method, path, body ?? null, nonce]
  ).then((r) => {
    // A refused write must fail here, not later as a page that "didn't change".
    if (!r.ok) throw new Error(`${method} ${path} → ${r.status}: ${JSON.stringify(r.json).slice(0, 300)}`);
    return r.json;
  });
}
const box = async (page: Page, sel: string) => (await page.locator(sel).first().boundingBox({ timeout: 15_000 }))!;

test.describe('product page layout and copy', () => {
  test.describe.configure({ mode: 'serial' });
  let original: { id: number; attributes: unknown[]; description: string; short_description: string } | null = null;
  const attr = (name: string, options: string[]) => ({ id: 0, name, visible: true, variation: false, options });

  test.beforeAll(async ({ browser }, info) => {
    const page = await (await browser.newContext({ baseURL: info.project.use.baseURL })).newPage();
    await login(page);
    const found = (await api(page, 'GET', '/wp-json/wc/v3/products?sku=KD-SAMPLE-PERFUME')) as Array<{ id: number; attributes: unknown[]; description: string; short_description: string }>;
    original = { id: found[0].id, attributes: found[0].attributes, description: found[0].description, short_description: found[0].short_description };
    await api(page, 'PUT', `/wp-json/wc/v3/products/${original.id}`, {
      short_description: 'A calm woody signature.',
      description: '<p>Soft cedar and warm musk.</p>',
      attributes: [...(original.attributes as object[]), attr('Top Notes', ['Bergamot']), attr('How to Use', ['Two sprays on the neck.'])],
    });
    await page.context().close();
  });

  test.afterAll(async ({ browser }, info) => {
    if (!original) return;
    const page = await (await browser.newContext({ baseURL: info.project.use.baseURL })).newPage();
    await login(page);
    await api(page, 'PUT', `/wp-json/wc/v3/products/${original.id}`, { description: original.description, short_description: original.short_description, attributes: original.attributes });
    await page.context().close();
  });

  test('desktop order: photos left, sections under them, details right', async ({ page }, info) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(SIMPLE);
    const g = await box(page, '.kdar-product__gallery');
    const i = await box(page, '.kdar-product__info');
    const d = await box(page, '.kdar-product__accordion');
    if (isAr(info)) expect(g.x).toBeGreaterThan(i.x);
    else expect(g.x).toBeLessThan(i.x);
    expect(d.y).toBeGreaterThanOrEqual(g.y + g.height - 1);
    expect(Math.abs(d.x - g.x)).toBeLessThan(2);
    // The details column, top to bottom.
    const order = ['h1', '.kdar-product__family', '.kdar-product__tagline', '.wc-block-components-product-price', '.wc-block-components-quantity-selector', '.wc-block-components-product-button__button'];
    const ys: number[] = [];
    for (const sel of order) ys.push((await box(page, `.kdar-product__info ${sel}`)).y);
    for (let k = 1; k < ys.length; k++) expect(ys[k], order[k]).toBeGreaterThan(ys[k - 1]);
    await expect(page.locator('.kdar-product__family')).toHaveText(isAr(info) ? 'خشبي' : 'Woody');
    await expect(page.locator('.kdar-product__tagline')).toHaveText('A calm woody signature.');
    // Add to Bag runs the full width of the details column.
    const btn = await box(page, '.kdar-product__info .wc-block-components-product-button__button');
    expect(btn.width).toBeGreaterThan(i.width - 2);
  });

  test('phone order: photos, details, sections; no sideways scroll', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(SIMPLE);
    const g = await box(page, '.kdar-product__gallery');
    const i = await box(page, '.kdar-product__info');
    const d = await box(page, '.kdar-product__accordion');
    expect(i.y).toBeGreaterThan(g.y);
    expect(d.y).toBeGreaterThan(i.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('Product Overview holds the description and How to wear', async ({ page }, info) => {
    const ar = isAr(info);
    await page.goto(SIMPLE);
    const heads = (await page.locator('.kdar-product .kdar-accordion > summary').allTextContents()).map((h) => h.trim());
    expect(heads).toEqual(ar ? ['نظرة عامة', 'النوتات العطرية', 'الحجم'] : ['Product Overview', 'Fragrance Notes', 'Size']);
    const first = page.locator('.kdar-product .kdar-accordion').first();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.kdar-accordion__body')).toContainText('Soft cedar and warm musk.');
    await expect(first.locator('.kdar-product__how')).toHaveText(`${ar ? 'طريقة الاستخدام:' : 'How to wear:'} Two sprays on the neck.`);
  });

  test('overview from how-to only', async ({ page }, info) => {
    const ar = isAr(info);
    await login(page);
    await api(page, 'PUT', `/wp-json/wc/v3/products/${original!.id}`, { description: '' });
    await page.goto(SIMPLE);
    const first = page.locator('.kdar-product .kdar-accordion').first();
    await expect(first.locator('summary')).toHaveText(ar ? 'نظرة عامة' : 'Product Overview');
    await expect(first.locator('.kdar-accordion__body')).toHaveText(`${ar ? 'طريقة الاستخدام:' : 'How to wear:'} Two sprays on the neck.`);
  });
});

// One photo at a time with arrows, thumbnails and an enlarge button (assets/js/product-gallery.js). The seed puts three
// photos in the media library (dev/seed.php kdar_seed_test_photos); these tests attach them for their own run only.
test.describe('product photo gallery', () => {
  test.describe.configure({ mode: 'serial' });
  const TWO = '/product/sample-sold-out/';
  const ONE = '/product/sample-body-mist/';
  const ids: Record<string, number> = {};

  async function setPhotos(page: Page, photos: Record<string, number[]>) {
    for (const [sku, list] of Object.entries(photos)) {
      if (!ids[sku]) ids[sku] = ((await api(page, 'GET', `/wp-json/wc/v3/products?sku=${sku}`)) as Array<{ id: number }>)[0].id;
      await api(page, 'PUT', `/wp-json/wc/v3/products/${ids[sku]}`, { images: list.map((id) => ({ id })) });
    }
  }

  test.beforeAll(async ({ browser }, info) => {
    test.setTimeout(300_000);
    const page = await (await browser.newContext({ baseURL: info.project.use.baseURL })).newPage();
    await login(page);
    const media = (await api(page, 'GET', '/wp-json/wp/v2/media?search=kdar-seed-photo&per_page=10')) as Array<{ id: number; title: { rendered: string } }>;
    const photo = (n: number) => {
      const found = media.find((m) => m.title.rendered === `kdar-seed-photo-${n}`);
      if (!found) throw new Error(`seed photo kdar-seed-photo-${n} missing (dev/seed.php kdar_seed_test_photos); media: ${JSON.stringify(media).slice(0, 300)}`);
      return found.id;
    };
    await setPhotos(page, { 'KD-SAMPLE-SOLDOUT': [photo(1), photo(2)], 'KD-SAMPLE-LIPSTICK': [photo(3)] });
    await page.context().close();
  });

  test.afterAll(async ({ browser }, info) => {
    test.setTimeout(300_000);
    const page = await (await browser.newContext({ baseURL: info.project.use.baseURL })).newPage();
    await login(page);
    await setPhotos(page, { 'KD-SAMPLE-SOLDOUT': [], 'KD-SAMPLE-LIPSTICK': [] });
    await page.context().close();
  });

  test('two photos: arrows, thumbnails and arrow keys move one photo at a time', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(TWO);
    const g = page.locator('.kdar-product__gallery');
    const media = g.locator('.kdar-product__media');
    await expect(media).toHaveAttribute('role', 'region');
    const thumbs = g.locator('.kdar-gallery__thumbs button.kdar-gallery__thumb');
    await expect(thumbs).toHaveCount(2);
    await expect(thumbs.nth(0)).toHaveAccessibleName('Photo 1 of 2');
    await expect(thumbs.nth(0)).toHaveAttribute('aria-current', 'true');
    const prev = g.getByRole('button', { name: 'Previous photo' });
    const next = g.getByRole('button', { name: 'Next photo' });
    await expect(prev).toBeDisabled();
    // Only one photo shows in the frame.
    const shown = await media.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return [...el.querySelectorAll('img')].filter((img) => { const b = img.getBoundingClientRect(); return b.left >= r.left - 1 && b.right <= r.right + 1; }).length;
    });
    expect(shown).toBe(1);
    await next.click();
    await expect(thumbs.nth(1)).toHaveAttribute('aria-current', 'true');
    await expect(thumbs.nth(0)).not.toHaveAttribute('aria-current', 'true');
    await expect(next).toBeDisabled();
    await thumbs.nth(0).click();
    await expect(thumbs.nth(0)).toHaveAttribute('aria-current', 'true');
    await media.focus();
    await page.keyboard.press('ArrowRight');
    await expect(thumbs.nth(1)).toHaveAttribute('aria-current', 'true');
  });

  test('keyboard: focus stays on the arrow that reaches the last photo', async ({ page }) => {
    await page.goto(TWO);
    const g = page.locator('.kdar-product__gallery');
    const next = g.getByRole('button', { name: 'Next photo' });
    await expect(g.locator('.kdar-gallery__thumb')).toHaveCount(2);
    await next.focus();
    await page.keyboard.press('Enter');
    await expect(g.locator('.kdar-gallery__thumb').nth(1)).toHaveAttribute('aria-current', 'true');
    await expect(next).toBeDisabled();
    // A disabled button drops keyboard focus to the page; the arrow keeps it (aria-disabled, as carousel.js does).
    await expect(next).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(g.locator('.kdar-gallery__thumb').nth(1)).toHaveAttribute('aria-current', 'true');
  });

  test('zoom: Enlarge opens the current photo full screen; Escape closes it and returns focus', async ({ page }) => {
    await page.goto(TWO);
    const zoom = page.getByRole('button', { name: 'Enlarge photo' });
    await zoom.click();
    const dialog = page.locator('dialog.kdar-gallery__dialog');
    await expect(dialog).toHaveAttribute('open', '');
    await expect(dialog.locator('img')).toHaveCount(1);
    await expect(dialog.locator('img')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).not.toHaveAttribute('open', '');
    await expect(zoom).toBeFocused();
  });

  test('one photo: no arrows or thumbnails, Enlarge still there', async ({ page }) => {
    await page.goto(ONE);
    const g = page.locator('.kdar-product__gallery');
    await expect(g.locator('.kdar-product__media img').first()).toBeVisible();
    await expect(g.getByRole('button', { name: 'Enlarge photo' })).toBeVisible();
    await expect(g.locator('.kdar-gallery__prev, .kdar-gallery__next, .kdar-gallery__thumbs')).toHaveCount(0);
  });

  test('no photo: the brand slot, no gallery controls', async ({ page }) => {
    await page.goto(SIMPLE);
    const g = page.locator('.kdar-product__gallery');
    await expect(g.locator('.kdar-slot__art')).toHaveCount(1);
    await expect(g.locator('button, dialog')).toHaveCount(0);
  });

  test('rtl keys: ArrowLeft moves to the next photo when the page reads right to left', async ({ page }) => {
    await page.goto(TWO);
    const g = page.locator('.kdar-product__gallery');
    await expect(g.locator('.kdar-gallery__thumb')).toHaveCount(2);
    await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
    await g.locator('.kdar-product__media').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(g.locator('.kdar-gallery__thumb').nth(1)).toHaveAttribute('aria-current', 'true');
  });

  for (const width of [1440, 390]) {
    test(`no shift at ${width}: the controls appear in reserved space; main photo loads first`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript(() => {
        (window as unknown as { cls: number }).cls = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as unknown as Array<{ value: number; hadRecentInput: boolean }>) if (!e.hadRecentInput) (window as unknown as { cls: number }).cls += e.value;
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto(TWO);
      await page.waitForLoadState('load');
      await page.waitForTimeout(1000);
      expect(await page.evaluate(() => (window as unknown as { cls: number }).cls)).toBeLessThan(0.01);
      const main = page.locator('.kdar-product__media .wc-block-components-product-image img').first();
      await expect(main).toHaveAttribute('loading', 'eager');
      await expect(main).toHaveAttribute('fetchpriority', 'high');
    });
  }
});

// You May Also Like slides like the home page's New & Notable row (assets/js/carousel.js).
test('related row: a sliding row with dots and arrows; four across on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(SIMPLE);
  const related = page.locator('.kdar-related.kdar-carousel');
  await expect(related).toHaveCount(1);
  const list = related.locator('.wc-block-product-template');
  const foot = page.locator('.kdar-related-wrap .kdar-carousel-foot');
  await expect(foot).toBeVisible();
  await expect(foot.getByRole('button', { name: /^(Next|التالي)$/ })).toBeVisible();
  expect(await list.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(SIMPLE);
  const cards = page.locator('.kdar-related .wc-block-product');
  expect(await cards.count()).toBeGreaterThanOrEqual(4);
  const lb = (await list.boundingBox())!;
  for (let k = 0; k < 4; k++) {
    const b = (await cards.nth(k).boundingBox())!;
    expect(Math.abs(b.y - lb.y), `card ${k + 1} on the first row`).toBeLessThan(2);
    expect(b.x + b.width, `card ${k + 1} inside the row`).toBeLessThanOrEqual(lb.x + lb.width + 1);
    expect(b.x).toBeGreaterThanOrEqual(lb.x - 1);
  }
});
