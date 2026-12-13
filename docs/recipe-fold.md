# Fold recipes: the book's recipe changes come back to the file by themselves

3 December 2026. The head chef changes and adds recipes in the book. They are kept in Firestore and laid over `js/data.js`, so the book is right at once, but the file falls behind. Folding them back was done by hand: get a Backup file, run `scripts/fold-recipes.mjs`, open a pull request. It was last done on 29 Oct 2026. Now a nightly job does it and leaves a draft pull request for the owner to check.

## What it does

`.github/workflows/recipe-fold.yml` runs at 04:40 kitchen time (18:40 UTC), an hour after Nightly backup.

1. **Venue.** Only the venue this repository's `js/data.js` belongs to: the one on GitHub Pages with the full book in `venues/*.json` (Leichhardt). A venue with its own copy of the book (`docs/venues.md`) is never folded into this file. If there is not exactly one, it stops.
2. **Fold**, in that venue's GitHub environment. It downloads that venue's newest backup artifact (`kitchen-book-<venue>-backup-<run>`), only if it was made in the last 36 hours, and decrypts it with `BACKUP_KEY` into the runner's temporary folder. It checks the file names the venue's own project, runs `scripts/fold-recipes.mjs --write`, checks `js/data.js` parses, and removes the decrypted file whatever happens. A recipe in `js/data.js` may be written in the file's own style (`id: '...'`) or in quoted style (`"id": "..."`, like the smoker batches); both are found, and a folded recipe is written back in the file's own style (12 Dec 2026: the fold stopped at `house-bbq-sauce` before this). Allergen marks the file has and the head chef's copy has not are kept (head chef, 12 Dec 2026): a line in the copy with no allergens and no No allergens takes the marks of the line with the same name (a Pass label: the same label) in the same recipe in the file. A line the copy marked itself, a line the file has not marked and a new line are left as they are, and the report lists the recipes. A copy made before 19 Nov had no way to keep them, so the first folds dropped milk on mash, gluten on fettuccine and egg on aioli. The book keeps showing the copy without them until the head chef taps Go back to the book file's copy on that recipe (it shows under Needs a look, Book file changed once the fold merges), which now keeps both the copy's changes and the marks. **No Firestore reads**: the backup already holds `book` and `recipes`. **Nothing new becomes public**: every `recipes` document is already mirrored to `publicRecipes`, which anyone can read, and the rules make the mirror equal the kitchen's copy (`docs/private-kitchen-access.md`). The report (recipe ids and counts) is in the run's log.
3. **Draft pull request**, in a job with no venue secret. It gets only the folded `js/data.js` and the report (a one-day artifact) and runs `scripts/recipe-fold-pr.sh` with `AUTOMERGE_TOKEN`, so Click tests and the Council check run on it. It uses one branch, `feat/recipe-fold`, with one commit that changes `js/data.js` only, and one draft pull request. The body holds the fold report and `Verdict: Not needed`.

## When it pushes, and when it leaves the branch alone

- `main` already has every change: nothing.
- An open fold pull request already has the same recipes (only the `updated` date differs): nothing pushed, so Click tests do not run again.
- New recipe changes: the branch is rebuilt from `main` and the open pull request's title and report are updated.
- Someone else committed to the branch (or the queue brought `main` in after it was marked ready): left as it is.
- The last fold pull request was closed without merging: no fold until the branch `feat/recipe-fold` is deleted. Closing it is how the owner says "not now".
- After a merge, GitHub deletes the branch and the next change opens a new pull request.

## What the owner does

Read the report in the draft. Check any recipe it lists as hidden in the book, or changed in the file after the head chef's copy. Then mark it ready: the queue merges it and every phone updates once. After the merge the folded recipes need nothing more: the recipe list marks a recipe Book file changed only while the head chef's copy still differs from the file (`LK_RX.sameAsFile()`, since 3 Dec 2026; `docs/prep-book.md`, Folding back into `js/data.js`).

Without `AUTOMERGE_TOKEN` the job says so and opens nothing. A stale backup (over 36 hours old) or a backup artifact with no file fails the run red, with the reason in the log (13 Dec 2026: from 7 to 11 Dec it showed green while folding nothing). The one quiet exit is a venue that has never had a backup. A red Fold recipes run means no recipe was folded that night and the head chef's changes are only in the book's own copy, so nothing is lost: run Nightly backup by hand and see it pass, then run Fold recipes again. The pull request job's own quiet notices (no `AUTOMERGE_TOKEN`, a fold closed without merging, someone else's commits on the branch, nothing to fold) are deliberate and stay notices. A fold that does not read back the same fails the run and writes nothing.

## Files and tests

`.github/workflows/recipe-fold.yml`, `scripts/recipe-fold-pr.sh`; the fold itself is `scripts/fold-recipes.mjs`. `tests/recipe-fold-pr.test.js` runs the script against a local origin with a stand-in `gh`, one night after another: nothing to fold, a first fold, the same fold again, a new fold, someone else's commit, closed without merging, after a merge. It also checks the workflow keeps the backup key and the token in separate jobs and removes the plaintext. `tests/venues.test.js` checks the fold job runs in its venue's environment. Not run on GitHub before merging: the first nightly run is the live check.
