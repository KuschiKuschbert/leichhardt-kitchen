# The night watch: the 03:00 jobs start at 03:00

14 December 2026. The owner asked that the nightly runs run, every night, and hand on the data the book needs.

## Why

GitHub's own timer started the night jobs late, and some nights not at all. From 21 Nov to 14 Dec 2026 (kitchen time, first run of each night):

- **Nightly learning** (due 03:00): 1.7 to 21.4 hours late, about 9 hours on a usual night. On 13 Dec it started at 16:48. The night of 3 Dec got no run.
- **Nightly backup** (due 03:30): the same, a few minutes after learning.
- **Fold recipes** (due 04:40): 6 to 17 hours late.

So the morning crew often saw yesterday's summaries until the afternoon, and a late run read the book in the middle of service. The same timer ran the 10 minute cut-off job only 3 to 7 times a day, which is why Google's Cloud Scheduler has started Cut-off pushes since 20 Nov 2026 ([the push timer](firestore-usage.md)). That one runs on time, about 144 times a day.

The jobs themselves passed whenever they ran, with one exception: Leichhardt's backup failed at its first step until 11 Dec (its key had moved, [backup recovery, Gaps](backup-recovery.md#gaps)). The other red Nightly backup and Lock probe runs up to 13 Dec were the Strand's (no backup key there); #1097 leaves a venue that is not live out.

## What it does

`.github/workflows/cutoff-push.yml` has a second job, **Night watch**. Every 10 minutes it runs `scripts/night-watch.cjs run`, which looks at tonight's runs of each night job and starts the ones that are due:

| Job | Starts from | Waits for |
| --- | --- | --- |
| Nightly learning | 03:00 | the day to finish (03:00) |
| Nightly backup | 03:30 | |
| Fold recipes | 04:40 | tonight's backup file of the book's own venue (`kitchen-book-leichhardt-backup-<run>`), so it never folds the night before's file |
| Overnight check | 05:07 | Nightly learning and Nightly backup to finish their tries, and on Mondays the Lock probe; only a run from 05:07 on counts as tonight's ([overnight checks](overnight-checks.md)) |

Once a week (owner, 14 Dec 2026), the week running from Monday 03:00 kitchen time to the next Monday 03:00:

| Job | Starts from | GitHub's timer had started it |
| --- | --- | --- |
| Lock probe | Monday 04:00 | 2 to 6 hours late (26 Oct to 7 Dec 2026) |
| Flaky test report | Monday 07:13 | 3 to 5 hours late (9 Nov to 7 Dec 2026) |

The same rules hold for the week: done this week, running, a retry after 20 minutes, at most 3 runs a week, then one issue for the week ("A weekly job did not finish: week of <Monday>"). A lock probe that fails 3 times means that venue's published rules no longer match `firestore.rules`: publish them again (the probe's own note in `.github/workflows/lock-probe.yml`). Publish rules runs its own probe after each publish and is not touched.

The night runs from 03:00 kitchen time (17:00 UTC) to 03:00 the next day.

- **Done tonight**: a run since 03:00 whose work job passed for every venue that is set up ("Learn (leichhardt)"). A green run that did no work (stopped by the guard below, or one venue picked by hand) and a run GitHub cancelled in the queue count as nothing, neither a pass nor a try (a cancelled one still starts the 20 minutes).
- **Queued or running** (even one started before 03:00): left alone.
- **Failed**: started again 20 minutes after, **at most 3 runs a night** in all. Each run reads a few thousand documents ([the reads table](firestore-usage.md)) from the kitchen's 50,000 a day, so a fault cannot eat the day's reads. A run is judged whole: if any step fails, the whole job starts again (the events and KBSnap readers never turn a run red).
- **3 runs, none passed**: one issue, labelled `night-watch`, titled "A night job did not finish: night of <date>", with the job and its last run. A second job that night adds a line and a comment. Open the last run, read the failed step, fix it, then Run workflow on that job. Close the issue once it passed.

The watch starts each job on `main` with the built-in token (Actions write, Issues write). It holds no venue secret and reads nothing from Firestore. It has no link to the push job and `continue-on-error`, so it never turns a push red. Every call to GitHub gives up after 20 seconds and the job after 2 minutes, so it holds the next push run back by 2 minutes at most (Cut-off pushes runs one at a time).

## The guard: no second read, no fourth try, no old backup

Each night job keeps GitHub's own `schedule` as a fallback. Its first job asks `scripts/night-watch.cjs done <workflow>`, for GitHub's timed run and for a run the watch started (not for Run workflow by hand, nor a run for one venue picked by name, which always go ahead). The run does the work only when the watch would start it now, so:

- a timed run GitHub starts hours late does nothing once tonight's work is done, and the book is not read again in service;
- it does nothing after 3 failed tries, or within 20 minutes of a failure (the watch tries again);
- a timed Fold recipes run does nothing before tonight's backup file is in, so it never folds the night before's file;
- a run the watch started that queued behind a timed run that already did the work does nothing.

A run it stops shows green, with the reason in the log, and counts as nothing. The watch finds the work job by its name ("Learn (leichhardt)", `report`), and the test fails if one is renamed; as a backstop, 6 runs in a night or week that all ended with no work also stop the watch, so a rename can never start a job every 10 minutes. If GitHub cannot be asked, the run goes ahead. With no watch at all (the push timer stopped), the timed run finds nothing done tonight and does the work, as before, with one difference: a timed Fold recipes run that comes before tonight's backup does nothing, and that night is not folded. The next fold reads a whole backup, so it catches every change.

If the push timer stops (its token runs out on 19 Nov 2027, `docs/firestore-usage.md`), the watch stops with it and the night jobs fall back to GitHub's late timer. Renew the token in time. The overnight check tells the owner in an issue when the timer has not started a run for 3 hours, and from 1 Oct 2027 that the token is due ([overnight checks](overnight-checks.md)); it runs on GitHub's own daily timer too, so it still runs when the push timer has stopped.

## Checking it

- The Actions tab, Cut-off pushes, any run after 03:00: the Night watch summary lists each job and what it did ("started", "passed tonight", "starts at 03:30").
- Nightly learning's runs after the change show `workflow_dispatch` by github-actions, created a minute or two after 03:00.
- Learning still catches up on its own: each run learns every finished day of the last 90 not learned yet (`scripts/nightly-learn.mjs`), so a missed night loses nothing.

## Files and tests

`scripts/night-watch.cjs` (the plan, `done`, the issue), `.github/workflows/cutoff-push.yml` (Night watch), `.github/workflows/nightly-learning.yml`, `nightly-backup.yml`, `recipe-fold.yml`, `lock-probe.yml` (the `night` step and the job's `if`; one probe at a time) and `flaky-report.yml` (a first job, Week, with the `night` step). `tests/night-watch.test.js` replays real nights (3 Dec with no run, 13 Dec at 16:48), the backup wait, the retries and the cap, runs that did no work, the guard, the weekly jobs (the week from Monday 03:00, one issue a week), and checks the six workflows.
