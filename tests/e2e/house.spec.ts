import { test, expect, Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

// The owner's "Our Story" text (decision DW52). The tests compare the page to the source files read at test time,
// so any drift from the owner's words fails.
const DIR = 'C:/Users/Mohanned/Documents/Brains Center/10 Projects/Kehdar Project/03 Website/Content/';
const FILES = {
  en: 'House of K.DAR - Our Story (English draft 2026-11-29).md',
  ar: 'House of K.DAR - Our Story (owner text 2026-11-29).md',
};
const HOUSE = '/the-story-of-k-dar/';
const NOTICE = 'Draft for K.DAR to review';
// Owner decision DW59: customer pages never mix languages. The English site ends with the owner's English line from
// the new copy document (not the Arabic tagline of the story file); the Arabic site keeps the Arabic tagline.
const EN_TAGLINE = 'KEHDAR — A House of Endless Possibilities.';
const EN_BANNER = 'The House of K.DAR';
const AR_BANNER = 'دار K.DAR';

type Story = { subtitle: string; sections: { heading: string; paras: string[] }[]; closing: string[] };

// Reads the part of a source file below its first-level title: "### " is the subtitle, "## " a section heading,
// "**...**" the two closing lines, "*(...)*" the English gloss. Paragraphs are separated by blank lines.
function readStory(lang: 'en' | 'ar'): Story {
  const raw = readFileSync(DIR + FILES[lang], 'utf8').replace(/\r/g, '');
  const body = raw.slice(raw.indexOf('\n# Our Story') + 1).split('\n').slice(1);
  const story: Story = { subtitle: '', sections: [], closing: [] };
  for (const line of body.map((l) => l.trim()).filter(Boolean)) {
    if (line.startsWith('### ')) story.subtitle = line.slice(4);
    else if (line.startsWith('## ')) story.sections.push({ heading: line.slice(3), paras: [] });
    else if (line.startsWith('**') || line.startsWith('*(')) story.closing.push(line.replace(/^\*+|\*+$/g, ''));
    else story.sections[story.sections.length - 1].paras.push(line);
  }
  return story;
}

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test('the source files hold three sections and the closing lines', () => {
  for (const lang of ['en', 'ar'] as const) {
    const s = readStory(lang);
    expect(s.sections.map((x) => x.paras.length), lang).toEqual([3, 3, 4]);
    expect(s.closing.length, lang).toBe(lang === 'en' ? 3 : 2);
  }
});

test('the House page shows the owner story word for word', async ({ page }, info) => {
  const lang = info.project.name as 'en' | 'ar';
  const story = readStory(lang);
  await page.goto(HOUSE);
  const main = page.locator('main.kdar-house');
  await expect(main).toHaveCount(1);

  // One h1 ("The House of K.DAR"; "دار K.DAR" on the Arabic site) and the owner's English subtitle, kept as written on both sites.
  await expect(main.locator('h1')).toHaveCount(1);
  await expect(main.locator('h1')).toHaveText(lang === 'ar' ? AR_BANNER : EN_BANNER);
  await expect(main.locator('.kdar-banner__intro')).toHaveText(story.subtitle);

  // The three section headings, in order, exactly (the product row below the story has its own heading).
  const h2 = (await main.locator('.kdar-house-row h2').allTextContents()).map(norm);
  expect(h2).toEqual(story.sections.map((x) => x.heading));

  // Every paragraph of every section appears verbatim (so the distinctive sentences do too).
  const paras = (await main.locator('p').allTextContents()).map(norm);
  for (const s of story.sections) for (const p of s.paras) expect(paras, p.slice(0, 40)).toContain(norm(p));

  // The closing lines.
  expect(paras).toContain(norm(story.closing[0]));
  expect(paras).toContain(norm(lang === 'en' ? EN_TAGLINE : story.closing[1]));
});

test('the closing lines carry their languages and never mix them', async ({ page }, info) => {
  const lang = info.project.name as 'en' | 'ar';
  const story = readStory(lang);
  await page.goto(HOUSE);
  const main = page.locator('main.kdar-house');
  if (lang === 'ar') {
    const tag = main.locator('[lang="ar"][dir="rtl"]');
    await expect(tag).toHaveCount(1);
    expect(norm(await tag.locator('xpath=ancestor-or-self::p[1]').innerText())).toBe(norm(story.closing[1]));
  } else {
    // No Arabic anywhere in the English page body, and no language marks needed.
    expect(await main.innerText()).not.toMatch(/[؀-ۿ]/);
    await expect(main.locator('[lang]')).toHaveCount(0);
  }
});

test('the House page has no draft notice; on other pages it is shown to staff only', async ({ page }) => {
  await page.goto(HOUSE);
  await expect(page.locator('main .kdar-draft-notice')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(NOTICE);
  await expect(page.locator('main .kdar-logo, main .kdar-mark')).toHaveCount(0);
  await page.goto('/faqs/');
  await expect(page.locator('main .kdar-draft-notice')).toHaveCount(0);
});

// Layout (owner, 2026-12-08): three rows that alternate text and photo, the closing lines, the "Discover Our Creations"
// product row, then a Find Your Scent button. On a phone every row shows its photo first.
test('the story rows alternate photo sides, then the products and the Find Your Scent button follow', async ({ page }, info) => {
  const rtl = info.project.name === 'ar';
  const sides = async () =>
    page.locator('.kdar-house-row').evaluateAll((rows) =>
      rows.map((r) => {
        const m = r.querySelector('.kdar-house-row__media')!.getBoundingClientRect();
        const c = r.querySelector('.kdar-house-row__copy')!.getBoundingClientRect();
        return { mediaLeft: m.left < c.left, mediaAbove: m.bottom <= c.top + 1 };
      })
    );
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(HOUSE);
  const rows = page.locator('.kdar-house-row');
  await expect(rows).toHaveCount(3);
  // Text then photo, photo then text, text then photo, in reading order (mirrored on the Arabic site).
  expect((await sides()).map((s) => s.mediaLeft)).toEqual(rtl ? [true, false, true] : [false, true, false]);
  for (const img of await rows.locator('img').all()) expect(await img.getAttribute('alt')).toBe('');
  await expect(page.locator('main .kdar-house-finale')).toHaveCount(1);
  const notable = page.locator('main #notable');
  await expect(notable.locator('h2')).toHaveText(rtl ? 'اكتشف إبداعاتنا' : 'Discover Our Creations');
  expect(await notable.locator('.wc-block-product').count()).toBeGreaterThan(0);
  const find = page.locator('main .kdar-house-next').getByRole('link', { name: rtl ? 'اكتشف عطرك' : 'Find Your Scent' });
  await expect(find).toHaveAttribute('href', /\/find-your-scent\/$/);
  // Reading order: finale, then products, then the button.
  const order = await page.locator('main .kdar-house-finale, main #notable, main .kdar-house-next').evaluateAll((els) => els.map((e) => e.className));
  expect(order.map((c) => (c.includes('finale') ? 'finale' : c.includes('notable') ? 'notable' : 'next'))).toEqual(['finale', 'notable', 'next']);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  expect((await sides()).map((s) => s.mediaAbove)).toEqual([true, true, true]);
});

for (const width of [390, 768, 1440]) {
  test(`the House page does not scroll sideways at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(HOUSE);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
}

// The Arabic story (with its inline lang/dir span) must also be valid in the block editor. editor.spec.ts runs on the
// English site only, so this checks the Arabic pattern text on the Arabic site.
test('the Arabic house story is editor-valid', async ({ page }, info) => {
  test.skip(info.project.name !== 'ar', 'the Arabic text only exists on the Arabic site');
  test.setTimeout(240_000);
  await page.goto('/wp-login.php');
  await page.fill('#user_login', 'admin');
  await page.fill('#user_pass', 'password');
  await page.click('#wp-submit');
  await page.goto('/wp-admin/post-new.php?post_type=page');
  await page.waitForFunction(() => (window as any).wp?.data?.select('core/block-editor') && document.querySelector('.editor-visual-editor, .edit-post-visual-editor'), null, { timeout: 120_000 });
  await expect
    .poll(() => page.evaluate(() => ((window as any).wp.data.select('core').getBlockPatterns() || []).some((p: any) => p.name === 'kdar/house-story')), { timeout: 60_000 })
    .toBe(true);
  const text = await page.evaluate(() => {
    const w = (window as any);
    for (const s of ['kdar/house-banner', 'kdar/house-story']) {
      const p = w.wp.data.select('core').getBlockPatterns().find((x: any) => x.name === s);
      w.wp.data.dispatch('core/block-editor').insertBlocks(w.wp.blocks.parse(p.content));
    }
    return '';
  });
  void text;
  const result = await page.evaluate(() => {
    const all = (bs: any[]): any[] => bs.flatMap((b) => [b, ...all(b.innerBlocks)]);
    const blocks = all((window as any).wp.data.select('core/block-editor').getBlocks());
    return { invalid: blocks.filter((b) => !b.isValid).map((b) => b.name), arabicSpan: blocks.some((b) => /lang="ar" dir="rtl"/.test(b.attributes?.content ?? '')) };
  });
  expect(result.invalid).toEqual([]);
  expect(result.arabicSpan).toBe(true);
  await expect(page.locator('.block-editor-warning')).toHaveCount(0);
});
