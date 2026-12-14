# Nightly jobs in the Inbox: the design frame (round 2, step 0)

14 December 2026. Source commit `6d8afc98`. Written by the UI and UX designer before anything is drawn. This is a frame, not a design: it names what must stay visible, what may be loud, and the real choices for each piece, so designs A, B and C can differ. It picks no winner. Role-based analysis, not research with staff. Evidence: [proposal.md](proposal.md), [round1-packet.md](round1-packet.md), the pictures in [previews/](previews/). Every measurement below is **Implemented app on the click-test stand-in** at `6d8afc98` unless marked otherwise.

Round 1: Build (the cook), Build smaller (the head chef, the skeptic, the new starter, the keeper).

## 1. Must stay visible

- **For a cook, on the opening screen of a 390 px phone on the busiest day:** exactly what is there today. 0 taps added and 0 lines lost on Prep, Orders, Wastage, Transfers or Recipes. No job count reaches the top bar chef hat badge, Home's staff view, the chef panel's Today at a glance, the Functions band or a section screen. The Inbox is drawn only when `intelligenceAllowed()` is true (owner level, `ownerHere()`, a Google user), and that must stay the only door.
- **For the owner opening the Inbox:** a failed job must not sit below routine rows unseen. Today a failed Nightly run row starts at 908 px on a 390 x 844 phone, below the first screen (which ends at 776 px, where the tab bar starts). Only 2 priority rows are complete there. The Home (n) count on the room tabs is the only cue above it. At 1280 x 900 the same row sits at 747 to 815 px, on the first screen.

## 2. Loudness budget

- **The one loud thing:** a confirmed failure of a job that guards the book, with the nightly backup first, then the lock check and the safety rules. Missing it costs a lost book (23 nights with no encrypted copy, 20 Nov to 12 Dec 2026) or a lock gap left open for a week or more.
- **Everything else stays quieter.** Late or never ran: attention (`att`). The nightly numbers stale or Learn failed: attention, as the numbers already say their time. A failed read of the record: the quiet wait tag, "Not checked", with Refresh. All fine: nothing, or a few quiet words only for the jobs actually confirmed good.
- **Two contract points for the head chef, not settled here:**
  - [Design patterns](../design-patterns.md#where-it-goes-and-how-loud-it-is) says "Red stays for a failed Save." Today's Nightly run row already uses the red `due` tag, and so do Overdue minutes actions and Late minutes. Red for a failed job follows that existing Inbox practice; it is not a new departure, but the designs must say so.
  - The `due` and `att` rows share the same `--accent` left bar (`css/app.css` lines 4419 and 5755). In the 1280 picture NOT SET, OPEN and NIGHTLY RUN read as the same reddish ink. So the tag must be a state word ("Failed", "Late", "Not run", "Not checked"), never a job name, and the row must read in greyscale.

## 3. Devices, one line each

- **Phone, 390 x 844 (the owner away from the pass):** the Home (n) count and the row's position are the whole signal. Say on which scroll the row lands on a busy day, and whether a red row ranks above Today's team.
- **Laptop, 1280 x 900:** the row is on the first screen today (4 priority rows complete). The extra room is for the detail of which job and its last good time on one line, not for a second panel.
- **Head chef's computer, 1920 x 1080 (window 1920 x 929):** all priority rows and 3 mail rows show today. Room for every covered job's last good time if a design shows it; never a pane beside the row (the picked-row pane was removed on 10 Nov 2026 for repeating the row).
- **Kitchen tablet (768 px) and the five section screens (1920 x 1080 touch):** Not relevant for the row, because the Inbox never draws there for a non-owner. The check is the opposite: no count, badge or band changes there. 768 px is opened already by `tests/admin-inbox.test.js` and `tests/pages.test.js` with no sideways scroll.

## 4. Placements, piece by piece

The admin Inbox is not a service page, so service rule 2 (the head chef's OK for a pop-up on a service page) is not triggered by any choice below. A new admin page, a new name or a change of what is loud is still a design choice the head chef decides.

### a. The row itself

| Candidate | Trade-off | Head chef's OK |
| --- | --- | --- |
| **Inline, last priority row, where Nightly run sits today** (`needRow()`, replaces it) | Least change, one pattern (Linear). At 390 px it stays below the first screen on any day with 3 other rows. | Inside the owner's request |
| **Inline, first priority row while it is red**, back to last when it is attention or wait | On the first screen at 390 px on the night it matters. Pushes Today's team, a daily task, down a row on those mornings. Order then depends on state, which the Inbox does not do today. | Yes: changes the Inbox order contract ("priority rows come first in reading and visual order") |
| **A few words in the Inbox head line** ("4 to look at. The nightly backup failed.") plus the row | Seen at once at every width. Says the fact twice (head and row): breaks Say it once unless the row then drops its title. | Yes: a new kind of head line |

### b. Which job, and when (the detail)

| Candidate | Trade-off | Head chef's OK |
| --- | --- | --- |
| **Inline, in the row's detail line**: only failing or late jobs, each with its last good time ("Nightly backup: did not run. Last good: Thu 19 Nov at 03:30.") | Status, time and next step together (Airbnb). Several failures make a long row; needs a cap ("and 1 more"). Fine jobs are never named. | No |
| **A fold inside the row** (`.tm-fold`): the closed line names what failed; open, every covered job with its last good time, fine ones included | Routine detail tucked away (Things 3). A fold must never hide what needs action, so the closed line must still name the failed job. One more tap to see the full list. | No: an existing pattern |
| **A block on How we're going**, beside the freshness line (`freshHTML()`), listing every covered job and its last good time; the Inbox row links there | Keeps the Inbox row short; the full list lives with the other freshness fact. One more tap and a tab change; the owner on a phone may never open it. | Yes if it becomes a new section of that tab |

### c. The all-clear words

| Candidate | Trade-off | Head chef's OK |
| --- | --- | --- |
| **Nothing at all** when every covered job is fine; today's "The nightly run finished." goes | Cannot give a false all-clear. The owner cannot tell "fine" from "never checked" unless the failed read and missing record have their own rows. | No |
| **A few words on the existing "Nothing waiting for" line**, naming only jobs confirmed good, with the time ("Backup and checks fine, last at 03:30.") | Calm proof it was checked (Flighty). Must never come from a missing, stale or unread record. Below the first screen at 390 px and 1280 px anyway. | No |
| **Not in the Inbox: on the freshness line and Settings' backup line** (open item 17 (c), "Backup: Every night at 03:30" showing the last real time) | Keeps the Inbox for what needs you. Settings is a second place the fact appears, so the two must read from the same record and agree. | Item (c) is the owner's choice |

### d. Where the data comes from, as it limits what can be said truthfully

Round 1 already cut two sources and one place for the record (section 5). What is left:

| Candidate | Can truthfully say | Cannot say, or costs |
| --- | --- | --- |
| **One watcher workflow**, after the 04:40 fold (about 05:00), reading GitHub's run and per-venue job results with `GITHUB_TOKEN`, writing one record per live venue in its own record under `analysis/` (for example `analysis/jobs`) | Failed, died at the first step, never ran (from the run list), late, last good time, Learn failed while the analysis passed. Can find a renamed job missing and say so. | Cannot vouch for itself: the Inbox must age-check the watcher's own time. +1 read on each Inbox open (2 to 3). One more path in `get()` in `js/prep.js` (a saved-shell change, every phone updates). Jobs stay unchanged; backup stays reads only. |
| **The same watcher, and Leichhardt's record also carries every live venue's results** (the keeper's idea) | The owner sees a later venue's failed backup in his own Inbox, with no reads across projects. | Leichhardt's row then speaks for other venues: wording must name the venue. Not needed until a second venue is live. A new cross-venue write path. |
| **A separate per-venue writer job** in each covered workflow, which `needs:` the real job with `if: always()` and writes `{ job, at, ok }` | Failed, including a job that died at its first step. Last good time if it keeps one. | Never ran and late only from the Inbox's age check. Changes every covered workflow file. The backup workflow then writes: name the "reads only" change. The Lock probe's workflow would hold `FIREBASE_SA` in a job beside the PIN-only client: name it. A failed writer job must not turn a good night red. |

### e. The next step

| Candidate | Trade-off | Head chef's OK |
| --- | --- | --- |
| **A button for the owner that opens the failed run** (a link out; "GitHub" allowed on this button only) | A clear next step for the one person who can fix it (Duolingo). A plain link out needs no security header change: Settings already links to github.com for the KBSnap download (`js/prep.js` line 2464); not exercised for this row. Not drawn for a later venue's head chef. | No |
| **No button; the detail ends with who fixes it**: "The owner fixes this. It goes away after the next good night." At a later venue: "Tell the book's owner if it is still here tomorrow." | Plain words for a reader who cannot act (Headspace). Breaks the "each row with a button" habit of the Inbox; the row must end clearly instead. | No |
| **A "Tell the owner" button** at a later venue that sends a kitchen mail or ping to the owner | Pushes, which the row alone does not. A new write and a new recipient path; the platform owner may not be on that venue's staff list. Not evidenced. | Yes, and the owner's: it is part of the email-or-issue half of choice (b) |

A failed read always has Refresh, as the other "Not checked" rows do. The row goes away by itself after the next good run: no tap, no acknowledgement.

### f. The reader (who sees what)

| Candidate | Trade-off |
| --- | --- |
| **Same row for every admin, words chosen by reader**: owner gets the button, a later venue's head chef gets "Tell the owner" | One pattern, two wordings to test. |
| **Quiet at a later venue**: attention, not red, for a head chef who cannot act | Red keeps its meaning for him. The fault may then go unseen at that venue unless the owner's record carries it. |
| **Leichhardt only for now**, other venues added when one is live | Smallest build. Leaves the later-venue reader as a named open gap, not a silent one. |

## 5. Fiftieth use

- A cut-off pushes "late" state flapping on GitHub's dropped runs (3 to 7 a day): a red or orange row most mornings that is usually nothing. This is the kitchen-mail miss of 27 Nov 2026 ("red every day stopped meaning anything").
- A later venue's head chef seeing red for days that he cannot clear.
- All-clear words that grow longer each time a job joins, on a line nobody reads.
- A watcher that is itself dropped, leaving a stale "fine" shown as live (the Flighty miss).
- A false "late" for an Inbox opened at 03:15, before the 03:30 backup.

## Round 1 cuts every design honours

| Cut | Raised by |
| --- | --- |
| The phone reading GitHub directly (source 3): it needs `api.github.com` in the security header (a head chef decision) and shares 60 requests an hour across the hotel network | Head chef, skeptic, new starter, keeper; the cook from the line |
| A writer step at the end of each job guarded only by `if: always()` (source 1 as drawn): it would have missed all 23 nights | Keeper (cut); head chef and skeptic (only as a separate `needs:` job) |
| Folding the record into `analysis/health`: `analysis.mjs` line 249 overwrites it whole on purpose, and a merge would leave `cleanup: 'pending'` (line 285) set for good | Keeper |
| The repository-wide jobs: Publish site, Live click tests, Flaky test report, Auto-merge, Fold recipes | Head chef, skeptic, new starter, keeper |
| A second row: one row replaces Nightly run and its "The nightly run finished." words; the Dashboard freshness line and Settings' backup line stay in step | All five |
| Any all-clear not earned: a failed read, a missing record or a stale record never reads as fine or "finished" | All five |
| Anything on service surfaces: no row, count or badge outside the owner's admin Inbox and its Home count | Cook, head chef |
| No new step before a cut-off push send, and no new step that can turn a good Nightly learning or backup run red | Cook, keeper |
| No GitHub, workflow, probe, cron, artifact, record or job file names on screen, except on the owner's own button | Head chef, skeptic, new starter, keeper |
| Times in 24-hour Queensland time, with the day ("Thu 19 Nov at 03:30") | Head chef, new starter |

**Jobs covered.** Agreed: the nightly backup, Nightly learning (Learn and the analysis judged apart), the lock check (8-day window), the safety rules publish (failure only, no "late"). Daily jobs about 36 hours.

**Disagreements kept open for round 2 and the owner:**
- **Cut-off reminders.** The head chef, the new starter and the keeper keep them (the keeper: "whether cut-off pushes ran that day"). The skeptic cuts any "late" state because GitHub's own runs flap. A design that includes them must show the row stays away on an ordinary busy week.
- **The name.** The owner asked for "Nightly jobs". The new starter says "jobs" already means cleaning jobs in this book ("last night's weekly and monthly jobs" in the Inbox's cleaning row). Plain alternatives to offer: "Overnight backup and checks", "Nightly backup and checks". The owner chooses.
- **Red at a later venue**, and **whether Leichhardt's record carries other venues**: see 4f and 4d.
- **Whether a red row ranks first**: see 4a.

## Break-it scenarios every design answers

Each design shows its answer in the click-test stand-in where it can, or says Not evidenced and names the smallest later check.

| # | Scenario | What a design must show |
| --- | --- | --- |
| 1 | Replay the 23 nights: the backup dies at its first step, learning passes, the owner opens the Inbox next morning | The row names the backup on the first open after the failure, with the last good time |
| 2 | The record's read fails (offline, refused) | "Not checked" with Refresh, never "finished" or a green dot |
| 3 | No record yet (a new venue, or before the first watcher run) | Says it has not checked yet; never fine |
| 4 | The record's writer is itself dropped or stale | Past its own window, the row says the nightly check has not run (attention); stale fine never shown as live |
| 5 | Time boundaries: Inbox opened at 03:15; just before and after 03:30; the Lock probe on day 7 and day 9 | No false "late" before a job's window; a real gap shows after it |
| 6 | Learn fails while the analysis passes | Named as its own fault, not "fine" |
| 7 | Several jobs fail at once | Still one row; the Home count goes up by 1 at most |
| 8 | GitHub drops cut-off push runs on an ordinary day | No row (no flapping), if cut-off reminders are covered at all |
| 9 | A later venue's non-technical head chef opens his Inbox with a failed backup | Words he understands, who fixes it, and how loud it is for him |
| 10 | The Strand (skipped, `"live": false`) or a renamed job | A skipped venue never shows; a job the watcher cannot find says so, never passes quietly |
| 11 | Staff, sous chef and non-owner head chef roles with every job failed | No row, and the chef hat, Home and chef panel counts unchanged (`tests/roles.test.js`) |
| 12 | A forced failure of the new writer or watcher | Nightly learning and the backup stay green; no cut-off push is late or lost; `analysis/health` untouched |
| 13 | The row in greyscale at 390 and 1280 px | The state word alone says failed, late, not run or not checked |
| 14 | The next good run after a failure | The row goes away by itself, no tap |

## Ways A, B and C can differ

So the three designs are not one layout relabelled, each should take a different answer on at least two of these: the row's position (4a), where the job detail lives (4b), the all-clear (4c), the data source (4d), the next step (4e) and the reader split (4f). The skill's default directions (least change, rethink the flow, remove the most friction) map onto these choices; the frame does not say which design takes which.
