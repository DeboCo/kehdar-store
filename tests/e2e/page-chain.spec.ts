import { test, expect as baseExpect, Page } from '@playwright/test';

// Page-to-page scrolling: at the end of a collection page, continued downward input fills a line and then opens
// the "next in the house" band's own link. The destination is read from the band, so these tests do not depend
// on the collection order; they use /product-category/perfumes/ as a collection page.
const expect = baseExpect.configure({ timeout: 20_000 });
const START = '/product-category/perfumes/';
const band = (page: Page) => page.locator('.kdar-next');
const bandHref = async (page: Page) => new URL((await band(page).locator('a[href]').first().getAttribute('href'))!, page.url()).pathname;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const here = (page: Page) => new URL(page.url()).pathname;

async function toEnd(page: Page) {
  await page.goto(START);
  await expect(page.locator('.kdar-next__progress')).toHaveCount(1); // page-chain.js is running
  await page.waitForLoadState('load');
  // Lazy images and the grid can still make the page taller after the first scroll: settle at the true end.
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await sleep(500);
  }
  await expect.poll(() => page.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 2)).toBe(true);
  await sleep(450); // rest at the end: the next input is a fresh gesture
}
// Wheel notches are dispatched inside the page every 60 ms: the real mouse path goes through DevTools and its
// round trip is slower than a real wheel when the machine is busy. The page script does not look at isTrusted.
async function wheelFor(page: Page, ms: number) {
  await page.evaluate(async (total) => {
    const t0 = performance.now();
    while (performance.now() - t0 < total && location.pathname.includes('perfumes')) {
      document.body.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true }));
      await new Promise((r) => setTimeout(r, 60));
    }
  }, ms).catch(() => {}); // the page may navigate away mid-loop
}

test('continued scrolling at the end opens the next page', async ({ page }) => {
  await toEnd(page);
  const href = await bandHref(page);
  const nav = page.waitForURL((u) => u.pathname === href, { timeout: 15_000 });
  await wheelFor(page, 4000);
  await nav;
});

test('a short flick does not navigate', async ({ page }) => {
  await toEnd(page);
  await page.evaluate(() => document.body.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, bubbles: true })));
  await sleep(1400);
  expect(here(page)).toBe(START);
});

test('clicking the band navigates', async ({ page }) => {
  await toEnd(page);
  const href = await bandHref(page);
  await band(page).locator('a[href]').first().click();
  await page.waitForURL((u) => u.pathname === href);
});
