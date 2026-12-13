import { test, expect as baseExpect, Page } from '@playwright/test';

// The owner's copy document (KEHDAR e-commerce website copy v1.0): every customer-facing string of the home page,
// footer, shop, product page and bag, in the right language, and none of the other language's.
const expect = baseExpect.configure({ timeout: 25_000 });

const BRANDS = /KEHDAR|K\.SCENT|K\.INTELLIGENCE|K\.DAR/g;
const ARABIC = /[؀-ۿ]/;
const LATIN = /[A-Za-z]/;
const isAr = (info: { project: { name: string } }) => info.project.name === 'ar';

const HOME = {
  en: {
    headline: 'A House of Endless Possibilities.',
    sub: 'Discover signature fragrances, beauty essentials and experiences made around you.',
    shop: 'Shop Now',
    find: 'Find Your Scent',
    featured: 'Discover Our Creations',
    featuredLink: 'Explore the Collection',
    ksentTitle: 'Our Creations. Your Expression.',
    ksentText: 'Explore our signature collection, developed with attention to fragrance quality, composition and the details of everyday use.',
    giftTitle: 'A Gift From the House.',
    giftText: 'Our fragrances, presented in the K.DAR gift box, for the people who matter to you.',
    giftLink: 'Explore Fragrances',
    kiHead: 'Not sure which fragrance to choose?',
    kiText: 'Discover scents that match your taste with K.INTELLIGENCE.',
    persHead: 'Beauty, made around you.',
    persText: 'Explore a more personal approach to your beauty routine.',
    persLink: 'Discover More',
    heritage: '25 years of fragrance expertise. A new chapter begins.',
    story: 'The House of K.DAR',
    footerShort: 'Fragrance. Beauty. Individuality.',
    title: 'KEHDAR | Fragrance, Beauty & Personalization',
    meta: 'Shop signature fragrances and beauty essentials at KEHDAR. Discover personalized care and find a fragrance that suits your taste.',
  },
  ar: {
    headline: 'دار لكل ما يشبهك.',
    sub: 'اكتشف عطورنا المميزة ومنتجات الجمال والعناية، وتجارب صُممت حولك.',
    shop: 'تسوّق الآن',
    find: 'اكتشف عطرك',
    featured: 'اكتشف إبداعاتنا',
    featuredLink: 'استكشف المجموعة',
    ksentTitle: 'إبداعاتنا، بتفاصيل تشبهك.',
    ksentText: 'اكتشف مجموعتنا الخاصة، التي طوّرناها بعناية لتجمع بين جودة العطر وتوازن التركيبة وجمال تفاصيل الاستخدام.',
    giftTitle: 'هدية من الدار.',
    giftText: 'عطورنا في علبة هدايا K.DAR، للناس اللي تهمّك.',
    giftLink: 'استكشف العطور',
    kiHead: 'مش عارف تختار عطرك؟',
    kiText: 'اكتشف الروائح التي تناسب ذوقك مع K.INTELLIGENCE.',
    persHead: 'عناية بتفاصيلك.',
    persText: 'اكتشف تجربة عناية شخصية تناسب احتياجاتك وتفضيلاتك.',
    persLink: 'اكتشف المزيد',
    heritage: '٢٥ عامًا من الخبرة في عالم العطور، وفصل جديد يبدأ الآن.',
    story: 'دار K.DAR',
    footerShort: 'العطور. الجمال. التفرد.',
    title: 'KEHDAR | العطور والجمال والعناية المخصصة',
    meta: 'تسوّق عطور ومنتجات العناية من KEHDAR، واكتشف تجربة العناية المخصصة والعطر الذي يناسب ذوقك.',
  },
};
const flat = (t: string) => t.replace(/\s+/g, ' ').trim();

test('home page: every document string, in the right order and language', async ({ page }, info) => {
  const t = HOME[isAr(info) ? 'ar' : 'en'];
  await page.goto('/');
  const main = flat(await page.locator('main').innerText());
  let at = 0;
  for (const s of [t.headline, t.sub, t.shop, t.find, t.featured, t.featuredLink, t.ksentTitle, t.ksentText, t.giftTitle, t.giftText, t.giftLink, t.kiHead, t.kiText, t.find, t.persHead, t.persText, t.persLink, t.heritage, t.story]) {
    const i = main.indexOf(s, at);
    expect(i, `"${s}" after position ${at}`).toBeGreaterThanOrEqual(0);
    at = i + s.length;
  }
  await expect(page.locator('footer').last().locator('.kdar-footer-tagline')).toHaveText(t.footerShort);
});

test('home page links go to the contract URLs', async ({ page }, info) => {
  const t = HOME[isAr(info) ? 'ar' : 'en'];
  await page.goto('/');
  const path = (loc: ReturnType<Page['locator']>) => loc.evaluate((e) => new URL((e as HTMLAnchorElement).href).pathname);
  expect(await path(page.locator('.kdar-hero').getByRole('link', { name: t.shop, exact: true }))).toBe('/shop/');
  expect(await path(page.locator('.kdar-hero').getByRole('link', { name: t.find, exact: true }))).toBe('/find-your-scent/');
  expect(await path(page.locator('#notable').getByRole('link', { name: t.featuredLink }))).toBe('/shop/');
  expect(await path(page.locator('.kdar-gift').getByRole('link', { name: t.giftLink }))).toBe('/product-category/perfumes/');
  expect(await path(page.locator('.kdar-ki .wp-block-button').getByRole('link', { name: t.find }))).toBe('/find-your-scent/');
  expect(await path(page.locator('.kdar-band--stage').getByRole('link', { name: t.persLink }))).toBe('/personalized-beauty/');
  expect(await path(page.locator('.kdar-heritage').getByRole('link', { name: t.story }))).toBe('/the-story-of-k-dar/');
});

test('no language mixing in the home sections and the footer', async ({ page }, info) => {
  await page.goto('/');
  // Demo product cards carry English sample names and the placeholder sign; the document's sections and the footer do not.
  const copy = flat(await page.locator('.kdar-hero, #notable .kdar-section__head, .kdar-ksent, .kdar-gift, .kdar-ki, .kdar-band, .kdar-heritage, footer').evaluateAll((els) => els.map((e) => (e as HTMLElement).innerText).join(' ')));
  if (isAr(info)) {
    expect(copy.replace(BRANDS, '')).not.toMatch(LATIN);
  } else {
    expect(copy).not.toMatch(ARABIC);
  }
});

test('home page: title and meta description; blog_public is left alone', async ({ page }, info) => {
  const t = HOME[isAr(info) ? 'ar' : 'en'];
  await page.goto('/');
  expect(await page.title()).toBe(t.title);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', t.meta);
  await page.goto('/shop/');
  await expect(page.locator('meta[name="description"]')).toHaveCount(0);
});

test('no offer strip unless staff set a message', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.kdar-promo')).toHaveCount(0);
  const text = (await page.locator('body').innerText()).toLowerCase();
  expect(text).not.toContain('free delivery');
  expect(text).not.toContain('newsletter');
});

test('shop: header, search placeholder, help line', async ({ page }, info) => {
  const ar = isAr(info);
  await page.goto('/shop/');
  // The shop banner is not shown (DW63); its heading stays for screen readers.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar ? 'استكشف مجموعاتنا' : 'Explore Our Collections');
  await expect(page.locator('.kdar-banner')).toHaveCount(0);
  await expect(page.locator('.kdar-header .wp-block-search__input').first()).toHaveAttribute('placeholder', ar ? 'ابحث عن منتج' : 'Search products');
  const help = page.locator('.kdar-helpline');
  await expect(help).toContainText(ar ? 'تحتاج مساعدة في الاختيار؟' : 'Need help choosing?');
  const link = help.getByRole('link', { name: ar ? 'تواصل معنا' : 'Contact Us' });
  expect(await link.evaluate((e) => new URL((e as HTMLAnchorElement).href).pathname)).toBe('/contact-us/');
});

test('sample products show Add to Bag / Out of Stock on cards', async ({ page }, info) => {
  const ar = isAr(info);
  await page.goto('/?s=&post_type=product');
  await expect(page.locator('.kdar-shop-grid .wc-block-product').first()).toBeVisible();
  const text = await page.locator('.kdar-shop-grid').innerText();
  expect(text).toContain(ar ? 'أضف إلى الحقيبة' : 'Add to Bag');
  expect(text).toContain(ar ? 'غير متوفر' : 'Out of Stock');
  expect(text).not.toMatch(/add to cart|^sold out$/im);
});

// ---- Product page sections: shown only when the product has data ----
test.describe('product page sections', () => {
  test.describe.configure({ mode: 'serial' });
  let original: { id: number; attributes: unknown[]; description: string } | null = null;
  let nonce = '';

  async function api(page: Page, method: string, path: string, body?: unknown) {
    return page.evaluate(
      async ([m, u, b, n]) => {
        const r = await fetch(u as string, { method: m as string, headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': n as string }, body: b ? JSON.stringify(b) : undefined });
        return r.json();
      },
      [method, path, body ?? null, nonce]
    );
  }

  test('empty product: no detail panels; stock and related labels', async ({ page }, info) => {
    const ar = isAr(info);
    await page.goto('/product/sample-perfume-simple/');
    // The sample has only a size (seeded with the collections), so only that panel shows: no empty sections.
    await expect(page.locator('.kdar-accordion > summary')).toHaveText([ar ? 'الحجم' : 'Size']);
    await expect(page.locator('.kdar-product__info')).toContainText(ar ? 'متوفر' : 'In Stock');
    await expect(page.locator('.kdar-product__info .single_add_to_cart_button, .kdar-product__info .wc-block-components-product-button__button').first()).toHaveText(ar ? 'أضف إلى الحقيبة' : 'Add to Bag');
    await expect(page.locator('.kdar-related').getByRole('heading', { level: 2 })).toHaveText(ar ? 'قد يعجبك أيضًا' : 'You May Also Like');
    await expect(page.locator('.kdar-helpline')).toBeVisible();
    const text = await page.locator('main').innerText();
    for (const gone of ['Notify Me', 'Buy Now', 'أخبرني عند التوفر', 'اشتر الآن']) expect(text).not.toContain(gone);
    await page.goto('/product/sample-sold-out/');
    await expect(page.locator('.kdar-product__info')).toContainText(ar ? 'غير متوفر' : 'Out of Stock');
  });

  test('filled product shows exactly its sections, in the document order', async ({ page }, info) => {
    test.setTimeout(180_000);
    const ar = isAr(info);
    await page.goto('/wp-login.php');
    await page.fill('#user_login', 'admin');
    await page.fill('#user_pass', 'password');
    await page.click('#wp-submit');
    await page.goto('/wp-admin/admin-ajax.php?action=rest-nonce');
    nonce = (await page.locator('body').innerText()).trim();
    const found = (await api(page, 'GET', '/wp-json/wc/v3/products?sku=KD-SAMPLE-PERFUME')) as Array<{ id: number; attributes: unknown[]; description: string }>;
    original = { id: found[0].id, attributes: found[0].attributes, description: found[0].description };
    const attrs = (name: string, options: string[]) => ({ id: 0, name, visible: true, variation: false, options });
    await api(page, 'PUT', `/wp-json/wc/v3/products/${original.id}`, {
      description: '<p>A calm, woody signature.</p>',
      attributes: [
        ...(original.attributes as object[]),
        attrs('Top Notes', ['Bergamot', 'Pink pepper']),
        attrs('Base Notes', ['Cedar']),
        attrs('Concentration', ['Eau de Parfum']),
        attrs('How to Use', ['Spray on pulse points.']),
        // Heart Notes, Ingredients and Precautions stay empty on purpose.
      ],
    });
    await page.goto('/product/sample-perfume-simple/');
    const heads = (await page.locator('.kdar-product .kdar-accordion > summary').allTextContents()).map((h) => h.trim());
    // The sample also has a seeded size, which sits in the document order between Fragrance Notes and Concentration.
    // How to Use closes the Product Overview instead of having a section of its own (2026-12-13).
    expect(heads).toEqual(ar ? ['نظرة عامة', 'النوتات العطرية', 'الحجم', 'التركيز'] : ['Product Overview', 'Fragrance Notes', 'Size', 'Concentration']);
    await expect(page.locator('.kdar-product .kdar-accordion').first().locator('.kdar-accordion__body > :last-child')).toHaveText(`${ar ? 'طريقة الاستخدام:' : 'How to wear:'} Spray on pulse points.`);
    const notes = page.locator('.kdar-product__notes');
    await expect(notes.locator('dt')).toHaveText(ar ? ['النوتات الافتتاحية', 'النوتات الأساسية'] : ['Top Notes', 'Base Notes']);
    await expect(notes.locator('dd')).toHaveText(['Bergamot, Pink pepper', 'Cedar']);
    // Opens and closes with the keyboard.
    const second = page.locator('.kdar-product .kdar-accordion').nth(1);
    await expect(page.locator('.kdar-product .kdar-accordion').first()).toHaveAttribute('open', '');
    await expect(second).not.toHaveAttribute('open', '');
    await second.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(second).toHaveAttribute('open', '');
    await page.keyboard.press('Enter');
    await expect(second).not.toHaveAttribute('open', '');
  });

  test.afterAll(async ({ browser }, info) => {
    if (!original) return;
    const ctx = await browser.newContext({ baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/wp-login.php');
    await page.fill('#user_login', 'admin');
    await page.fill('#user_pass', 'password');
    await page.click('#wp-submit');
    await page.goto('/wp-admin/admin-ajax.php?action=rest-nonce');
    nonce = (await page.locator('body').innerText()).trim();
    await api(page, 'PUT', `/wp-json/wc/v3/products/${original.id}`, { description: original.description, attributes: original.attributes });
    await ctx.close();
  });
});

// ---- Bag and checkout wording ----
test('bag: header label, drawer title, empty message, cart page labels', async ({ page }, info) => {
  const ar = isAr(info);
  await page.goto('/');
  await expect(page.locator('.kdar-header .kdar-cart-label')).toHaveText(ar ? 'الحقيبة' : 'Bag');
  await page.goto('/cart/');
  await expect(page.getByText(ar ? 'حقيبتك في انتظار ما تحب.' : 'Your bag is waiting for something you love.')).toBeVisible();
  await page.goto('/product/sample-perfume-simple/');
  await page.locator('.kdar-product__info .single_add_to_cart_button, .kdar-product__info .wc-block-components-product-button__button').first().click();
  const d = page.getByRole('dialog');
  await expect(d).toBeVisible();
  await expect(d).toContainText(ar ? 'حقيبة التسوق' : 'Your Bag');
  await expect(d).toContainText(ar ? 'المجموع الفرعي' : 'Subtotal');
  await page.goto('/cart/');
  const main = page.locator('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(ar ? 'حقيبة التسوق' : 'Your Bag');
  await expect(main).toContainText(ar ? 'المجموع الفرعي' : 'Subtotal');
  await expect(main).toContainText(ar ? 'إجمالي الطلب' : 'Order Total');
  await expect(main.getByRole('link', { name: ar ? 'إتمام الشراء' : 'Proceed to Checkout' })).toBeVisible();
  await expect(main.getByRole('link', { name: ar ? 'تابع التسوق' : 'Continue Shopping' })).toBeVisible();
});
