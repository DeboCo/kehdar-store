import { test, expect as baseExpect, Page, APIRequestContext, Browser } from '@playwright/test';

// Ratings (plan Task 6): 1-5 stars, account required, one rating per account and product, average in admin.
const expect = baseExpect.configure({ timeout: 60_000 });
test.describe.configure({ timeout: 400_000, mode: 'serial' });

const PAGE = '/find-your-scent/';
const results = (page: Page) => page.locator('.kdar-scent__result');

async function wpLogin(page: Page, user = 'admin', pass = 'password') {
  await page.goto('/wp-login.php');
  await page.fill('#user_login', user);
  await page.fill('#user_pass', pass);
  await page.click('#wp-submit');
  await page.waitForURL(/wp-admin|my-account/);
}
async function quickWork(page: Page) {
  await page.goto(PAGE);
  await page.getByRole('button', { name: 'Work or university', exact: true }).click();
  await page.getByRole('button', { name: 'Show my results now', exact: true }).click();
  await expect(results(page)).toHaveCount(5);
}
async function restAs(browser: Browser, baseURL: string, user: string, pass: string): Promise<{ api: APIRequestContext; nonce: string; close: () => Promise<void> }> {
  const ctx = await browser.newContext({ baseURL });
  const api = ctx.request;
  await api.post('/wp-login.php', { form: { log: user, pwd: pass }, maxRedirects: 0 });
  const nonce = (await (await api.get('/wp-admin/admin-ajax.php?action=rest-nonce')).text()).trim();
  return { api, nonce, close: () => ctx.close() };
}
async function adminColumn(page: Page, sku: string) {
  await page.goto(`/wp-admin/edit.php?post_type=product&s=${sku}`);
  return (await page.locator('tbody tr').first().locator('td.column-kdar_rating').innerText()).trim();
}

let ratedSku = '';
let ratedName = '';

test('logged out: Rate this leads to login and back to the same results, no dialog opens by itself', async ({ page }) => {
  await quickWork(page);
  const before = await page.locator('.kdar-scent__name').allTextContents();
  await results(page).first().getByRole('button', { name: /rate this/i }).click();
  await page.waitForURL(/my-account/);
  await page.fill('#username', 'admin');
  await page.fill('#password', 'password');
  await page.locator('button[name="login"]').click();
  await page.waitForURL(/find-your-scent/);
  await expect(results(page)).toHaveCount(5);
  expect(await page.locator('.kdar-scent__name').allTextContents()).toEqual(before);
  await expect(page.locator('.kdar-scent__dialog')).toHaveCount(0); // the dialog is added to <body>, not inside .kdar-scent
});

test('logged in: rate 4 stars, then change to 2; one rating is kept', async ({ page }) => {
  await wpLogin(page);
  await quickWork(page);
  const first = results(page).first();
  ratedName = (await first.locator('.kdar-scent__name').innerText()).trim();
  await first.getByRole('button', { name: /rate this/i }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('radio', { name: '4 stars' }).check();
  await dialog.getByRole('textbox').fill('Nice for the office');
  await dialog.getByRole('button', { name: 'Save rating' }).click();
  await expect(dialog).toBeHidden();
  ratedSku = await first.getAttribute('data-sku') as string;
  await first.getByRole('button', { name: /rate this/i }).click();
  await expect(dialog.getByRole('radio', { name: '4 stars' })).toBeChecked();
  await dialog.getByRole('radio', { name: '2 stars' }).check();
  await dialog.getByRole('button', { name: 'Save rating' }).click();
  await expect(dialog).toBeHidden();
  const nonce = (await (await page.request.get('/wp-admin/admin-ajax.php?action=rest-nonce')).text()).trim();
  const mine = await (await page.request.get(`/wp-json/kdar/v1/scent/rating?sku=${ratedSku}`, { headers: { 'X-WP-Nonce': nonce } })).json();
  expect(mine.stars).toBe(2);
  await page.goto(`/wp-admin/edit.php?post_type=product&page=kdar-scent-ratings&sku=${ratedSku}`);
  await expect(page.locator('table.kdar-ratings tbody tr')).toHaveCount(1);
  await expect(page.locator('table.kdar-ratings tbody tr').first()).toContainText(ratedName);
});

test('admin column shows the average of two accounts, and deleting a user removes their rating', async ({ page, browser, baseURL }) => {
  const admin = await restAs(browser, baseURL!, 'admin', 'password');
  const made = await admin.api.post('/wp-json/wp/v2/users', { headers: { 'X-WP-Nonce': admin.nonce }, data: { username: `rater${Date.now()}`, email: `r${Date.now()}@example.com`, password: 'Rater-pass-123', roles: ['customer'] } });
  expect(made.status()).toBe(201);
  const userId = (await made.json()).id;
  const rater = await restAs(browser, baseURL!, (await made.json()).username, 'Rater-pass-123');
  const saved = await rater.api.post('/wp-json/kdar/v1/scent/rating', { headers: { 'X-WP-Nonce': rater.nonce }, data: { sku: ratedSku, stars: 5 } });
  expect(saved.status(), await saved.text()).toBe(200);
  await rater.close();
  await wpLogin(page);
  expect(await adminColumn(page, ratedSku)).toBe('3.5 ★ (2)');
  const del = await admin.api.delete(`/wp-json/wp/v2/users/${userId}?force=true&reassign=1`, { headers: { 'X-WP-Nonce': admin.nonce } });
  expect(del.status()).toBe(200);
  await admin.close();
  expect(await adminColumn(page, ratedSku)).toBe('2.0 ★ (1)');
});

test('rating API guards', async ({ request, browser, baseURL }) => {
  expect((await request.post('/wp-json/kdar/v1/scent/rating', { data: { sku: 'PRD-100001', stars: 4 } })).status()).toBe(401);
  const admin = await restAs(browser, baseURL!, 'admin', 'password');
  const post = (data: Record<string, unknown>) => admin.api.post('/wp-json/kdar/v1/scent/rating', { headers: { 'X-WP-Nonce': admin.nonce }, data });
  expect((await post({ sku: 'PRD-100001', stars: 0 })).status()).toBe(400);
  expect((await post({ sku: 'PRD-100001', stars: 6 })).status()).toBe(400);
  expect((await post({ sku: 'PRD-999999', stars: 4 })).status()).toBe(404);
  expect((await post({ sku: 'PRD-100001', stars: 4, comment: 'x'.repeat(1001) })).status()).toBe(400);
  await admin.close();
});

test('rating dialog works with the keyboard', async ({ page }) => {
  await wpLogin(page);
  await quickWork(page);
  const opener = results(page).nth(1).getByRole('button', { name: /rate this/i });
  await opener.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('radio').first()).toBeFocused();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)).toBe('solid'); // theme focus outline
  expect((await dialog.getByRole('button', { name: 'Cancel', exact: true }).boundingBox())!.width).toBeGreaterThanOrEqual(44);
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test('minors: if loading my rating fails, no empty dialog opens and an error shows', async ({ page }) => {
  await wpLogin(page);
  await quickWork(page);
  await page.route(/scent\/rating\?sku=/, (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"down"}' }));
  await results(page).first().getByRole('button', { name: /rate this/i }).click();
  await expect(page.locator('.kdar-scent .kdar-scent__error')).not.toBeEmpty();
  await expect(page.locator('.kdar-scent__dialog')).toHaveCount(0);
});
