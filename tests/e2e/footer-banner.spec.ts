import { test, expect } from '@playwright/test';

// Owner 2026-12-13 (spec 2026-12-13-footer-signup-design.md): two headed columns, Creed-style labels.
const HEADINGS: Array<[string, string]> = [
  ['Help & Information', 'مساعدة ومعلومات'], // not the help pages' side-list name
  ['Terms & Conditions', 'الشروط والأحكام'],
];
const FOOTER_LINKS: Array<[string, string, string]> = [
  ['Contact Us', 'تواصل معنا', '/contact-us/'],
  ['Help Centre', 'مركز المساعدة', '/faqs/'],
  ['Returns Policy', 'سياسة الاسترجاع', '/returns-exchanges/'],
  ['Delivery Information', 'معلومات التوصيل', '/shipping-delivery/'],
  ['Online Benefits', 'مزايا التسوق عبر الإنترنت', '/online-benefits/'],
  ['Visit Us', 'زرنا', '/visit-us/'],
  ['Privacy Policy', 'سياسة الخصوصية', '/privacy-policy/'],
  ['Terms & Conditions', 'الشروط والأحكام', '/terms-conditions/'],
  ['User Content Terms', 'شروط محتوى المستخدم', '/user-content-terms/'],
  ['Cookies Policy', 'سياسة ملفات تعريف الارتباط', '/cookies-policy/'],
];
const STRIP_EN = 'Sign up to receive the latest news from K.DAR and private early access to new launches.';
const STRIP_AR = 'اشترك لتصلك أحدث أخبار K.DAR ووصول خاص مبكر إلى الإصدارات الجديدة.';

test('footer has the sign-up strip, Connect with us and four named icons', async ({ page }, info) => {
  const ar = info.project.name === 'ar';
  await page.goto('/');
  const footer = page.locator('footer').last();
  await expect(footer.locator('.kdar-signup__text')).toHaveText(ar ? STRIP_AR : STRIP_EN);
  const button = footer.locator('.kdar-signup__button a');
  await expect(button).toHaveText(ar ? 'اشترك' : 'Sign up');
  expect(new URL((await button.getAttribute('href'))!, page.url()).pathname).toMatch(/\/my-account\/$/);
  await expect(footer.locator('.kdar-social__label')).toHaveText(ar ? 'تابعنا' : 'Connect with us');
  const icons = footer.locator('.kdar-social [role="img"]');
  await expect(icons).toHaveCount(4);
  expect(await icons.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))).toEqual(['Instagram', 'Facebook', 'X', 'TikTok']);
  await expect(footer.locator('.kdar-social a')).toHaveCount(0); // no links yet: icons are not clickable
});

test('footer has two headed columns with the ten links, in order', async ({ page }, info) => {
  const ar = info.project.name === 'ar';
  await page.goto('/');
  const footer = page.locator('footer').last();
  await expect(footer.locator('.kdar-footer-tagline')).toHaveText(ar ? 'العطور. الجمال. التفرد.' : 'Fragrance. Beauty. Individuality.');
  expect((await footer.locator('.kdar-footer-heading').allTextContents()).map((t) => t.trim())).toEqual(HEADINGS.map((h) => (ar ? h[1] : h[0])));
  const links = footer.locator('.kdar-footer-links a');
  await expect(links).toHaveCount(10);
  expect((await links.allTextContents()).map((t) => t.trim())).toEqual(FOOTER_LINKS.map((l) => (ar ? l[1] : l[0])));
  const hrefs = await links.evaluateAll((els) => els.map((e) => new URL((e as HTMLAnchorElement).href).pathname));
  expect(hrefs).toEqual(FOOTER_LINKS.map((l) => l[2]));
  await expect(footer.getByText('© 2026 K.DAR')).toBeVisible();
});

test('footer strip at 390 px: no side scroll, button and links at least 44 px tall', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/');
  const footer = page.locator('footer').last();
  await footer.scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  const heights = await footer.locator('.kdar-signup__button a, .kdar-footer-links a').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
  expect(heights.length).toBe(11);
  for (const h of heights) expect(h).toBeGreaterThanOrEqual(44);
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

// Owner decision DW63: a banner made of the brand pattern alone is not shown. Since 2026-12-07 the page shows its
// heading as plain text in ink (owner: shoppers need to see where they are).
test('pattern-only banners are not shown; the page shows one visible text h1', async ({ page }) => {
  for (const path of ['/shop/', '/product-category/uncategorized/']) {
    await page.goto(path);
    await expect(page.locator('.kdar-banner'), path).toHaveCount(0);
    await expect(page.locator('h1'), path).toHaveCount(1);
    await expect(page.locator('h1.kdar-pagehead__title'), path).toBeVisible();
    await expect(page.locator('h1.kdar-pagehead__title'), path).not.toBeEmpty();
  }
});

test('page copy makes no invented claims', async ({ page }) => {
  await page.goto('/');
  const text = await page.locator('body').innerText();
  expect(text).not.toContain('10%');
  expect(text.toLowerCase()).not.toContain('made with care');
  // "early access" is the owner's approved sign-up line (2026-12-13); no discount wording is the rule now.
  expect(text.toLowerCase()).not.toContain('% off');
});
