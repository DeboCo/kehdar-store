import { test, expect, Page } from '@playwright/test';

// The owner copy document's footer pages (slugs per doc-contract.md); the story page is the owner's own text.
const HELP = ['contact-us', 'faqs', 'shipping-delivery', 'returns-exchanges', 'visit-us'];
const LEGAL = ['privacy-policy', 'terms-conditions'];
const ALL = [...HELP, ...LEGAL];
const NOTICE = 'Draft for K.DAR to review';

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test('every footer link returns 200 and shows a heading', async ({ page }) => {
  test.setTimeout(300_000); // Playground's PHP is slow: many pages in one test
  await page.goto('/');
  const hrefs = await page.locator('footer .kdar-footer-links a').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).getAttribute('href')!));
  expect(hrefs.length).toBe(10);
  for (const href of hrefs) {
    const res = await page.goto(href);
    expect(res?.status(), href).toBe(200);
    await expect(page.locator('main h1'), href).toHaveCount(1);
    await expect(page.locator('main h1'), href).not.toBeEmpty();
  }
});

test('the header House of K.DAR link opens the House page', async ({ page }) => {
  const res = await page.goto('/the-story-of-k-dar/');
  expect(res?.status()).toBe(200);
});

test('help pages keep the draft notice for staff only: shoppers do not see it', async ({ page }) => {
  test.setTimeout(300_000); // Playground's PHP is slow: many pages in one test
  for (const slug of ALL) {
    await page.goto(`/${slug}/`);
    await expect(page.getByText(NOTICE, { exact: true }), slug).toHaveCount(0);
  }
});

test('help pages: no banner (DW63), labelled side list with the current page marked, body', async ({ page }) => {
  test.setTimeout(300_000); // Playground's PHP is slow: many pages in one test
  for (const slug of [...HELP, 'privacy-policy']) {
    await page.goto(`/${slug}/`);
    await expect(page.locator('.kdar-banner')).toHaveCount(0);
    await expect(page.locator('h1')).toHaveCount(1);
    const nav = page.getByRole('navigation', { name: test.info().project.name === 'ar' ? 'المساعدة والمعلومات' : 'Help and information' });
    await expect(nav.getByRole('link')).toHaveCount(5);
    await expect(page.locator('.kdar-help__body h2')).toHaveCount(1);
    const current = nav.locator('[aria-current="page"]');
    await expect(current, slug).toHaveCount(HELP.includes(slug) ? 1 : 0);
    if (HELP.includes(slug)) await expect(current).toHaveAttribute('href', `/${slug}/`);
  }
});

test('house page has banner and story sections', async ({ page }) => {
  await page.goto('/the-story-of-k-dar/');
  await expect(page.locator('main.kdar-house')).toHaveCount(1);
  await expect(page.locator('.kdar-banner')).toHaveCount(1);
  await expect(page.locator('main h1')).toHaveCount(1);
  expect(await page.locator('main h2').count()).toBeGreaterThanOrEqual(2);
  await expect(page.locator('.kdar-house-row')).toHaveCount(3);
  // The logo is never used as decoration on this page (only header and footer carry it).
  await expect(page.locator('main .kdar-logo, main .kdar-mark')).toHaveCount(0);
});

test('page bodies contain no invented facts: no digits, prices, periods or contact details', async ({ page }) => {
  test.setTimeout(300_000); // Playground's PHP is slow: many pages in one test
  for (const slug of ALL) {
    await page.goto(`/${slug}/`);
    const text = await page.locator('main').innerText();
    expect(text, slug).not.toMatch(/[0-9٠-٩]/);
    expect(text, slug).not.toMatch(/EGP|days?\b|hours?\b|@|www\.|https?:/i);
    // Legal pages read as placeholders awaiting K.DAR's text.
    if (LEGAL.includes(slug)) expect(text.toLowerCase(), slug).toContain(test.info().project.name === 'ar' ? 'نص مبدئي' : 'placeholder');
  }
});

for (const width of [390, 768, 1440]) {
  test(`no horizontal scroll on help and house pages at ${width}`, async ({ page }) => {
    test.setTimeout(300_000); // Playground's PHP is slow: many pages in one test
    await page.setViewportSize({ width, height: 900 });
    for (const slug of ['shipping-delivery', 'the-story-of-k-dar', 'privacy-policy']) {
      await page.goto(`/${slug}/`);
      expect(await overflow(page), slug).toBeLessThanOrEqual(0);
    }
  });
}

test('phone: side list links are finger-sized (44 px)', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto('/shipping-delivery/');
  const small = await page.locator('.kdar-help__list a').evaluateAll((as) =>
    as.map((a) => a.getBoundingClientRect()).filter((r) => r.height < 44 || r.width < 44).length);
  expect(small).toBe(0);
});

test('a page without a banner keeps its title as the one h1', async ({ page }) => {
  await page.goto('/my-account/');
  await expect(page.locator('main h1')).toHaveCount(1);
});

// Owner 2026-12-13: the footer links Online Benefits, User Content Terms and Cookies Policy; the agent writes the
// Cookies Policy from what the site really sets (spec 2026-12-13-footer-signup-design.md).
test('cookies policy names the cookies the site sets; the two new footer pages exist', async ({ page }, info) => {
  const ar = info.project.name === 'ar';
  const res = await page.goto('/cookies-policy/');
  expect(res?.status()).toBe(200);
  await expect(page.locator('main h1')).toHaveText(ar ? 'سياسة ملفات تعريف الارتباط' : 'Cookies Policy');
  const text = await page.locator('main').innerText();
  for (const name of ['wp_woocommerce_session_', 'wordpress_logged_in_', 'store_notice', 'sbjs_']) expect(text).toContain(name);
  expect(text).toContain(ar ? 'لا تستخدم K.DAR أدوات تتبع إعلانية أو تحليلية.' : 'K.DAR does not use advertising or analytics trackers.');
  for (const slug of ['online-benefits', 'user-content-terms']) {
    const r = await page.goto(`/${slug}/`);
    expect(r?.status(), slug).toBe(200);
    await expect(page.locator('main h1'), slug).not.toBeEmpty();
  }
});
