import { test, expect } from '@playwright/test';

test('newsletter band has the #newsletter anchor on the home page', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#newsletter')).toHaveCount(1);
  // Sign up is not live yet: it is a visible button look with no link, next to the draft notice.
  await expect(page.locator('#newsletter .wp-block-button__link')).toHaveText('Sign up');
  await expect(page.locator('#newsletter .wp-block-button__link')).not.toHaveAttribute('href', /.+/);
  await expect(page.locator('#newsletter button.wp-block-button__link')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('#newsletter button.wp-block-button__link')).toHaveAccessibleDescription('Draft for K.DAR to review');
  await expect(page.locator('#newsletter').getByText('Draft for K.DAR to review')).toBeVisible();
  for (const name of ['Instagram', 'Facebook', 'X', 'TikTok']) {
    await expect(page.locator('#newsletter').getByRole('link', { name, exact: true })).toBeVisible();
  }
});

test('footer has three link columns', async ({ page }) => {
  await page.goto('/');
  const footer = page.locator('footer.wp-block-template-part, footer').last();
  const cols: Record<string, string[]> = {
    'Help and information': ['Contact us', 'Help centre', 'Returns policy', 'Delivery information', 'Online benefits'],
    'The company': ['The story of K.DAR', 'Store locator', 'Careers'],
    'Terms and conditions': ['Privacy policy', 'User content terms', 'Cookies policy', 'Terms of sale'],
  };
  for (const [heading, links] of Object.entries(cols)) {
    await expect(footer.getByRole('heading', { name: heading, exact: true })).toHaveCount(1);
    const col = footer.locator('.kdar-footer-col', { has: page.getByRole('heading', { name: heading, exact: true }) });
    for (const l of links) await expect(col.getByRole('link', { name: l, exact: true })).toHaveCount(1);
  }
  await expect(footer.getByText('© 2026 K.DAR')).toBeVisible();
});

test('payment row shows only cash on delivery', async ({ page }) => {
  await page.goto('/');
  const pay = page.locator('.kdar-payments');
  await expect(pay).toContainText('Cash on delivery');
  const text = (await pay.innerText()).toLowerCase();
  for (const bad of ['visa', 'mastercard', 'meeza', 'fawry', 'valu']) expect(text).not.toContain(bad);
});

for (const path of ['/', '/product-category/perfumes/']) {
  for (const width of [390, 768, 1440]) {
    test(`logo is never faded: ${path} at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const marks = page.locator('.kdar-logo, .kdar-mark');
      expect(await marks.count()).toBeGreaterThan(1); // header and footer
      const bad = await marks.evaluateAll((els) => {
        const out: string[] = [];
        for (const el of els) {
          for (let n: Element | null = el; n; n = n.parentElement) {
            const s = getComputedStyle(n);
            const mask = s.maskImage || (s as any).webkitMaskImage || 'none';
            if (s.opacity !== '1' || s.filter !== 'none' || mask !== 'none') {
              out.push(`${(el as HTMLElement).className} via <${n.tagName.toLowerCase()} class="${n.className}"> opacity=${s.opacity} filter=${s.filter} mask=${mask}`);
              break;
            }
          }
        }
        return out;
      });
      expect(bad).toEqual([]);
      await expect(page.locator('.kdar-banner__art .kdar-logo, .kdar-banner__art .kdar-mark')).toHaveCount(0);
    });
  }
}

// The category page uses WooCommerce's own archive template, which gets the banner in the shop task;
// until then the banner is checked where the theme's index template renders it.
test('page banner renders with a decorative art layer holding no logo', async ({ page }) => {
  await page.goto('/sample-page/');
  const banner = page.locator('.kdar-banner');
  await expect(banner).toHaveCount(1);
  await expect(banner.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(banner.locator('.kdar-banner__art')).toHaveCount(1);
  await expect(banner.locator('.kdar-banner__art img, .kdar-banner__art svg')).toHaveCount(0);
});

test('banner has heading, intro and the pattern layer when no image is set', async ({ page }) => {
  await page.goto('/sample-page/');
  const banner = page.locator('.kdar-banner');
  await expect(banner.getByRole('heading', { level: 1 })).not.toBeEmpty();
  await expect(banner.locator('.kdar-banner__intro')).not.toBeEmpty();
  await expect(banner.locator('.wp-block-cover__image-background')).toHaveCount(0);
  const art = banner.locator('.kdar-banner__art');
  await expect(art).toHaveCount(1);
  expect(await art.evaluate((el) => getComputedStyle(el, '::before').maskImage)).toContain('pattern-tile.svg');
});

test('page copy makes no invented claims', async ({ page }) => {
  await page.goto('/');
  const text = await page.locator('body').innerText();
  expect(text).not.toContain('10%');
  expect(text.toLowerCase()).not.toContain('made with care');
  expect(text.toLowerCase()).not.toContain('early access');
});
