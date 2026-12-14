#!/usr/bin/env bash
# Open or refresh the draft pull request that folds the head chef's recipe changes into js/data.js
# (.github/workflows/recipe-fold.yml, docs/recipe-fold.md).
#
# Runs in a checkout of main that may push to origin, with gh signed in (GH_TOKEN). Never sees the backup.
#   FOLD_DIR   the fold job's data.js and report.txt (recipe ids and counts only)
#   REPO       owner/name
#   RUN_URL    the workflow run, named in the pull request
#   FOLD_BRANCH  optional, default feat/recipe-fold
#
# It changes only js/data.js and only the one branch. It pushes only when the folded file differs from what the branch
# already holds (the updated line aside), so Click tests do not run again for nothing. Once anyone else commits to the
# branch (or the queue brings main in), it leaves the branch alone. A fold closed without merging stops it until the
# branch is deleted. When main already has everything, an open fold pull request is out of date: the script closes it,
# says why, and deletes its branch, so nobody merges an older recipe over a newer one (14 Dec 2026, #1112) and the next
# fold opens a new pull request. One someone else has committed to is left alone.
set -euo pipefail

B="${FOLD_BRANCH:-feat/recipe-fold}"
MARK='Folded-by: recipe-fold workflow'
: "${FOLD_DIR:?}" "${REPO:?}"
strip() { sed '/^  updated: /d'; }
# the branch tip is the workflow's own fold: its mark, committed by the workflow (an amended commit keeps the mark
# and the author, not the committer)
ours() { git log -1 --format=%B "origin/$B" | grep -qxF "$MARK" && [ "$(git log -1 --format=%cn "origin/$B")" = 'github-actions[bot]' ]; }

cp -- "$FOLD_DIR/data.js" js/data.js

# The last pull request from this branch, if any: "<number> <state> <merged_at or ->"
last=$(gh api "repos/$REPO/pulls?state=all&head=${REPO%%/*}:$B&per_page=1" --jq '.[0] | if . then "\(.number) \(.state) \(.merged_at // "-")" else "" end')
read -r num state merged <<< "${last:-- - -}"
open_pr=""; [ "$state" = "open" ] && open_pr="$num"

if git diff --quiet -- js/data.js; then
  echo "main already has every recipe change. Nothing to open."
  [ -n "$open_pr" ] || exit 0
  git ls-remote --exit-code --heads origin "$B" >/dev/null 2>&1 || exit 0
  git fetch -q --depth=1 origin "+refs/heads/$B:refs/remotes/origin/$B"
  if ! ours; then
    echo "::notice::Pull request #$open_pr is out of date, but someone else has committed to $B, so it is left as it is."
    exit 0
  fi
  # the branch goes first (GitHub then closes the pull request), so a failure later never leaves a closed fold that
  # stops the next ones
  git push -q --force-with-lease="refs/heads/$B:$(git rev-parse "origin/$B")" origin ":refs/heads/$B"
  echo "Deleted the branch $B."
  why="$RUNNER_TEMP/fold-close.md"
  {
    echo "Nothing left to fold: \`js/data.js\` on main already has every recipe change from the book that is newer than the file (${RUN_URL:-the Fold recipes run}). This pull request would put older copies back, so it is closed and its branch deleted. The next fold opens a new one."
    echo
    echo "Tonight's fold report:"
    echo
    echo '```'
    cat "$FOLD_DIR/report.txt"
    echo '```'
    echo
    echo "🤖 Closed by the Fold recipes workflow (docs/recipe-fold.md)."
  } > "$why"
  gh api "repos/$REPO/issues/$open_pr/comments" -F body=@"$why" --jq '"Said why on #" + (.issue_url | split("/") | last)' || echo "::warning::Could not comment on #$open_pr."
  gh api -X PATCH "repos/$REPO/pulls/$open_pr" -f state=closed --jq '"Closed " + .html_url' || echo "::warning::Could not close #$open_pr: close it by hand."
  exit 0
fi

old=""
if git ls-remote --exit-code --heads origin "$B" >/dev/null 2>&1; then
  git fetch -q --depth=1 origin "+refs/heads/$B:refs/remotes/origin/$B"
  old=$(git rev-parse "origin/$B")
  if [ "$state" = "closed" ] && [ "$merged" = "-" ]; then
    echo "::notice::The last recipe fold (#$num) was closed without merging. Delete the branch $B to fold again."
    exit 0
  fi
  # the fold always starts from main, so a branch whose last commit is not the fold's has someone else's work on it
  if ! ours; then
    echo "::notice::Someone else has committed to $B, so it is left as it is."
    exit 0
  fi
  if [ -n "$open_pr" ] && cmp -s <(git show "origin/$B:js/data.js" | strip) <(strip < js/data.js); then
    echo "Pull request #$open_pr already has these recipe changes. Nothing pushed."
    exit 0
  fi
fi

# The title and body, from the fold report
changed=$(sed -n 's/^Changed in the book and folded: \([0-9]*\).*/\1/p' "$FOLD_DIR/report.txt" | head -1)
added=$(sed -n 's/^New recipes folded (\([0-9]*\)).*/\1/p' "$FOLD_DIR/report.txt" | head -1)
n=$(( ${changed:-0} + ${added:-0} ))
if [ "$n" -eq 1 ]; then what="1 recipe"; else what="$n recipes"; fi
title="The recipe file takes in $what the head chef changed in the book"
[ "$n" -eq 0 ] && title="The recipe file takes in the guest menu order from the book"
body="$RUNNER_TEMP/fold-body.md"
{
  echo "## Why"
  echo "The head chef changes recipes in the book. \`js/data.js\` is the copy a phone shows before it has the book's own, so it falls behind until someone folds the changes in. Until now that was done by hand (\`scripts/fold-recipes.mjs\`). The Fold recipes workflow did it from last night's backup: ${RUN_URL:-}"
  echo
  echo "## Council"
  echo "Not needed: these are the head chef's own recipe changes, already in the book. No code changes."
  echo
  echo "Verdict: Not needed (the head chef's recipe changes, already in the book; no code changes)"
  echo
  echo "## What changes for the team"
  echo "Nothing new on screen for staff: the book already shows these recipes. Merging asks every phone to update once. Afterwards the folded recipes need nothing more on the recipe list."
  echo
  echo "## Files"
  echo "- \`js/data.js\`: the fold report:"
  echo
  echo '```'
  cat "$FOLD_DIR/report.txt"
  echo '```'
  echo
  echo "## Tests"
  echo "The fold reads the new file back and checks every folded recipe and the menu before it writes. Click tests run on this pull request."
  echo
  echo "## Reads, rules and saved data"
  echo "None. It uses last night's backup file, so no reads."
  echo
  echo "## Backup and the second venue"
  echo "None: recipe file only, each venue folds its own backup."
  echo
  echo "## Made dead or replaced"
  echo "Nothing."
  echo
  echo "## Rollback"
  echo "Revert this pull request. The recipes stay in the book, so nothing on screen changes for staff with the kitchen PIN."
  echo
  echo "## Left to do"
  echo "Check any recipe listed above as hidden, or as changed in the file after the head chef's copy, then mark this ready. To stop it, close it without merging: no fold opens again until the branch \`$B\` is deleted."
  echo
  echo "🤖 Opened by the Fold recipes workflow (docs/recipe-fold.md)."
} > "$body"

git add -- js/data.js
git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
  commit -q -m "$title" -m "From last night's backup. The fold report is in the pull request." -m "$MARK"
git push -q --force-with-lease="refs/heads/$B:$old" origin "HEAD:refs/heads/$B"

if [ -n "$open_pr" ]; then
  gh api -X PATCH "repos/$REPO/pulls/$open_pr" -f title="$title" -F body=@"$body" --jq '"Updated " + .html_url'
else
  gh api "repos/$REPO/pulls" -f title="$title" -f head="$B" -f base=main -F body=@"$body" -F draft=true --jq '"Opened " + .html_url'
fi
