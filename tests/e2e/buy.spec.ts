import { test, expect as baseExpect, Page, Locator } from '@playwright/test';

// Playground's PHP is slow: cart and checkout calls take a few seconds.
const expect = baseExpect.configure({ timeout: 25_000 });

const ADD = /add to cart|إضافة إلى/i;
const SIMPLE = '/product/sample-perfume-simple/';
const VARIABLE = '/product/sample-perfume-variable/';

const drawer = (page: Page) => page.getByRole('dialog');
const cartButton = (page: Page) => page.locator('.kdar-actions .wc-block-mini-cart__button');

async function addSimpleOnProductPage(page: Page) {
  await page.goto(SIMPLE);
  await page.locator('.kdar-product__info').getByRole('button', { name: ADD }).click();
  await expect(drawer(page)).toBeVisible();
}

// Every control a finger must hit is at least 44 x 44.
async function undersized(root: Locator, selector = 'button, a[href], summary, select, input:not([type=hidden]), [role=button], [role=radio], label') {
  return root.locator(selector).evaluateAll((els) => {
    const out: string[] = [];
    for (const el of els as HTMLElement[]) {
      const r = el.getBoundingClientRect();
      const st = getComputedStyle(el);
      if (!r.width || !r.height || st.visibility === 'hidden') continue;
      // Not focusable and hidden from assistive technology: nobody taps it (the picture link in a cart row).
      if (el.getAttribute('tabindex') === '-1' && el.getAttribute('aria-hidden') === 'true') continue;
      // A visually hidden control (radio inside a styled label) is operated through its label.
      if (r.width <= 1 || r.height <= 1) continue;
      if (el.matches('input[type=checkbox], input[type=radio]') && el.closest('label')) continue;
      if (el.tagName === 'LABEL' && !el.querySelector('input, select') && !el.matches('[class*=chip], [class*=pill]')) continue;
      if (r.width < 43.5 || r.height < 43.5) out.push(`${el.tagName.toLowerCase()}.${el.className} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    return out;
  });
}

test('variable product: choosing a size updates the price', async ({ page }) => {
  await page.goto(VARIABLE);
  const info = page.locator('.kdar-product__info');
  // The selector is labelled with the attribute name.
  const group = info.getByRole('radiogroup', { name: 'Size' });
  await expect(group).toBeVisible();
  // Nothing chosen yet: Add to cart cannot be used, and says so to assistive technology.
  const add = info.locator('.single_add_to_cart_button, .wc-block-components-product-button__button').first();
  await expect(add).toHaveAttribute('aria-disabled', 'true');
  await expect(info.getByRole('spinbutton')).toHaveAccessibleName(/\S/);
  const hundred = group.getByRole('radio', { name: '100 ml' });
  await hundred.click();
  await expect(hundred).toHaveAttribute('aria-checked', 'true');
  await expect(group.getByRole('radio', { name: '50 ml' })).toHaveAttribute('aria-checked', 'false');
  await expect(add).not.toHaveAttribute('aria-disabled', 'true');
  await expect(info.locator('.wc-block-components-product-price')).toContainText(/3[,٬]?950/);
  await expect(info.locator('.wc-block-components-product-price')).not.toContainText(/2[,٬]?850/);
  await group.getByRole('radio', { name: '50 ml' }).click();
  await expect(info.locator('.wc-block-components-product-price')).toContainText(/2[,٬]?850/);
  // Arrow keys move the selection within the radiogroup (the 50 ml chip is first, 100 ml second, in both directions).
  const fifty = group.getByRole('radio', { name: '50 ml' });
  await fifty.focus();
  await page.keyboard.press(((await page.locator('html').getAttribute('dir')) === 'rtl') ? 'ArrowLeft' : 'ArrowRight');
  await expect(hundred).toHaveAttribute('aria-checked', 'true');
  await expect(hundred).toBeFocused();
  await page.keyboard.press(((await page.locator('html').getAttribute('dir')) === 'rtl') ? 'ArrowRight' : 'ArrowLeft');
  await expect(fifty).toHaveAttribute('aria-checked', 'true');
});

test('product page layout: slot left, category, name, price, quantity, add to cart, accordion', async ({ page }) => {
  await page.goto(SIMPLE);
  const media = page.locator('.kdar-product__media');
  const info = page.locator('.kdar-product__info');
  await expect(media.locator('.kdar-slot__sign')).toHaveText('Photo goes here');
  await expect(media.locator('img')).toHaveCount(0);
  const m = (await media.boundingBox())!;
  const i = (await info.boundingBox())!;
  const rtl = (await page.locator('html').getAttribute('dir')) === 'rtl';
  if (rtl) expect(m.x).toBeGreaterThan(i.x);
  else expect(m.x).toBeLessThan(i.x);
  await expect(info.locator('.kdar-product__kind')).not.toBeEmpty();
  await expect(info.getByRole('heading', { level: 1 })).toHaveText('Sample perfume simple');
  await expect(info.locator('.wc-block-components-product-price')).toContainText(/1[,٬]?200/);
  await expect(info.getByRole('spinbutton')).toBeVisible();
  await expect(info.getByRole('button', { name: ADD })).toBeVisible();
  const heads = await info.locator('.kdar-accordion > summary').allTextContents();
  expect(heads.map((h) => h.trim())).toEqual(['Description', 'Ingredients', 'Delivery and returns']);
});

test('accordion: opens and closes with the keyboard, placeholders carry the draft notice', async ({ page }) => {
  await page.goto(SIMPLE);
  const items = page.locator('.kdar-product__info .kdar-accordion');
  const ingredients = items.nth(1);
  const delivery = items.nth(2);
  await expect(ingredients).not.toHaveAttribute('open', '');
  await ingredients.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(ingredients).toHaveAttribute('open', '');
  await expect(ingredients.locator('.kdar-draft-notice')).toHaveText('Draft for K.DAR to review');
  await page.keyboard.press('Enter');
  await expect(ingredients).not.toHaveAttribute('open', '');
  await delivery.locator('summary').click();
  await expect(delivery.locator('.kdar-draft-notice')).toBeVisible();
  // No invented figures: no digits in the placeholder copy.
  expect(await delivery.innerText()).not.toMatch(/\d/);
});

test('add to cart opens the drawer with count 1', async ({ page }) => {
  await addSimpleOnProductPage(page);
  await expect(cartButton(page).locator('.wc-block-mini-cart__badge')).toHaveText('1');
  const d = drawer(page);
  await expect(d).toHaveAccessibleName(/\S/);
  // Focus moved into the dialog.
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'))).toBe(true);
  // Line item with quantity (labelled) and remove, subtotal, Checkout and View cart.
  await expect(d.getByRole('link', { name: 'Sample perfume simple' })).toBeVisible();
  await expect(d.getByRole('spinbutton')).toHaveValue('1');
  await expect(d.getByRole('spinbutton')).toHaveAccessibleName(/\S/);
  await expect(d.getByRole('button', { name: /remove|إزالة|حذف/i })).toBeVisible();
  await expect(d.locator('.wc-block-mini-cart__footer-subtotal')).toContainText(/1[,٬]?200/);
  const checkout = d.getByRole('link', { name: /^(checkout|إتمام الطلب|الدفع)/i });
  // The theme sets this label through the block's own attribute: fail loudly if WooCommerce stops honouring it.
  const view = d.getByRole('link', { name: 'View cart', exact: true });
  await expect(checkout).toHaveAttribute('href', /\/checkout\/?$/);
  await expect(view).toHaveAttribute('href', /\/cart\/?$/);
  // Escape closes and focus goes back to the button that was pressed (Add to cart).
  await page.keyboard.press('Escape');
  await expect(d).toBeHidden();
  await expect(page.locator('.kdar-product__info').getByRole('button', { name: ADD })).toBeFocused();
});

test('drawer: quantity change and remove work', async ({ page }) => {
  await addSimpleOnProductPage(page);
  const d = drawer(page);
  await d.getByRole('button', { name: /increase|زيادة/i }).click();
  await expect(d.getByRole('spinbutton')).toHaveValue('2');
  await expect(cartButton(page).locator('.wc-block-mini-cart__badge')).toHaveText('2');
  await d.getByRole('button', { name: /remove|إزالة|حذف/i }).click();
  await expect(d.getByRole('link', { name: 'Continue shopping' })).toBeVisible();
});

test('empty mini-cart', async ({ page }) => {
  await page.goto('/');
  await cartButton(page).click();
  const d = drawer(page);
  await expect(d).toBeVisible();
  await expect(d.getByRole('link', { name: 'Continue shopping' })).toBeVisible();
  await expect(d.getByRole('link', { name: 'Continue shopping' })).toHaveAttribute('href', /\/shop\/?$/);
  // Opened with the cart button, Escape returns focus to it.
  await page.keyboard.press('Escape');
  await expect(d).toBeHidden();
  await expect(cartButton(page)).toBeFocused();
});

test('drawer: a change other than aria-hidden does not move focus', async ({ page }) => {
  await page.goto('/');
  await cartButton(page).click();
  const d = drawer(page);
  await expect(d).toBeVisible();
  // Escape only once WooCommerce has moved focus into the drawer (otherwise it can be pressed too early).
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(d).toBeHidden();
  await expect(cartButton(page)).toBeFocused();
  // Focus leaves the cart button, then the closed drawer's class, label and role change (not aria-hidden).
  await page.evaluate(() => {
    (document.activeElement as HTMLElement).blur();
    const el = document.querySelector('.wc-block-mini-cart__drawer') as HTMLElement;
    el.classList.add('kdar-test-touch');
    el.setAttribute('aria-label', 'Changed');
    el.setAttribute('role', 'dialog');
  });
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test('cart page: line item, labelled quantity, remove, totals, delivery threshold', async ({ page }) => {
  await addSimpleOnProductPage(page);
  await page.goto('/cart/');
  const main = page.locator('main');
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(main.getByText('Sample perfume simple').first()).toBeVisible();
  await expect(main.getByRole('spinbutton')).toHaveAccessibleName(/\S/);
  await expect(main.getByRole('button', { name: /remove|إزالة|حذف/i }).first()).toBeVisible();
  await expect(main.getByRole('link', { name: /checkout|إتمام الطلب|الدفع/i })).toBeVisible();
  await expect(main.locator('.kdar-delivery-note')).toContainText('EGP 1,500');
});

async function fillGuestCheckout(page: Page) {
  await page.goto('/checkout/');
  const main = page.locator('main');
  await expect(main.locator('#email')).toBeVisible();
  // Field ids are WooCommerce's, the same in both languages.
  await main.locator('#email').fill('guest@example.com');
  await main.locator('#shipping-first_name').fill('Test');
  await main.locator('#shipping-last_name').fill('Buyer');
  await main.locator('#shipping-address_1').fill('1 Test Street');
  await main.locator('#shipping-city').fill('Nasr City');
  await main.locator('#shipping-postcode').fill('11765');
  await main.locator('#shipping-phone').fill('01012345678');
}

async function chooseGovernorate(page: Page) {
  const state = page.locator('main #shipping-state');
  await expect(state).toBeVisible();
  await state.selectOption('EGC'); // Cairo
}

test('guest can place a cash-on-delivery order', async ({ page }) => {
  test.setTimeout(150_000);
  await addSimpleOnProductPage(page);
  await fillGuestCheckout(page);
  await chooseGovernorate(page);
  const place = page.locator('main .wc-block-components-checkout-place-order-button');
  await expect(place).toBeEnabled();
  await place.click();
  await page.waitForURL(/order-received/, { timeout: 90_000 });
  const main = page.locator('main');
  await expect(main.locator('.wc-block-order-confirmation-summary')).toContainText(/(Order #|رقم الطلب)\s*:?\s*\d+/);
  await expect(main.locator('.wc-block-order-confirmation-summary')).toContainText(/Cash on delivery|عند الاستلام/);
});

test('checkout offers only cash on delivery', async ({ page }) => {
  await addSimpleOnProductPage(page);
  await page.goto('/checkout/');
  await expect(page.locator('main #radio-control-wc-payment-method-options-cod')).toBeVisible();
  await expect(page.locator('main .wc-block-checkout__payment-method .wc-block-components-radio-control__option')).toHaveCount(1);
  await expect(page.locator('main').getByText(/paypal|bank transfer|cheque|credit card/i)).toHaveCount(0);
  // Egypt is the only country; the delivery line states the threshold.
  await expect(page.locator('main .kdar-delivery-note')).toContainText('EGP 1,500');
});

test('checkout needs a phone number and a governorate', async ({ page }) => {
  await addSimpleOnProductPage(page);
  await page.goto('/checkout/');
  const main = page.locator('main');
  const phone = main.locator('#shipping-phone');
  const state = main.locator('#shipping-state');
  await expect(phone).toHaveAttribute('required', '');
  await expect(state).toBeVisible();
  // Nothing filled: placing the order flags both fields and does not leave the page.
  await main.locator('.wc-block-components-checkout-place-order-button').click();
  await expect(phone).toHaveAttribute('aria-invalid', 'true');
  await expect(state).toHaveAttribute('aria-invalid', 'true');
  expect(page.url()).not.toMatch(/order-received/);
  // Egypt is the only country.
  await expect(main.locator('#shipping-country option[value]:not([value=""])')).toHaveCount(1);
  await expect(main.locator('#shipping-country option[value="EG"]')).toHaveCount(1);
});

for (const width of [390, 768, 1440]) {
  test(`product, cart and checkout have no horizontal scroll at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    await page.goto(VARIABLE);
    await expect(page.locator('.kdar-product__info')).toBeVisible();
    expect(await over()).toBeLessThanOrEqual(0);
    await page.goto(SIMPLE);
    await page.locator('.kdar-product__info').getByRole('button', { name: ADD }).click();
    await expect(drawer(page)).toBeVisible();
    expect(await over()).toBeLessThanOrEqual(0);
    await page.goto('/cart/');
    await expect(page.locator('main').getByRole('spinbutton')).toBeVisible();
    expect(await over()).toBeLessThanOrEqual(0);
    await page.goto('/checkout/');
    await expect(page.locator('main #radio-control-wc-payment-method-options-cod')).toBeVisible();
    expect(await over()).toBeLessThanOrEqual(0);
  });
}

test('phone: product page, drawer and cart controls are finger-sized (44 x 44)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(VARIABLE);
  const info = page.locator('.kdar-product__info');
  await expect(info).toBeVisible();
  expect(await undersized(info, 'button, a[href], summary, select, input[type=number], [role=radio] + label, [role=radiogroup] label')).toEqual([]);
  await page.goto(SIMPLE);
  await info.getByRole('button', { name: ADD }).click();
  const d = drawer(page);
  await expect(d).toBeVisible();
  expect(await undersized(d, 'button, a[href], input[type=number]')).toEqual([]);
  await page.goto('/cart/');
  const main = page.locator('main');
  await expect(main.getByRole('spinbutton')).toBeVisible();
  expect(await undersized(main, 'button, a[href], input[type=number]')).toEqual([]);
  // Checkout: every button, link, field and choice a finger must hit.
  // Inline links inside a sentence (the terms and privacy line) are exempt from the target-size rule (WCAG 2.5.8).
  await page.goto('/checkout/');
  await expect(page.locator('main #radio-control-wc-payment-method-options-cod')).toBeVisible();
  expect(await undersized(page.locator('main'), 'button, a[href]:not(.wc-block-checkout__terms a), input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, .wc-block-components-checkbox, .wc-block-components-radio-control__option')).toEqual([]);
});

test('the free-delivery progress bar is not rebuilt', async ({ page }) => {
  await addSimpleOnProductPage(page);
  await expect(drawer(page).locator('progress, [role=progressbar], .cart-progress')).toHaveCount(0);
});
