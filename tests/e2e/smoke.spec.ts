import { test, expect } from '@playwright/test';

test('home loads on the kdar theme with no console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  const res = await page.goto('/');
  expect(res?.status()).toBe(200);
  await expect(page.locator('link[href*="/themes/kdar/"]').first()).toBeAttached();
  expect(errors).toEqual([]);
});

test('ar site is right-to-left', async ({ page }, info) => {
  test.skip(info.project.name !== 'ar');
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});

test('seed: shop lists the seven sample products', async ({ page }) => {
  await page.goto('/shop/');
  await expect(page.locator('li.wc-block-product, li.product')).toHaveCount(7);
});
