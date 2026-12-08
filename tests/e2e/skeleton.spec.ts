import { test, expect as baseExpect } from '@playwright/test';

const expect = baseExpect.configure({ timeout: 20_000 });

test('an image shows the skeleton until it loads, then it is gone', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.route('**/banner-perfumes*.webp*', async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto('/product-category/perfumes/', { waitUntil: 'domcontentloaded' });
  const img = page.locator('.kdar-banner img.wp-block-cover__image-background');
  await expect(img).toHaveClass(/kdar-skeleton/);
  release();
  await expect(img).not.toHaveClass(/kdar-skeleton/);
});
