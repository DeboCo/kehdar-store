#!/usr/bin/env bash
# Deploys the kdar theme from a git ref to kehdar.com over SSH.
#   dev/deploy-theme.sh [ref] [--dry-run]       (ref defaults to HEAD)
# Method: git archive <ref>:wp-content/themes/kdar | ssh kehdar-hostinger -> public_html/wp-content/themes/.kdar-incoming,
# then swap it in as "kdar" keeping the old one as "kdar.prev", write kdar/.deployed-commit, clear WordPress's
# pattern cache (transients + object cache) and smoke-test three pages. Refuses to run on a dirty working tree.
# The controller runs this; it is not part of the test suite. Needs: the ssh host alias "kehdar-hostinger", wp-cli on the server.
set -euo pipefail

REF=HEAD
DRY=0
for a in "$@"; do
  case "$a" in
    --dry-run) DRY=1 ;;
    -*) echo "unknown option $a" >&2; exit 2 ;;
    *) REF="$a" ;;
  esac
done

HOST=kehdar-hostinger
SITE='~/domains/kehdar.com/public_html'
THEMES="$SITE/wp-content/themes"
BASE_URL=${KDAR_BASE_URL:-https://kehdar.com}

cd "$(git rev-parse --show-toplevel)"
if [ -n "$(git status --porcelain)" ]; then
  echo "Refusing to deploy: the working tree has uncommitted changes. Commit or stash them first." >&2
  exit 1
fi
COMMIT=$(git rev-parse --verify "$REF^{commit}")
git rev-parse --verify "$COMMIT:wp-content/themes/kdar" >/dev/null
echo "Deploying $(git rev-parse --short "$COMMIT") ($REF) to $HOST:$THEMES/kdar"

if [ "$DRY" = 1 ]; then
  echo "--dry-run: files that would be sent:"
  git archive "$COMMIT:wp-content/themes/kdar" | tar -t | head -50
  echo "--dry-run: nothing was sent."
  exit 0
fi

# 1. Upload into a staging folder (never the live one).
git archive "$COMMIT:wp-content/themes/kdar" | ssh "$HOST" "set -e; cd $THEMES; rm -rf .kdar-incoming; mkdir .kdar-incoming; tar -x -C .kdar-incoming; echo $COMMIT > .kdar-incoming/.deployed-commit"

# 2. Swap, keeping the previous theme as kdar.prev (roll back by swapping the names back).
ssh "$HOST" "set -e; cd $THEMES; rm -rf kdar.prev; if [ -d kdar ]; then mv kdar kdar.prev; fi; mv .kdar-incoming kdar"

# 3. WordPress caches theme patterns per theme Version, so a changed pattern can render nothing until the
#    caches are cleared (or the Version in style.css is bumped). Clear them every time.
# The theme's pattern list is a *site* transient (wp_theme_files_patterns-*): --network clears it, so a newly added
# pattern file is registered (found 2026-12-01 when patterns/collection-row.php rendered nothing until it was cleared).
ssh "$HOST" "cd $SITE && wp transient delete --all && wp transient delete --all --network && wp cache flush"

# 4. Smoke test: each page must answer 200, contain its marker, and not contain a PHP fatal error.
fail=0
check() {
  local path=$1 marker=$2 body
  body=$(curl -fsSL --max-time 60 "$BASE_URL$path") || { echo "FAIL $path: request failed" >&2; fail=1; return; }
  if grep -q "Fatal error" <<<"$body"; then echo "FAIL $path: contains 'Fatal error'" >&2; fail=1; return; fi
  if ! grep -qF "$marker" <<<"$body"; then echo "FAIL $path: missing marker $marker" >&2; fail=1; return; fi
  echo "ok   $path"
}
check /                              'class="wp-site-blocks"'
check /shop/                         'kdar-filters'
check /product-category/perfumes/    'kdar-filters'
check /find-your-scent/              'find-your-scent.js'
if [ "$fail" = 1 ]; then
  echo "Smoke test failed. Previous theme is in $THEMES/kdar.prev (swap the names back to roll back)." >&2
  exit 1
fi
echo "Deployed $(git rev-parse --short "$COMMIT"); smoke test passed."
echo "REMINDER: purge Hostinger's cache now (hPanel > Websites > kehdar.com > Cache Manager > Clear, or the Hostinger API hosting_cache_clear with scope all). Pages are otherwise cached for up to 7 days."
