# Find Your Scent (K.INTELLIGENCE): design

Date: 2026-12-01 · Status: draft for owner approval · Branch: feat/plan-1-layout

## Intent and why

KEHDAR wants customers who don't know what to pick to get a short list of perfumes from the store that suit them. It should feel like advice, not a search box (owner decision DW60: "an AI agent that helps personalize your scent based on certain questions and checks the database"). The owner supplied a working prototype: the K. Scent handoff v2.309 (vault evidence WE16). This page brings that behaviour to kehdar.com, linked to the 150 store products imported from the same data (DW66). Personalized Beauty (body mists and lotions) is a separate, later feature and is out of scope (DW65).

## What the owner decided (2026-12-01, this conversation)

- **Page:** /find-your-scent/ replaces the current "Coming soon" teaser.
- **Start:** questions first. A slim "Or describe what you like" box sits underneath as a small extra.
- **Questions:** one at a time on a card, with a progress line and Back / Skip / Next. Two modes, "Quick" and "More detail", as in the prototype.
- **Results:** 5 product cards in a row on desktop, each with name, price, "Add to Bag" and a one-line reason. On phones they stack one per row in the ranked-list pattern: picture left, then name, key notes, reason, price and button.
- **More results:** "Show me others" gives 5 new results without repeats.
- **Build approach:** option 1, inside the WordPress site (PHP + JS on the existing Hostinger hosting). The owner's data goes into our MySQL database. No separate Python/PostgreSQL server.
- **Ratings:** a small "Rate this" link under each result, scored **1–5 stars** with an optional comment.
  - Rating needs an account: a logged-out visitor is sent to log in or create an account, then returns to the results.
  - Each account has one rating per product. Rating again updates it.
  - The **average per product** (e.g. "4.3 ★ (12)") is shown in WordPress admin.

## Goals

1. **Fast:** a customer gets up to 5 relevant in-store perfumes within about 5 quick answers.
2. **Faithful:** answers are matched with the owner's rules and data (axes, occasions, notes, weather and season), not invented ones.
3. **Usable:** every result is a real store product the customer can add to the bag.
4. **Feedback:** the owner gets star ratings per product from real accounts.

## Non-goals (this version)

- A generative/LLM chat.
- The prototype's embedding model, used for 20% of chat scoring.
- Personalized Beauty.
- Image or pairwise questions.
- The full 68-question bank.
- Personas.
- Analytics events.
- Showing ratings to customers.
- Using ratings to change rankings.
- Gift recipient profiles beyond what the prototype does.

## Anti-goals (a failure even if it works)

- Results that aren't store products, or that link to missing products.
- Forcing customers to answer everything, or treating a skipped question as a dislike.
- Repeating perfumes after "Show me others".
- Inventing claims in the reasons. Each reason must come from the product's own data.
- Exposing the owner's full dataset publicly (40-field fingerprints, source URLs).
- Mixing languages in one view (DW59).
- Breaking the hidden/noindex, orders-off state (DW40).

## Constraints

- **Stack:** WordPress 7.1.5 + WooCommerce 11.3.1, block theme `kdar`, Hostinger web hosting (PHP + MySQL; no Python, no PostgreSQL, no long-running processes).
- **Deploys:** via `dev/deploy-theme.sh`. Live data changes go through WP-CLI scripts with a backup first.
- **Languages:** English is the default site. Question text, options and labels exist in English and Arabic in the owner's source (`questionnaire_source.json`: `english` / `prompt`, options `english` / `label`; note labels EN/AR).
- **Product link:** each store product's SKU is the owner's product_id (PRD-…). All 150 are published, EGP 1,000, in stock.
- **Accessibility:** existing site rules apply (44 px targets, keyboard use, focus order, reduced motion, no horizontal scroll at 390/768/1440).
- **Testing:** lean (DW62). Own spec once on en; verify on live.

## Approaches considered

1. **Inside WordPress (chosen).**
   - The owner's data is imported into our database.
   - Questionnaire, matching and keyword chat are ported to PHP behind a theme REST endpoint.
   - The page UI is in the theme. Ratings go to a custom table.
   - Runs on current hosting; results link directly to products. The chat loses the prototype's small language model.
2. **Owner's Python app on a separate server.** Keeps the language model. Rejected: another server to pay for and maintain, product data synced between two systems, and the page depends on it.
3. **Matching in the browser.** Rejected: exposes the owner's curated dataset to every visitor.

## The design

### Data (one-off import, re-runnable)

Extend the existing build/import pair (`dev/build-kscent-import.py` → JSON → WP-CLI import) with a second JSON file holding the matching data for the 150 approved products:

- fingerprint axes (0–100): freshness, sweetness, warmth, darkness, elegance, romance, professional, intensity, versatility, uniqueness, spring/summer/autumn/winter fit, high_heat_fit, humid_fit, cold_fit, day_fit, night_fit
- top/heart/base note ids
- primary family and accord labels
- supported occasion/context ids (`app_discovery_context` equivalent)
- note labels EN/AR

Store it in its own table (e.g. `{prefix}kdar_scent_profiles`, keyed by SKU) or one non-autoloaded option. It is server-side only, never sent to the browser in full. Source URLs are not needed at runtime and are not imported.

### Matching (PHP port of the prototype)

Port `discovery.py` (rank, from_answers, from_text and the CONTEXTS / CHOICE_AXES / CHAT_ALIASES tables) and the preference building in `questionnaire.py` (GUIDED_QUICK, GUIDED_DEEP, SLIDERS, MULTIPLE, TYPED, CHOICE_SIGNALS, GOALS, gift handling).

- **Score:** numeric fit over the requested axes (weight 0.8) + woody bonus (0.18) + liked-note matches (0.07 each). The embedding similarity term (0.2) is dropped and the remaining weights stay as they are.
- **Hard filters, as in the prototype:** context support, excluded notes, weather minimums, and the light/not-bold intensity caps.
- **Eligibility:** only products that are published, purchasable and in stock.
- **Chat:** keyword matching with the prototype's aliases (Egyptian Arabic plus English). Its follow-up questions are kept, e.g. "are you a guest at the wedding?", "narrow it down: work, daily or an outing?". Excluded notes get the prototype's polite answer.
- **Batches:** at most 5. "Show me others" passes the already-shown SKUs and the next 5 exclude them. When nothing is left, a polite "that's all for this request" message with "Change my answers".

### Questions

- **Quick (owner's GUIDED_QUICK):**
  - Q-0002 shopping goal
  - Q-0001 experience
  - Q-0015 noticeability slider
  - Q-0017 weather (pick up to 2)
  - Q-0016 season (pick up to 2)
- **More detail adds GUIDED_DEEP:**
  - Q-0004 setting
  - Q-0019 time of day (pick 2)
  - sliders Q-0009 to Q-0013 (fresh, sweet, warm, dark, elegance)
  - Q-0024 a favourite perfume, searched in our 150
  - Q-0022 / Q-0023 liked and disliked notes (pick up to 3)
  - Q-0039 safe vs unique
- **Wording:** from the source file in the site's language.
- **Answer states:** skipped is not the same as dislike.
- **Gift:** choosing Gift (A-00009) follows the prototype's gift scope.
- **Saving progress:** answers and shown SKUs are kept in the browser's sessionStorage, so the server can stay stateless. A reload resumes, and "Start over" clears.

### Page and UI

- **Top:** the copy document's K.INTELLIGENCE intro line (existing teaser copy), then the Quick / More detail switch.
- **Question card:** progress text and line, the question, then options as chips (single or multi with a limit), a slider with end labels, or a search field for perfume/note autocomplete. Buttons: Back, Skip, Next. "Show my results now" appears once at least one answer is given.
- **Under the card:** "Or describe what you like" input with Go. The response either asks a follow-up question with suggestion chips, or returns results.
- **Results:** they replace the card, with a summary line of the answers and "Change my answers · Start over".
  - Desktop: 5 product cards in our shop card style with name, price, "Add to Bag", a one-line reason and "Rate this".
  - Phone (≤ 600 px): stacked rows (image left, details right).
  - "Show me others" below.
- **Reason line:** built from the product's own data and the answers, using the prototype's AXIS_LABELS and its note evidence (e.g. "Fresh · suits work"). Never free-invented text.
- **Rate this:**
  - Logged in: opens a small dialog with 1–5 stars, an optional comment and Save. It pre-fills an existing rating and saves via REST.
  - Logged out: links to My account with a return URL back to /find-your-scent/ (results restored from sessionStorage).
- **Accessibility:** stars are radio buttons, the dialog traps focus, and results are announced politely.
- **JS:** a small vanilla script on this page only, plus CSS in the theme's style.

### Endpoints (theme, `/wp-json/kdar/v1/…`)

- `POST /scent/questions`: question definitions for a mode and locale.
- `POST /scent/match`: input is answers (mode questions) or message + previous (mode chat), plus shown SKUs. Output is up to 5 products (id, SKU, name, permalink, price HTML, image, key notes, reason) with `can_request_more`, or a follow-up question with suggestions.
- `POST /scent/rating`: requires login and a nonce; input SKU, stars 1–5 and an optional comment (length-limited, sanitized); upserts one row per (user, product).
- `GET /scent/rating?sku=`: the current user's own rating.
- Public endpoints get basic rate limiting and input validation.

### Ratings and admin

- **Table** `{prefix}kdar_scent_ratings`: id, user_id, product_id, stars, comment, created_at, updated_at, unique (user_id, product_id).
- **Admin:**
  - A sortable "Rating" column on Products → All Products ("4.3 ★ (12)"; "—" when none).
  - A Products → Scent ratings screen listing ratings (product, customer, stars, comment, date), filterable by product.
  - Visible to shop managers and administrators only.

### Live rollout

1. Build the matching data.
2. Import it with a WP-CLI script after a backup.
3. Create the ratings table on theme load (dbDelta, versioned).
4. Replace the Find Your Scent page content with the new block/pattern, keeping a backup of the old content.
5. Deploy, clear caches (site transients included) and purge the CDN.
6. Verify on kehdar.com.

## Settled after the builder check (agent's calls, faithful to the prototype; the owner can correct them)

1. **Reasons keep the prototype's evidence gate.**
   - The import stores a has-evidence flag, but not the URLs, for each axis, context and note: axis sources (`model_axis_evidence_index.jsonl` / `approved_axis_provenance`), AFFIRMATIVE or RECORDED_TAG contexts (`model_recommendation_context_evidence.jsonl`), and note evidence (`note_evidence.jsonl`). All of these are in the owner's approval zip, so no Postgres is needed.
   - A reason is shown only when the evidence flag is set. The one line is the top evidenced reason. The second and third appear as the "key notes" line on phones.
   - A product with no evidenced reason can still be a result. It shows its key notes instead of a reason.
   - English reason templates (e.g. "Fresh · suits work") are agent wording for owner confirmation. The Arabic templates come from the prototype.
2. **Favourite perfume (Q-0024).**
   - The favourite is picked from our 150 by name search, and it is excluded from results.
   - It replaces the dropped embedding term: when a favourite is given, add 0.2 × fingerprint similarity to it. Fingerprint similarity is 1 − mean absolute axis difference / 100, over the axes listed above.
   - Without a favourite the score is as specified above. A typed name with no match shows "We don't have that one yet" and the question counts as skipped.
3. **Pool and short results.**
   - The pool is exactly the 150 store products. Their SKUs equal the 150 approved fingerprints, verified at import with 0 missing.
   - 1–4 results are shown with a "these are all the close matches" note and "Change my answers".
   - The prototype's fallback for sparse answers (versatility 85 when the given answers set no axis) is kept.
4. **Language.**
   - The English view is complete in this release.
   - The Arabic view uses the source's Arabic questions and options, the prototype's Arabic reasons and aliases, and the Arabic product name stored at import (`_kdar_name_ar`), so no view mixes languages.
   - Strings that are in neither source are agent wording, listed for confirmation.
5. **Browser-kept state.**
   - sessionStorage holds the mode, the answers, the shown SKUs per flow, and the chat history (last 3 messages, as in the prototype).
   - Questionnaire and chat are separate flows with separate shown lists, and a chat result does not change the questionnaire answers.
   - "Show me others" re-sends the same answers or the same message plus previous turns, with that flow's shown SKUs.
6. **Freshness.**
   - Every match request re-checks eligibility on the server. On resume the page re-requests the current batch with the same shown list.
   - A product that has sold out since is dropped, and the batch is topped up.
7. **Ratings.**
   - Any logged-in account can rate any product it was shown; no purchase is needed.
   - Comments are admin-only. A customer can change a rating but cannot delete it in this release.
   - Ratings are deleted with the user account (`delete_user` hook) and with a product that is permanently deleted. A trashed product keeps its ratings.

## Left to the builder

- Table versus option for the profile data.
- Exact REST shapes and error codes.
- The pattern/block structure of the page.
- Card markup reuse from the shop grid.
- The rate-limit mechanism.
- Admin screen layout.
- The English/Arabic strings that aren't in the source (buttons, messages). Mark them as agent wording for owner confirmation (QW19 style).
