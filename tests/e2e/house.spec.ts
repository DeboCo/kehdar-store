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
const AR_BANNER = 'حكايتنا';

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

  // One h1 ("Our Story"; "حكايتنا" on the Arabic site) and the owner's English subtitle, kept as written on both sites.
  await expect(main.locator('h1')).toHaveCount(1);
  await expect(main.locator('h1')).toHaveText(lang === 'ar' ? AR_BANNER : 'Our Story');
  await expect(main.locator('.kdar-banner__intro')).toHaveText(story.subtitle);

  // The three section headings, in order, exactly.
  const h2 = (await main.locator('h2').allTextContents()).map(norm);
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

test('the House page has no draft notice, but the other pages keep theirs', async ({ page }) => {
  await page.goto(HOUSE);
  await expect(page.locator('main .kdar-draft-notice')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(NOTICE);
  await expect(page.locator('main.kdar-house .kdar-house-art')).toHaveCount(1);
  await expect(page.locator('main .kdar-logo, main .kdar-mark')).toHaveCount(0);
  await page.goto('/help-centre/');
  await expect(page.locator('main .kdar-draft-notice').first()).toHaveText(NOTICE);
});

for (const width of [390, 768, 1440]) {
  test(`the House page does not scroll sideways at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(HOUSE);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
}
