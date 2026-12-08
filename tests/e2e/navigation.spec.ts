import { test, expect } from '@playwright/test';

// Owner decisions 2026-12-01: collection buttons at the top of the Shop and collection pages (no Shop dropdown);
// /shop/ is one grid with the filter bar; pattern banners are gone (each page shows a plain text title as its h1);
// Perfumes keeps its photo banner with the copy document's line leading to Find Your Scent.
const isAr = (name: string) => name === 'ar';

test('the menu has no Shop dropdown', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.wp-block-navigation-submenu')).toHaveCount(0);
});

test('Explore, New & Notable and every collection page start with the collection buttons, the current one marked', async ({ page }, info) => {
  const labels = isAr(info.project.name)
    ? ['الكل', 'جديد ومميز', 'العطور', 'معطرات الجسم', 'لوشن الجسم']
    : ['All', 'New & Notable', 'Fragrances', 'Body Mists', 'Body Lotions'];
  const paths = ['/shop/', '/product-tag/new/', '/product-category/perfumes/', '/product-category/body-mists/', '/product-category/body-lotions/'];
  for (const [i, path] of paths.entries()) {
    await page.goto(path);
    const links = page.locator('nav.kdar-colrow a');
    expect((await links.allTextContents()).map((t) => t.trim()), path).toEqual(labels);
    expect(await links.evaluateAll((as) => as.map((a) => new URL((a as HTMLAnchorElement).href).pathname)), path).toEqual(paths);
    await expect(page.locator('nav.kdar-colrow a[aria-current="page"]'), path).toHaveText(labels[i]);
  }
});

test('/shop/ is one product grid with the filter bar, no banner and no old section tabs', async ({ page }) => {
  await page.goto('/shop/');
  await expect(page.locator('.kdar-banner')).toHaveCount(0);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('.kdar-filters')).toHaveCount(1);
  await expect(page.locator('.kdar-shop-grid .wc-block-product')).toHaveCount(7);
  await expect(page.locator('.kdar-cat-section, .kdar-cat-tabs')).toHaveCount(0);
});

test('pattern banners are gone; their page shows a plain text title as its one h1', async ({ page }) => {
  for (const path of ['/product-category/body-mists/', '/faqs/', '/find-your-scent/']) {
    await page.goto(path);
    await expect(page.locator('.kdar-banner'), path).toHaveCount(0);
    await expect(page.locator('h1'), path).toHaveCount(1);
    await expect(page.locator('h1'), path).toBeVisible();
    await expect(page.locator('h1'), path).not.toBeEmpty();
    // A pattern banner's page gets the plain text title (Find Your Scent has its own visible title).
    if (path !== '/find-your-scent/') await expect(page.locator('h1.kdar-pagehead__title'), path).toBeVisible();
  }
});

test('Perfumes keeps its photo banner with the line to Find Your Scent', async ({ page }, info) => {
  await page.goto('/product-category/perfumes/');
  const banner = page.locator('.kdar-banner');
  await expect(banner).toHaveCount(1);
  await expect(banner.locator('img.wp-block-cover__image-background')).toHaveCount(1);
  const cta = banner.locator('.kdar-banner__cta');
  await expect(cta).toContainText(isAr(info.project.name) ? 'مش عارف تختار عطرك؟' : 'Not sure which fragrance to choose?');
  await expect(cta.getByRole('link', { name: isAr(info.project.name) ? 'اكتشف عطرك' : 'Find Your Scent' })).toHaveAttribute('href', '/find-your-scent/');
});

test('Body Mists and Body Lotions lead to Personalized Beauty; Perfumes and Shop do not', async ({ page }, info) => {
  for (const path of ['/product-category/body-mists/', '/product-category/body-lotions/']) {
    await page.goto(path);
    const cta = page.locator('.kdar-colcta');
    await expect(cta, path).toContainText(isAr(info.project.name) ? 'عناية بتفاصيلك.' : 'Beauty, made around you.');
    await expect(cta.getByRole('link', { name: isAr(info.project.name) ? 'اكتشف المزيد' : 'Discover More' }), path).toHaveAttribute('href', /\/personalized-beauty\/$/);
  }
  for (const path of ['/product-category/perfumes/', '/shop/']) {
    await page.goto(path);
    await expect(page.locator('.kdar-colcta'), path).toHaveCount(0);
  }
});
