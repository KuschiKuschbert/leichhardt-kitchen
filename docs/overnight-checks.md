# Backup and overnight checks: the row in the owner's Inbox

14 December 2026. The owner asked: "add a Nightly jobs row to the Inbox". The service council's mix M was chosen the same day ([brief](nightly-jobs-options/brief.md), [decision](head-chef-decisions.md)).

## Why

Leichhardt's encrypted nightly backup failed at its first step on most nights from 20 Nov to 11 Dec 2026 ([backup recovery, Gaps](backup-recovery.md#gaps)). The Inbox's only row of this kind, Nightly run, read only `analysis/health`, which only the analysis step of Nightly learning writes, so it said "The nightly run finished." every morning. A job that dies at its first step writes nothing, so a record each job writes for itself would have missed it too. The check reads GitHub's own result for each job instead.

## What the owner sees

One row, in the admin Inbox, and since 14 Dec 2026 the last real copy in Settings' Backup row (below). Nothing changes on any service page.

| State | Where | Tag | Title (examples) |
| --- | --- | --- | --- |
| The backup, the lock check or the safety rules publish failed | First, red | Failed | The nightly backup failed. No copy since Sun 13 Dec at 03:30. |
| The overnight check itself has not run for 36 hours | First | Not run | Overnight checks not run |
| The nightly numbers or the prep and order suggestions did not update | Last | Failed | The nightly numbers did not update |
| The backup or the numbers did not run for 27 hours; the lock check for 8 days | Last | Not run | The nightly backup did not run |
| A job or step the check looks for was not found in GitHub | Last | Not checked | The lock check could not be checked |
| The record could not be read | Last, quiet | Not checked | Backup and overnight checks, with Refresh |
| No record yet | Last, quiet | Not checked yet | The first check runs tonight, after 05:00. |
| All fine | No row | | The quiet line: "Backup and overnight checks fine, last checked today at 05:07." Only when the check ran after the latest backup. |

- Several problems still make one row: the worst in the title, the next as one short sentence ("The lock check failed too."), then "And N more."
- The owner's button, Open in GitHub, opens the failed job's log at its run, or the job's page when it did not run. The address is checked against this repository's Actions pages on the phone, when drawn and when tapped, and opens in a new tab.
- **A later venue's head chef** (a kitchen whose platform owner is someone else) gets the same title in the quiet waiting row, last, tag "Owner to fix", no button, and the words "The book's owner fixes this. Tell them if it is still here tomorrow." Until the book knows which reader it is, it draws this quiet form.
- The row counts once in the Inbox count, like the old Nightly run row. The Dashboard's freshness line is unchanged.

## Settings shows the last real copy (14 Dec 2026)

The owner asked: "show the last real backup time in Settings". The Backup row in Settings, About and help, right after Version, reads the same record and says the words below. Only the owner sees it, always, without searching (owner, 14 Dec 2026); the kitchen rows stay search-only. It opens the admin Tools page.

| The record says | The row says |
| --- | --- |
| The newest backup passed, under 27 hours ago | Last copy today at 03:30 (or Last copy Sun, 13 Dec at 03:30) |
| The newest backup failed | Failed. Last copy Sun, 13 Dec at 03:30 (or Failed. No copy found) |
| No backup that did work for 27 hours (the Inbox's Not run rule) | Late. Last copy Sat, 12 Dec at 03:30 |
| No record yet, a refused or failed read, a damaged record, a backup the check could not find, still reading | Every night at 03:30, the schedule, never a word that it is fine |

- Times are kitchen time, said the way the Inbox says them (`LK_PREP.backupWords()` in `js/prep.js`, the book's clock).
- **The read:** `jobsRead()` in `js/prep.js` is the one read of `analysis/jobs`, for the Inbox and Settings both. Settings asks for it at most once a visit (`backupCheck()`), only for the reader the Inbox is for, when About and help is drawn: 1 read, none when the Inbox or an earlier visit read it under an hour ago. A redraw never asks again. A failed read is asked again on the next visit, once. Staff, sous chefs and a head chef without the admin panel never read it.
- The admin Tools page (Kitchen PIN and backup) still says the schedule, "every night at 03:30": it reads nothing of its own.

## How it is checked

- **Overnight check** (`.github/workflows/overnight-check.yml`). Job Look reads GitHub's runs and per-venue jobs of Nightly backup, Nightly learning (the Learn step and the analysis step judged apart), Lock probe and Publish rules with the built-in token, and works out each live venue's record (`scripts/overnight-check.cjs`). Job Write, one per live venue in its own environment, writes `analysis/jobs` whole (`scripts/overnight-write.mjs`, 0 reads, 1 write a run).
- A run the Night watch guard stopped is green with its work job skipped: it counts as nothing, and never hides an earlier failure. A cancelled job counts as nothing; a timed-out job counts as failed.
- **When it runs:** Night watch starts it each night from 05:07 kitchen time, once Nightly learning and Nightly backup have finished their tries, and only a run from 05:07 on counts as that night's check ([night watch](night-watch.md)). It also runs when one of the four watched workflows finishes (when GitHub sends that event; a run the watch started may not send it), by hand, and on GitHub's own timer as a fallback.
- **Publish rules** runs many times a day and most runs publish nothing (its Publish job is skipped). So the check also lists the failed runs on their own, and after a failed publish reads on until it finds a real publish after it, or the last good one. A run that skipped the publish leaves the old rules live, so only a real publish clears a failure.
- **Issues:** a failed Publish rules job opens one GitHub issue labelled `night-watch`, once for each failed job. A failed backup, learning run or Lock probe is told by Night watch after its third try (it tries each again 20 minutes after a failure, so one failure that then passes sends no email). A Lock probe run by hand after that week's pass shows in the Inbox only.
- **The push timer** (owner's council, 17 Dec 2026): each look also reads the newest run Google's scheduler started (one GitHub list). More than 3 hours old, or none: one issue, "The push timer has stopped", told again only after it is closed. From 1 Oct 2027: one issue, "Renew the Cut-off push timer token by 2027-11-19", never twice. Both are issues only, never the Inbox record, so no phone updates for them. The check runs on GitHub's own timer and after the night jobs, so with the push timer stopped it still runs, later: the stopped issue comes within about a day, not at 05:07 sharp. A Run workflow on Cut-off pushes by hand looks the same to GitHub as the timer, so one in the last 3 hours hides a stopped timer until it is 3 hours old. After renewing, move `TIMER.tokenEnds` and `TIMER.warnFrom` in `scripts/overnight-check.cjs` and the date in [the push timer](firestore-usage.md) to the new token's end; `tests/overnight-check.test.js` checks the two dates agree. Nothing reads or prints the token. On Mondays the 05:07 check also waits while the Lock probe is still trying, so a third try that passes is what the Inbox shows.

## The record

`kitchens/<pin>/analysis/jobs`, admin read only (the existing `analysis/{id}` rule; no rules change):

```
{ v: 1, at, jobs: { backup, learn, analysis, lock, rules } }
each: { st: 'ok' | 'failed' | 'none' | 'missing', last, good, url, step }
```

`last` is when the newest job that did work started, `good` the newest that passed, both in milliseconds. `url` and `step` only for a failed one. Lateness is judged on the phone with the book's clock, so a record read at 03:15 is never called late.

## Reads and writes

- The Inbox reads `analysis/dashboard`, `analysis/health` and `analysis/jobs` when it opens and on Refresh: 3 reads (2 before). Each read is caught on its own: a failed jobs read never reads as fine.
- Settings' Backup row (14 Dec 2026): at most 1 read of `analysis/jobs` a visit, for the owner only, 0 when a copy under an hour old is held (the Inbox's, or an earlier visit's).
- The check writes one record per live venue a run: about 2 to 6 writes a day.

## Files and tests

`scripts/overnight-check.cjs`, `scripts/overnight-write.mjs`, `.github/workflows/overnight-check.yml`, `scripts/night-watch.cjs` (the Overnight check entry), `js/admin-dashboard.js` (the row), `js/prep.js` (the dashboard adapter, `jobsRead()` the one read, who can fix, and Settings' `backupCheck()` and `backupWords()`), `js/app.js` (Settings' Backup row, `stBackupRow()`). Tests: `tests/overnight-check.test.js`, `tests/night-watch.test.js`, `tests/admin-inbox.test.js`, `tests/settings.test.js`, `tests/roles.test.js`, `tests/safe-text.test.js`, `tests/read-budget.test.js`, `tests/rules/client-shapes.test.mjs`; proof `tests/proofs/settings-backup-time.proof.js`.

## Not proved yet

- Whether GitHub emails the owner about an issue the built-in token opens. Night watch's issues have the same open question.
- Whether a run Night watch started sends the workflow_run event. The 05:07 run does not depend on it.
