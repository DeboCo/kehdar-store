import { test, expect } from '@playwright/test';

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

  test('desktop: utility bar, menu and promo strip are present', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.kdar-utility .kdar-lang-slot')).toBeVisible();
    await expect(page.locator('.kdar-utility').getByText('Store locator')).toBeVisible();
    await expect(page.locator('nav.kdar-menu')).toBeVisible();
    await expect(page.locator('.kdar-promo')).toContainText('Free delivery across Egypt');
    await expect(page.locator('.kdar-promo')).toContainText('newsletter');
    await expect(page.locator('.kdar-mark')).toBeHidden();
  });

  test('menu links go to category pages', async ({ page }) => {
    await page.goto('/');
    await page.locator('nav.kdar-menu').getByRole('link', { name: 'Perfumes' }).click();
    await expect(page).toHaveURL(/\/product-category\/perfumes\/?$/);
    const res = await page.goto('/product-category/perfumes/');
    expect(res?.status()).toBe(200);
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
    await expect(page.locator('.kdar-header .kdar-mark')).toBeVisible();
    const small = await page.evaluate(() => {
      const out: string[] = [];
      document.querySelectorAll('.kdar-utility a, .kdar-utility button, .kdar-header a, .kdar-header button').forEach((el) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || r.width === 0 || r.height === 0) return;
        if (r.width < 43.99 || r.height < 43.99) {
          out.push(`${el.tagName}.${(el as HTMLElement).className} ${Math.round(r.width)}x${Math.round(r.height)}`);
        }
      });
      return out;
    });
    expect(small).toEqual([]);
  });

  test('phone: one promo line and menu opens with search first', async ({ page }) => {
    await page.goto('/');
    const promos = page.locator('.kdar-promo p:visible');
    await expect(promos).toHaveCount(1);
    await page.locator('.kdar-menu .wp-block-navigation__responsive-container-open').click();
    const overlay = page.locator('.kdar-menu .wp-block-navigation__responsive-container.is-menu-open');
    await expect(overlay.getByRole('link', { name: 'Perfumes' })).toBeVisible();
    await expect(overlay.locator('.wp-block-search')).toBeVisible();
  });
});
