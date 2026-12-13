import { test, expect as baseExpect, Page, Browser, BrowserContext } from '@playwright/test';

const expect = baseExpect.configure({ timeout: 60_000 }); // form posts on Playground can take well over 5 s

// Owner 2026-12-13 (spec 2026-12-13-footer-signup-design.md): Sign up = a K.DAR account (email, password, optional
// phone) with an unticked news box; the choice can be changed on Account details; opted-in accounts go to Hostinger
// Reach, and wait on the site while Reach is missing or not connected (the dev sites have no Reach plugin).
test.describe.configure({ mode: 'serial', timeout: 400_000 }); // Playground's PHP is slow, wp-admin most of all
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== 'en', 'English labels; the Arabic site is not on live (DW27/DW59)');
});

const BOX = 'Send me news and early access to new launches from K.DAR.';
const LEAVE = 'To stop the emails, use the unsubscribe link at the bottom of any K.DAR email.';
const stamp = Date.now();
const email = (tag: string) => `news-${tag}-${stamp}@example.com`;

async function register(page: Page, mail: string, opts: { phone?: string; news?: boolean } = {}) {
  await page.goto('/my-account/');
  await page.fill('#reg_email', mail);
  await page.fill('#reg_password', 'K.dar-test-2026!x');
  if (opts.phone) await page.fill('#reg_billing_phone', opts.phone);
  if (opts.news) await page.getByLabel(BOX).check();
  await page.click('button[name="register"]');
  await expect(page.locator('.woocommerce-MyAccount-navigation')).toBeVisible();
}

/** The "K.DAR news" table on the user's admin screen, read as the dev admin (one signed-in context for the file). */
let admin: { ctx: BrowserContext; nonce: string } | null = null;
async function adminNews(browser: Browser, baseURL: string, mail: string) {
  if (!admin) {
    const ctx = await browser.newContext({ baseURL });
    await ctx.request.post('/wp-login.php', { form: { log: 'admin', pwd: 'password' }, maxRedirects: 0 });
    const nonce = (await (await ctx.request.get('/wp-admin/admin-ajax.php?action=rest-nonce')).text()).trim();
    admin = { ctx, nonce };
  }
  const users = await (await admin.ctx.request.get(`/wp-json/wp/v2/users?search=${encodeURIComponent(mail)}&context=edit`, { headers: { 'X-WP-Nonce': admin.nonce } })).json();
  expect(Array.isArray(users) && users.length, `no user found for ${mail}`).toBe(1);
  const page = await admin.ctx.newPage();
  await page.goto(`/wp-admin/user-edit.php?user_id=${users[0].id}`);
  const rows = page.locator('.kdar-news-admin tr');
  await expect(rows).toHaveCount(4);
  const out: Record<string, string> = {};
  for (let i = 0; i < 4; i++) {
    out[(await rows.nth(i).locator('th').innerText()).trim()] = (await rows.nth(i).locator('td').innerText()).trim();
  }
  await page.close();
  return out;
}
test.afterAll(async () => {
  await admin?.ctx.close();
});

async function saveDetails(page: Page, news: boolean) {
  await page.goto('/my-account/edit-account/');
  await page.fill('#account_first_name', 'Test');
  await page.fill('#account_last_name', 'Shopper');
  const box = page.getByLabel(BOX);
  if (news) await box.check();
  else await box.uncheck();
  await page.click('button[name="save_account_details"]');
  await expect(page.getByRole('alert').filter({ hasText: 'Account details changed successfully.' })).toBeVisible();
}

test('My account shows a register form: email, password, optional phone, unticked news box', async ({ page }) => {
  await page.goto('/my-account/');
  await expect(page.locator('#reg_email')).toBeVisible();
  await expect(page.locator('#reg_password')).toBeVisible();
  await expect(page.locator('#reg_billing_phone')).toBeVisible();
  await expect(page.locator('#reg_billing_phone')).not.toHaveAttribute('required', /.*/);
  await expect(page.getByLabel(BOX)).not.toBeChecked();
});

test('registering with the box ticked opts the account in and leaves it waiting (no Reach on dev)', async ({ page, browser, baseURL }) => {
  const mail = email('yes');
  await register(page, mail, { phone: '+20 100-123-4567', news: true });
  await page.goto('/my-account/edit-account/');
  await expect(page.getByLabel(BOX)).toBeChecked();
  await expect(page.getByText(LEAVE)).toBeVisible();
  const news = await adminNews(browser, baseURL!, mail);
  expect(news['Opted in']).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  expect(news['Reach']).toBe('waiting');
  expect(news['Phone sent to Reach']).toBe('+201001234567');
});

test('registering without ticking: box unticked on Account details, no opt-in', async ({ page, browser, baseURL }) => {
  const mail = email('no');
  await register(page, mail);
  await page.goto('/my-account/edit-account/');
  await expect(page.getByLabel(BOX)).not.toBeChecked();
  const news = await adminNews(browser, baseURL!, mail);
  expect(news['Opted in']).toBe('no');
  expect(news['Reach']).toBe('—');
});

test('ticking later on Account details opts in; saving again keeps the first date; unticking a waiting account clears it', async ({ page, browser, baseURL }) => {
  const mail = email('later');
  await register(page, mail, { phone: '0100 123' });
  await saveDetails(page, true);
  const first = await adminNews(browser, baseURL!, mail);
  expect(first['Reach']).toBe('waiting');
  expect(first['Phone sent to Reach']).toBe('—'); // not a complete Egyptian mobile: left out of the Reach contact
  await page.waitForTimeout(1100);
  await saveDetails(page, true);
  const second = await adminNews(browser, baseURL!, mail);
  expect(second['Opted in']).toBe(first['Opted in']);
  await saveDetails(page, false);
  const left = await adminNews(browser, baseURL!, mail);
  expect(left['Opted in']).toBe('no');
  expect(left['Reach']).toBe('—');
  expect(left['Left']).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
});
