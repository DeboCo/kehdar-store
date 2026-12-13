import { test, expect, type Page } from '@playwright/test';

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
    // Home is the icon in the drawer's top bar and Explore a button that opens the collections; the rest are links.
    for (const label of MENU[info.project.name as 'en' | 'ar'])
      await expect(overlay.getByRole('link', { name: label, exact: true }).or(overlay.getByRole('button', { name: label, exact: true })).filter({ visible: true }).first(), label).toBeVisible();
    await expect(overlay.locator('.wp-block-search')).toBeVisible();
  });
});

// The phone menu is core's navigation overlay drawn as a side drawer (header.css, menu.js): 80% of the screen wide (at
// most 380px), sliding in from the left (from the right on Arabic) over a dimmed, softly blurred page, and sliding back
// out on close. Inside: a top bar (Home icon, X), search, the rows left-aligned, Account in a band at the foot; the
// Explore row opens a panel of the collections.
test.describe('phone menu drawer', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const OPEN = 'nav.kdar-menu-phone .wp-block-navigation__responsive-container-open';
  const BOX = 'nav.kdar-menu-phone .wp-block-navigation__responsive-container';
  const PANEL = `${BOX} .wp-block-navigation__responsive-close`;
  const CLOSE = `${BOX} .wp-block-navigation__responsive-container-close`;
  const isAr = () => test.info().project.name === 'ar';
  const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  const settle = (page: Page) => page.locator(PANEL).evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)).then(() => undefined));

  // Opens with a real click and waits until the panel has finished sliding in.
  async function openDrawer(page: Page) {
    await page.locator(OPEN).click();
    await expect(page.locator(BOX)).toHaveClass(/\bis-menu-open\b/);
    await settle(page);
  }

  // One open and close first, so the Interactivity API has certainly hydrated the menu before a scripted click.
  async function ready(page: Page) {
    await page.goto('/');
    await openDrawer(page);
    await page.keyboard.press('Escape');
    await expect(page.locator(BOX)).toBeHidden();
  }

  // Clicks `selector` from inside the page, then records the panel every frame for 600ms: whether it is shown, and
  // how far it sits from its open place (0 = fully in, minus its width = fully out), mirrored on Arabic.
  const track = (page: Page, selector: string) =>
    page.evaluate(
      async ([sel, panelSel, rtl]) => {
        const panel = document.querySelector(panelSel as string)!;
        const frames: { shown: boolean; x: number; w: number }[] = [];
        (document.querySelector(sel as string) as HTMLElement).click();
        const t0 = performance.now();
        while (performance.now() - t0 < 600) {
          const r = panel.getBoundingClientRect();
          frames.push({ shown: r.width > 0, x: rtl ? window.innerWidth - r.right : r.left, w: r.width });
          await new Promise((res) => requestAnimationFrame(res));
        }
        return frames;
      },
      [selector, PANEL, isAr()] as const
    );

  test('phone drawer: 80% wide from the start edge, over a dimmed and blurred page; top bar, search, rows, Account at the foot', async ({ page }) => {
    await page.goto('/');
    await openDrawer(page);
    const [vw, vh] = await page.evaluate(() => [window.innerWidth, window.innerHeight]);
    const r = (await page.locator(PANEL).boundingBox())!;
    expect(r.width / vw).toBeGreaterThan(0.78);
    expect(r.width / vw).toBeLessThan(0.82);
    if (isAr()) expect(Math.abs(r.x + r.width - vw)).toBeLessThanOrEqual(1);
    else expect(Math.abs(r.x)).toBeLessThanOrEqual(1);
    expect(r.y).toBeLessThanOrEqual(1);
    expect(r.height).toBeGreaterThanOrEqual(vh - 1);
    // The page behind is dimmed (ink at 35%) and a little blurred, and stays put: core locks its scroll.
    const back = await page.locator(BOX).evaluate((el) => ({ bg: getComputedStyle(el).backgroundColor, blur: getComputedStyle(el).backdropFilter }));
    expect(back.bg).toBe('rgba(35, 31, 32, 0.35)');
    expect(back.blur).toBe('blur(4px)');
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');

    const panel = page.locator(PANEL);
    // Top bar: Home (an icon link to the home page) at the start, the X at the end, on one line above a hairline.
    const home = panel.locator('.kdar-nav-top .kdar-nav-homeicon').first();
    await expect(home).toBeVisible();
    await expect(home).toHaveAccessibleName(isAr() ? 'الرئيسية' : 'Home');
    expect(new URL((await home.getAttribute('href'))!, page.url()).pathname).toBe(new URL(page.url()).pathname.replace(/[^/]*$/, ''));
    const hb = (await home.boundingBox())!;
    const xb = (await page.locator(CLOSE).boundingBox())!;
    expect(Math.abs(hb.y + hb.height / 2 - (xb.y + xb.height / 2))).toBeLessThanOrEqual(2);
    if (isAr()) expect(hb.x).toBeGreaterThan(xb.x);
    else expect(hb.x).toBeLessThan(xb.x);
    // Then search, then the rows: no Home row (the icon is Home), Explore, the other three, Account last.
    const search = panel.locator('.kdar-nav-search');
    const rows = panel.locator('.wp-block-navigation__container > li').filter({ visible: true });
    await expect(search).toBeVisible();
    await expect(rows).toHaveCount(5);
    await expect(panel.locator('li.kdar-nav-home')).toBeHidden();
    await expect(rows.first()).toHaveText(isAr() ? 'استكشف' : 'Explore', { useInnerText: true }); // its link is hidden, its button shows
    await expect(rows.last()).toHaveText(isAr() ? 'حسابي' : 'Account');
    expect((await search.boundingBox())!.y).toBeLessThan((await rows.first().boundingBox())!.y);
    expect(hb.y).toBeLessThan((await search.boundingBox())!.y);
    // Rows start at the panel's start edge (left; right on Arabic), not centred.
    for (const label of await rows.locator('a, button').filter({ visible: true }).all()) {
      const b = (await label.locator('span').first().boundingBox())!;
      if (isAr()) expect(r.x + r.width - (b.x + b.width)).toBeLessThan(40);
      else expect(b.x - r.x).toBeLessThan(40);
    }
    // Account sits at the foot of the panel, full width.
    const acc = (await rows.last().boundingBox())!;
    expect(acc.y + acc.height).toBeGreaterThanOrEqual(r.y + r.height - 2);
    expect(Math.abs(acc.width - r.width)).toBeLessThanOrEqual(1);
    expect(await noSideScroll(page)).toBe(true);
  });

  test('phone drawer: Explore opens the collections panel; Back, Escape and closing the drawer shut it', async ({ page }) => {
    await page.goto('/');
    await openDrawer(page);
    const more = page.locator(`${BOX} .kdar-nav-more`);
    const sub = page.locator(`${BOX} .kdar-nav-sub`);
    const back = sub.locator('.kdar-nav-back');
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await expect(sub).toBeHidden();

    await more.click();
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    await expect(sub).toBeVisible();
    await expect(back).toBeFocused();
    await sub.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    // It covers the list, under the X, with the collections in house order.
    const pr = (await page.locator(PANEL).boundingBox())!;
    const sr = (await sub.boundingBox())!;
    expect(Math.abs(sr.x - pr.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(sr.width - pr.width)).toBeLessThanOrEqual(1);
    await expect(page.locator(CLOSE)).toBeVisible();
    await expect(sub.locator('h2')).toHaveText(isAr() ? 'استكشف' : 'Explore');
    const links = sub.locator('.kdar-nav-sub__link');
    const texts = await links.allTextContents();
    expect(texts[0]).toBe(isAr() ? 'الكل' : 'All');
    expect(texts).toEqual(expect.arrayContaining(isAr() ? ['العطور', 'معطرات الجسم', 'لوشن الجسم'] : ['Fragrances', 'Body Mists', 'Body Lotions']));
    const hrefs = await links.evaluateAll((as) => as.map((a) => new URL((a as HTMLAnchorElement).href).pathname));
    expect(hrefs[0]).toMatch(/\/shop\/$/);
    expect(hrefs.slice(1).every((h) => /\/product-(category|tag)\//.test(h))).toBe(true);
    // The list under it is out of reach; Tab stays between the X and the panel.
    expect(await page.locator(`${BOX} .wp-block-navigation__responsive-container-content`).evaluate((el) => (el as HTMLElement).inert)).toBe(true);
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < texts.length + 3; i++) {
        await page.keyboard.press(key);
        const where = await page.evaluate(() => { const a = document.activeElement!; return a.closest('.kdar-nav-sub') ? 'sub' : a.matches('.wp-block-navigation__responsive-container-close') ? 'x' : a.className; });
        expect(['sub', 'x'], `${key} ${i + 1}`).toContain(where);
      }
    }

    // Escape shuts the panel only; focus returns to Explore.
    await back.focus();
    await page.keyboard.press('Escape');
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await expect(sub).toBeHidden();
    await expect(page.locator(BOX)).toHaveClass(/\bis-menu-open\b/);
    await expect(more).toBeFocused();

    // Back does the same.
    await more.click();
    await expect(back).toBeFocused();
    await back.click();
    await expect(sub).toBeHidden();
    await expect(more).toBeFocused();

    // Closing the drawer with the panel open: it opens at the list next time.
    await more.click();
    await expect(sub).toBeVisible();
    await page.locator(CLOSE).click();
    await expect(page.locator(BOX)).toBeHidden();
    await openDrawer(page);
    await expect(sub).toBeHidden();
    await expect(more).toHaveAttribute('aria-expanded', 'false');

    // A collection link goes to its page.
    await more.click();
    await links.nth(1).click();
    await expect(page).toHaveURL(new RegExp(hrefs[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
  });

  test('phone drawer: tapping the dimmed page closes it and focus returns to the menu button', async ({ page }) => {
    await page.goto('/');
    await openDrawer(page);
    const vw = await page.evaluate(() => window.innerWidth);
    await page.touchscreen.tap(isAr() ? 20 : vw - 20, 500);
    await expect(page.locator(BOX)).not.toHaveClass(/\bis-menu-open\b/);
    await expect(page.locator(OPEN)).toBeFocused();
    await expect(page.locator(BOX)).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.classList.contains('has-modal-open'))).toBe(false);
    expect(await noSideScroll(page)).toBe(true);
  });

  test('phone drawer: Escape and the X close it and focus returns to the menu button', async ({ page }) => {
    await page.goto('/');
    for (const how of ['Escape', 'X']) {
      await openDrawer(page);
      await expect(page.locator(CLOSE), how).toBeFocused(); // menu.js: the close button, so no keyboard pops up
      if (how === 'Escape') await page.keyboard.press('Escape');
      else await page.locator(CLOSE).click();
      await expect(page.locator(BOX), how).not.toHaveClass(/\bis-menu-open\b/);
      await expect(page.locator(OPEN), how).toBeFocused();
      await expect(page.locator(BOX), how).toBeHidden();
      expect(await noSideScroll(page), how).toBe(true);
    }
  });

  test('phone drawer: focus stays inside while it is open', async ({ page }) => {
    await page.goto('/');
    await openDrawer(page);
    const box = page.locator(BOX);
    const stops = await box.evaluate((el) => el.querySelectorAll('a[href], button, input').length);
    const inside = () => box.evaluate((el) => el.contains(document.activeElement) && document.activeElement !== el);
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < stops + 2; i++) {
        await page.keyboard.press(key);
        expect(await inside(), `${key} ${i + 1}`).toBe(true);
      }
    }
  });

  test('phone drawer: slides in, and slides back out on close', async ({ page }) => {
    await ready(page);
    const t = await page.locator(PANEL).evaluate((el) => ({ prop: getComputedStyle(el).transitionProperty, dur: getComputedStyle(el).transitionDuration }));
    expect(t.prop).toContain('transform');
    expect(t.dur).toBe('0.3s');

    const opening = (await track(page, OPEN)).filter((f) => f.shown);
    expect(opening.length).toBeGreaterThan(3);
    expect(opening.some((f) => f.x < -20), 'seen part-way in').toBe(true);
    for (let i = 1; i < opening.length; i++) expect(opening[i].x).toBeGreaterThanOrEqual(opening[i - 1].x - 0.5);
    expect(Math.abs(opening[opening.length - 1].x)).toBeLessThanOrEqual(1);
    expect(await noSideScroll(page)).toBe(true);

    const closing = await track(page, CLOSE);
    expect(closing.some((f) => f.shown && f.x < -20 && f.x > -f.w + 20), 'seen part-way out').toBe(true);
    expect(closing[closing.length - 1].shown, 'gone at the end').toBe(false);
    await expect(page.locator(OPEN)).toBeFocused();
    expect(await noSideScroll(page)).toBe(true);
  });

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });
    test('phone drawer: with reduced motion it appears and goes without sliding', async ({ page }) => {
      await ready(page);
      expect(await page.locator(PANEL).evaluate((el) => getComputedStyle(el).transitionDuration)).toBe('0s');
      const opening = (await track(page, OPEN)).filter((f) => f.shown);
      expect(opening.length).toBeGreaterThan(0);
      for (const f of opening) expect(Math.abs(f.x)).toBeLessThanOrEqual(1);
      const closing = await track(page, CLOSE);
      for (const f of closing) if (f.shown) expect(Math.abs(f.x)).toBeLessThanOrEqual(1);
      expect(closing[closing.length - 1].shown).toBe(false);
      await expect(page.locator(OPEN)).toBeFocused();
    });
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
