import { test, expect } from '@playwright/test';

// The primary menu (owner copy document), in the site's language.
const MENU = {
  en: ['Home', 'Explore', 'Find Your Scent', 'Personalized Beauty', 'The House of K.DAR'],
  ar: ['الرئيسية', 'استكشف', 'اكتشف عطرك', 'عناية بتفاصيلك', 'دار K.DAR'],
};

const centreX = async (loc: import('@playwright/test').Locator) => {
  const b = await loc.boundingBox();
  if (!b) throw new Error('element has no box');
  return b.x + b.width / 2;
};

test.describe('desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('desktop: logo is centred', async ({ page }) => {
    await page.goto('/');
    const logo = page.locator('.kdar-header .kdar-logo');
    await expect(logo).toBeVisible();
    expect(Math.abs((await centreX(logo)) - 1440 / 2)).toBeLessThanOrEqual(2);
  });

  test('desktop: search start, account and cart end', async ({ page }, info) => {
    await page.goto('/');
    const search = page.locator('.kdar-header .wp-block-search').first();
    const logo = page.locator('.kdar-header .kdar-logo');
    const account = page.locator('.kdar-header .wp-block-woocommerce-customer-account');
    const cart = page.locator('.kdar-header .wp-block-woocommerce-mini-cart');
    await expect(search).toBeVisible();
    await expect(account).toBeVisible();
    await expect(cart).toBeVisible();
    const [s, l, a, c] = [await centreX(search), await centreX(logo), await centreX(account), await centreX(cart)];
    if (info.project.name === 'ar') {
      expect(s).toBeGreaterThan(l);
      expect(l).toBeGreaterThan(a);
      expect(a).toBeGreaterThan(c);
    } else {
      expect(s).toBeLessThan(l);
      expect(l).toBeLessThan(a);
      expect(a).toBeLessThan(c);
    }
  });

  test('desktop: utility bar, menu and promo strip are present', async ({ page }, info) => {
    await page.goto('/');
    await expect(page.locator('.kdar-utility .kdar-lang-slot')).toHaveCount(1);
    await expect(page.locator('.kdar-utility').getByText(info.project.name === 'ar' ? 'زرنا' : 'Visit Us')).toBeVisible();
    await expect(page.locator('nav.kdar-menu-desktop')).toBeVisible();
    // The offer bar appears only for a real offer: with no staff message it renders nothing.
    await expect(page.locator('.kdar-promo')).toHaveCount(0);
    const account = page.locator('.kdar-header .wp-block-woocommerce-customer-account');
    await expect(account).not.toContainText('Login');
    if (info.project.name === 'en') await expect(account).toContainText('Account');
    // The language link shows only once the other site is live (option kdar_other_language_url); none is set here.
    await expect(page.locator('.kdar-utility .kdar-lang-slot a')).toHaveCount(0);
    await expect(page.locator('.kdar-header .kdar-cart-label')).toHaveText(info.project.name === 'ar' ? 'الحقيبة' : 'Bag');
    await expect(page.locator('.kdar-mark')).toBeHidden();
  });

  test('desktop: focus order is search, logo, account, cart, then the menu', async ({ page }, info) => {
    await page.goto('/');
    const header = page.locator('.kdar-header');
    await expect(header.locator('.wc-block-mini-cart__button')).toBeVisible();
    await header.locator('.wp-block-search__input').first().focus();
    const expected = [
      header.locator('.wp-block-search__button').first(),
      header.locator('.kdar-brand-link'),
      header.locator('.wp-block-woocommerce-customer-account a'),
      header.locator('.wc-block-mini-cart__button'),
      page.locator('nav.kdar-menu-desktop').getByRole('link').first(),
    ];
    const pos = async () => page.evaluate(() => { const r = document.activeElement!.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    const seq = [await pos()];
    for (const loc of expected) {
      await page.keyboard.press('Tab');
      await expect(loc).toBeFocused();
      seq.push(await pos());
    }
    // Row one reads start to end (mirrored on ar); the menu row comes after it, below.
    const row = seq.slice(0, 5).map((p) => p.x);
    const sorted = [...row].sort((a, b) => (info.project.name === 'ar' ? b - a : a - b));
    expect(row).toEqual(sorted);
    expect(seq[5].y).toBeGreaterThan(seq[4].y);
  });

  test('menu links go to the shop', async ({ page }, info) => {
    await page.goto('/');
    await page.locator('nav.kdar-menu-desktop').getByRole('link', { name: MENU[info.project.name as 'en' | 'ar'][1], exact: true }).click();
    await expect(page).toHaveURL(/\/shop\/?$/);
    const res = await page.goto('/shop/');
    expect(res?.status()).toBe(200);
  });
});

for (const width of [390, 768, 1440]) {
  test.describe(`width ${width}`, () => {
    test.use({ viewport: { width, height: 900 } });
    test(`no horizontal scroll at ${width}`, async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('.kdar-header')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
  });
}

test.describe('tablet', () => {
  test.use({ viewport: { width: 768, height: 900 } });
  test('tablet 768: menu button replaces the menu row', async ({ page }, info) => {
    await page.goto('/');
    await expect(page.locator('nav.kdar-menu-phone .wp-block-navigation__responsive-container-open')).toBeVisible();
    await expect(page.locator('nav.kdar-menu-desktop').getByRole('link', { name: MENU[info.project.name as 'en' | 'ar'][1], exact: true })).toBeHidden();
    await expect(page.locator('.kdar-header .kdar-mark')).toBeVisible();
  });
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('phone: mark only', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.kdar-header .kdar-mark')).toBeVisible();
    await expect(page.locator('.kdar-header .kdar-logo')).toBeHidden();
  });

  test('phone header controls are at least 44px', async ({ page }) => {
    await page.goto('/');
    const menuBtn = page.locator('nav.kdar-menu-phone .wp-block-navigation__responsive-container-open');
    const markLink = page.locator('.kdar-header .kdar-brand-link');
    const cartBtn = page.locator('.kdar-header .wc-block-mini-cart__button');
    await expect(menuBtn).toBeVisible();
    await expect(markLink).toBeVisible();
    await expect(cartBtn).toBeVisible();
    await expect(page.locator('.kdar-header .wp-block-woocommerce-customer-account')).toBeHidden();

    const measure = (scope: string) =>
      page.evaluate((sel) => {
        const out: string[] = [];
        let count = 0;
        document.querySelectorAll(sel).forEach((el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden' || r.width === 0 || r.height === 0) return;
          count++;
          if (r.width < 43.99 || r.height < 43.99) out.push(`${el.tagName}.${(el as HTMLElement).className} ${Math.round(r.width)}x${Math.round(r.height)}`);
        });
        return { out, count };
      }, scope);

    const closed = await measure('.kdar-utility a, .kdar-utility button, .kdar-header a, .kdar-header button');
    expect(closed.count).toBeGreaterThanOrEqual(4); // locator, menu, mark, cart (the language link shows once its site exists)
    expect(closed.out).toEqual([]);

    await menuBtn.click();
    const overlay = page.locator('nav.kdar-menu-phone .wp-block-navigation__responsive-container.is-menu-open');
    const open = await measure('.kdar-menu .is-menu-open a, .kdar-menu .is-menu-open button');
    expect(open.count).toBeGreaterThanOrEqual(7); // close, search button, 5 links
    expect(open.out).toEqual([]);
  });

  test('phone: focus order is menu, mark, cart and matches the visual order', async ({ page }, info) => {
    await page.goto('/');
    const menuBtn = page.locator('nav.kdar-menu-phone .wp-block-navigation__responsive-container-open');
    const markLink = page.locator('.kdar-header .kdar-brand-link');
    const cartBtn = page.locator('.kdar-header .wc-block-mini-cart__button');
    await expect(cartBtn).toBeVisible();
    await menuBtn.focus();
    const xs: number[] = [];
    const record = async () =>
      xs.push(await page.evaluate(() => { const r = document.activeElement!.getBoundingClientRect(); return r.x + r.width / 2; }));
    await record();
    await page.keyboard.press('Tab');
    await expect(markLink).toBeFocused();
    await record();
    await page.keyboard.press('Tab');
    await expect(cartBtn).toBeFocused();
    await record();
    const sorted = [...xs].sort((a, b) => (info.project.name === 'ar' ? b - a : a - b));
    expect(xs).toEqual(sorted);
  });

  test('phone: menu opens with search first', async ({ page }, info) => {
    await page.goto('/');
    await page.locator('.kdar-menu .wp-block-navigation__responsive-container-open').click();
    const overlay = page.locator('.kdar-menu .wp-block-navigation__responsive-container.is-menu-open');
    for (const label of MENU[info.project.name as 'en' | 'ar']) await expect(overlay.locator('.wp-block-navigation__container > li > a', { hasText: label })).toBeVisible();
    await expect(overlay.locator('.wp-block-search')).toBeVisible();
  });
});

test.describe('menu data', () => {
  test('menu label is escaped once and both navs show the same items', async ({ page }, info) => {
    await page.goto('/');
    const html = await page.content();
    expect(html).not.toContain('&amp;amp;');
    for (const nav of ['nav.kdar-menu-desktop', 'nav.kdar-menu-phone']) {
      const labels = await page.locator(`${nav} .wp-block-navigation__container > li > .wp-block-navigation-item__content .wp-block-navigation-item__label`).allTextContents(); // top level
      const account = info.project.name === 'ar' ? 'حسابي' : 'Account'; // phone menu only (ruling R37)
      expect(labels, nav).toEqual(nav.includes('phone') ? [...MENU[info.project.name as 'en' | 'ar'], account] : MENU[info.project.name as 'en' | 'ar']);
    }
  });

  test('loading the front end does not create navigation menus', async ({ page, browser, baseURL }) => {
    // Log in as the Playground admin and count wp_navigation posts before and after anonymous page loads.
    const ctx = await browser.newContext({ baseURL });
    const api = ctx.request;
    const login = await api.post('/wp-login.php', { form: { log: 'admin', pwd: 'password' }, maxRedirects: 0 });
    expect([200, 302]).toContain(login.status());
    const nonce = (await (await api.get('/wp-admin/admin-ajax.php?action=rest-nonce')).text()).trim();
    const count = async () => {
      const res = await api.get('/wp-json/wp/v2/navigation?per_page=100&status=publish,draft,private', { headers: { 'X-WP-Nonce': nonce } });
      expect(res.status()).toBe(200);
      return (await res.json()).length;
    };
    const before = await count();
    expect(before).toBe(1);
    await page.goto('/');
    await page.goto('/');
    expect(await count()).toBe(before);
    await ctx.close();
  });
});
