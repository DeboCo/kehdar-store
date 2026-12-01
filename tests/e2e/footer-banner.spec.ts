import { test, expect } from '@playwright/test';

const FOOTER_LINKS: Array<[string, string, string]> = [
  ['Contact Us', 'تواصل معنا', '/contact-us/'],
  ['Visit Us', 'زرنا', '/visit-us/'],
  ['FAQs', 'الأسئلة الشائعة', '/faqs/'],
  ['Shipping & Delivery', 'الشحن والتوصيل', '/shipping-delivery/'],
  ['Returns & Exchanges', 'الاسترجاع والاستبدال', '/returns-exchanges/'],
  ['Privacy Policy', 'سياسة الخصوصية', '/privacy-policy/'],
  ['Terms & Conditions', 'الشروط والأحكام', '/terms-conditions/'],
];

test('footer has the short line and exactly the seven document links, in order', async ({ page }, info) => {
  const ar = info.project.name === 'ar';
  await page.goto('/');
  const footer = page.locator('footer').last();
  await expect(footer.locator('.kdar-footer-tagline')).toHaveText(ar ? 'العطور. الجمال. التفرد.' : 'Fragrance. Beauty. Individuality.');
  const links = footer.locator('.kdar-footer-links a');
  await expect(links).toHaveCount(7);
  expect((await links.allTextContents()).map((t) => t.trim())).toEqual(FOOTER_LINKS.map((l) => (ar ? l[1] : l[0])));
  const hrefs = await links.evaluateAll((els) => els.map((e) => new URL((e as HTMLAnchorElement).href).pathname));
  expect(hrefs).toEqual(FOOTER_LINKS.map((l) => l[2]));
  await expect(footer.getByText('© 2026 K.DAR')).toBeVisible();
});

test('footer has no newsletter sign-up, social placeholders or payment row', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('footer').last().locator('.kdar-newsletter, .kdar-social, .kdar-payments, button')).toHaveCount(0);
});

for (const path of ['/', '/shop/']) {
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

// The banner sits on the shop, category and search templates.
test('page banner renders with a decorative art layer holding no logo', async ({ page }) => {
  await page.goto('/shop/');
  const banner = page.locator('.kdar-banner');
  await expect(banner).toHaveCount(1);
  await expect(banner.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(banner.locator('.kdar-banner__art')).toHaveCount(1);
  await expect(banner.locator('.kdar-banner__art img, .kdar-banner__art svg')).toHaveCount(0);
});

test('banner has heading and the pattern layer, and no invented intro, when no image is set', async ({ page }) => {
  await page.goto('/product-category/uncategorized/');
  const banner = page.locator('.kdar-banner');
  await expect(banner.getByRole('heading', { level: 1 })).not.toBeEmpty();
  await expect(banner.locator('.kdar-banner__intro')).toHaveCount(0); // the document has no line for this page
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
