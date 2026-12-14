# Nightly jobs in the Inbox: round 2 brief

**Chosen 14 December 2026 (owner): the mix M**, with all four departures as recommended (failure first, red allowed, "Backup and overnight checks" on screen, the Lock probe and Publish rules join the GitHub issue; since #1113 the night watch opens the Lock probe's after its third try, the overnight check Publish rules'). Built in #1109 ([overnight checks](../overnight-checks.md)). **Round 2, 14 December 2026.** Source commit `6d8afc98`. Nothing in the book has changed. Role-based analysis by fresh reviewers given the same evidence packet, not research with staff. All data in the pictures is made up.

Sources: [proposal.md](proposal.md), [round1-packet.md](round1-packet.md) (the evidence packet), [frame.md](frame.md) (the design frame), the pictures in [previews/](previews/).

## The problem

The owner asked: "add a Nightly jobs row to the Inbox", choice (b) of open item 17 in [open work](../open-work.md). Leichhardt's encrypted nightly backup failed every night from 20 Nov to 12 Dec 2026 at its first step, "Check the key is there before reading anything", and for those 23 mornings the Inbox's only row of this kind, Nightly run, said "The nightly run finished." because it reads only `analysis/health`, which only the analysis step of Nightly learning writes ([backup recovery, Gaps](../backup-recovery.md#gaps)). A failed job that guards the book now has to reach the owner on his next Inbox open, in kitchen words, with no false all-clear, and without touching any service page or the jobs the kitchen relies on.

## Round 1

**Verdict: Build smaller, 4 of 5.** The cook said Build; the head chef, the skeptic, the new starter and the keeper said Build smaller.

| Reviewer | Verdict | One line |
| --- | --- | --- |
| The cook mid-service | Build | No service page changes (0 taps, 0 lines at 390, 768 and 1920); the fix must never sit in the cut-off push send path or turn a good learning night red, and no count may reach a screen the line reads. |
| The head chef | Build smaller | Real and costly but rare, and only the owner can act; one row for the jobs whose failure costs the kitchen, and a failed read must never say "finished". |
| The skeptic | Build smaller | The 23 nights came from noise (the Strand turning every night red), now fixed; a row is still pull, but today's false all-clear makes a smaller honest row worth it. |
| The new starter | Build smaller | Today's row fails a new head chef: a name for a tag, "GitHub" in the words, no button and no next step; use state words, say who fixes it, and do not call it "jobs". |
| The keeper of the book | Build smaller | The row is cheap (+1 admin read of 1,300, no rules change); two of the three data sources cost more than the row is worth; use one watcher and a record of its own. |

**Cuts every design honours** (from [frame.md, Round 1 cuts](frame.md#round-1-cuts-every-design-honours)):

- The phone reading GitHub directly: it needs `api.github.com` in the security header (a head chef decision) and shares 60 requests an hour across the hotel network.
- A writer step at the end of each job guarded only by `if: always()`: it would have missed all 23 nights, ends "backup reads only" and puts `FIREBASE_SA` into the Lock probe.
- Folding the record into `analysis/health`: `scripts/analysis.mjs` line 249 overwrites it whole on purpose, to clear `cleanup: 'pending'`.
- The repository-wide jobs: Publish site, Live click tests, Flaky test report, Auto-merge and Fold recipes. They are not per venue and cost the kitchen nothing on the night.
- A second row: one row replaces Nightly run and its "The nightly run finished." words.
- Any all-clear not earned: a failed read, a missing record or a stale record never reads as fine.
- Anything on service surfaces: no row, count or badge outside the owner's admin Inbox and its Home count.
- No new step before a cut-off push send, and none that can turn a good learning or backup run red.
- No GitHub, workflow, probe, cron, artifact, record or job file names on screen, except on the owner's own button. Times in 24-hour Queensland time with the day.

**Jobs covered (agreed):** the nightly backup, Nightly learning (Learn and the analysis judged apart), the lock check (8-day window) and the safety rules publish (failure only, no "late"). Daily jobs about 36 hours.

**Disagreement, one line each:**

- **The cook's Build against four Build smaller:** the cook judged from the line, where nothing changes; the other four cut the scope, not the idea.
- **Cut-off reminders:** the head chef, the new starter and the keeper keep them; the skeptic cuts any "late" for them because GitHub's own runs drop to 3 to 7 a day and would flap.
- **The name:** the owner asked for "Nightly jobs"; the new starter warns "jobs" already means cleaning jobs in this book. The owner chooses.
- **Red at a later venue:** the keeper's loudness rule makes a failed backup, lock check or safety rules red without naming the reader; the head chef, the skeptic and the new starter ask for words that hand it to the owner and less alarm for a head chef who cannot act (the skeptic: decide whether it should be red there).
- **Whether a red row ranks first:** the head chef and the keeper ask round 2 to decide; today it is last, below the first screen at 390 px.
- **Whether Leichhardt's record carries other venues:** the keeper suggests it so the owner sees a later venue's failure in his own Inbox; nobody else asked for it, and no second venue is live.

### Leading Break-it findings from round 1

Labels as in the council skill: **Reproduced**, **Checked in [named fixture]**, **Risk / Not evidenced**, **Not applicable**.

| # | Scenario and role | Impact | Evidence | Repair asked for |
| --- | --- | --- | --- | --- |
| 1 | The 23 nights replayed: the backup dies at its first step, learning passes, the owner opens the Inbox next morning | The row stays quiet or says all fine: the same false all-clear | **Risk / Not evidenced** for the replay (source review at `6d8afc98`: `nightly-backup.yml` step order, line 62 before Install at line 79). Today's words on such a morning are **Checked in the busy-morning stand-in capture** (B-baseline, C-baseline, Preview): "The nightly run finished." | A data source that catches a job that dies at step one; the case seeded in the click-test stand-in |
| 2 | Admin, the read of `analysis/health` fails (offline or refused) | `load()` turns it into null, `fine` comes out true, the Inbox says "finished" | **Risk / Not evidenced** (source review: `js/admin-dashboard.js` line 72 and lines 370 to 373) | A failed read shows "Not checked" with Refresh, never "finished"; a stand-in test for failed read, no record and passed |
| 3 | A colour-weak reader, or a dim laptop: the failed row beside Not set and Open rows | Cannot tell a failed backup from a to-do; "Nightly run" reads as the night close | **Checked in source plus [baseline-nightly-failed-1280.png](previews/baseline-nightly-failed-1280.png)**: `.dsh-need-due` and `.dsh-need-att` share the `--accent` bar (`css/app.css` lines 4419 and 5755). Rendered contrast not measured | The tag is a state word; greyscale check and measured contrast at 390 and 1280 |
| 4 | Bleed onto service surfaces: the failure wired into the chef hat badge, the Functions band, Home's staff view or a section screen | Red the line cannot act on, every day; service rule 3 broken | **Checked in the baseline fixture** for today's row only (`tests/admin-inbox.test.js` data): Home goes to 4, the chef hat badge stays 3. The new row: **Risk / Not evidenced** | Row and count in the admin Inbox only; a `tests/roles.test.js` check for staff, sous chef and a non-owner head chef |
| 5 | A later venue's non-technical head chef, a failure lasting days | A red row he cannot clear; red stops meaning anything (kitchen mail, 27 Nov 2026); the owner is not told | **Risk / Not evidenced** (role analysis; no second venue is live) | Words that say who fixes it; decide how loud it is for him |
| 6 | Time edges and a silent watcher: Inbox at 03:15, the watcher dropped by GitHub, the lock check on day 7 and day 9 | A false "late", or stale fine shown as live | **Risk / Not evidenced** (source review of cron lines; dropped runs on record in the workflow headers) | Each job judged against its own window; the watcher's own time age-checked; seeded-clock tests |
| 7 | A forced failure of the new writer | A good night turns red, or a cut-off push is late | **Risk / Not evidenced** | Its own workflow, never in the send path; prove it with a forced failure |

## The design frame

Written by a separate UI and UX designer before anything was drawn: [frame.md](frame.md). In short:

- **Must stay visible.** For a cook: exactly what is there today, with no count on any service screen; `intelligenceAllowed()` stays the only door. For the owner: a failed job must not sit unseen below routine rows. Today a failed Nightly run row starts at 908 px on a 390 x 844 phone (the packet's fixture, team not set), below the first screen that ends at 776 px.
- **Loudness budget.** The one loud thing is a confirmed failure of a job that guards the book: the backup first, then the lock check and the safety rules. Late or never ran is attention. A failed read is the quiet "Not checked". All fine is nothing, or a few words only for jobs confirmed good.
- **Two contract points for the head chef:** "Red stays for a failed Save" against the Inbox's existing red `due` rows (Overdue, Late minutes, Nightly run); and the shared `--accent` bar, so the tag must be a state word.
- **Devices.** Phone: the Home (n) count and the row's position are the whole signal. Laptop 1280: the row is on the first screen today. 1920 x 1080: room for more, never a pane beside the row. Tablet and section screens: not relevant except that nothing may change there.
- **Placements offered:** the row last or first while red; the detail inline, in a fold or on How we're going; the all-clear as nothing, a few dated words or elsewhere; the next step as an owner's button, plain words, or a "Tell the owner" button; the reader split.
- **Fiftieth use:** cut-off reminders flapping, red a later venue cannot clear, a growing all-clear line, a dropped watcher showing stale fine, a false "late" at 03:15.
- **Fourteen Break-it scenarios** every design answers ([frame.md, Break-it scenarios](frame.md#break-it-scenarios-every-design-answers)).

## Round 2: designs

**How the pictures were made (Preview).** Static pages built from the click-test stand-in's DOM at `6d8afc98`, admin role, opened from `file://`. The stand-in's clock is Mon 14 Dec at 14:00. The busy-morning fixture: today's team set, 3 kitchen mails, 3 name links, 1 transfer not returned. A captured its own copy (it matches the live stand-in to the pixel: row tops 561 and 929, page height 2,078); C is built on B's capture. Each design's row is injected into the captured page, so none is `js/admin-dashboard.js` running the new logic. 390 x 844 and 1280 x 900 only; **1920 x 1080 was not taken for any design**. The Google account in the pictures is shown as "[owner account]".

All three designs share: one new watcher workflow that reads GitHub's own run and per-venue job results with `GITHUB_TOKEN`, so a job that died at step one is caught without it writing anything; one record of its own, `analysis/jobs`, per live venue; the backup stays reads only, the Lock probe gets no service account, `analysis/health` and its whole overwrite are untouched; the Strand (`"live": false`) never shows; a renamed job shows as "could not find", never a pass, with a CI test of job names against `.github/workflows`; one more path in `get()` in `js/prep.js` (a saved-shell change, every phone updates once); no rules change; a state word in the tag; Home goes up by 1 at most; the row goes away by itself after the next good run. On screen none uses "Nightly jobs": the general title is "Backup and overnight checks". The owner chooses the name.

### A: grow the Nightly run row in place

**Central idea.** Change the least. Today's Nightly run row becomes the single row for every overnight job that guards the book, in the same place: the last priority row, before the mail list, in the same `needRow()` markup. The detail is inline: only the failing or late jobs, each with its last good time, capped at "Also: one more" and then "and N more". No fold, sheet, page or new order rule. Loudest state wins: red (`due`) only when the backup, the lock check or the safety rules failed; attention for not run or late, failed numbers or learning, order reminders not run, or the watcher itself stale; quiet wait for a failed or missing read. When everything is confirmed good, a few dated words join the existing quiet line.

**The main task: the morning after the backup died at its first step** (learning passed).

1. 05:10. The Nightly check workflow lists the night's runs. "Backup (leichhardt)" ended in failure, so it writes `analysis/jobs` with backup failed and last good Sun 13 Dec at 03:31.
2. The owner opens Admin. The Inbox reads dashboard, health and jobs: 3 reads, once, kept until Refresh.
3. Laptop 1280 x 900: the 4th priority row, at 747 to 815 px, on the first screen. Tag FAILED (red). "The nightly backup failed". "No copy of the book was made last night. Last good backup: Sun 13 Dec at 03:31." Button "See it in GitHub". 0 taps to know.
4. Phone 390 x 844: the first screen is unchanged. Home (3) becomes Home (4) and the head says "4 to look at". One scroll of about 300 px finds the row at 929 px.
5. "See it in GitHub" opens the backup's run list in a new tab: 1 tap to the next step.
6. Tuesday's good backup is seen at 05:10; the row is gone and the quiet line says "The backup and overnight checks ran fine, checked at 05:10." No tap.

At a later venue the head chef sees the same red row with no button, ending "The book's owner fixes this. Tell them if it is still here tomorrow." Several failures stay one row: "The nightly backup failed, and 1 more".

**Pictures (Preview).**

![A, all fine at 1280: the dated words on the quiet line](previews/A-fine-1280-clear.png)
![A, backup failed at 1280: the 4th priority row on the first screen](previews/A-backup-failed-1280.png)
![A, backup failed at 390, scrolled to the row](previews/A-backup-failed-390-row.png)
![A, two jobs at once at 390: still one row](previews/A-several-390-row.png)
![A, the weekly lock check did not run at 390](previews/A-late-390-row.png)
![A, the watcher itself stale at 390](previews/A-unchecked-390-row.png)
![A, the record could not be read at 390](previews/A-read-failed-390-row.png)
![A, a later venue's head chef at 390](previews/A-venue-reader-390-row.png)

Full screens and pages: [fine 390](previews/A-fine-390.png) ([html](previews/A-fine-390.html)), [fine 1280](previews/A-fine-1280.png) ([html](previews/A-fine-1280.html)), [failed 390](previews/A-backup-failed-390.png) ([html](previews/A-backup-failed-390.html)), [failed 1280 html](previews/A-backup-failed-1280.html), [several 390](previews/A-several-390.png) ([html](previews/A-several-390.html)), [several 1280](previews/A-several-1280.png) ([html](previews/A-several-1280.html)), [late 390](previews/A-late-390.png) ([html](previews/A-late-390.html)), [late 1280](previews/A-late-1280.png) ([html](previews/A-late-1280.html)), [stale 390](previews/A-unchecked-390.png) ([html](previews/A-unchecked-390.html)), [stale 1280](previews/A-unchecked-1280.png) ([html](previews/A-unchecked-1280.html)), [unread 390](previews/A-read-failed-390.png) ([html](previews/A-read-failed-390.html)), [unread 1280](previews/A-read-failed-1280.png) ([html](previews/A-read-failed-1280.html)), [later venue 390](previews/A-venue-reader-390.png) ([html](previews/A-venue-reader-390.html)), [later venue 1280](previews/A-venue-reader-1280.png) ([html](previews/A-venue-reader-1280.html)). Today's book on the same fixture: [fine 390](previews/A-before-fine-390.png) ([html](previews/A-before-fine-390.html)), [fine 1280](previews/A-before-fine-1280.png) ([html](previews/A-before-fine-1280.html)), [failed 390](previews/A-before-failed-390.png) ([row](previews/A-before-failed-390-row.png), [html](previews/A-before-failed-390.html)), [failed 1280](previews/A-before-failed-1280.png) ([html](previews/A-before-failed-1280.html)).

Not drawn: no record yet, and Learn failed while the analysis passed (designed words: attention, "The overnight learning did not finish"). A has no detail state by design.

**Data source.** A new workflow, `nightly-check.yml` ("Nightly check"), on a schedule only: 05:10 and 17:10 Queensland time (`10 19 * * *` and `10 7 * * *` UTC), plus by hand.

- Job "Look", no secrets, `GITHUB_TOKEN` with `actions: read`: the latest runs of each covered workflow, then each run's jobs. Per venue job it keeps last run time, outcome (ok, failed, missing from a run, or lost) and last good time. Learn and "Analyse existing kitchen data" are judged apart by step.
- Job "Write (<id>)" per live venue, in that venue's environment: writes `kitchens/<pin>/analysis/jobs` whole, `{ at, v, jobs: { backup, learn, numbers, lock, rules, reminders } }`, each `{ st, last, good }`. On every run (about 2 writes a day per venue, 0 reads), so the Inbox can age-check the watcher.
- **Late is judged on the phone**: each job's last time against its own window from the reader's clock (36 h for the backup and learning, 8 days for the lock check, no "late" for the safety rules). The watcher's own `at` older than 36 h shows attention, "The overnight check has not run".
- **Cut-off reminders**, coarse: "Not run" only when the venue job had no run at all in 24 h, or no run started by the Cloud Scheduler timer in 24 h (catches the token ending before Nov 2027), or every run in 24 h failed. Never red.
- **No links are stored.** The button's address is built in code from the public repository address and a fixed workflow file name.
- `load()` stops swallowing the jobs and health reads as null. `analysis/health` is still read: learning counts as failed if either record says so.
- A failure between 03:30 and 05:10 shows from 05:10. Accepted.

**Pros.**

- Least change: same place, row markup, Home count and pattern as today's row, which it replaces (Linear).
- On the first screen at 1280, where the owner does admin work; job, last good time and next step on one row (Airbnb).
- Cannot give a false all-clear: a failed read, a missing record and a stale watcher each have their own row (Flighty).
- Catches the 23 nights from GitHub's own job result, from 05:10 that morning.
- Touches no existing job; a watcher failure turns nothing else red.
- State-word tags; red kept for the backup, the lock check and the safety rules.
- Plain words; "GitHub" only on the owner's button. Clears by itself (Things 3).

**Cons.**

- At 390 px the row lands at 929 px on a busy morning, below the first screen (776). Home (3) to Home (4) is the only cue.
- Pull only: the email or issue half of choice (b) stays open.
- Two jobs failing make a 212 px, 9-line row on a phone.
- +1 read per Inbox open, and the saved-shell change.
- The schedule-only watcher shows a 03:30 failure only from 05:10.
- A later venue's head chef sees red he cannot clear, and the owner sees it only at that venue's own Admin.
- The button opens the workflow's run list, not the failed run: one more step inside GitHub (lead, from the previews).
- The freshness line on the numbers card still reads `analysis/health` and says "did not finish" itself, so a Learn or analysis failure could be said in two places (lead, from the design's own risk note).
- The link-out button is never `dark`, even on attention rows: a small departure from `needRow()`.

### B: the overnight board, every check behind one fold

**Central idea.** The owner can see every covered check with its last good time on any morning, good or bad, and is never handed an unearned all-clear. One row, last among the priority rows, names the worst check in kitchen words with its last good time. One existing fold (`.tm-fold`) holds the others: inside the row, "Show the other 5 checks (all fine, last checked today at 05:00)"; on a good morning there is no row, and the same fold hangs under the dated quiet line ("Backup and overnight checks fine, last checked today at 05:00.", then "Show each check (6)"). The watcher also starts when each guarded job finishes, so a failure shows minutes later. `analysis/jobs` replaces `analysis/health` in the Inbox's read, so it stays at 2 reads. A later venue's head chef gets attention, not red.

**The main task: the same morning.**

1. 03:30. The backup dies at its first step and writes nothing.
2. Minutes later its finished run starts the watcher (`workflow_run` on Nightly backup). It records the backup failed, stopped at the first step, last good Sun 13 Dec at 03:30, with the run's link, and writes `analysis/jobs`.
3. 05:00. The daily sweep runs again and refreshes the record's own time.
4. The owner opens Admin. Home shows 4; the head says "4 to look at".
5. The row, last: FAILED (red). "The nightly backup did not finish last night". "It stopped before it read or saved anything. Last good backup: Sun 13 Dec at 03:30." Button "Open in GitHub". Under it the closed fold. At 1280 it sits at 747 to 867 px, on the first screen; at 390 it starts at 929 px.
6. The quiet line says only "Nothing waiting for today's team."
7. One tap on "Open in GitHub" opens the failed run in a new tab.
8. Optional: one tap on the fold lists the other 5 checks, each "Fine" with its last good time. The backup is not repeated there.
9. The next good backup starts the watcher again; the row goes and the dated all-clear returns. No tap.

**Pictures (Preview).**

![B, all fine at 1280: the dated quiet line and the closed fold](previews/B-fine-1280-row.png)
![B, all fine with the fold open at 390](previews/B-fine-open-390-row.png)
![B, backup failed at 1280: the last priority row on the first screen](previews/B-failed-1280.png)
![B, backup failed at 390, scrolled to the row](previews/B-failed-390-row.png)
![B, backup failed with the fold open at 390](previews/B-failed-open-390-row.png)
![B, the lock check late at 390](previews/B-late-390-row.png)
![B, the watcher itself stale at 390](previews/B-stale-390-row.png)
![B, the record could not be read at 390](previews/B-unread-390-row.png)
![B, a later venue's head chef at 390](previews/B-venue-390-row.png)

Full screens and pages: [today 390](previews/B-baseline-390.png) ([html](previews/B-baseline-390.html)), [today 1280](previews/B-baseline-1280.png) ([html](previews/B-baseline-1280.html)), [fine 390](previews/B-fine-390.png) ([row](previews/B-fine-390-row.png), [html](previews/B-fine-390.html)), [fine 1280](previews/B-fine-1280.png) ([html](previews/B-fine-1280.html)), [fine open 390](previews/B-fine-open-390.png) ([html](previews/B-fine-open-390.html)), [fine open 1280](previews/B-fine-open-1280.png) ([row](previews/B-fine-open-1280-row.png), [html](previews/B-fine-open-1280.html)), [failed 390](previews/B-failed-390.png) ([html](previews/B-failed-390.html)), [failed 1280 html](previews/B-failed-1280.html), [failed open 390](previews/B-failed-open-390.png) ([html](previews/B-failed-open-390.html)), [failed open 1280](previews/B-failed-open-1280.png) ([row](previews/B-failed-open-1280-row.png), [html](previews/B-failed-open-1280.html)), [late 390](previews/B-late-390.png) ([html](previews/B-late-390.html)), [late 1280](previews/B-late-1280.png) ([html](previews/B-late-1280.html)), [stale 390](previews/B-stale-390.png) ([html](previews/B-stale-390.html)), [stale 1280](previews/B-stale-1280.png) ([html](previews/B-stale-1280.html)), [unread 390](previews/B-unread-390.png) ([html](previews/B-unread-390.html)), [unread 1280](previews/B-unread-1280.png) ([html](previews/B-unread-1280.html)), [later venue 390](previews/B-venue-390.png) ([html](previews/B-venue-390.html)), [later venue 1280](previews/B-venue-1280.png) ([html](previews/B-venue-1280.html)).

Not drawn: several checks failing at once, Learn failed while the analysis passed, and no record yet.

**Data source.** A new workflow, `nightly-watch.yml` ("Overnight check"), `permissions: actions: read, contents: read`, `GITHUB_TOKEN`.

- **Triggers:** `workflow_run` (completed) for Nightly backup, Nightly learning, Lock probe and Publish rules; a daily sweep at 05:00 (`0 19 * * *` UTC); by hand. Cut-off pushes never trigger it; the sweep counts their runs.
- The usual `venues` job, then one `watch` job per live venue in its environment (`FIREBASE_SA` and `KITCHEN_PIN` for the record path).
- `scripts/nightly-watch.mjs` finds each venue's job by a name table, reads `conclusion` and `steps[]`, and keeps `{ st: 'ok' | 'failed' | 'cancelled' | 'none' | 'missing', last, good, since, n, stop, url }` per check. `stop` is a plain key ('first' when it died before checkout or install).
- It writes the whole record `{ v: 1, at, venue, fixer, jobs }` on every run, including the sweep: about 2 to 6 writes a day per venue, 0 Firestore reads, about 15 GitHub calls per venue per run.
- `fixer` is 'here' when that venue's `PLATFORM_STAFF_ID` is empty (only the emptiness is used; no value is written).
- **Late is judged on the phone** from `api.now()`: 36 h for the backup, Learn and the numbers; 8 days for the lock check; failure only for the safety rules; order reminders attention only after no run at all in 24 h.
- The watcher's own `at` past 36 h: "The overnight check has not run since Sat 12 Dec", and the fold shows only what it said then.
- **Reads:** `load()` reads dashboard plus jobs instead of health: 2 reads, unchanged. A failed read returns 'error' (quiet "Not checked" with Refresh); no record shows "Not checked yet. The first overnight check is today at 05:00." The Dashboard's freshness line moves to the record's numbers check, so `tests/admin-dashboard.test.js` line 232 (which seeds a failed health record) changes. `analysis/health` is still written, for the analysis cleanup.
- The stored run link is checked by type (https only) before it goes in an `href`.

**Pros.**

- Catches the 23 nights from GitHub's failed job and failed first step, minutes after the job ends, not only at the next sweep.
- Never ran, a skipped run and the watcher's own death are each judged against their window; stale is never shown as fine.
- Every check with its last good time one tap away on any morning; the all-clear is earned and dated (Flighty; Things 3).
- Inbox reads stay at 2, with no budget change and no rules change.
- One row in the existing pattern, still last, so the Inbox order contract is unchanged.
- State-word tags; red only for a guarded job failing for a reader who can fix it.
- Words by reader: the owner gets the one GitHub button; a later venue's head chef gets attention, no button, and "Tell him if it is still here tomorrow".
- A failed read is kept apart from no record; neither says fine (Duolingo).

**Cons.**

- At 390 px the row starts at 929 px on a busy morning, below the first screen. Home (4) is the only cue.
- A new workflow and script coupled to job and step names.
- The Dashboard's "did not finish" now depends on the watcher, not on the analysis writing `analysis/health`.
- The fold adds a 44 px Show line under the quiet line every good morning (below the first screen at 390 and 1280).
- A new list style (`.dsh-jobs`, about 10 lines of CSS) to add to design patterns and its test.
- `workflow_run` may not start after a run GitHub's own bot started (the Publish rules chain); the 05:00 sweep catches it, at worst the next morning.
- Order reminders that stop are flagged only after 24 h with no run.
- Still pull only; other venues reach the owner only with a later third pull request.

### C: only what is wrong, at the top

**Central idea.** A silent Inbox means confirmed fine. A confirmed failure of the backup, the lock check or the safety rules jumps to the top as the **first** priority row, in red, names the one job and its last good time in about 10 words, and its button opens that night's failed job log at the failing step. Attention and wait rows stay last, where Nightly run sits today. No fold, no list of fine jobs and no all-clear words: "The nightly run finished." is deleted and nothing replaces it. Several failures still make one row: the worst in the title, the rest in one sentence. At a later venue the row is attention, last, with no button. Optional, the owner's call: the watcher keeps one GitHub issue open while anything fails (as `flaky-report.yml` already does), and a later venue's head chef reads "Nothing for you to do: the owner was sent a note", a row that does not add to his Home count. No new CSS: the existing `needRow()` markup.

**The main task: the same morning.**

1. 03:30. The backup job "Backup (leichhardt)" dies at its first step and writes nothing.
2. 03:31. The watcher ("Overnight check") starts from `workflow_run` on the backup's completion, reads the failed job and its last success (Sun 13 Dec at 03:30), and its per-venue writer saves `analysis/jobs` with the failed job's log link. With the issue part, it also opens one issue (job names, times and links only).
3. 05:07. The daily run confirms it and refreshes the heartbeat.
4. The owner opens Admin. The Inbox reads dashboard, health and jobs (3 reads). Home (4); the chef hat badge stays 3.
5. Phone 390 x 844: the **first** priority row, at 561 to 670 px of 776, with no scroll. Red "Failed", "Last night's backup did not run", "Last good backup: Sun 13 Dec at 03:30.", "Open in GitHub". At 1280 it is first at 543 to 611 px.
6. One tap opens that night's failed backup job log at the red step.
7. He fixes the key in GitHub and re-runs by hand, or waits. The re-run's completion starts the watcher, which writes all passed; on the next open or Refresh the row is gone. The issue closes itself.

**Pictures (Preview).**

![C, all fine at 390: no all-clear words about the checks](previews/C-fine-390-clear.png)
![C, backup failed at 390: the first priority row on the first screen](previews/C-failed-390.png)
![C, backup failed at 1280](previews/C-failed-1280.png)
![C, two failures at 390: still one red row first](previews/C-several-390.png)
![C, Learn failed while the analysis passed at 390](previews/C-learn-390-row.png)
![C, the watcher itself stale at 390](previews/C-stale-390-row.png)
![C, the record could not be read at 390](previews/C-unread-390-row.png)
![C, a later venue's head chef, no note kept, at 390](previews/C-venue-390-row.png)
![C, a later venue's head chef with the optional issue part, at 390](previews/C-venue-told-390-row.png)

Full screens and pages: [today 390](previews/C-baseline-390.png) ([clear](previews/C-baseline-390-clear.png), [html](previews/C-baseline-390.html)), [today 1280](previews/C-baseline-1280.png) ([clear](previews/C-baseline-1280-clear.png), [html](previews/C-baseline-1280.html)), [fine 390](previews/C-fine-390.png) ([html](previews/C-fine-390.html)), [fine 1280](previews/C-fine-1280.png) ([clear](previews/C-fine-1280-clear.png), [html](previews/C-fine-1280.html)), [failed 390 html](previews/C-failed-390.html), [failed 1280 html](previews/C-failed-1280.html), [several 390 html](previews/C-several-390.html), [several 1280](previews/C-several-1280.png) ([html](previews/C-several-1280.html)), [learn 390](previews/C-learn-390.png) ([html](previews/C-learn-390.html)), [learn 1280](previews/C-learn-1280.png) ([html](previews/C-learn-1280.html)), [late 390](previews/C-late-390.png) ([row](previews/C-late-390-row.png), [html](previews/C-late-390.html)), [late 1280](previews/C-late-1280.png) ([html](previews/C-late-1280.html)), [stale 390](previews/C-stale-390.png) ([html](previews/C-stale-390.html)), [stale 1280](previews/C-stale-1280.png) ([html](previews/C-stale-1280.html)), [unread 390](previews/C-unread-390.png) ([html](previews/C-unread-390.html)), [unread 1280](previews/C-unread-1280.png) ([html](previews/C-unread-1280.html)), [no record 390](previews/C-norecord-390.png) ([row](previews/C-norecord-390-row.png), [html](previews/C-norecord-390.html)), [no record 1280](previews/C-norecord-1280.png) ([html](previews/C-norecord-1280.html)), [later venue 390](previews/C-venue-390.png) ([html](previews/C-venue-390.html)), [later venue 1280](previews/C-venue-1280.png) ([html](previews/C-venue-1280.html)), [told 390](previews/C-venue-told-390.png) ([html](previews/C-venue-told-390.html)), [told 1280](previews/C-venue-told-1280.png) ([html](previews/C-venue-told-1280.html)).

C has no detail state by design.

**Data source.** A new workflow, for example `overnight-check.yml` ("Overnight check").

- **Triggers:** `workflow_run` on completion of Nightly learning, Nightly backup, Lock probe and Publish rules; a daily run at 05:07 (`7 19 * * *` UTC), the backstop and heartbeat; by hand.
- Job "look", no secrets, `GITHUB_TOKEN` with `actions: read` (plus `issues: write` only with the issue part): per live venue job the conclusion, step conclusions (Learn and the analysis apart), the job's log link and the last successful run time.
- **Late is judged in the watcher**, at its run time: 36 h for backup and learning, 8 days for the lock check, failure only for the safety rules, "no successful run in 24 h" for cut-off reminders. The Inbox checks only the watcher's own age (36 h).
- Job "write" (`needs: look`), per live venue in its environment with `FIREBASE_SA`: reads `analysis/jobs` (1 read) and writes the whole record only when the verdict changed, plus the 05:07 heartbeat: about 1 to 4 writes a day per venue.
- The record: `{ v, at, worst: { k, st: failed | notrun | missing, last, url } or null, also: [{ k, st }], told: issue time or null }`.
- The button draws only for `https://github.com/<this repository>/actions/runs/<digits>`, optionally `/job/<digits>`; anything else draws no button. Every word goes through `esc()`.
- A failed read shows "Not checked" with Refresh; no record shows "Not checked yet. The first check runs tonight, after 05:00."
- An Inbox opened at 03:15 reads the 05:07 record from the day before (22 h old): no false "late".

**Pros.**

- The failure is known with 0 taps and 0 scroll on a 390 px phone: the first row, 561 to 670 px of 776.
- 1 tap from the Inbox to the failed step's log.
- Catches the 23 nights from GitHub's own job result, minutes after the job ends.
- No false all-clear: "finished" is deleted, silence only from a fresh, read, passing record; failed read, no record and stale watcher each have their own quiet row.
- Fewest words; no fold or fine list to read past, so the "jobs" naming clash never comes up.
- No new CSS or piece: easy to test and roll back.
- The jobs are left alone, as in A and B.
- Loudness follows the reader: the owner gets red, first place and a button; a later venue's head chef gets attention, last, plain words, and with the issue part his step is already done.
- Clears by itself.

**Cons.**

- Red-first changes the Inbox order contract ("priority rows come first in reading and visual order", today fixed by kind): **needs the head chef's OK**. The order is no longer the same every morning.
- On a failure morning at 390 px it costs 1 visible line and moves the mail row down 109 px; with two failures the mail row ends 3 px under the tab bar.
- Two red-ink rows side by side (Failed and Open mail) on those mornings.
- Silence carries the meaning: no list of what was checked and passed, so trust rests on the age check and the job list.
- +1 read per Inbox open, and the saved-shell change.
- Attention and wait states stay last, below the first screen at 390 px.
- Late is judged at the watcher's run time, so a job that never starts waits for the next watcher run to show (lead, from the data source).
- The "note sent" wording depends on the optional issue part; whether GitHub emails the owner about an issue the built-in token opens is not verified.
- A row that shows but does not count toward Home (the told state) departs from "Home's room button carries the Inbox count" (lead, from the previews).
- The title "Last night's backup did not run" sits under a "Failed" tag for a job that ran and stopped: two words for one state (lead, from the previews).
- Telling the platform owner from a venue's head chef in code is not designed yet.

## Side by side

Every number is **Preview** (static stand-in captures at `6d8afc98`, admin role, the busy-morning fixture, Mon 14 Dec at 14:00, 390 x 844 and 1280 x 900), unless the row says otherwise.

**Lines at 390 px: one counting rule for all three.** Complete text lines of Inbox words above 776 px, where the tab bar starts, counted from the Inbox's own head down. A and B's "before" pictures are the same screen to the pixel; A first reported 10 lines by counting only the priority rows' words, so its numbers are restated here on B and C's rule. The packet's 9 lines and 908 px came from a different fixture (team not set) and are not compared.

| | Today | A | B | C |
| --- | --- | --- | --- | --- |
| Taps to know which job failed, 1280 x 900 | Never named (the backup); "finished" shown | 0 (4th row, 747 to 815 px) | 0 (last row, 747 to 867 px) | 0 (1st row, 543 to 611 px) |
| Taps to know, 390 x 844, a confirmed failure | Never named | 0 taps, 1 scroll (row at 929 px; screen ends 776) | 0 taps, 1 scroll (row at 929 px) | 0 taps, 0 scroll (row at 561 to 670 px) |
| Taps to know, 390 x 844, late, stale, unread, no record | Never named | 0 taps, 1 scroll (929 px) | 0 taps, 1 scroll (929 px) | 0 taps, 1 scroll (929 px) |
| Taps to see every check, fine ones included | Not possible | Not possible (fine jobs are never named) | 1 (the fold), on any morning | Not possible (by design) |
| Taps to act, owner | About 4, outside the book, and only if he knows to look | 1, to the workflow's run list in GitHub | 1, to the failed run | 1, to the failed job's log at the failing step |
| Taps to act, a later venue's head chef | No next step | 0 (words: tell the owner) | 0 (words: tell the owner) | 0 (words, or "Nothing for you to do" with the issue part) |
| Taps to clear the row | Clears by itself | 0 | 0 | 0 |
| Lines at 390, first screen, before | 14 complete, 1 cut; 1 complete priority row | same | same | same |
| Lines at 390, first screen, after | | 14 complete, 1 cut, in every state | 14 complete, 1 cut, in every state | Fine and attention or wait: 14, 1 cut. One failure: 13, 1 cut, 2 complete rows. Two failures: 14 lines, the mail row ends 3 px under the tab bar |
| Row height on a phone | 89 px (today's failed row, 908 to 997; Implemented app on the stand-in, the packet's team-not-set fixture) | 151 px one job, 212 px two jobs | Not measured (fold closed) | 109 px one job, 129 px two jobs |
| Lines at 1280 x 900, first screen (A counts priority-row words only; B counts all Inbox words, so the two are not comparable) | 3 complete rows | 4 complete rows with the row, 12 lines (13 for two jobs or the later venue's words); 3 rows, 9 lines when fine | 4 complete rows, 19 lines (before 21); fold open 22 | 1st row at 543 to 611; the other rows move down 68 px; lines not counted |
| Home count | +1 for a failed analysis | +1 at most | +1 at most | +1 at most; +0 for the told state |
| New navigation levels | | 0 | 1 (a fold in place) | 0 |
| Build size | | 2 pull requests (watcher, then row) | 2, a 3rd when a second venue is live | 2, a 3rd optional (the issue part) |
| Relearning | | Almost none: a state-word tag and a button | Low: the dated check time, a fold, the button | Low: a red row can sit first, silence means fine, the button |
| Inbox reads on open | 2 | 3 (+1) | 2 (jobs replaces health) | 3 (+1) |
| Server per venue per day | | About 2 writes, 0 reads | About 2 to 6 writes, 0 reads | About 1 to 4 writes, 1 read |
| Rules | | No change | No change | No change |
| Saved shell | | One path in `get()` | One path swapped in `get()` | One path in `get()` |
| Risk (the design's own) | | Medium-low | Medium | Medium-low, plus the head chef's OK on order |

1920 x 1080 was not taken for any design. Today's Inbox at 1920 shows every priority row and 3 mail rows on the first screen ([baseline-inbox-1920.png](previews/baseline-inbox-1920.png), Implemented app on the stand-in), so the row would most likely sit on the first screen in all three; that is an inference, not a measurement.

## How they differ

| | A | B | C |
| --- | --- | --- | --- |
| Row position | Last priority row, always | Last priority row, always | First while red (owner); last for attention and wait |
| The detail | Inline in the row, failing or late jobs only, capped "and N more" | A fold listing every check, fine ones included, on good and bad mornings | One sentence; no detail layer |
| The all-clear | Dated words on the quiet line ("checked at 05:10") | Dated words plus the fold "Show each check (6)" | Nothing: silence means fine |
| Watcher trigger | Schedule only, 05:10 and 17:10 | `workflow_run` on the four guarded jobs, plus 05:00 | `workflow_run` on the four guarded jobs, plus 05:07 |
| Where late is judged | On the phone, per job against its window | On the phone, per job against its window | In the watcher at its run time; the phone checks only the watcher's age |
| Inbox reads | 3 (health kept) | 2 (health swapped for jobs; the freshness line moves) | 3 (health kept) |
| Server writes | Every run, 0 reads | Every run, 0 reads | On a change plus a daily heartbeat, 1 read |
| The button | The workflow's run list, address built in code, nothing stored | The stored run link, checked by type (https) | The stored job log link, checked against this repository's runs address |
| Loudness at a later venue | Red, last, no button | Attention, last, no button | Attention, last, no button; with the issue part it does not count toward Home |
| Push to the owner | None | None (other venues in a later 3rd pull request) | Optional GitHub issue, the owner's call |
| Contract departure | Link button never `dark` | A new list style (`.dsh-jobs`) | Inbox order by state (head chef's OK); a shown row not counted (told state) |

**The reader switch is unresolved in all three.** How the code tells the platform owner (who gets the button) from a later venue's head chef (who gets words) is described three ways. A says Leichhardt has no `S.platformId`, so the owner is the platform owner there with no new read. B says `platformMine()` is empty at Leichhardt, so the record needs its own `fixer` flag. C says it is not designed yet. Not evidenced for all three; it has to be settled and tested before any is built.

## Contract fit

Sources: the [colour and state checks](../../.claude/skills/service-council/SKILL.md) of the council skill, [design patterns, Where it goes](../design-patterns.md#where-it-goes-and-how-loud-it-is), [colour coding, Shared meanings](../colour-coding.md#shared-meanings), [surface colours](../surface-colours.md#selected-design), [action feedback](../action-feedback.md#the-rule), [chef first](../chef-first.md#the-rule), and the packet's contract excerpts ([round1-packet.md, part d](round1-packet.md#d-contract-excerpts)).

| Check | A | B | C |
| --- | --- | --- | --- |
| **Surface purpose** | **Works.** No new surface; the admin Inbox's quiet paper and the existing `needRow()` (Preview pictures). | **Needs work.** Existing row and `.tm-fold`, but a new `.dsh-jobs` list style must join design patterns and its test. | **Works.** No new CSS or piece. |
| **State meaning** | **Works, with a head chef point.** Red only for a failed backup, lock check or safety rules; attention for late or not run; wait for unread. Red for a failed job follows the Inbox's existing red `due` rows, not "Red stays for a failed Save": the frame names this for the head chef. At a later venue it stays red for a reader who cannot act. | **Works, with the same head chef point.** As A, and red only for a reader who can fix it; attention at a later venue. Fine checks in the fold use the green FINE word for a confirmed good result. | **Needs work.** Same red point, plus the order now carries meaning (first means failed), which **changes the Inbox order contract and needs the head chef's OK**. The told row shows but does not count toward Home, a departure from "Home's room button carries the Inbox count". |
| **Words and exceptions** | **Works.** State-word tags (Failed, Not run, Late, Not checked) read without colour; kitchen words with the last good time; "GitHub" only on the owner's button. Greyscale not checked. | **Works.** Same tags and words; "Open in GitHub" only for the owner; each check time names its day. Greyscale not checked. | **Needs work.** Same tags, fewest words, but the title "Last night's backup did not run" sits under "Failed" for a job that ran and stopped (lead, from the previews). Greyscale not checked. |
| **Real contrast** | **Not evidenced.** Tags and the shared `--accent` bar not measured; greyscale pictures not taken. | **Not evidenced.** As A; the fold's FINE word not measured either. | **Not evidenced.** As A; the Failed and Open tags side by side not measured. |
| **Relevant states** | **Needs work.** Drawn: fine, failed, several, not run, watcher stale, unread, later venue, today's baseline. Not drawn: no record yet, Learn failed while the analysis passed. No seeded clock (03:15, either side of 03:30, day 7 and day 9). | **Needs work.** Drawn: fine and fold open, failed and fold open, late, stale, unread, later venue, baseline. Not drawn: several failed, Learn failed, no record yet. No seeded clock. | **Works for drawn states; Needs work on time.** Drawn: fine, failed, several, Learn failed, late, stale, unread, no record, later venue with and without the note, baseline. No seeded clock. |
| **Service continuity** | **Works (Preview), roles Not evidenced.** Admin page only; first screen at 390 unchanged in every state; no sideways scroll. 1920 not taken. No staff, sous chef or non-owner head chef run in `tests/roles.test.js`. | **Works (Preview), roles Not evidenced.** As A; first screen at 390 unchanged. 1920 not taken. | **Works (Preview), roles Not evidenced.** Costs 1 line and moves the mail row 109 px at 390 on a failure morning, within the admin page; two failures push the mail row 3 px under the tab bar. 1920 not taken. |

**Not relevant to all three:** print (nothing a chef needs on paper), save feedback (nothing is saved from the row), the kitchen tablet and the section screens (the Inbox never draws there; the check is that nothing changes there, owed in `tests/roles.test.js`).

**Chef first.** Fix where you see it: no for all three, and it cannot be: a GitHub job is fixed only in GitHub. All three hand it to the owner in words at a later venue. Plain words: all three pass on screen except the owner's own button; C's title needs the wording point above.

**Say it once.** All three replace Nightly run and its "finished" words. A keeps the numbers card's freshness line reading `analysis/health`, so a Learn or analysis failure can be said there and in the row. B moves the freshness line onto the record's numbers check. C keeps health for the freshness line, as A. Settings' "Backup: Every night at 03:30" (item c) is outside all three.

## Reference principles

| Principle | A | B | C |
| --- | --- | --- | --- |
| **Linear**: one row pattern, one action place | **Works.** Same `needRow()`, button on the right, same place. | **Needs work.** Same row, but a new list style inside the fold. | **Needs work.** Same row, but its place now depends on state. |
| **Things 3**: routine detail tucked away, frequent things visible | **Works.** No row when fine; a few dated words. | **Works.** Fine checks behind a fold, failure in front. | **Works.** Nothing when fine; no detail to tuck. |
| **Airbnb**: status, time and next step together | **Works.** Job, last good time and button on one row; long on a phone with two jobs (212 px). | **Works.** Same, with the full list one tap away. | **Works.** Fewest words, job, last good time and button together. |
| **Flighty**: real status, never stale shown as live | **Works.** Dated all-clear only from a fresh, read record; stale and unread rows drawn. Lag: a 03:30 failure shows from 05:10. Time edges Not evidenced. | **Works.** Dated all-clear and every check's time; stale and unread rows drawn. Lag: minutes after the job ends. Time edges Not evidenced. | **Works.** Failed read, no record and stale watcher each have their own row, as the frame asks. Lag: minutes after the job ends; a job that never starts shows at the next watcher run. Trade-off: silence gives no visible proof of what was checked. Time edges Not evidenced. |
| **Duolingo**: truthful answer, clear next step, recovery | **Works.** Button, Refresh, clears itself; the button lands on the run list, not the run. | **Works.** Button to the failed run, Refresh, clears itself. | **Works.** Button to the failing step; with the issue part the later venue's step is already done. |
| **Headspace**: calm, short, one name for each thing | **Works.** State words; "Backup and overnight checks" as the one general title. | **Works.** State words; the fold line is longer ("Show the other 5 checks (all fine, last checked today at 05:00)"). | **Needs work.** Calmest when fine, but "did not run" under a "Failed" tag is two names for one state. |
| **Todoist** | **Not relevant.** Nothing is added or typed. | **Not relevant.** | **Not relevant.** |

## Scores and the mix

Seven fresh scorers saw every design, the same evidence packet, the frame and the service rules. **Scale: 1 to 10, higher is better.** The numbers are theirs, unchanged. Role-based analysis, not research with staff.

| Scorer | A | B | C | Ranking |
| --- | --- | --- | --- | --- |
| The cook mid-service | 7 | 5 | 7.5 | C > A > B |
| The head chef | 7 | 5 | 7.5 | C > A > B |
| The skeptic | 7 | 4 | 6 | A > C > B |
| The new starter | 6.5 | 5.5 | 7.5 | C > A > B |
| The keeper of the book | 7 | 5 | 6 | A > C > B |
| The kitchen screen designer | 5.5 | 6 | 7 | C > B > A |
| The UI and UX designer (scoring) | 6.5 | 5.5 | 7.5 | C > A > B |
| **Average** | **6.6** | **5.1** | **7.0** | C first for 5 of 7; A first for 2 of 7; B last for 6 of 7 |

Every scorer said the three differ in structure (row place, where the detail sits, the all-clear, the trigger), not only in look. Every scorer said a blend beats their own first choice.

**Disagreement, one line each:**

- **C or A first:** five rank C first because only C puts a failure on a phone's first screen; the skeptic and the keeper rank A first because it changes least and keeps the Inbox order fixed.
- **B's place:** six put B last; the kitchen screen designer puts B second and A last, because A and B sit in the same place and B's words are the most accurate.
- **Red first:** the cook, the head chef, the new starter and both designers take it; the skeptic and the keeper reject it as an order contract change for a rare event (the skeptic: it only helps at 390 px).
- **The watcher's trigger:** the cook, the head chef and the UI and UX designer take `workflow_run` plus a daily run; the keeper keeps A's schedule only (nobody opens the Inbox between 03:30 and 05:10; `workflow_run` needs a concurrency group); the skeptic takes it only together with a push.
- **The title:** the cook, the head chef and the new starter take A's "The nightly backup failed"; the skeptic and both designers take B's "did not finish... stopped before it read or saved anything". All agree C's "did not run" under a Failed tag is wrong.
- **The issue push:** the head chef takes it as the owner's call; the skeptic takes it only once a test issue is shown to reach the owner; the new starter and the head chef reject the "owner was sent a note" words until then. Nobody else weighed it.
- **Cut-off reminders:** the skeptic would leave them out until a busy-week fixture shows the row stays away; nobody else scored them in round 2 (round 1 split the same way).

**All three, one mix table.** "Takers" names the scorers who took or rejected the part in their own mix lists; a scorer who did not mention a part is not counted either way.

| Source and part | Take or reject, with reason | App principle | Kitchen benefit | Conflict or extra cost | Evidence |
| --- | --- | --- | --- | --- | --- |
| C: a confirmed failure of the backup, lock check or safety rules is the **first** priority row, red, owner only | **Take.** The only way a phone reader sees it with no scroll. Cook, head chef, new starter, both designers take; skeptic and keeper reject | Flighty (what matters now) | The owner knows the book's copy is missing at a glance | Inbox order by state: **head chef's OK**. On a failure morning every other row moves down 109 px | Preview: [M-failed-390.png](previews/M-failed-390.png), row at 561 to 670 px of 776 |
| C: short row, one sentence for a second job | **Take.** 109 px against A's 151 and 212. Cook, head chef, UI and UX designer | Airbnb, Things 3 | Fewest words between plates | None | Preview: [M-several-390.png](previews/M-several-390.png), 109 px, mail row still whole |
| C: the button opens the failing job's log, drawn only for this repository's runs address with digits | **Take.** One tap to the fault, with the strictest link check. Every scorer who named a button | Duolingo | The owner lands on the red step | `needRow()` puts `open` raw into `data-t` as a route key (keeper), so the link needs its own checked path | Source review of the brief and `js/admin-dashboard.js` line 259; Not evidenced in code |
| C: plain words for what each job is ("It checks private pages stay private"; "Prep and order suggestions did not update. The numbers here did."), the no-record row | **Take.** New starter, keeper | Headspace | A new head chef learns the job from the row | None | C's previews ([C-late-390-row](previews/C-late-390-row.png), [C-learn-390-row](previews/C-learn-390-row.png), [C-norecord-390-row](previews/C-norecord-390-row.png)); not redrawn in M |
| C: silence as the all-clear | **Reject.** No proof anything was checked. Cook, head chef, new starter, both designers | Flighty | | | |
| C: the told row that shows but does not add to Home | **Reject.** The count and the screen disagree, and the note's arrival is unverified. Every scorer who named it | Duolingo (truthful) | | | [C-venue-told-390-row.png](previews/C-venue-told-390-row.png) |
| C: one GitHub issue kept open while anything fails | **Take as an option, the owner's call.** The only push; the 23 nights were missed because nobody looked. Only after a test issue is shown to reach the owner. Head chef; skeptic with that condition | Duolingo (next step) | Reaches the owner without opening the book | `issues: write`; whether GitHub notifies the owner is **Not evidenced** | `flaky-report.yml` already opens issues (source review) |
| B and C: the watcher starts when each guarded job finishes (`workflow_run`), plus a daily run as the backstop and heartbeat | **Take, with a concurrency group per venue** (the keeper's condition). Cook, head chef, UI and UX designer; keeper rejects; skeptic only with the push | Flighty | A failure is in the record minutes after the job ends | More runs; a run GitHub's own bot started may not trigger it, so the daily run catches it | Source review only |
| A: a title that matches the tag, "The nightly backup failed" | **Take.** One name for one state. Cook, head chef, new starter | Headspace | The owner looks at the failing step, not the schedule | None | [M-failed-390.png](previews/M-failed-390.png) |
| A: one dated all-clear clause on the existing quiet line | **Take, with the day, and only when the watcher ran after today's backup.** Six scorers take it; the skeptic and the keeper ask for the day and the anchor | Flighty, Things 3 | Visible proof the book watches the backup | One quiet clause, below the first screen | Preview: [M-fine-390-clear.png](previews/M-fine-390-clear.png) |
| A: lateness judged on the phone, each job against its own window; `analysis/health` kept as its own read | **Take.** Truthful between watcher runs; one clock. Head chef, keeper | Flighty | No false "late" at 03:15, no stale fine | +1 read per Inbox open (3 of a 1,300 admin budget) | Source review |
| A: "Tell them" at a later venue | **Take.** Neutral wording. Head chef, new starter | Headspace | | | [M-venue-390-row.png](previews/M-venue-390-row.png) |
| A: schedule-only watcher | **Reject.** A 03:30 failure waits to 05:10. Head chef, UI and UX designer; the keeper would keep it | | | | |
| A: several jobs as an inline paragraph | **Reject.** 212 px and 9 lines on a phone. Cook, both designers | Airbnb | | | [A-several-390-row.png](previews/A-several-390-row.png) |
| A: the button to the workflow's run list | **Reject.** One more step inside GitHub. Skeptic, kitchen screen designer | Duolingo | | | |
| B: "It stopped before it read or saved anything" | **Take the meaning, in short.** Head chef, skeptic, both designers. The full sentence makes the row 150 px at 390 and pushes the mail row under the tab bar (lead, measured), so M says "No copy since Sun 13 Dec at 03:30." and the step link shows where it stopped | Headspace, Airbnb | Says what was lost in kitchen words | The kind of fault moves from the row to the log | Preview, lead measurement: 150 px full, 109 px short |
| B: attention, not red, at a later venue | **Take as a visible change:** the quiet waiting row (stone mark, plain tag) with the tag word "Owner to fix", last, still counted. In B and C it was the att class still tagged Failed, with the same `--accent` mark as red (head chef, skeptic, new starter, both designers) | Headspace; red keeps its meaning | A head chef who cannot act is not shown red every morning | No new CSS; one tag word to add to the state word list | Preview: [M-venue-390-row.png](previews/M-venue-390-row.png); source: `css/app.css` lines 4419, 4420, 5755 |
| B: "Could not read them, so nothing here says they are fine" | **Take.** New starter. C already uses the same words | Duolingo | | | [C-unread-390-row.png](previews/C-unread-390-row.png) |
| B: the fold listing every check, and its `.dsh-jobs` style | **Reject.** A line every good morning for detail nobody acts on; at the top it would push every row down. Every scorer | Things 3, Linear | | | [B-fine-open-390-row.png](previews/B-fine-open-390-row.png) |
| B: `analysis/jobs` in place of `analysis/health` to stay at 2 reads | **Reject.** Saves 1 read but ties the numbers card's freshness to the watcher. Every scorer who named it | | | | |
| Lead, from four Break-it findings: a stale watcher goes first too, in attention, owner only | **Take.** The one state that could hide another 23 nights; in A, B and C it stays last at 929 px on a phone. Asked for in the cook's, head chef's, new starter's and kitchen screen designer's Break-it lists, not in any mix list | Flighty | A dropped watcher cannot pass for a quiet night | A second order departure, under the same head chef OK | Preview: [M-stale-390.png](previews/M-stale-390.png), 561 to 670 px |
| All three: cut-off reminders with a coarse 24 h rule | **Defer.** Out of the first build until a busy-week fixture shows the row stays away. Skeptic; round 1 split | | No flapping row | Round 1's head chef, new starter and keeper wanted them | Not evidenced |

**Conclusion: a two-way mix of C and A beats C alone; the full A + B + C does not.** The winning blend keeps C's structure (red and first on failure, a short row, the step link, no new CSS) and adds A's truth checks (a title that matches the tag, a dated all-clear, lateness judged on the phone). It removes C's two weak points that four or more scorers named: silence that cannot be told from never checked, and "did not run" under Failed. B gives only words and a reader rule, no structure. B's own structure loses: its fold conflicts with first place (an open fold at the top pushes every row down) and adds a daily line, and its read swap ties the numbers card to the watcher. So the mix is C + A, with B's "no copy" meaning and its later-venue rule made visible. The skeptic's two-way blend (A's place with C's link) stays below the first screen at 390 px, which is the frame's one must.

### The combined preview, M

**Review status: lead synthesis, not scored by the council.** The seven scorers judged A, B and C; nobody has scored M. It adds three things no reviewer saw drawn: the stale watcher first, the stone "Owner to fix" row and the shorter words. A focused follow-up from the cook, the head chef and the UI and UX designer on M's pictures is owed before the pull request is marked ready.

**How the pictures were made (Preview).** The same captured Inbox C used (the click-test stand-in at `6d8afc98`, busy morning, Mon 14 Dec at 14:00), static HTML from `file://`, admin role, made-up data, with M's rows in the exact `needRow()` markup. Not `js/admin-dashboard.js` running the new logic. 390 x 844 and 1280 x 900; one 1920 x 1080 shot of the 1280 page. A new team-not-set fixture (`Today's team` not set, as `needsHTML()` draws it) was added for the cook's and head chef's case.

**The rule, in one paragraph.** One row, "Backup and overnight checks" as the general name until the owner chooses. Owner only: a confirmed failure of the backup, the lock check or the safety rules is red, tag Failed, and goes first; the title says the job failed, the detail says what was lost and when the last good one was, and "Open in GitHub" opens the failing job's log. A stale watcher (no run in 36 hours) also goes first, in attention, tag Not run. Everything else stays last, where Nightly run is today: late or not run, Learn failed (attention); not checked, not checked yet (quiet wait). A later venue's head chef gets the quiet waiting row, last, tag "Owner to fix", no button, counted. All fine: one clause on the quiet line, naming the day, only from a read record whose watcher ran after today's backup. No fold, no new CSS, no told state. 3 reads when the Inbox opens, each caught on its own.

**Data source.** The shared watcher from A, B and C, with: `workflow_run` on Nightly backup, Nightly learning, Lock probe and Publish rules, a daily run at 05:07, and by hand, in one concurrency group per venue; a "look" job on `GITHUB_TOKEN` (`actions: read`); a per-venue writer that writes `analysis/jobs` whole on every run (0 reads, about 2 to 6 writes a day), with each job's state, last run, last good and the failing job's log link. Late is judged on the phone against each job's own window (A). The issue part is optional and off until a test issue reaches the owner.

**Pictures (Preview).**

![M, backup failed at 390: the first priority row, the mail row still whole](previews/M-failed-390.png)
![M, team not set and the backup failed at 390: both rows and the team button on the first screen](previews/M-failed-team-390.png)
![M, all fine at 390: the dated clause on the quiet line](previews/M-fine-390-clear.png)
![M, a later venue's head chef at 390: the quiet Owner to fix row](previews/M-venue-390-row.png)

Full screens and pages: [failed 1280](previews/M-failed-1280.png) ([html](previews/M-failed-1280.html), [390 html](previews/M-failed-390.html)), [failed in greyscale 390](previews/M-failed-390-grey.png), [team not set and failed 1280](previews/M-failed-team-1280.png) ([html](previews/M-failed-team-1280.html), [390 html](previews/M-failed-team-390.html)), [the same at 1920 x 1080](previews/M-failed-team-1920.png), [team first, the order not chosen, 390](previews/M-team-failed-390.png) ([1280](previews/M-team-failed-1280.png)), [today's book on the team-not-set morning 390](previews/M-before-team-390.png) ([clear](previews/M-before-team-390-clear.png), [1280](previews/M-before-team-1280.png)), [fine 390](previews/M-fine-390.png) ([html](previews/M-fine-390.html)), [fine 1280](previews/M-fine-1280.png) ([clear](previews/M-fine-1280-clear.png), [html](previews/M-fine-1280.html)), [two failures 390](previews/M-several-390.png) ([1280](previews/M-several-1280.png)), [stale watcher 390](previews/M-stale-390.png) ([1280](previews/M-stale-1280.png)), [later venue 390](previews/M-venue-390.png) ([1280](previews/M-venue-1280.png)).

Not redrawn in M (C's pictures stand, with the same words): late, Learn failed, unread, no record.

**M's numbers (Preview).** Lines counted on the same rule as the side-by-side table: complete Inbox text lines above the tab bar at 776 px.

| | Today | M |
| --- | --- | --- |
| Taps to know which job failed, 390 x 844 | Never named; "The nightly run finished." | 0 taps, 0 scroll (first row, 561 to 670 px) |
| Taps to know, 1280 x 900 | Never named | 0 (first row, 543 to 611 px) |
| Taps to know, 390, the watcher stale | Never named | 0 taps, 0 scroll (first row, 561 to 670 px) |
| Taps to know, 390, late, unread, no record, later venue | Never named | 0 taps, 1 scroll (last row, 929 px) |
| Taps to act, owner | About 4, outside the book | 1, to the failing job's log |
| Taps to act, a later venue's head chef | No next step | 0 (words: tell the owner) |
| Lines at 390, first screen, busy morning | 14 complete, 1 cut; 1 complete row | Fine: 14, 1 cut. Failure, two failures or stale watcher: 13, 1 cut; 2 complete rows (the new row and the mail row) |
| Lines at 390, team not set | 13 complete, 1 cut; 2 complete rows (team, mail) | With a failure: 13, 1 cut; 2 complete rows (failure, team; the team button ends at 737 px). The mail row moves below the first screen (starts at 758 px) |
| Lines at 1280, first screen | 21 complete, 1 cut; 3 rows (busy morning) | Failure: 21, 1 cut, 4 rows. Team not set and a failure: 22, 0 cut, all 5 rows |
| 1920 x 1080, team not set and a failure | Not taken | All 5 rows on the first screen (550 to 891 px), no sideways scroll (one shot) |
| Row height on a phone | 89 px (today's failed Nightly run) | 109 px for one or two failed jobs, 109 px for a stale watcher, 110 px for a later venue |
| Home count | +1 for a failed analysis | +1 at most, every reader |
| Inbox reads on open | 2 | 3 |
| New CSS, navigation levels, rules | | None, 0, no change |

**Contract and reference checks on M.** Surface purpose: **Works** (the existing `needRow()`, no new piece). State meaning: **Needs the head chef's OK** on two points: red for a failed job (the Inbox's red `due` rows against "Red stays for a failed Save", from the frame) and order by state. The later-venue row is now quiet in mark and word, not only in tag ink. Words: **Works** in Preview: one name per state (Failed with "failed", Not run with "not run", Owner to fix). Real contrast: **Not evidenced**; the greyscale picture ([M-failed-390-grey.png](previews/M-failed-390-grey.png)) shows Failed and Open mail differ only by the tag word and title. Relevant states: fine, failed, two failed, stale, later venue, team not set drawn; late, Learn, unread, no record rely on C's pictures; no seeded clock. Service continuity: admin page only in Preview; roles **Not evidenced**. Linear: **Needs work** (the place changes on failure mornings). Flighty, Duolingo, Airbnb, Things 3, Headspace: **Works** in Preview. Todoist: not relevant.

## Recommendation

**Recommend C's red first row and its button to the failing step + A's matching title, dated all-clear and lateness judged on the phone + B's idea of a quieter row for a later venue's head chef, made visible by the lead (stone mark, "Owner to fix"): the mix M.**

**Why it beats the alternatives.** It is the only option that puts a lost backup on the owner's first phone screen (0 taps, 0 scroll) and also proves on a good morning, with a dated clause, that the backup was checked. C alone stays silent when all is fine and names the failure with a wrong title; A alone leaves the failure 1 scroll down at 929 px and gives an undated all-clear; B adds a daily fold and moves the numbers card onto the watcher. M keeps C's size (2 pull requests, a 3rd optional, no new CSS, no rules change) and fixes the faults four or more scorers named in C.

**App principles that help.** Flighty: real status first, a dated all-clear, a stale watcher shown, not hidden. Duolingo: one tap to the failing step; the row clears itself. Airbnb: job, last good time and next step on one 109 px row. Headspace: one name for each state. Things 3: nothing added on a good morning but one quiet clause.

**Main downside.** On a failure morning the Inbox order changes: the red row takes first place, every other row moves down 109 px, and with the team not set the kitchen mail row drops below the first screen at 390 px. That breaks Linear's one fixed place and needs the head chef's OK. It is still pull only unless the owner turns on the issue part.

**Leading Break-it findings.**

| Finding (who raised it) | Disposition |
| --- | --- |
| Team not set and a failure on the same morning: the red row pushes Set today's team off the first screen (cook) | **Fixed in the design, Checked in Preview:** with the short words both rows fit; the team button ends at 737 px of 776 ([M-failed-team-390.png](previews/M-failed-team-390.png)). The mail row moves below the first screen on that morning (accepted cost). Team first was also measured and fits ([M-team-failed-390.png](previews/M-team-failed-390.png)); M keeps one rule, failure first. |
| A dropped watcher: silence or a last-place row hides another 23 nights (cook, head chef, new starter, kitchen screen designer) | **Fixed in the design:** a stale watcher goes first (attention) and the dated clause is missing. **Verified in the build:** a record over 36 hours old is the first row, Not run (`tests/admin-inbox.test.js`). |
| An undated "checked at 05:10" after a dropped run reads as a live all-clear (skeptic, keeper) | **Fixed in the design:** the clause names the day and shows only when the watcher ran after today's backup. **Verified in the build:** checked before the latest backup shows no clause; a check from yesterday names its day, never today (`tests/admin-inbox.test.js`). |
| A later venue's head chef sees red he cannot clear; B's and C's "attention" was the same mark with Failed (head chef, skeptic, new starter, both designers) | **Fixed in the design, Checked in Preview:** the stone waiting row, tag "Owner to fix", counted ([M-venue-390-row.png](previews/M-venue-390-row.png)). |
| Failed and Open mail side by side with the same mark and close reds (cook, new starter, UI and UX designer) | **Partly checked:** the greyscale picture shows only the tag word tells them apart. **Measured in the build:** both tags 7.35:1 at 390 and 1280 (`tests/admin-inbox.test.js`). The colour is the same; the words carry the meaning by design. |
| "The owner was sent a note" may be untrue (head chef, new starter) | **Fixed:** the told state is dropped. **Shipped with the owner's yes (14 Dec 2026)**; whether GitHub emails the owner about an issue the bot opens is to be confirmed on the first one. |
| "did not run" under Failed sends the owner to the schedule, not the key step (new starter) | **Fixed:** "The nightly backup failed". |
| The reader switch: the owner must get the button and a later venue's head chef the words (skeptic) | **Settled in the build:** `canFix` (the platform owner, or a venue with no platform record), seeded for both readers in `tests/admin-inbox.test.js` and `tests/roles.test.js`. |
| The jobs read refused while the dashboard read works reads as fine (keeper) | **Verified in the build:** each read caught on its own, "Not checked"; 3 reads in `tests/admin-inbox.test.js` and `tests/read-budget.test.js`. |
| A renamed job or step makes the watcher find nothing (keeper) | **Verified in the build:** `tests/overnight-check.test.js` reads the real `.github/workflows` files. |
| The first row changes between mornings, so a habit tap lands on Open in GitHub (kitchen screen designer, UI and UX designer) | **Deferred, accepted:** failures are rare and the button opens a new tab and changes nothing in the book. Not evidenced. |

**Unresolved contract points and evidence gaps.** Inbox order by state, and red for a failed job, are departures for the head chef. Real contrast, seeded clocks, `tests/roles.test.js` (staff, sous chef, a non-owner head chef, with every job failed), the reader switch and the 23 nights replayed in the stand-in are **Not evidenced**. 1920 x 1080 is one Preview shot of M. Every M number is Preview, not the app running the new logic. M has not been scored by the council.

**Proposed departures needing the head chef's choice.**

1. A red failure row, and a stale-watcher row, first in the Inbox for the owner (today the order is fixed by kind).
2. Red for a failed overnight job, as the Inbox's other red rows do, against "Red stays for a failed Save".
3. The name on screen: the owner's "Nightly jobs" or "Backup and overnight checks" ("jobs" already means cleaning jobs in the book).
4. The optional GitHub issue that pushes a failure to the owner: on, off, or on once a test issue is shown to reach him. Night watch (#1110) now opens one for the backup, learning and Fold recipes; the choice left is whether the Lock probe and Publish rules join it.

**Council section for the pull request:**

```
## Since the council: Night watch (#1110)

#1110 merged on 14 Dec 2026 at 08:40, after the council's source commit (`docs/night-watch.md`). Every 10 minutes it starts Nightly learning, Nightly backup and Fold recipes on time, tries a failed one again (at most 3 runs a night), and opens one GitHub issue labelled `night-watch` when 3 runs did not pass. What it changes for M:

- **Departure 4, the GitHub issue, is already built** for those three jobs. It does not cover the Lock probe or Publish rules. Whether the issue reaches the owner's phone is still not evidenced.
- **The watcher gets smaller.** M's writer can use `scripts/night-watch.cjs`'s reading of tonight's runs ("done tonight", failed, tries left) instead of its own. It still needs a per-venue job with the venue's secrets to write `analysis/jobs`, because Night watch holds none by design.
- **Late gets rarer**, so the late state should only show after Night watch's third try, never between tries.
- The runs on GitHub confirm the problem: Backup (leichhardt) failed on 10 and 11 Dec and passed from the second run on 11 Dec (UTC). `docs/night-watch.md` says the red runs were the Strand only; for the backup up to 11 Dec that is not so.

## Council
Verdict: Build smaller (4 of 5)
Taps to know a guarded job failed, owner on a 390 px phone: never named before ("The nightly run finished."), 0 taps and 0 scroll after. Taps to act: about 4 outside the book before, 1 after. Lines on a 390 px phone: 14 before; 14 on a good morning and 13 on a failure morning after.
Chef first: only the owner can fix a GitHub job, so a later venue's head chef gets a quiet "Owner to fix" row in plain words; nothing technical on screen except the owner's own button.
Where it goes: one row in the admin Inbox, no new sheet, fold or CSS, nothing on a service screen. Loudest thing: a failed backup, lock check or safety rules, red and first for the owner (a lost copy of the book). Widths checked: 390 and 1280, one 1920 x 1080 shot, Preview.
Skeptic and keeper disagreed: they ranked A first and would keep the row last, in a fixed place.
Reference fit: Flighty and Duolingo lead (real status, a dated all-clear, one tap to the failing step); Linear's fixed place gives way on failure mornings. Evidence and comparison in the brief.
Contract fit: order by state and red for a failed job need the head chef's OK; contrast, seeded clocks, roles and the reader switch still to prove; detail in the brief.
Break-it findings: leading failure scenarios, evidence, repairs and unresolved checks in the brief; security detail stays private.
Recommendation: C's red first row and step button + A's matching title, dated all-clear and phone-side lateness + B's idea of a quieter later-venue row, made visible (stone mark, "Owner to fix"). Seen on a phone with no false all-clear; downside: the Inbox order changes on failure mornings.
Mix considered: A + B + C contributions and rejected parts in the brief; the combined preview M is a lead synthesis, not scored by the council.
Brief: docs/nightly-jobs-options/brief.md (not chosen yet)
```
