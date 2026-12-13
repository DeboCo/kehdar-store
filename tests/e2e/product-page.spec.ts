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
  await page.click('#wp-submit');
  await page.goto('/wp-admin/admin-ajax.php?action=rest-nonce');
  nonce = (await page.locator('body').innerText()).trim();
}
async function api(page: Page, method: string, path: string, body?: unknown) {
  return page.evaluate(
    async ([m, u, b, n]) => {
      const r = await fetch(u as string, { method: m as string, headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': n as string }, body: b ? JSON.stringify(b) : undefined });
      return r.json();
    },
    [method, path, body ?? null, nonce]
  );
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
