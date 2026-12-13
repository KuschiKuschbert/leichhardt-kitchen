# The night watch: the 03:00 jobs start at 03:00

14 December 2026. The owner asked that the nightly runs run, every night, and hand on the data the book needs.

## Why

GitHub's own timer started the night jobs late, and some nights not at all. From 21 Nov to 14 Dec 2026 (kitchen time, first run of each night):

- **Nightly learning** (due 03:00): 1.7 to 21.4 hours late, about 9 hours on a usual night. On 13 Dec it started at 16:48. The night of 3 Dec got no run.
- **Nightly backup** (due 03:30): the same, a few minutes after learning.
- **Fold recipes** (due 04:40): 6 to 17 hours late.

So the morning crew often saw yesterday's summaries until the afternoon, and a late run read the book in the middle of service. The same timer ran the 10 minute cut-off job only 3 to 7 times a day, which is why Google's Cloud Scheduler has started Cut-off pushes since 20 Nov 2026 ([the push timer](firestore-usage.md)). That one runs on time, about 144 times a day.

The jobs themselves passed whenever they ran. The red Nightly backup and Lock probe runs up to 13 Dec were the Strand only (no backup key there); #1097 leaves a venue that is not live out.

## What it does

`.github/workflows/cutoff-push.yml` has a second job, **Night watch**. Every 10 minutes it runs `scripts/night-watch.cjs run`, which looks at tonight's runs of each night job and starts the ones that are due:

| Job | Starts from | Waits for |
| --- | --- | --- |
| Nightly learning | 03:00 | the day to finish (03:00) |
| Nightly backup | 03:30 | |
| Fold recipes | 04:40 | tonight's backup file of the book's own venue (`kitchen-book-leichhardt-backup-<run>`), so it never folds the night before's file |

The night runs from 03:00 kitchen time (17:00 UTC) to 03:00 the next day.

- **Passed tonight** (any run since 03:00, by any trigger): left alone.
- **Queued or running**: left alone.
- **Failed**: started again 20 minutes after, **at most 3 runs a night** in all. Learning and its analysis read about 4,500 documents a run and a backup about 4,000, from the kitchen's 50,000 a day, so a fault cannot eat the day's reads.
- **3 runs, none passed**: one open issue, labelled `night-watch`, titled "A night job did not finish: night of <date>", with the job and its last run. A second job that night adds a line and a comment. Open the last run, read the failed step, fix it, then Run workflow on that job. Close the issue once it passed.

The watch starts each job on `main` with the built-in token (Actions write, Issues write). It holds no venue secret and reads nothing from Firestore. It has no link to the push job and `continue-on-error`, so it can never hold up a push or turn its run red.

## GitHub's own timer stays, as a fallback

Each night job keeps its `schedule`. Its first job asks `scripts/night-watch.cjs done <workflow>`: when tonight's run already passed, a timed run skips the work and shows green, so a run GitHub starts hours late no longer reads the book again in service. Run workflow by hand and the watch's own runs always go ahead. If GitHub cannot be asked, the run goes ahead.

If the push timer stops (its token runs out on 19 Nov 2027, `docs/firestore-usage.md`), the watch stops with it and the night jobs fall back to GitHub's late timer. Renew the token in time.

## Checking it

- The Actions tab, Cut-off pushes, any run after 03:00: the Night watch summary lists each job and what it did ("started", "passed tonight", "starts at 03:30").
- Nightly learning's runs after the change show `workflow_dispatch` by github-actions, created a minute or two after 03:00.
- Learning still catches up on its own: each run learns every finished day of the last 90 not learned yet (`scripts/nightly-learn.mjs`), so a missed night loses nothing.

## Files and tests

`scripts/night-watch.cjs` (the plan, `done`, the issue), `.github/workflows/cutoff-push.yml` (Night watch), `.github/workflows/nightly-learning.yml`, `nightly-backup.yml`, `recipe-fold.yml` (the `night` step and the job's `if`). `tests/night-watch.test.js` replays real nights (3 Dec with no run, 13 Dec at 16:48), the backup wait, the retries and the cap, and checks the four workflows.
