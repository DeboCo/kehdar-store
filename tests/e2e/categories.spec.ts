import { test, expect, Page } from '@playwright/test';

// Collections, the primary menu and the teaser pages, as in the owner's copy document (KEHDAR_Ecommerce_Website_Copy_AR_EN_v1.0).
// English site: English only. Arabic site: Arabic only.

// Several page loads per test on the slow local Playground sites.
test.setTimeout(240_000);

type Lang = 'en' | 'ar';
const lang = () => test.info().project.name as Lang;

const COLLECTIONS: Array<{ slug: string; en: string; ar: string; introEn: string; introAr: string }> = [
  { slug: 'perfumes', en: 'Perfumes', ar: 'العطور', introEn: 'Find a fragrance for every mood, moment and occasion.', introAr: 'اكتشف عطرًا لكل مزاج ولحظة ومناسبة.' },
  { slug: 'body-mists', en: 'Body Mists', ar: 'معطرات الجسم', introEn: 'A light touch of fragrance for your everyday routine.', introAr: 'لمسة عطرية خفيفة ترافق تفاصيل يومك.' },
  { slug: 'body-lotions', en: 'Body Lotions', ar: 'لوشن الجسم', introEn: 'Add a touch of fragrance and care to your daily routine.', introAr: 'أضف لمسة من العطر والعناية إلى روتينك اليومي.' },
  { slug: 'personalized-beauty', en: 'Personalized Beauty', ar: 'العناية المخصصة', introEn: 'Explore personalized options for shampoo, shower gel, body lotion, lip oil and serum, with guidance from our specialist team. Choose from available formulations and preferences.', introAr: 'اكتشف خيارات تخصيص الشامبو، وشاور جل، ولوشن الجسم، وزيت الشفاه، والسيروم، بمساعدة فريقنا المتخصص، ضمن التركيبات والخيارات المتاحة.' },
];
const label = (c: (typeof COLLECTIONS)[number]) => c[lang()];

const MENU: Record<Lang, Array<{ text: string; href: RegExp }>> = {
  en: [
    { text: 'Home', href: /\/$/ },
    { text: 'Shop', href: /\/shop\/$/ },
    { text: 'Find Your Scent', href: /\/find-your-scent\/$/ },
    { text: 'Personalized Beauty', href: /\/personalized-beauty\/$/ },
    { text: 'Our Story', href: /\/the-story-of-k-dar\/$/ },
  ],
  ar: [
    { text: 'الرئيسية', href: /\/$/ },
    { text: 'تسوّق', href: /\/shop\/$/ },
    { text: 'اكتشف عطرك', href: /\/find-your-scent\/$/ },
    { text: 'عناية بتفاصيلك', href: /\/personalized-beauty\/$/ },
    { text: 'حكايتنا', href: /\/the-story-of-k-dar\/$/ },
  ],
};

const cards = (page: Page) => page.locator('.kdar-shop-grid .wc-block-product');

test.describe('primary menu', () => {
  test('desktop and phone navigation list the five items in order, with the right addresses', async ({ page }) => {
    await page.goto('/');
    for (const nav of ['nav.kdar-menu-desktop', 'nav.kdar-menu-phone']) {
      // The phone menu adds Account (ruling R37); it is checked separately below.
      const items = page.locator(`${nav} li:not(.kdar-nav-account) > .wp-block-navigation-item__content`);
      expect(await items.locator('.wp-block-navigation-item__label').allTextContents(), nav).toEqual(MENU[lang()].map((m) => m.text));
      const hrefs = await items.evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
      MENU[lang()].forEach((m, i) => expect(hrefs[i], `${nav} ${m.text}`).toMatch(m.href));
    }
    await expect(page.locator('nav.kdar-menu-phone li.kdar-nav-account a')).toHaveAttribute('href', /\/my-account\/$/);
    // Nothing the old menu had survives.
    const all = await page.locator('nav.kdar-menu-desktop').innerText();
    expect(all).not.toMatch(/Cosmetics|Gifts|New & notable|House of K\.DAR|Account/);
  });

  for (const width of [1180, 1280, 1440]) {
    test(`desktop menu fits on one row at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const links = page.locator('nav.kdar-menu-desktop .wp-block-navigation-item__content');
      await expect(links).toHaveCount(5);
      const boxes = await links.evaluateAll((as) => as.map((a) => { const r = a.getBoundingClientRect(); return { top: Math.round(r.top), left: r.left, right: r.right, h: r.height }; }));
      expect(new Set(boxes.map((b) => b.top)).size, 'all items on one row').toBe(1);
      expect(Math.min(...boxes.map((b) => b.left))).toBeGreaterThanOrEqual(0);
      expect(Math.max(...boxes.map((b) => b.right))).toBeLessThanOrEqual(width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
  }

  test.describe('phone', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    test('the overlay lists all five items', async ({ page }) => {
      await page.goto('/');
      await page.locator('.kdar-menu .wp-block-navigation__responsive-container-open').click();
      const overlay = page.locator('.kdar-menu .wp-block-navigation__responsive-container.is-menu-open');
      for (const m of MENU[lang()]) await expect(overlay.getByRole('link', { name: m.text, exact: true })).toBeVisible();
    });
  });

  test('every menu address answers 200', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page.locator('nav.kdar-menu-desktop .wp-block-navigation-item__content').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
    expect(hrefs).toHaveLength(5);
    for (const href of hrefs) expect((await page.goto(href))?.status(), href).toBe(200);
  });
});

test.describe('collections', () => {
  for (const c of COLLECTIONS) {
    test(`/product-category/${c.slug}/ has its banner, its line from the document and a product`, async ({ page }) => {
      const res = await page.goto(`/product-category/${c.slug}/`);
      expect(res?.status()).toBe(200);
      const banner = page.locator('.kdar-banner');
      await expect(banner).toHaveCount(1);
      await expect(banner.getByRole('heading', { level: 1 })).toHaveText(label(c));
      await expect(banner.locator('.kdar-banner__intro')).toHaveText(lang() === 'ar' ? c.introAr : c.introEn);
      expect(await cards(page).count()).toBeGreaterThanOrEqual(1);
    });
  }

  test('Cosmetics and Gifts are gone: their old addresses lead to the shop', async ({ page }) => {
    for (const slug of ['cosmetics', 'gifts']) {
      await page.goto(`/product-category/${slug}/`);
      await expect(page, slug).toHaveURL(/\/shop\/$/);
    }
  });

  test('/shop/ has four tabs and four sections, in order', async ({ page }) => {
    await page.goto('/shop/');
    const tabs = page.locator('nav[aria-label="Product categories"] a');
    await expect(tabs).toHaveCount(4);
    expect(await tabs.evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(COLLECTIONS.map((c) => `#cat-${c.slug}`));
    expect((await tabs.allInnerTexts()).map((t) => t.trim())).toEqual(COLLECTIONS.map(label));
    expect((await page.locator('.kdar-cat-section h2').allInnerTexts()).map((t) => t.trim())).toEqual(COLLECTIONS.map(label));
    await expect(page.locator('.kdar-cat-section')).toHaveCount(4);
  });

  test('the next band follows the chain: New & notable, the collections, then the Shop', async ({ page }) => {
    const chain = [
      { path: '/product-tag/new/', href: /\/product-category\/perfumes\/$/, text: label(COLLECTIONS[0]) },
      ...COLLECTIONS.map((c, i) => ({
        path: `/product-category/${c.slug}/`,
        href: i < COLLECTIONS.length - 1 ? new RegExp(`/product-category/${COLLECTIONS[i + 1].slug}/$`) : /\/shop\/$/,
        text: i < COLLECTIONS.length - 1 ? label(COLLECTIONS[i + 1]) : lang() === 'ar' ? 'تسوّق' : 'Shop',
      })),
    ];
    for (const step of chain) {
      const res = await page.goto(step.path);
      expect(res?.status(), step.path).toBe(200);
      const link = page.locator('.kdar-next a[href]');
      await expect(link, step.path).toHaveCount(1);
      await expect(link, step.path).toHaveAttribute('href', step.href);
      await expect(link, step.path).toHaveText(step.text);
    }
  });
});

test.describe('teaser pages', () => {
  const TEASERS = [
    {
      slug: 'find-your-scent',
      title: { en: 'Find Your Scent', ar: 'اكتشف عطرك' },
      copy: { en: 'Tell us what you like. Discover fragrance recommendations based on your preferences, lifestyle and occasion.', ar: 'عرّفنا بذوقك، واكتشف ترشيحات عطرية تناسب تفضيلاتك وأسلوب حياتك والمناسبة التي تستعد لها.' },
    },
    {
      slug: 'personalized-beauty',
      title: { en: 'Personalized Beauty', ar: 'عناية بتفاصيلك' },
      heading: { en: 'Beauty, Made Around You.', ar: 'عناية بتفاصيلك.' },
      copy: { en: COLLECTIONS[3].introEn, ar: COLLECTIONS[3].introAr },
    },
  ];
  for (const t of TEASERS) {
    test(`/${t.slug}/ shows the document's copy and "Coming soon", with no start button`, async ({ page }) => {
      const res = await page.goto(`/${t.slug}/`);
      expect(res?.status()).toBe(200);
      await expect(page.locator('main h1')).toHaveCount(1);
      await expect(page.locator('main h1')).toHaveText(t.title[lang()]);
      if (t.heading) await expect(page.locator('main h2').first()).toHaveText(t.heading[lang()]);
      await expect(page.locator('.kdar-teaser__lead')).toHaveText(t.copy[lang()]);
      await expect(page.locator('.kdar-teaser__soon')).toHaveText(lang() === 'ar' ? 'قريبًا' : 'Coming soon');
      // No start or booking button anywhere in the page body.
      await expect(page.locator('main .wp-block-button, main button, main [role="button"], main input[type="submit"]')).toHaveCount(0);
      expect(await page.locator('main').innerText()).not.toMatch(/Start Your Discovery|ابدأ رحلتك|Book|احجز/i);
    });
  }

  test('Personalized Beauty links to its collection, which has products', async ({ page }) => {
    await page.goto('/personalized-beauty/');
    const link = page.locator('.kdar-teaser__link a');
    await expect(link).toHaveAttribute('href', /\/product-category\/personalized-beauty\/$/);
  });
});

test.describe('footer pages', () => {
  const PAGES: Array<[string, string, string]> = [
    ['contact-us', 'Contact Us', 'تواصل معنا'],
    ['visit-us', 'Visit Us', 'زرنا'],
    ['faqs', 'FAQs', 'الأسئلة الشائعة'],
    ['shipping-delivery', 'Shipping & Delivery', 'الشحن والتوصيل'],
    ['returns-exchanges', 'Returns & Exchanges', 'الاسترجاع والاستبدال'],
    ['privacy-policy', 'Privacy Policy', 'سياسة الخصوصية'],
    ['terms-conditions', 'Terms & Conditions', 'الشروط والأحكام'],
  ];
  test('the seven pages exist with their titles', async ({ page }) => {
    test.setTimeout(240_000);
    for (const [slug, en, ar] of PAGES) {
      const res = await page.goto(`/${slug}/`);
      expect(res?.status(), slug).toBe(200);
      await expect(page.locator('main h1'), slug).toHaveText(lang() === 'ar' ? ar : en);
    }
  });

  test('renamed pages keep their old addresses, which redirect', async ({ page }) => {
    for (const [from, to] of [['help-centre', 'faqs'], ['returns-policy', 'returns-exchanges'], ['delivery-information', 'shipping-delivery'], ['store-locator', 'visit-us'], ['terms-of-sale', 'terms-conditions']]) {
      await page.goto(`/${from}/`);
      await expect(page, from).toHaveURL(new RegExp(`/${to}/$`));
    }
  });
});
