# Find Your Scent Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the "Coming soon" Find Your Scent page on kehdar.com with the owner's guided fragrance advisor. It offers questions or a keyword description, returns up to 5 store perfumes with evidenced reasons and a "Show me others" button, and lets logged-in customers rate them from 1 to 5 stars, with averages shown in admin.

**Architecture:**
- The owner's K. Scent prototype (Python + PostgreSQL) is ported to the `kdar` theme as PHP.
  - Matching data: one table, imported from the handoff.
  - Matching rules: `inc/scent/engine.php`.
  - API: REST routes under `/wp-json/kdar/v1/scent/…`.
  - Page script: a vanilla JS module that keeps its state in `sessionStorage`.
  - Ratings: a second table with an admin column and an admin screen.
- A separate local "scent" Playground site (the 150 real products plus their profiles) runs the new specs, so the existing sample-based specs are untouched.

**Tech Stack:** WordPress 7.1.5, WooCommerce 11.3.1, PHP 8.3 (Playground) / host PHP, block theme `kdar`, vanilla JS, Playwright e2e, Python 3.12 (build script only), WP-CLI on the host.

**Spec:** `docs/superpowers/specs/2026-12-01-find-your-scent-design.md` (approved by the owner 2026-12-01). Read it before any task; this plan argues from it.

## Global Constraints

- Hosting is PHP + MySQL only. No Python, PostgreSQL or long-running process at runtime. Python appears only in `dev/` build scripts.
- The owner's handoff folder is read-only input. Never run its code. Read its files by path as arguments (`python -I dev/build-kscent-import.py <handoff path>`).
- The full profile data (40-field fingerprints, source URLs) never goes to the browser. REST responses carry only what one result card needs.
- The pool is exactly the 150 store products whose SKU equals the owner's product_id (`PRD-…`). Only published, purchasable, in-stock products are eligible, checked on every match request.
- At most 5 results per batch. "Show me others" never repeats a SKU already shown in that flow.
- A skipped question is not a dislike (`answer_state` skipped → no preference).
- Score = 0.8 × numeric axis fit + 0.18 × woody bonus + 0.07 × each liked-note match.
  - With a favourite: + 0.2 × fingerprint similarity to it, where fingerprint similarity = 1 − mean |Δaxis| / 100.
  - The prototype's embedding term is dropped.
- A reason is shown only where the import recorded evidence for that axis, context or note. The card's one line is the top evidenced reason.
- Language: the English site shows only English and the Arabic site only Arabic, with no mixing (DW59). Wording that comes from neither the owner's source nor the copy document is listed as agent wording for owner confirmation.
- Ratings are 1–5 stars plus an optional comment.
  - Login is required, with one row per (user, product), updated on re-rating.
  - Comments are admin-only. Customers cannot delete a rating.
  - Ratings are removed when the user is deleted or the product is permanently deleted.
- Keep noindex and orders-off as they are (DW40). Never change `blog_public` or payment settings.
- Accessibility: 44 px targets; full keyboard use; the rating dialog traps focus and Escape closes it; results are announced with `aria-live="polite"`; reduced motion is respected; no horizontal scroll at 390/768/1440.
- Testing (owner rule DW62): each task runs only its own spec, once, on the scent site (en), in the foreground. No ar runs.
- Deploy only with `bash dev/deploy-theme.sh <commit>`, then the Hostinger CDN purge (`hosting_cache_clear`, kehdar.com, all). Live data changes need a WP-CLI script and a backup first.

## Review Focus

1. **Odd inputs to `/scent/match`.** Expect a 400 with a readable message, never a PHP warning or a 500. This covers unknown question or option ids, multi-select over its limit, a slider out of 0–100, `shown` holding non-PRD strings or 500 items, and an empty or 2,000-character chat message.
2. **A shown list that covers the whole eligible pool.** Expect an empty batch, `can_request_more: false` and the "that's all" message, never repeats.
3. **A favourite perfume that is the only match for its context.** The favourite is still excluded, and the response is the short-result note rather than the favourite.
4. **sessionStorage that is missing, blocked or holds an old shape** (private window, a test that wipes it, a version change). Expect the page to start clean without a JS error.
5. **A logged-out visitor who returns from login.** The results they rated from are restored, and the rating dialog does not open by itself on a stale product.

These are tested in Tasks 3, 3, 3, 5 and 6 (see the steps marked *Review Focus*).

---

### Task 1: Build the matching data and question definitions from the handoff

**Files:**
- Modify: `dev/build-kscent-import.py` (add two outputs; existing product output unchanged)
- Create (generated, committed): `dev/data/kscent-profiles.json`, `wp-content/themes/kdar/inc/scent/questions.json`

**Interfaces:**
- Produces `dev/data/kscent-profiles.json`:
  ```json
  {"source": "...v2.309", "profiles": [{
    "sku": "PRD-100001",
    "axes": {"freshness": 75, "sweetness": 25, "...": 0},
    "notes": {"top": ["NOT-0003"], "heart": [], "base": []},
    "family_en": "Fresh", "accord_en": "Fresh Citrus",
    "contexts": ["OCC-0019", "OCC-0051"],
    "evidence": {"axes": ["freshness", "intensity"], "contexts": ["OCC-0019"], "notes": true}
  }], "note_labels": {"NOT-0003": {"en": "Bergamot", "ar": "برغموت", "aliases_ar": []}}}
  ```
- Axes: the 19 axes in the spec plus `mass_appeal`.
- `contexts`: the AFFIRMATIVE and RECORDED_TAG context ids from `model_recommendation_context_evidence.jsonl`, plus `primary_occasion_id` and `secondary_occasion_ids`.
- `evidence.axes`: axes with source URLs in `model_axis_evidence_index.jsonl`.
- `evidence.contexts`: contexts whose evidence has a source URL.
- `evidence.notes`: `note_evidence.jsonl` has `source_url` and `publication_status` PUBLISHED.
- Produces `inc/scent/questions.json`:
  ```json
  {"version": "1.0.0", "quick": ["Q-0002","Q-0001","Q-0015","Q-0017","Q-0016"],
   "deep": ["Q-0004","Q-0019","Q-0009","Q-0010","Q-0011","Q-0012","Q-0013","Q-0024","Q-0022","Q-0023","Q-0039"],
   "questions": {"Q-0002": {"type": "single_choice", "en": "...", "ar": "...", "max": 1,
     "options": [{"id": "A-00005", "value": "DAILY", "en": "Daily use", "ar": "..."}]}}}
  ```
- Types are `single_choice`, `multiple_choice` (`max` from the prototype's MULTIPLE: Q-0017 2, Q-0016 2, Q-0019 2, Q-0022 3, Q-0023 3), `slider` (0–100, `ends: {en: [lo, hi], ar: [lo, hi]}` from the source) and `autocomplete` (Q-0024: our 150 products; Q-0022/Q-0023: note labels).

- [ ] **Step 1:** Add `write_profiles(root)` and `write_questions(root)` to `dev/build-kscent-import.py`. Read only from the handoff paths, as `build-kscent-import.py` already does. Keep only the 150 SKUs from the product output. Fail loudly (`sys.exit` with a message) if any of the 150 lacks a fingerprint.
- [ ] **Step 2:** Run `python -I dev/build-kscent-import.py "<handoff>/K_Scent_Mohannad_Handoff"`.
  - Expected stdout includes `profiles: 150`, `questions: 16 (quick 5, deep 11)` and `missing: none`.
  - Every question and option has non-empty `en` and `ar`.
  - The script asserts all of this and exits non-zero otherwise.
- [ ] **Step 3:** Commit with `feat(scent): build matching profiles and question definitions from the owner's handoff`.

### Task 2: Profiles table, import, questions endpoint and the scent test site

**Files:**
- Create: `wp-content/themes/kdar/inc/scent/schema.php`, `wp-content/themes/kdar/inc/scent/rest.php`, `dev/import-kscent-profiles.php`, `tests/e2e/scent-api.spec.ts`
- Modify: `wp-content/themes/kdar/functions.php` (require `inc/scent/schema.php`, `inc/scent/engine.php`, `inc/scent/rest.php`, `inc/scent/ratings.php` in that order, each guarded by `file_exists` until it lands), `dev/run-import-local.php`, `dev/blueprint.kscent-local.json`, `dev/serve.mjs`, `playwright.config.ts`, `package.json`

**Interfaces:**
- Produces `kdar_scent_install(): void`.
  - Uses dbDelta to create `{prefix}kdar_scent_profiles` (`sku` varchar(32) PK, `data` longtext JSON of one profile) and `{prefix}kdar_scent_ratings` (see Task 6).
  - Records the option `kdar_scent_db_version` = `1`.
  - Runs on `after_switch_theme` and on `init` when the option differs.
- Produces `kdar_scent_profiles(): array<string sku, array profile>`: all rows decoded once per request, static-cached.
- Produces `kdar_scent_note_labels(): array`, stored as option `kdar_scent_note_labels` (autoload no).
- Produces `kdar_scent_questions(): array`, the decoded `questions.json`.
- `dev/import-kscent-profiles.php [path]`: a WP-CLI script.
  - It calls `kdar_scent_install()` and replaces all rows (DELETE then INSERT, inside a transaction).
  - It sets the note-labels option.
  - It prints `profiles: 150, note labels: N`.
- REST `GET /wp-json/kdar/v1/scent/questions?mode=quick|complete` returns:
  - `{mode, questions: [{id, type, text, max?, ends?, options?: [{id, text}]}], catalog_size}`
  - text is in the site language; `catalog_size` is the number of eligible products that have a profile.
- Test site:
  - `node dev/serve.mjs scent` starts the `blueprint.kscent-local.json` site on `KDAR_PORT_SCENT` (default 9402).
  - The Playwright project `scent` (baseURL `http://127.0.0.1:${SCENT}`) has `testMatch: /scent-.*\.spec\.ts/`.
  - The projects `en` and `ar` get `testIgnore: /scent-.*\.spec\.ts/`.
  - `want('scent')` follows the existing pattern.
  - `npm run test:e2e:scent` runs `node dev/run-e2e.mjs scent`.

- [ ] **Step 1:** Write `tests/e2e/scent-api.spec.ts` › `questions endpoint serves quick and complete sets`:
  ```ts
  const q = await (await request.get('/wp-json/kdar/v1/scent/questions?mode=quick')).json();
  expect(q.questions.map((x) => x.id)).toEqual(['Q-0002','Q-0001','Q-0015','Q-0017','Q-0016']);
  expect(q.questions[0].text).toBe('What are you shopping for today?');
  expect(q.questions[0].options[0]).toEqual({ id: 'A-00005', text: 'Daily use' });
  expect(q.catalog_size).toBe(150);
  const c = await (await request.get('/wp-json/kdar/v1/scent/questions?mode=complete')).json();
  expect(c.questions).toHaveLength(16);
  expect((await request.get('/wp-json/kdar/v1/scent/questions?mode=nope')).status()).toBe(400);
  ```
- [ ] **Step 2:** Run `npm run test:e2e:scent -- tests/e2e/scent-api.spec.ts`. Expected: FAIL (404 rest_no_route).
- [ ] **Step 3:** Implement the schema, the import script and the questions route.
  - The local blueprint runs `run-import-local.php`, which runs both the products import and `import-kscent-profiles.php` through the WP_CLI stand-in.
  - The route registers on `rest_api_init` with `permission_callback => '__return_true'`.
- [ ] **Step 4:** Run the spec again. Expected: PASS.
- [ ] **Step 5:** Commit with `feat(scent): profiles table, import and questions endpoint; local scent test site`.

### Task 3: Matching engine and the questionnaire match endpoint

**Files:**
- Create: `wp-content/themes/kdar/inc/scent/engine.php`
- Modify: `wp-content/themes/kdar/inc/scent/rest.php`, `tests/e2e/scent-api.spec.ts`

**Interfaces:**
- Consumes `kdar_scent_profiles()`, `kdar_scent_questions()` and `kdar_scent_note_labels()` from Task 2.
- Produces `kdar_scent_prefs_from_answers(array $answers, string $mode): array`.
  - `$answers` is `{question_id: {state: 'answered'|'skipped', value: string|string[]|int|null}}`.
  - Returns `{axes: array<string,int>, occasion: ?string, notes: string[], excluded_notes: string[], woody: bool, favourite: ?string, gift: bool}`.
  - Port of `questionnaire.py` `preferences()` with GOALS, TYPED, CHOICE_SIGNALS, SLIDERS and the gift scope, plus `discovery.py` CONTEXTS/CHOICE_AXES.
- Produces `kdar_scent_rank(array $prefs, array $exclude_skus): array<string sku>`, with the hard filters, then the score from Global Constraints, ties broken by SKU.
- Produces `kdar_scent_card(string $sku, array $prefs, string $lang): array`.
  - Returns `{id, sku, name, url, price_html, image_html, notes: string[], reason: ?string, reason_key: ?string}`.
  - `reason_key` is the axis name or context id the reason cites, and is null without a reason.
  - `name` is the Arabic product name (`_kdar_name_ar`) on Arabic; `notes` are up to 3 key note labels.
  - `reason` is the top evidenced reason: English template `"{Axis label} · suits {occasion}"` (agent wording; list it in the task report), Arabic from the prototype's AXIS_LABELS and context labels.
- Produces REST `POST /wp-json/kdar/v1/scent/match`, mode `questions`.
  - Body: `{mode: 'questions', quiz_mode: 'quick'|'complete', answers, shown: string[]}`.
  - Returns `{products: Card[], can_request_more: bool, note?: 'short'|'exhausted'}`.
  - `note` is `'short'` when 1–4 products return and `'exhausted'` when 0 return because of `shown`.
  - Validation errors return 400 `{code, message}`.

- [ ] **Step 1:** Add these tests to `scent-api.spec.ts`. The `profiles` fixture is read from `dev/data/kscent-profiles.json` with `fs`.
  - `quick answers return 5 distinct in-store perfumes`: answer Q-0002 = A-00006 (work) and skip the rest. Expect 5 products, SKUs matching `/^PRD-\d{6}$/`, distinct, `price_html` containing `1,000`, and every `url` answering 200.
  - `show me others never repeats`: call twice with `shown` = the first batch's SKUs. Expect no overlap, and loop until `products` is empty. Expect `note: 'exhausted'`, `can_request_more: false`, and no SKU seen twice across all batches. *(Review Focus 2)*
  - `hot weather filters out perfumes unsuited to heat`: Q-0017 = [A-00030]. Expect every returned SKU to have `profiles[sku].axes.high_heat_fit >= 50`.
  - `light intensity caps sweetness and intensity`: Q-0015 slider = 10. Expect every returned SKU to have `axes.intensity <= 40` and `axes.sweetness <= 40`. Mirror the prototype's `== 25` rule by mapping the slider onto the prototype's buckets: ≤ 33 → 25, ≤ 66 → 50, else 85. Record this mapping in the engine docblock.
  - `skipping everything still returns a qualified batch`: all five skipped, then expect at least 1 product (sparse fallback versatility 85).
  - `favourite is excluded and others resemble it`: complete mode, Q-0024 = `PRD-100001`. Expect `PRD-100001` absent, and the first result's mean |Δaxis| to the favourite to be ≤ that of the 5th result.
  - `favourite that is the only match still is not suggested`: pick a SKU from `profiles` whose context set is unique for an occasion, give that occasion plus the favourite = that SKU. Expect it absent, and `note` 'short' or 'exhausted'. *(Review Focus 3)*
  - `a sold-out product is never suggested`: log in as admin, then use the WC REST `PUT /wp-json/wc/v3/products/{id}` `{stock_status:'outofstock'}` on the first result of a known query. Re-query and expect it absent, then restore `instock`.
  - `bad input is a 400, never a 500`: expect 400 for each of: an unknown question id, an unknown option id, Q-0017 with 3 values, slider 150, `shown` with `"x"`, `shown` with 501 items, and `quiz_mode` "fast". *(Review Focus 1)*
  - `reasons only cite evidenced axes or contexts`: for each product with a non-null `reason`, expect the reason's axis key (returned as `reason_key`) to appear in `profiles[sku].evidence.axes`, or the context in `evidence.contexts`.
- [ ] **Step 2:** Run `npm run test:e2e:scent -- tests/e2e/scent-api.spec.ts`. Expected: the new tests FAIL (404 on /scent/match).
- [ ] **Step 3:** Implement `engine.php` and the route.
  - Port the constants from the handoff's `discovery.py` and `questionnaire.py` as PHP arrays, keeping key names.
  - Eligibility per request: `wc_get_products(['sku' => …])` is too slow for 150, so read status/stock in one query from `wc_product_meta_lookup` joined to `posts`, keyed by SKU.
  - Basic rate limit on the public scent routes: 60 requests per minute per IP hash, counted in a transient, returns 429 `{code:'kdar_scent_busy'}`. The limit is filterable via `kdar_scent_rate_limit`. Scent-site tests run well under it.
- [ ] **Step 4:** Run the spec. Expected: PASS.
- [ ] **Step 5:** Commit with `feat(scent): matching engine and questionnaire match endpoint`.

### Task 4: Keyword chat in the match endpoint

**Files:**
- Modify: `wp-content/themes/kdar/inc/scent/engine.php`, `wp-content/themes/kdar/inc/scent/rest.php`, `tests/e2e/scent-api.spec.ts`

**Interfaces:**
- Produces `kdar_scent_prefs_from_text(array $previous, string $message): array`.
  - It returns the same prefs shape as Task 3 plus `signals: string[]`.
  - It ports `from_text` minus the embedding fallback, with CHAT_ALIASES (Arabic plus English as in the prototype) and the note search over `kdar_scent_note_labels()` (`en`, `ar`, `aliases_ar`).
  - Normalisation ports `normalized()`, `has_phrase()` and `positive_phrase()`.
- Extends `POST /scent/match` with mode `chat`: body `{mode:'chat', message, previous: string[≤3], shown}`.
  - It returns either the questions-mode shape, or `{ask: string, suggestions: string[]}`.
  - Follow-ups come from the prototype `suggest()`: the wedding guest question, the excluded-notes reply, and "narrow down" when no signal.
  - Text is in the site language. The English versions are agent wording, so list them in the task report.

- [ ] **Step 1:** Add these tests.
  - `"fresh for work, not too strong" returns perfumes`: expect 1–5 products, each with `axes.intensity <= 60` (the not_bold cap).
  - `a bare "hello" asks to narrow down`: expect `ask` to be non-empty and `products` to be absent.
  - `"wedding" alone asks if you are a guest`: expect `ask`, and 2 `suggestions`.
  - `"no vanilla" gets the notes reply, not results`: expect `ask`.
  - `follow-up keeps the occasion`: previous `["for work"]` plus message `"something sweet"`. Expect products, with every SKU's contexts intersecting the work context set.
  - `chat input limits`: an empty message gives 400, a 2,000-character message gives 400, and `previous` with 4 items gives 400. *(Review Focus 1)*
- [ ] **Step 2:** Run the spec. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement the chat mode.
- [ ] **Step 4:** Run the spec. Expected: PASS.
- [ ] **Step 5:** Commit with `feat(scent): keyword chat mode for Find Your Scent`.

### Task 5: The Find Your Scent page

**Files:**
- Create: `wp-content/themes/kdar/patterns/find-your-scent.php`, `wp-content/themes/kdar/assets/js/find-your-scent.js`, `wp-content/themes/kdar/assets/css/scent.css`, `tests/e2e/scent-page.spec.ts`
- Modify: `wp-content/themes/kdar/functions.php` (enqueue the JS and CSS only on the `find-your-scent` page), `dev/seed.php` (seed the page from `kdar/find-your-scent`), `dev/run-import-local.php` (replace the seeded teaser content with the new pattern on the scent site)

**Interfaces:**
- Consumes `GET /scent/questions` (Task 2) and `POST /scent/match` (Tasks 3–4).
- The pattern renders:
  - the copy document's K.INTELLIGENCE heading and lead (existing teaser strings, EN/AR);
  - `<div class="kdar-scent" data-rest="…" data-nonce="…" data-lang="en|ar" data-account-url="…" data-logged-in="0|1">`;
  - a `<noscript>` line.
- No "Coming soon".
- The JS stores state in `sessionStorage['kdar-scent-v1']` as `{mode, answers, step, shown: {questions: [], chat: []}, chat: string[], last: {kind, payload}}`. Reads and writes are wrapped in try/catch; an unknown version or a broken shape means a clean start.
- UI per the spec's "Page and UI":
  - the Quick / More detail switch, which keeps answers;
  - "Question N of M" plus a progress line;
  - chips, a slider with end labels, an autocomplete over `/scent/questions` options;
  - Back / Skip / Next, and "Show my results now" once at least one answer is given;
  - results replace the card;
  - desktop: 5 cards in a row (shop card look);
  - ≤ 600 px: stacked rows with the image left, then name, notes, reason, price and Add to Bag;
  - "Show me others", "Change my answers" and "Start over";
  - the chat box below the card;
  - `aria-live="polite"` on the results region.
- Add to Bag uses the theme's existing mini-cart path. Reuse the add-to-cart markup `kdar_scent_card` returns, built from the WooCommerce product button.

- [ ] **Step 1:** Write the tests in `tests/e2e/scent-page.spec.ts`.
  - `quick flow shows 5 results`: answer Q-0002 Work, skip the next 4. Expect 5 `.kdar-scent__result` elements, each with a link to `/product/`, "EGP 1,000" and an "Add to Bag" button.
  - `show me others replaces the batch without repeats`: expect the 5 new names to be disjoint from the first 5.
  - `back keeps the earlier answer selected`.
  - `switching to More detail keeps answers and shows 16 steps`: expect "Question 2 of 16".
  - `phone layout stacks results`: at 390 px, each result's image box is left of its title (`img.x + img.width <= title.x`) and the results are one per row. Also check there is no horizontal scroll at 390, 768 and 1440.
  - `chat box returns results or a follow-up`: "fresh for work" returns results, and "hello" shows a follow-up question with chips.
  - `reload resumes; Start over clears`.
  - `broken or missing session state starts clean`: set `sessionStorage['kdar-scent-v1'] = '{bad'` and reload, then set `{"v":0}` and reload. Expect the first question visible and no `pageerror`. *(Review Focus 4)*
  - `the English page shows no Arabic` (scent site is English): no visible text node in `.kdar-scent` matches `/[؀-ۿ]/` through the quick flow and results.
  - `add to bag from a result opens the bag with 1 item`.
- [ ] **Step 2:** Run `npm run test:e2e:scent -- tests/e2e/scent-page.spec.ts`. Expected: FAIL (no `.kdar-scent`).
- [ ] **Step 3:** Implement the pattern, the JS and the CSS. Use the theme's existing tokens and button styles (`kdar-btn-ink`, the shop card markup) and logical properties for RTL.
- [ ] **Step 4:** Run the spec. Expected: PASS. Take screenshots at 1440 and 390 for the report.
- [ ] **Step 5:** Commit with `feat(scent): Find Your Scent page (questions, results, show me others, describe it)`.

### Task 6: Ratings (account-only), admin average and admin list

**Files:**
- Create: `wp-content/themes/kdar/inc/scent/ratings.php`, `tests/e2e/scent-ratings.spec.ts`
- Modify: `wp-content/themes/kdar/inc/scent/schema.php` (ratings table), `wp-content/themes/kdar/inc/scent/rest.php`, `wp-content/themes/kdar/assets/js/find-your-scent.js`, `wp-content/themes/kdar/assets/css/scent.css`

**Interfaces:**
- Table `{prefix}kdar_scent_ratings`: `id` bigint PK AI, `user_id` bigint, `product_id` bigint, `stars` tinyint 1–5, `comment` text NULL (≤ 1,000 chars, `sanitize_textarea_field`), `created_at` datetime, `updated_at` datetime, UNIQUE(`user_id`, `product_id`).
- Produces `kdar_scent_rating_stats(int $product_id): array{avg: float, count: int}`, cached in the product meta `_kdar_rating_avg` / `_kdar_rating_count` and refreshed on save and delete.
- REST:
  - `POST /scent/rating`: needs a logged-in user and an `X-WP-Nonce`; body `{sku, stars, comment?}`; upserts; returns `{stars, comment}`.
  - `GET /scent/rating?sku=`: returns the user's rating or `null`.
  - Logged out gets 401.
  - The product must be one of the 150; otherwise 404.
- Admin:
  - Products → All Products gets a sortable column "Rating" showing `4.3 ★ (12)` or `—`, sorted by meta `_kdar_rating_avg`.
  - Submenu Products → Scent ratings lists product, customer, stars, comment and date, filterable by product (WP_List_Table). Capability `manage_woocommerce`.
- Cleanup: `delete_user` deletes that user's rows; `before_delete_post` for products deletes rows and meta. Trashing keeps them.
- Front end: "Rate this" under each result.
  - Logged in: opens a dialog with radio stars 1–5, an optional comment and Save, pre-filled from GET.
  - Logged out: a link to My account with `redirect_to` back to /find-your-scent/. After login the stored results are shown, and no dialog opens automatically.

- [ ] **Step 1:** Write the tests in `tests/e2e/scent-ratings.spec.ts`.
  - `logged out: Rate this leads to login and back to the same results`: click Rate this, log in as admin/password, return, and expect the same 5 result names. *(Review Focus 5)* Also expect no `[role=dialog]` visible.
  - `logged in: rate 4 stars, then change to 2; one rating kept`: the dialog saves, GET returns 2, and the admin list shows exactly one row for that product and user.
  - `admin column shows the average`: a second user (create via WP REST as admin) rates the same product 5. All Products then shows `3.5 ★ (2)` for it.
  - `API guards`: POST logged out gives 401, stars 0 or 6 gives 400, an unknown sku gives 404, and a 1,001-character comment gives 400.
  - `deleting the user removes their rating`: delete the second user via REST and expect the column to show `2.0 ★ (1)`.
  - `dialog keyboard`: focus lands on the first star, Tab stays inside, and Escape closes and returns focus to "Rate this".
- [ ] **Step 2:** Run `npm run test:e2e:scent -- tests/e2e/scent-ratings.spec.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the ratings table, REST, admin screens, hooks and the front-end dialog.
- [ ] **Step 4:** Run the spec. Expected: PASS.
- [ ] **Step 5:** Commit with `feat(scent): 1-5 star ratings for logged-in customers, admin average and list`.

### Task 7: Live rollout

**Files:**
- Create: `dev/live-find-your-scent.php`
- Modify: `dev/deploy-theme.sh` (no change expected; listed for the smoke marker if `/find-your-scent/` is added: `check /find-your-scent/ 'kdar-scent'`)

**Interfaces:**
- `dev/live-find-your-scent.php [profiles.json]`, a WP-CLI script:
  - it calls `kdar_scent_install()`;
  - it imports the profiles (reusing `import-kscent-profiles.php`'s function);
  - it backs up the current `find-your-scent` page content to `~/kdar-backups/fys-page-<UTC>.html`;
  - it replaces the content with the `kdar/find-your-scent` pattern;
  - it prints `profiles: 150, page: replaced|already new`;
  - a rerun changes nothing.

- [ ] **Step 1:** Run the three scent specs once more on the scent site. Expected: all PASS.
- [ ] **Step 2:** Deploy and roll out.
  - Lint the changed PHP on the host (`ssh kehdar-hostinger php -l < file`).
  - Commit and push the branch, then run `bash dev/deploy-theme.sh HEAD`.
  - Upload the script and `dev/data/kscent-profiles.json` to `~/kdar-migrate/`.
  - Back up the live tables, then run `wp eval-file ~/kdar-migrate/live-find-your-scent.php ~/kdar-migrate/data/kscent-profiles.json` and run it again.
  - Run `wp transient delete --all --network` and `wp cache flush`, then the CDN purge.
  - Expected: the first run prints `profiles: 150, page: replaced`, the second prints `page: already new`, and the smoke check passes.
- [ ] **Step 3:** Verify on kehdar.com with a short Playwright script (not committed):
  - the quick flow gives 5 results;
  - "Show me others" gives 5 new ones;
  - the chat "fresh for work" returns results;
  - Rate this while logged out goes to login;
  - there are no page errors;
  - noindex is still present.
  - Record the result in the vault (Decision Log DW67 for the build, Evidence Ledger WE18, Running and Deploying "Live now", Current State) and the sdd ledger.
- [ ] **Step 4:** Commit with `feat(scent): live rollout script for Find Your Scent`.
