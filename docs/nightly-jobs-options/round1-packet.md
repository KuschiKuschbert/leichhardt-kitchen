# Nightly jobs in the Inbox: round 1 evidence packet

14 December 2026. Source commit `6d8afc98`. Prepared for every reviewer of the service council, round 1. The proposal is [proposal.md](proposal.md). Times are Queensland time (UTC+10, no daylight saving): GitHub's cron lines are UTC, so 10 hours are added.

Evidence kinds: **source review** (files read at `6d8afc98`) and **Implemented app on the click-test stand-in** (part e). Nothing here was checked against the live book, GitHub's live run list or the real Firestore.

## a. Job inventory

Every workflow in `.github/workflows/` that runs on a schedule or after another workflow. "Per venue" means a matrix job per live venue (`scripts/venues.cjs matrix --live`), each in that venue's GitHub environment with its own secrets. Only Leichhardt is live; the Strand (`"live": false`, on hold since 14 Dec 2026) is skipped ([venues, Skipped until set up](../venues.md#skipped-until-set-up)).

How any scheduled job can fail to run at all (this repo's own record):
- GitHub delays or drops scheduled runs when busy. `auto-merge.yml`: "on 4 Nov 2026 it ran once all evening". `cutoff-push.yml`: "GitHub ran it only 3 to 7 times a day". `publish-site.yml`: "GitHub ran none of the timed runs below on their first evening".
- GitHub starts no `workflow_run` after a run its own bot started (`publish-site.yml` and `publish-rules.yml` headers; the window run starts the follow-on runs itself). Treat this as a risk to verify, not a proved fact.
- A venue with `"live": false` is skipped by design.
- GitHub's documentation says a public repository's scheduled workflows are turned off after 60 days with no repository activity. Not checked for this repository, which is busy every day.
- The `venues` job (first in each per-venue workflow) can fail. Then no per-venue job starts, and nothing per venue runs or writes.
- A job can fail at its first step, before it has the tools or secrets to write anything (the backup, 20 Nov to 12 Dec 2026).

Who sees a failure today, for every job: a red run on GitHub's Actions page, seen only by someone who opens it. GitHub may email a failed scheduled run to whoever last changed the workflow's schedule line. That depends on the account's notification settings and is **not verified** here. It did not bring the 23 failed backups to anyone.

| Job (file) | When (Queensland) | Per venue | What it does | Writes to Firestore today | How it can fail | What failure costs the kitchen | Who sees a failure today | Head chef would care |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Nightly learning** (`nightly-learning.yml`) | 03:00 daily (`0 17 * * *`) | Yes | Learn (`nightly-learn.mjs`); then the analysis (`nightly-analysis.mjs`, `if: !cancelled()`); then the hotel's events and KBSnap's cover reports (both `continue-on-error`, "never turns the night red") | Yes: `summary/*`, `learnlog`, `daily`; `analysis/dashboard`, `current`, `range-*`, `health`; `analysisDaily`, `digest`, `teamsum/main`; events and `kbsnap` | Guard or install fails before any write; Learn fails but analysis still writes `status: 'ok'`; analysis throws (writes `status: 'failed'`); the PIN check throws before the `try` (no record); events or KBSnap fail quietly; never runs | Suggestions, waste summary, Inbox and Dashboard numbers, Records' food safety count, day digests (phones then read more), events and covers go stale | Red in Actions; the Inbox's **Nightly run** row, only for the analysis step, or once the numbers are 36 hours old | Yes: the numbers, suggestions and Records are his |
| **Nightly backup** (`nightly-backup.yml`) | 03:30 daily (`30 17 * * *`) | Yes | Reads the book (`nightly-backup.mjs`), encrypts with `BACKUP_KEY`, keeps a GitHub artifact for 90 days | **No: reads only.** Its output is an encrypted artifact | First step "Check the key is there before reading anything" stops (the 23 nights); guard; read; encrypt and verify; upload; never runs | No encrypted copy of the book. Leichhardt also has Google's daily backups (Plan C); a free-plan venue has only this file | Red in Actions; since #1098, Fold recipes goes red when the newest backup is over 36 hours old | Cares about the outcome (a lost book), cannot act on it |
| **Fold recipes** (`recipe-fold.yml`) | 04:40 daily (`40 18 * * *`) | No: Leichhardt only (the venue with the full book on Pages) | Decrypts last night's backup in the runner and folds the head chef's recipe changes into `js/data.js` as a draft pull request | No (no Firestore reads or writes). Opens a draft pull request with `AUTOMERGE_TOKEN` | No backup, or older than 36 hours, or empty (red since #1098); wrong project; fold fails; token missing (a notice only, green); never runs | `js/data.js` falls behind; the head chef's changes stay in the book's own copy, so the kitchen sees no change | Red in Actions; a draft pull request that does not appear | No |
| **Lock probe** (`lock-probe.yml`) | Monday 04:00 weekly (`0 18 * * 0`); also inside every Publish rules run | Yes | From a client with only the kitchen PIN, checks the live rules refuse what they must and allow the one read they must | No. "Nothing is written: every write it tries is one the rules refuse." It holds no service account (`FIREBASE_SA` is not passed to it) | Published rules no longer match `firestore.rules` (the purpose); App Check or network; guard; never runs | A lock gap could stay open for a week or longer unseen | Red in Actions | Cares about the outcome (private data stays private), cannot act on it |
| **Cut-off pushes** (`cutoff-push.yml`) | Every 10 minutes (`*/10 * * * *`), started mainly by Google's Cloud Scheduler since 20 Nov 2026 | Yes | Sends phone pushes for due supplier cut-offs; matches food categories on today's Prep; reconciles function orders | Yes: `pushsent/<day>` (merge), deletes dead `push` addresses, function order receipts, the Prep category report | Guard or install; send; GitHub's own schedule runs only 3 to 7 times a day; the Cloud Scheduler token expires before 19 Nov 2027 ("or the timer stops quietly", `docs/firestore-usage.md`) | Chefs miss an order cut-off reminder | Red in Actions; a chef notices a push that never came | Yes: missed orders |
| **Publish rules** (`publish-rules.yml`) | After **Publish site** completes (when the rules changed), or by hand | Yes | Prepares indexes and access records, fills the rules template, deploys, verifies access, runs the Lock probe | Yes: transfer index, function order receipts, access records (`scripts/access-bootstrap.mjs`), ping index | Missing secret or config (the Strand's "Kitchen configuration is missing", 13 Dec 2026); deploy; verify; probe; not started after a bot-started run (risk) | Code and rules out of step: writes refused, or a lock gap | Red in Actions | Cares about the outcome (a page that will not save), cannot act on it |
| **Publish site** (`publish-site.yml`) | On merge to main, and timed runs in the publish windows (15:05 to 16:25 and 22:35 to 09:35, every 20 minutes) | Pages once; plus a venue site job per venue on its own address | Publishes the book only when a file the phones load changed; holds outside the windows | No (GitHub Pages and Firebase Hosting) | Deploy fails; held change never published if the waiting and timed runs both fail | Phones keep the old version; its rules wait with it | Red in Actions | No (sees only "nothing new") |
| **Live click tests** (`live-tests.yml`) | After Publish site or GitHub's own Pages publish completes, when something was published | Leichhardt live site; each venue copy checked | Click tests against the live site with the stand-in; checks each venue's live copy | No (the stand-in) | A real fault on the live site; a flaky test (retried once); not started | A broken live page could go unseen | Red in Actions | No |
| **Flaky test report** (`flaky-report.yml`) | Monday 07:13 weekly (`13 21 * * 0`) | No | Keeps one GitHub issue listing test files that needed a second try | No (a GitHub issue) | Token or API; never runs | None for the kitchen | Red in Actions | No |
| **Auto-merge** (`auto-merge.yml`) | Every 20 minutes (`7,27,47 * * * *`), 15:03 and 22:33, and after each Click tests run | No | Merges ready pull requests one at a time | No | `AUTOMERGE_TOKEN` missing (says so, merges nothing); dropped runs | Changes wait longer to reach the kitchen | The session that opened the pull request | No |

Not scheduled and not chained, so left out: `pr-tests.yml`, `council-check.yml` (pull requests), `season-recap.yml`, `prep-minimums.yml`, `venue-setup.yml` (by hand only).

## b. How the existing Nightly run row works

**The read** (`js/admin-dashboard.js`, top comment, lines 1 to 5):

> Reads one record, analysis/dashboard, written by the nightly analysis job (scripts/dashboard.mjs), plus analysis/health: 2 reads when the page first opens, kept in this access context's memory until Refresh or a change of person. Nothing is saved on the device.

`load()` (line 72): the health read's failure is swallowed, so a failed read counts as no record.

```js
Promise.all([api.get('analysis/dashboard'), api.get('analysis/health').catch(function () { return null; })]).then(function (res) {
  ... state.health = res[1] && typeof res[1] === 'object' ? res[1] : null; ...
```

**The row** (`needsHTML()`, lines 368 to 373). It is the last priority row:

```js
// The nightly run: a failed run, or numbers more than a day and a half old.
var h = state.health, dd = state.data, failed = !!dd && !!h && h.status === 'failed' && n(h.at) > dd.at, stale = !!dd && api.now() - dd.at > 36 * 3600000;
if (failed || stale) rows.push(needRow('due', 'Nightly run', failed ? 'The last nightly run did not finish' : 'The nightly numbers are more than a day old', 'The numbers here are from ' + api.clock(state.data.at) + '. The Nightly learning run in GitHub needs a look.', '', ''));
var fine = !!dd && !(failed || stale);
... (fine ? 'The nightly run finished.' : '') ...
```

- It is `due` (red tag), with no button (`open` and `label` are empty): no next step.
- When fine, "The nightly run finished." joins the quiet line "Nothing waiting for ...".
- The Dashboard's freshness line (`freshHTML()`, line 507) says the same "did not finish".

**The phone side** (`js/prep.js`, `dashHTML()`, around line 8755): "It reads analysis/dashboard and analysis/health once (2 reads), kept in memory until Refresh." `get()` allows only those two paths:

```js
if (!intelligenceAllowed() || ['analysis/dashboard', 'analysis/health'].indexOf(path) < 0) return Promise.reject({ code: 'permission' });
return fb.fs.getDocFromServer(docRef.apply(null, path.split('/'))) ...
```

`intelligenceAllowed()` (line 8907): `!!fb && S.level === 'owner' && ownerHere() && !!S.user`. The admin pane draws `dashHTML('inbox')` for `S.atab === 'inbox'`, the admin's default tab (`S.atab || 'inbox'`). The chef panel's "Today at a glance" (`chefDashboardHTML()`, line 9101) does not call it.

**The writers.** `scripts/analysis.mjs` line 249, in the final batch, overwrites the whole record (no merge):

```js
batch.set(K.collection('analysis').doc('health'), { at, status: 'ok', generation, reads });
```

Line 285, when the cleanup of old days fails: `{ at, status: 'ok', generation, reads, cleanup: 'pending' }`.

`scripts/nightly-analysis.mjs` lines 4 to 16. The PIN check and `initializeApp` run before the `try`, so a failure there writes nothing:

```js
if (!/^\d{4}$/.test(pin)) throw new Error('Missing kitchen configuration');
...
try { const result = await analyse(K); ... }
catch (e) {
  await K.collection('analysis').doc('health').set({ at: Date.now(), status: 'failed' }).catch(() => {});
  console.error('Analysis failed. Previous published summaries remain available.'); process.exitCode = 1;
}
```

**The rules** (`firestore.rules`, lines 1000 to 1005). Only the admin reads it; the server's admin SDK writes past the rules:

```
// Private evidence and derived data never share the staff-readable summary collection.
match /kitchens/KITCHEN_PIN/analysis/{id} {
  allow read: if isAdmin();
  allow create: if isAdmin(); // Kitchen PIN migration only; the server publishes updates.
  allow update: if isAdmin() && nd() == od();
}
```

**What the row covers and misses.**
- Covers: the analysis step throwing (`failed`), and the dashboard numbers older than 36 hours (`stale`), which also catches Nightly learning not running at all, 36 hours late.
- Misses: Learn failing while analysis passes; the backup, Lock probe, cut-off pushes, rules publish and every other job; a failed health read (shown as "finished").
- Test: `tests/admin-dashboard.test.js` line 232 seeds `{ status: 'failed' }` and checks the Dashboard's freshness line says "did not finish". `tests/admin-inbox.test.js` checks the Inbox reads exactly 2 analysis records (`dashReads === 2`).

**Plain words.** "Nightly run" and "The Nightly learning run in GitHub needs a look." fail [Plain words](../chef-first.md#the-rule): "GitHub" and the job's name are technical, and it does not say what to do or who does it. "The nightly numbers are more than a day old" passes.

## c. Where the record could come from (facts only)

No recommendation. Each venue has its own Firestore project, so any record is per venue and lives in that venue's book.

**Shared facts.**
- **"Never ran" and "late" can only be found by the reader.** A job that does not run writes nothing. The Inbox has to compare each job's last time with now, against its own window: daily jobs about 36 hours (the existing rule); the weekly Lock probe about 8 days; Publish rules runs on events and has no "late"; cut-off pushes every 10 minutes.
- **Where the record lives.** A new record under `analysis/` needs no rules change. A new path needs a line in `get()`'s allowed list in `js/prep.js`, and `admin-inbox.test.js` counts the reads. Folded into `analysis/health`: 0 more reads, but `analysis.mjs` overwrites that record whole each night, so it would need merge writes, or the other fields are wiped. A record of its own: 1 more read per Inbox open.
- **Jobs that are not per venue.** Fold recipes, Publish site, Live click tests, Flaky test report and Auto-merge run once for the whole repository. If any of them feed the row, they would land only in Leichhardt's record. Fold's 36-hour backup check covers Leichhardt only, so a later venue's backup has no check after it.
- **Read budget.** The admin budget is 1,300 reads (`tests/read-budget.test.js`, `BUDGET.admin`). Server jobs use about 6,000 to 12,000 reads a day ([firestore usage](../firestore-usage.md#where-50000-reads-a-day-go)); about 800 writes a day of the free 20,000.

| | (1) Each job writes its own small record at its end, pass and fail | (2) One watcher reads GitHub's run results and writes one record per venue | (3) The phone reads GitHub directly |
| --- | --- | --- | --- |
| How | A last step with `if: always()` in each per-venue job writes `{ job, at, ok }` with that venue's service account | A workflow (or a last job of an existing one) with the built-in `GITHUB_TOKEN` and `actions: read` calls `gh api repos/<repo>/actions/workflows/<file>/runs`, and `.../runs/<id>/jobs` for each venue's job (a run's conclusion covers every venue together), then writes one record per venue in a per-venue matrix job | The admin Inbox calls `api.github.com` for the same run lists |
| Job that died before writing | Only if the writing step can still run. In the 23 nights the backup stopped at its first step, before checkout, Node and the install, so those were skipped: a last step guarded only by `if: always()` would have had no repository, no Node and no `firebase-admin`, and could not have written. It writes only if it brings its own checkout, Node and install (each also `if: always()`), or runs as a separate per-venue job that `needs:` the job with `if: always()`. `FIREBASE_SA` itself was there (Nightly learning passed with the same environment). Not if the secrets are missing, the runner dies or the `venues` job fails | Yes: GitHub records the failed run and job | Yes |
| Job that never ran | No (reader-side age check only) | Yes, from the last run's time; but not for the watcher itself (reader-side age check) | Yes |
| Job that is late | Reader-side age check only | Yes, and the reader's age check for the watcher | Yes |
| Firestore writes | About 1 per job, per venue, per run; cut-off pushes about 144 a day unless only on a change or failure | 1 per venue per watcher run | 0 |
| Firestore reads on Inbox open | 0 (folded into `analysis/health`, with merge) or +1 (own record) | 0 or +1, the same | 0 |
| Nightly backup stays read only | **No.** It would write one record. Its header, CLAUDE.md ("03:30, reads only") and the job tables change | Yes | Yes |
| Lock probe | Needs `FIREBASE_SA` passed into a job that holds only the kitchen PIN today | Unchanged | Unchanged |
| Timing | Written at each job's end | A watcher at 03:00 would see the previous night's backup (03:30) and fold (04:40). A later time sees that night's | Live when the Inbox opens |
| Other changes | Every scheduled workflow file | One new workflow or job; GitHub's API limit for `GITHUB_TOKEN` is about 1,000 requests an hour per repository (from GitHub's documentation, not checked here) | `connect-src https://api.github.com` in the security header of `index.html` and each venue copy (`scripts/venue-site.cjs`): **a head chef decision** (CLAUDE.md, Rollback, dependencies and secrets). Without a token GitHub allows 60 requests an hour per network address, shared by every device on the hotel's network. Run names are public already (public repository). A later venue's Inbox would read the one shared repository, all venues' runs included |

## d. Contract excerpts

**The Inbox and Admin Today** ([design patterns](../design-patterns.md), the admin bullets):

> **The Inbox** (redesign step 8, 8 Nov 2026) is Today's first page (`.dsh-inbox`): today's numbers as tiles (`.dsh-dtile`, each a tap into its report, a record not read says so in words, never 0), then what needs the head chef. A new thing that needs the head chef is a row there, not a new page.

> **Admin Today** (head chef, 10 Nov 2026): ... The Inbox puts what needs you first, each row with its state word and a button to where it is done (no picked-row pane), then today's numbers as one line each. ... Today's team not set is attention (`.dsh-tag-att`), not failure. In the Inbox the compact priority rows use the original right-aligned actions, then the existing urgent-first mail list. The priority rows come first in reading and visual order.

From the same file: "Home's room button on the rail carries the Inbox count (`.a-g-c`)". A new row adds to that count.

**Where it goes, and how loud it is** ([design patterns](../design-patterns.md#where-it-goes-and-how-loud-it-is), head chef, 26 Nov 2026):

> - **Inline is the start.** ... A new piece goes inline first and moves only for a reason below.
> - **A fold** (`.tm-fold`, `.o-cut-fold`): detail a cook wants sometimes, not at every glance. The closed line still says what is inside and anything that needs action. Never fold what stops a mistake.
> - **A bottom sheet, a centred modal from 768 px**: a side task with its own choices, or a form ... On a service page a new sheet or pop-up needs the head chef's OK (service rule 2).
> - **Its own page**: a task with more state than one screen holds, that a person leaves and comes back to, that needs Back and a link, or that is admin work.
> - **Loud is for a consequence.** The loudest thing on a screen is what costs a mistake or a missed deadline if it is missed ... Red stays for a failed Save. Too quiet is a miss as well.
> - **Say it once.** A fact appears once on a card. A board with nothing on it hides.
> - **Check the opening screen on the busiest day** at 390 px.
> - **Devices.** ... for admin the head chef's computer (1920 x 1080, mouse) and a laptop (1280 px). ... Measure ... admin pages at 1280 px and 1920 x 1080.

**Design misses** ([design misses](../design-misses.md)): the cases the council checks against. The most relevant here:
- 13 Nov 2026, the update band: a notice over the page that the cook had to act on, possibly a whole shift. Question: "Does a notice sit over the page during service, and does the cook have to act on it?"
- 15 and 16 Nov 2026, the Too few warning: built too quiet, made louder. "Does how loud it is match what missing it costs? Too quiet is a miss as much as too loud."
- 10 Nov 2026, On today: "Is any fact shown twice, including behind a fold?" (today's Nightly run row and a new Nightly jobs row would say the same thing twice).
- 22 and 23 Nov 2026, the opening-screen batch: "Inbox priorities sat below the opening screen (790)". "Where is the main job on the opening screen at each width ... Is anything routine or optional ahead of it?"
- From the device coverage findings (27 Nov 2026): "open kitchen mail is always red". The head chef then made red mean only new or marked mail: "red every day stopped meaning anything" (`needsHTML()` comment).

**Colour meanings** ([colour coding, Shared meanings](../colour-coding.md#shared-meanings)):

> | Action, active choice and attention | Existing orange ... | Do not interpret every orange word as overdue. |
> | Complete, saved, included or assigned | `--done`, `--done-ink`, `--done-tint` | ... A new unsent line must not look completed. |
> | Failure, invalid input, destructive action or an explicitly adverse state | `--bad-ink: #9B2716`, `--bad-tint: #FBE9E5` | Reuse the existing dashboard red as the shared source. Preserve Error, Try again ... outcome words. |
> | Waiting or not sent | Existing neutral/orange pending treatment plus explicit words | Pending is not a confirmed failure or success. |

Inbox tags today: `due` is the bad tag (`dsh-tag-bad`), `att` attention, `wait` the quiet flat tag, `ok` good (`needRow()` in `js/admin-dashboard.js`).

**Surfaces** ([surface colours, Selected design](../surface-colours.md#selected-design)): "Amber belongs to named attention or pending work; green confirms the stated success; red identifies errors, invalid entries and existing destructive or adverse actions. Keep the words ... Local state meaning takes precedence over surface decoration. Failed reads, Not sent, Saving, Saved, unset, unavailable and confirmed empty records retain their different wording." The admin Inbox has no surface rule of its own; the verification covered "Admin Inbox and People" at 390, 768 and 1280 px.

**After the tap** ([action feedback, The rule](../action-feedback.md#the-rule)), the parts that apply:

> 5. **A failure stays and keeps the work.** Red, read out at once ... until the next try, an edit or OK. Never on a timer.
> 7. **A tap that cannot act says why.** ... Refresh says when it last read ("Up to date, read 14:02") or why it could not.
> 8. **Colour carries meaning, never alone.** Orange is the accent, urgent, rolled and the counts; green (`--done-ink`) is saved and done; red is a failure.

**Loading and motion** ([loading motion, Behaviour](../loading-motion.md#behaviour)): "Lazy editors, reports, access checks and update checks name the actual work. Offline and failure messages remain actionable and static." The Inbox load names its wait and a failed read waits for Refresh ("never an automatic retry loop", `load()`).

**Chef first** ([chef first, The rule](../chef-first.md#the-rule)):

> 1. **Fix it where you see it.** ... The admin panel is for setting up and for looking back, not for everyday fixes.
> 2. **Plain words, nothing technical on screen.** No IDs, field names, error codes, "sync", "document", "collection", "cache" or "permission". Say what happened and what to do next in kitchen words.
> 4. **Sensible defaults, nothing to set up first.**

**Reads** ([coding rules](../coding-rules.md)):

> - Every new read says in a comment when it runs and what it costs ...
> - No reads in a loop. ...
> - A listener (`onSnapshot`) is only for today's live data ... Anything that changes overnight or rarely is read once a day ...
> - Totals that every phone needs from many past days ... are worked out by the nightly job into one small record that phones read once a day.
> - `tests/read-budget.test.js` sets a read budget for ... the admin panel ... A change that goes over it either reads less or raises the budget in the same pull request with the reason.

**Device coverage** ([device coverage, The screens](../device-coverage.md#the-screens)):

> | The head chef's computer, and a laptop | Admin work. The head chef's own device read 1920 x 1080 at 100 %, a mouse, the book's window 1920 x 929 (26 Nov 2026). | 1920 x 1080 and 1280 x 900, mouse |
> | Phones | Personal, one person each. The design width. | 390 x 844, touch |

Step 4 of the plan found "the Inbox's first row at 503 of 800 px on a laptop", fixed to 392 px on 27 Nov 2026.

**From the council skill**, given to every reviewer: Design references, Try to break it, Where it goes and Chef first (`.claude/skills/service-council/SKILL.md`). Leading break-it risks for round 1 (hypotheses, not reproduced):
1. **Misleading presentation.** Today's row said "The nightly run finished." for 23 mornings while the backup failed. A failed `analysis/health` read is also shown as "finished". A new row fed only by records the jobs write could repeat this for a job that never starts.
2. **Wrong reader, fiftieth use.** At a later venue a non-technical head chef would see a red row he cannot act on, maybe for days. Red every day stopped meaning anything for kitchen mail (27 Nov 2026).
3. **Time boundaries.** A daily job's window (03:00, 03:30, 04:40) against an Inbox opened at 03:15; the weekly Lock probe's 8 days; the Cloud Scheduler token's end in November 2027.

## e. Baseline: today's Inbox

**Implemented app on the click-test stand-in** (`tests/fake/`, synthetic data). Commit `6d8afc98`. Role: admin (`L.open(b, '#/admin', { admin: true, adminPage: '', who: '' })`, a verified head chef PIN session with its grant and remembered Google). Device scale 1, PNG. Clock: the stand-in's `L.NOW`, Monday 14 Dec at 14:00. Fixture: the one in `tests/admin-inbox.test.js` (3 kitchen mails, one function today, 30 days in `analysis/dashboard` written at 03:00, 3 name links to check, no team set today). `analysis/health` is `{ status: 'ok' }` for the ordinary pictures and `{ status: 'failed', at: 13:00 }` for the failed ones. The stand-in's synthetic Google address is replaced with "[owner account]" in the pictures. No page errors and no sideways scroll in any picture. Made by a throwaway script outside the repository.

| Picture | Viewport | What it shows |
| --- | --- | --- |
| [baseline-inbox-390.png](previews/baseline-inbox-390.png) | 390 x 844, first screen | The ordinary Inbox |
| [baseline-inbox-1280.png](previews/baseline-inbox-1280.png) | 1280 x 900, first screen | The ordinary Inbox on a laptop |
| [baseline-inbox-1920.png](previews/baseline-inbox-1920.png) | 1920 x 1080, first screen | The ordinary Inbox on the head chef's computer |
| [baseline-nightly-failed-390.png](previews/baseline-nightly-failed-390.png) | 390 x 844, **scrolled down 488 px** (not the opening screen) | The existing Nightly run row in its failed state |
| [baseline-nightly-failed-1280.png](previews/baseline-nightly-failed-1280.png) | 1280 x 900, first screen | The failed row on a laptop, on the first screen |

**Measured** (tops in CSS px from the top of the page; the phone's usable screen ends at 776 px, where the fixed tab bar starts):

| | 390 x 844 | 1280 x 900 | 1920 x 1080 |
| --- | --- | --- | --- |
| Above the first row | Top bar, Functions today band, Google line, room tabs, Home, Inbox title, Inbox tabs, the Inbox head ("3 to look at") | Top bar, Functions today band, Home, Inbox title, intro, Inbox tabs | The same as 1280 |
| First priority row starts | 561 | 543 | 550 |
| Ordinary: priority rows | 3 (Today's team, 3 kitchen mails, 3 name links) | 3 | 3 |
| Ordinary: complete on the first screen | **2 priority rows**; the third starts at 737 and is cut by the tab bar. Counted from the picture: 9 complete lines of Inbox words (tag, title and 2 detail lines for each complete row, 4 + 4, and the third row's tag) and 1 cut line (the third row's title) | 3 priority rows and 1 mail row; a second mail row starts | 3 priority rows and 3 mail rows |
| Ordinary: the all-clear line | "Nothing waiting for transfers. The nightly run finished." with a green dot, at the foot of the rows: below the first screen | Below the first screen | On the first screen, at about 1,048 px |
| Failed: rows | 4 ("4 to look at"; Home shows 4) | 4 | not taken |
| Failed: Nightly run row | **Starts at 908, below the first screen**; ends at 997. Last of the priority rows, before the mail list | 747 to 815, on the first screen; all 4 priority rows complete | |
| Failed: the row's words | Tag "Nightly run" (red), "The last nightly run did not finish", "The numbers here are from Mon, 14 Dec at 03:00. The Nightly learning run in GitHub needs a look." No button | | |
| Page height | 1,989 (failed 2,057) | 1,521 (failed 1,589) | 1,528 |

768 px was not taken: the skill asks 1280 px and 1920 x 1080 for admin pages, and a phone at 390 px for this packet. `tests/admin-inbox.test.js` and `tests/pages.test.js` already open the Inbox at 768 px without sideways scroll.
