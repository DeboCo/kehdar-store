import { test, expect } from '@playwright/test';

// Owner decisions 2026-12-01: a Shop dropdown with the collections; /shop/ is one grid with the filter bar; pattern
// banners are gone (each page keeps an h1 for screen readers); Perfumes keeps its photo banner with the copy
// document's line leading to Find Your Scent.
const isAr = (name: string) => name === 'ar';

test('Shop dropdown lists the four collections, then All products', async ({ page }, info) => {
  await page.goto('/');
  const sub = page.locator('nav.kdar-menu-desktop .wp-block-navigation-submenu').first();
  await expect(sub.locator('> .wp-block-navigation-item__content')).toHaveText(isAr(info.project.name) ? 'تسوّق' : 'Shop');
  const links = sub.locator('.wp-block-navigation__submenu-container a');
  expect((await links.allTextContents()).map((t) => t.trim())).toEqual(
    isAr(info.project.name)
      ? ['العطور', 'معطرات الجسم', 'لوشن الجسم', 'العناية المخصصة', 'كل المنتجات']
      : ['Perfumes', 'Body Mists', 'Body Lotions', 'Personalized Beauty', 'All products'],
  );
  const hrefs = await links.evaluateAll((as) => as.map((a) => new URL((a as HTMLAnchorElement).href).pathname));
  expect(hrefs).toEqual(['/product-category/perfumes/', '/product-category/body-mists/', '/product-category/body-lotions/', '/product-category/personalized-beauty/', '/shop/']);
  await sub.hover();
  await expect(links.first()).toBeVisible();
});

test('/shop/ is one product grid with the filter bar, no banner and no collection buttons', async ({ page }) => {
  await page.goto('/shop/');
  await expect(page.locator('.kdar-banner')).toHaveCount(0);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('.kdar-filters')).toHaveCount(1);
  await expect(page.locator('.kdar-shop-grid .wc-block-product')).toHaveCount(7);
  await expect(page.locator('.kdar-cat-section, .kdar-cat-tabs')).toHaveCount(0);
});

test('pattern banners are gone; their page keeps one h1 for screen readers', async ({ page }) => {
  for (const path of ['/product-category/body-mists/', '/faqs/', '/find-your-scent/']) {
    await page.goto(path);
    await expect(page.locator('.kdar-banner'), path).toHaveCount(0);
    await expect(page.locator('h1.kdar-sr-only'), path).toHaveCount(1);
    await expect(page.locator('h1.kdar-sr-only'), path).not.toBeEmpty();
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
