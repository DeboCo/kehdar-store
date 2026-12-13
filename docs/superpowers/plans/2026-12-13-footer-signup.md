# Footer sign-up strip, social icons, link columns, news box: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Creed-style footer for kehdar.com (sign-up strip, Connect with us icons, Help & Information and Terms & Conditions columns), account sign-up with a "send me news" box that feeds Hostinger Reach, and a real Cookies Policy.

**Architecture:** Everything lives in the `kdar` block theme, in code, both languages via `kdar_t()`. Footer = patterns + `footer.css`. Sign-up = WooCommerce My account register form, plus a new `inc/news.php` that stores the choice in user meta and hands opted-in contacts to Reach through its public action `hostinger_reach_submit`, retrying while Reach is not connected. Pages and options come from `dev/seed.php` locally and a one-off `dev/live-footer-signup.php` on live.

**Tech Stack:** WordPress 7.1.5 + WooCommerce (Playground dev sites), PHP, CSS, Playwright e2e.

**Spec:** `docs/superpowers/specs/2026-12-13-footer-signup-design.md`

**Worktree:** `C:/Users/Mohanned/kehdar-wt-footer`, branch `feat/footer-signup` (from main = live 74c0e4c). The main project folder belongs to another session: do not switch its branch.

## Global Constraints

- Every visible line in English and Arabic (`kdar_t( $en, $ar )` / `kdar_e` / `kdar_attr`); Arabic is a first pass.
- Strip line (EN): "Sign up to receive the latest news from K.DAR and private early access to new launches." No discount wording anywhere.
- News box (EN): "Send me news and early access to new launches from K.DAR." Always **unticked** by default.
- Leaving line (EN): "To stop the emails, use the unsubscribe link at the bottom of any K.DAR email."
- Reach group name: "K.DAR newsletter".
- Touch targets ≥ 44 px at ≤ 960 px (DW09). Logical CSS properties so RTL mirrors.
- No Creed name, logo or typeface. Icons: Instagram, Facebook, X, TikTok; non-clickable while their link is empty.
- Testing (owner's rule): one run of the affected specs in `en` per task; one full suite at the end.

## Review Focus

1. **Reach plugin absent (dev sites) or not connected (live today):** ticking the box must still create the account and leave it marked `waiting`, with no PHP warning. Test in Task 3.
2. **Registering without ticking:** account is created, no opt-in meta, nothing sent. Test in Task 3.
3. **An already opted-in customer saves Account details again:** must not send a second contact or reset the opt-in date. Test in Task 3 (`kdar_news_optin` unchanged after a second save).
4. **Phone given in a form Reach rejects** (e.g. "0100 123 4567", "+20 100…"): normalised to E.164 `+20…` for Egyptian mobiles, otherwise left out of the Reach contact; the account keeps what was typed. Unit-style check in Task 3 via `kdar_news_phone_e164()`.
5. **Arabic site and phone width:** strip stacks without side scroll, icons keep their names. Test in Task 1 (ar project, 390 px).

---

### Task 1: Footer strip, icons and headed columns

**Files:**
- Create: `wp-content/themes/kdar/patterns/footer-signup.php` (strip: line, Sign up button, Connect with us + icons)
- Modify: `wp-content/themes/kdar/patterns/footer-links.php` (two headed columns)
- Modify: `wp-content/themes/kdar/parts/footer.html` (strip above `kdar-footer__grid`)
- Modify: `wp-content/themes/kdar/inc/pages.php` (add `kdar_social_links()`)
- Modify: `wp-content/themes/kdar/assets/css/footer.css`
- Test: `tests/e2e/footer-banner.spec.ts`, `tests/e2e/pages.spec.ts:14-15` (7 → 10 links)

**Interfaces:**
- Produces: `kdar_social_links(): array` → list of `array( 'key' => 'instagram'|'facebook'|'x'|'tiktok', 'label' => string, 'url' => string )`, urls `''` for now. Classes `.kdar-signup`, `.kdar-signup__text`, `.kdar-signup__button`, `.kdar-social`, `.kdar-footer-heading`, `.kdar-footer-links`.

- [ ] **Step 1: Update the failing tests.** In `footer-banner.spec.ts` replace the seven-link test and the "no newsletter" test with:
  - `footer has the sign-up strip, Connect with us and four named icons`: `.kdar-signup__text` has the strip line (EN/AR); `.kdar-signup__button` link pathname is `/my-account/`; `.kdar-social` contains 4 elements with `role="img"` named Instagram, Facebook, X, TikTok and **0** `a` elements.
  - `footer has two headed columns with the ten links, in order`: headings `['Help & Information','Terms & Conditions']` (AR `['المساعدة والمعلومات','الشروط والأحكام']`); links (EN label, AR label, path) in order: Contact Us/تواصل معنا//contact-us/, Help Centre/مركز المساعدة//faqs/, Returns Policy/سياسة الاسترجاع//returns-exchanges/, Delivery Information/معلومات التوصيل//shipping-delivery/, Online Benefits/مزايا التسوق عبر الإنترنت//online-benefits/, Visit Us/زرنا//visit-us/, Privacy Policy/سياسة الخصوصية//privacy-policy/, Terms & Conditions/الشروط والأحكام//terms-conditions/, User Content Terms/شروط محتوى المستخدم//user-content-terms/, Cookies Policy/سياسة ملفات تعريف الارتباط//cookies-policy/. Tagline and "© 2026 K.DAR" unchanged.
  - `footer strip at 390 px: no side scroll, button and links ≥ 44 px tall`.
  - In `pages.spec.ts` expect 10 hrefs.
- [ ] **Step 2: Run** `npx playwright test tests/e2e/footer-banner.spec.ts --project=en` → FAIL (no `.kdar-signup`).
- [ ] **Step 3: Implement.** Icons are inline SVG line icons in `currentColor` (ink), 22 px, inside `<span role="img" aria-label="…">` when the url is empty, `<a href aria-label>` otherwise. The button reuses `.kdar-btn-ink`. Signed-in visitors: the button href is `wc_customer_edit_account_url()`; signed-out: `wc_get_page_permalink( 'myaccount' )`. Strip layout: grid `text | button | social` on desktop with `border-block` lines; one column at ≤ 760 px. Columns grid: `1.4fr 1fr 1fr` (brand, two columns).
- [ ] **Step 4: Run** the two specs `--project=en` → PASS; then `footer-banner.spec.ts --project=ar` → PASS.
- [ ] **Step 5: Commit** `Footer: sign-up strip, Connect with us icons, two headed link columns`.

### Task 2: The three pages and the Cookies Policy text

**Files:**
- Modify: `dev/seed.php` (`kdar_seed_footer_page_defs()` gains `online-benefits`, `user-content-terms`, `cookies-policy`; new `kdar_cookies_policy_content(): string`)
- Test: `tests/e2e/pages.spec.ts` (new test)

**Interfaces:**
- Produces: `kdar_cookies_policy_content(): string` — serialized blocks for the whole page (page banner + help layout, body = the policy), in the site language. Used by Task 4's live script.

- [ ] **Step 1: Write the failing test** `cookies policy names the cookies the site sets`: `/cookies-policy/` returns 200, `main h1` = "Cookies Policy" (AR "سياسة ملفات تعريف الارتباط"); the body text contains `wp_woocommerce_session_`, `wordpress_logged_in_`, `store_notice`, `sbjs_`, and the EN sentence "K.DAR does not use advertising or analytics trackers."; `/online-benefits/` and `/user-content-terms/` return 200 with an h1.
- [ ] **Step 2: Run** `npx playwright test tests/e2e/pages.spec.ts --project=en` → FAIL (404).
- [ ] **Step 3: Implement.** Policy sections (h2 + paragraphs/lists): What cookies are · Cookies the shop needs (the bag and checkout session; signing in; remembering a closed notice — with the names) · Where a visit came from (`sbjs_*`, WooCommerce order attribution: source of the visit saved with an order, stays with K.DAR, not sold or shared) · Browser storage (Find Your Scent answers, page-to-page scrolling; cleared when the tab closes) · No advertising or analytics trackers · How to delete or block cookies (browser settings; the bag and sign-in stop working without the needed ones) · Questions → link to /contact-us/ · "Last updated: 13 December 2026". Keep the draft notice block. The other two pages use the existing placeholder defs (titles from Task 1's labels).
- [ ] **Step 4: Run** → PASS (restart the dev site so the seed runs).
- [ ] **Step 5: Commit** `Pages: Online Benefits, User Content Terms, Cookies Policy text`.

### Task 3: Account sign-up and the news box (`inc/news.php`)

**Files:**
- Create: `wp-content/themes/kdar/inc/news.php`; require it in `functions.php` next to `inc/checkout.php`
- Modify: `dev/seed.php` (`woocommerce_enable_myaccount_registration = yes`, `woocommerce_registration_generate_password = no`)
- Modify: `wp-content/themes/kdar/assets/css/pages.css` (box and phone field on My account)
- Test: `tests/e2e/news.spec.ts`

**Interfaces:**
- Consumes: Reach's `do_action( 'hostinger_reach_submit', array( 'email', 'phone', 'group', 'metadata' => array( 'plugin' => 'kdar' ) ) )`; success is known only from `hostinger_reach_contact_submitted` firing with the same email (the not-connected path fires nothing).
- Produces:
  - user meta `kdar_news_optin` (`'Y-m-d H:i:s'` site time, set once) and `kdar_news_reach` (`'waiting'` | `'sent'`)
  - `kdar_news_opt_in( int $user_id ): void` — sets meta if not already opted in, then `kdar_news_send()`
  - `kdar_news_send( int $user_id ): bool` — true and `sent` only when Reach confirmed; otherwise `waiting`
  - `kdar_news_send_waiting(): int` — sends every `waiting` account; hooked to `hostinger_reach_site_connected` and daily cron `kdar_news_retry`
  - `kdar_news_phone_e164( string $phone ): string` — `'+20…'` for Egyptian mobiles (`01[0125]` + 8 digits, spaces/dashes/+20/0020 tolerated), else `''`

- [ ] **Step 1: Write the failing tests** in `news.spec.ts` (`en` only):
  - `My account shows a register form: email, password, optional phone, unticked news box` (box label is the constraint's EN text; `input[type=checkbox]` not checked).
  - `registering with the box ticked opts the account in and leaves it waiting (no Reach on dev)`: register a fresh email + password + phone `010 1234 5678`; land signed in; Account details shows the box checked and the leaving line; an admin REST/user-edit check shows `kdar_news_reach` = `waiting` (expose both meta values read-only on the WP admin user-edit screen in a small "K.DAR news" table, which the test reads).
  - `registering without ticking: box unticked on Account details, no opt-in`.
  - `ticking later on Account details opts in; saving again keeps the first date`.
  - `unticking a waiting account clears the opt-in, so it is never sent` (admin table: no opt-in, "left" date shown).
  - `kdar_news_phone_e164`: checked through the admin table after registering with `+20 100-123-4567` (shows `+201001234567`) — the table shows the value that would be sent.
- [ ] **Step 2: Run** `npx playwright test tests/e2e/news.spec.ts --project=en` → FAIL.
- [ ] **Step 3: Implement.** Hooks: `woocommerce_register_form` (phone + box, with nonce-free WooCommerce form), `woocommerce_created_customer` (save phone to `billing_phone`; opt in when ticked), `woocommerce_edit_account_form` (box checked from meta + leaving line), `woocommerce_save_account_details` (opt in when newly ticked; unticking deletes `kdar_news_optin` and `kdar_news_reach` and sets `kdar_news_left` = date, so a `waiting` account is never sent; it cannot remove a `sent` contact from Reach, per spec), `show_user_profile`/`edit_user_profile` (admin table). Schedule `kdar_news_retry` daily on `init` if not scheduled.
- [ ] **Step 4: Run** `news.spec.ts --project=en` → PASS; also `scent-ratings.spec.ts` is unaffected (registration on is additive) — not rerun now, covered by the final suite.
- [ ] **Step 5: Commit** `Accounts: sign-up on My account, news box, Reach hand-off with retry`.

### Task 4: Live script, docs, full suite

**Files:**
- Create: `dev/live-footer-signup.php` (one-off, WP-CLI, `require __DIR__ . '/seed.php'` for functions only)
- Modify: `README.md` (Reach: connect once; social links live in `kdar_social_links()`), `wp-content/themes/kdar/style.css` (bump Version)

- [ ] **Step 1: Write the script.** It sets the two registration options; puts `kdar_cookies_policy_content()` into `cookies-policy` **only if** the page still contains "This is a placeholder. The cookies policy will be supplied by K.DAR." (otherwise warns and leaves it); prints what it did. Running again changes nothing.
- [ ] **Step 2: Run the full suite** `npm run test:e2e` → all pass (fix anything this branch broke).
- [ ] **Step 3: Commit** `Live script for the footer sign-up; README; version bump`.
- [ ] **Step 4 (owner's go-ahead required):** merge to main, `dev/deploy-theme.sh`, upload and run the live script, purge Hostinger cache, check the footer and a test registration on kehdar.com, then delete the test account.
