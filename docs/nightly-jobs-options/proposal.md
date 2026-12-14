# Nightly jobs in the Inbox: round 1 proposal

14 December 2026. Source commit `6d8afc98`. No code. For the service council, round 1. Evidence: [round1-packet.md](round1-packet.md).

The owner asked: "add a Nightly jobs row to the Inbox". This is choice (b) of open item 17 in [open work](../open-work.md): how a failed backup, Lock probe, rules publish or other scheduled job reaches the owner.

## The problem in the kitchen

- **What happened.** Leichhardt's encrypted nightly backup failed every night from 20 Nov to 12 Dec 2026, 23 nights in a row, and nobody saw it ([backup recovery, Gaps](../backup-recovery.md#gaps)). Each run stopped at its first step, "Check the key is there before reading anything", before it read or wrote anything. Google's own daily backups kept Leichhardt safe. A venue on the free plan has only the encrypted file.
- **Today's Inbox would not have shown it.** The Inbox has one row of this kind, **Nightly run**. It reads only `analysis/health`, and only the analysis step of Nightly learning writes that record. Learning passed on those nights. So for 23 mornings the Inbox said "The nightly run finished." That was a false all-clear.
- **Other gaps in the row we have.**
  - A failed Learn step still ends with `status: 'ok'`: the analysis step runs after it with `if: !cancelled()`.
  - A run that stops before the analysis `try` (the PIN check, a missing service account, the install) writes nothing. The row then shows only once the numbers are 36 hours old.
  - If the read of `analysis/health` fails, it counts as "no record", and the row says "The nightly run finished."
  - The row has no button and no next step. Its words, "The Nightly learning run in GitHub needs a look.", are not kitchen words.
- **Who has it, and how often.** The owner, who runs the GitHub jobs. Since 13 Dec 2026 a red run is always a real fault ([venues, Skipped until set up](../venues.md#skipped-until-set-up)), but red only shows to someone who opens GitHub's Actions page. A failure is rare (one stretch in about a month). Its cost is high and grows silently with each night: no backup, no learning, no Records count, no cut-off pushes.
- **What people do today.** Nothing by habit. The gap was found by the whole-app check of 13 Dec 2026, by reading the run list by hand. GitHub may email a failed scheduled run to whoever last changed the workflow's schedule line. This is not verified for this account, and it did not catch the 23 nights.

## Who actually sees and acts on the row

- **The admin Inbox** (`#/admin`, Home, Inbox, the admin's landing page) is drawn by `dashHTML()` only when `intelligenceAllowed()` is true. That needs owner level, `ownerHere()` (verified Google, the device's live head chef PIN session and its grant) and a Google user (`js/prep.js`). The record sits under `analysis/`, which the rules let only `isAdmin()` read.
- **The chef panel** (`#/chef`, head chef and sous chefs) has no Inbox. Its "Today at a glance" (`chefDashboardHTML()`) never draws these rows and reads no `analysis/` record. Sous chefs and staff never see the row.
- **At Leichhardt** the owner is the platform owner ([venues](../venues.md#two-admins-at-a-venue)). The person who opens this Inbox is the person who can fix a GitHub job. This is the only live venue today; the Strand is on hold and its jobs are skipped.
- **At a later venue** the admin is that venue's head chef. He is not technical and cannot fix a GitHub workflow, a secret or an environment. Each venue has its own project, so the platform owner sees that venue's row only when he opens Admin at that venue's own address with his own PIN there.
- **Pull, not push.** The row shows only when someone opens the Inbox. Nobody has measured how often the owner opens it. The other half of choice (b), an email or GitHub issue on failure, would push. The owner chose the row.

## The change

One row in the admin Inbox, **Nightly jobs**, from the record (or records) the chosen data source keeps per venue. It shows only when a job failed, is late, or never ran, and names the job in kitchen words and when it last worked. A quiet line, or nothing, when every job is fine. It replaces or absorbs today's Nightly run row, so the same fact is not said twice. No new page, tab, sheet or pop-up. The admin Inbox is not a service page. Which jobs it covers, the data source and the words are round 2's to draw. The data-source options are in [the packet, part c](round1-packet.md#c-where-the-record-could-come-from-facts-only).

## Cost

- **Reads.** 0 or 1 more on each Inbox open, depending on where the record lives (folded into `analysis/health`, or its own record). The admin read budget is 1,300 (`tests/read-budget.test.js`). Staff phones: 0.
- **Writes.** About 1 per job, per venue, per run, made on the server. Cut-off pushes run every 10 minutes, so a write each run would be about 144 a day; writing only on a change or a failure avoids that.
- **Files.** `js/admin-dashboard.js` (lazy, not in the saved shell); `js/prep.js` (the allowed paths in `get()`); the workflows and one small writer script, or one new watcher workflow; tests (`tests/admin-inbox.test.js`, which checks the Inbox reads exactly 2 records; a new test for the row's states); notes (`docs/backup-recovery.md`, `docs/open-work.md`, `docs/firestore-usage.md`).
- **Rules.** No change if the record sits under `analysis/` (admin read only; the server writes past the rules).
- **Risk.**
  - A new step in a nightly job can itself fail and turn a good night red.
  - A record that a job writes at its own end cannot say "never ran". Only the Inbox comparing the time with now can.
  - Nightly backup is "reads only" today. Writing a record from it changes that contract.
  - `analysis.mjs` overwrites `analysis/health` whole each night (no merge). A field another job adds there would be wiped.

## Chef first

- **Fix where you see it.** No. Nothing a chef can do in the book fixes a GitHub job. At Leichhardt the reader is the owner, who fixes it in GitHub. At a later venue the reader is a head chef who cannot. There the row has to say who fixes it and what to do (tell the owner), or not be loud for him. This is a gap round 2 must answer; it is not a new entry for [chef first](../chef-first.md), as the fix cannot live in the book.
- **Plain words.** Today's row fails: "Nightly learning run in GitHub". So would "Lock probe", "Publish rules", "workflow", "artifact" or "cron". Kitchen words would be "the nightly backup", "the lock check", "the safety rules", with the last good time, for example "Last good backup: Thu 19 Nov at 03:30". Nothing to upload. It works with no setting.

## Design references and the benefit to test

- **Flighty:** what matters now, from real status, and never stale status shown as live. Today's row shows "finished" from a record that does not cover the backup. Test: on a failed or missing backup, the Inbox says so on the next open after 03:30, not "finished".
- **Duolingo:** each answer truthful, with a clear next step and recovery. Test: the row names the next step (who fixes it and where), and goes away once the next run passes.
- **Headspace:** calm, short labels a new starter understands. Test: a head chef who never used GitHub can say what the row means.
- **Linear:** one row pattern and one action place, as the other Inbox rows. Test: same `needRow()` tag, title, detail and button layout.
- **Things 3:** routine detail tucked away. Test: all fine adds no row, at most words on the existing "Nothing waiting for" line.
- **Airbnb:** status, time and next action together. Test: job, last good time and what to do on one row.
- **Todoist:** not relevant; nothing is added or typed.

**The benefit to test:** the time from a failed nightly job to the owner seeing it. It was 23 days. The target is the first Inbox open after the failure, with no false "finished". Measure it in the click-test stand-in with seeded records for passed, failed, stale, never ran and a failed read, at 390 px, 1280 px and 1920 x 1080.

## Service rules

No new tab, top bar or tab bar button, and no pop-up. Not a service page. Main task taps: unchanged (0 added). Lines: a row only on a fault. The baseline is in the packet (part e): on a 390 px phone, 2 Inbox rows are complete on the first screen, and today's failed Nightly run row starts at 908 px, below it. No paper needed.
