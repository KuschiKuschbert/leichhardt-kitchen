# Firestore reads and writes: audit, 5 November 2026

## Service diagnostics, 23 December 2026

The phone reuses quiet writes to errors with a separate daily cap. There are no extra phone reads. The admin list keeps its 300 record bound. No new collection, index or rule.

The optional local monitor is separate from the site. Every five minutes while running it checks the single venue scope and reads up to 16 recent error records with a 15 minute overlap. About every six hours it checks up to 101 records from the last 72 hours instead, and up to 31 previous-day speed summaries. A capped result is flagged as incomplete. An idle full day is roughly 580 document reads assuming one venue and minimum query charges. Traffic, retries and larger results cost more. Pause the collector if read headroom falls.

## Kitchen ladder, 17 December 2026

The [hidden games](mini-games-options/brief.md) add no reads to Home. The visible leaderboard listens to one document for today's selected round, one read on open or resume and one per change. Empty also costs one read. A result transaction reads that document once per attempt and writes at most once for a new best. The usual session checks apply. Old rounds and guest turns do not post.

## The hotel's events, 13 December 2026

The nightly job (`scripts/nightly-events.mjs`) writes `summary/events` and `summary/events-<yyyy-mm>`: two writes a night, and one read of the last good record. Since 17 Dec 2026 the record also keeps the ticketed shows' own read time (`tixOkAt`, `tixFailedAt`), so a failed ticket read shows as old on the card; no new read or write. The same record also keeps the season (`shows`: every ticketed show from today on, cancelled and postponed ones marked, at most 60) and each show's genre (`g`), for Shows ahead on the card: no new read or write, a few kilobytes. A phone reads `summary/events` once a day, the first time Functions and events or Today's team opens (about 30 phones and screens: up to about 30 reads a day), kept in `lk.ev` until the kitchen day changes. A record from an earlier night (the job has not run yet) is used but not kept, so the next open reads it again. A failed read tries again after 5 minutes. No listener.

## Every section in one file, 3 December 2026

Prep minimums, Use a spreadsheet: **Download every section** and **Bring back every section** each read every section's whole minimums list once, page by page (one read per minimum, at most 101 a page): the same as opening each section and loading every page in turn. Only on those two taps by the head chef, never at the start or on a timer; nothing is kept after the sheet closes. Every supplier in one file reads nothing: the catalogues are already on the page.

## Your season, 2 December 2026

From 25 December to 7 May, a signed-in person's first Home view of the kitchen day on a device reads their own `recap/2026_<id>` once from the server (about 25 cooks on one to three devices: up to about 75 reads a day, nothing on other days; a person with no record reads one missing record). Opening the story reads `recap/2026_kitchen` once. Opening it stamps `seenAt` once (one write per person). No listener, no query, nothing kept on the device but whether a record exists and was seen today. The season script's one run reads about 6,000 to 12,000 (scripts/season-recap.mjs). The click tests turn it off (`lk.season.off`), so `tests/read-budget.test.js` is unchanged.

## Screens the book runs on, 26 November 2026 (removed the same day)

Removed once it had read the screens: the book no longer writes or reads `screens/`. A phone still on the old copy may try its one write after a PIN until it takes the update; the rules refuse it, quietly and harmlessly. What it cost while it was live:

Each device writes `screens/<its uid>` once, about 4 seconds after someone types their PIN on it, and again only when its screen, touch, pointer, mouse, installed app, type or section changes (`lk.screen.v1` remembers what it saved). About 10 to 30 writes in all, then almost none; the rules' own lookups for each write are billed like any write's. No read on any phone. The head chef reads them only when the Screens row in Admin, Kitchen opens or Read again is tapped: one query, one read per device (about 10 to 30), kept in memory. No listener, no timer ([device coverage](device-coverage.md#the-screens-row)).

## Personal weekly sales reminders, 29 November 2026

At a venue with weekly sales enabled, opening Today (Admin Inbox or chef Dashboard) or the Kitchen overview as a head chef, sous chef or verified admin reads one document from the server, `salesreminders/<own staff id>`. Redraws share that result. Returning after leaving those views, resuming the panel, reconnecting, or asking it to retry checks again. The preference belongs to that person at that venue. Staff, public Home and venues without the sales pilot make no reminder read.

An enabled reminder checks `suppliersales/weekly` once when its chosen Queensland weekday and time have arrived. It remembers just the answer for the expected week while that panel is open. The clock wakes at the next relevant boundary. There is no polling, listener or browser copy of the report. A confirmed import invalidates the answer. Opening Find or expanding the directory uses the panel's current state. Saving a changed schedule uses a transaction with one preference read and one write. A retry of a change already accepted reads the revision and writes nothing. Personal preferences are included in the encrypted nightly backup. [File uploads and personal reminders](supplier-sales.md#file-uploads-and-personal-reminders)

## Card changed in Sales links, 14 December 2026

One read of `book/index` each time the sales links are read with a dish linked to a supplier item (opening Supplier order with a sales report, or reloading it), plus the changed recipes whose version moved (`js/prep.js` `rxSync(true)`, the read the book already makes every 30 minutes, brought forward). A head chef or sous chef who opens Supplier order twice a day adds about 2 reads. With no dish linked to an item there is no look. After a failed look the cards wait for the book's own next look, with no read of their own. When a look from before the sales read is still running 20 seconds on, one more look follows it (1 read), when it ends or, if the order page was closed by then, when the page opens again. Nothing is read while the order page is closed. The comparison itself reads nothing: the links, the cards and the head chef's change records are already on the phone. Nothing is saved for it. [Card changed](supplier-sales.md#sales-links)

## Link from the recipe cards, 14 December 2026

No new read. The page uses the sales document, the catalogue and the order history the supplier page already holds, and the recipe cards on the phone (`js/data.js` with the head chef's changes). "Ordered in the same days" is shown only when that history is loaded and reaches back to the sales week; otherwise the item says "No recent order to compare", with no read to fetch it. Save is the import's one write of `suppliersales/weekly` (one get, one set). [Link from the recipe cards](supplier-sales.md#sales-links)

## Import portion map, 1 December 2026

No new read. The import uses the sales document and catalogue Supplier order already read, reads the chosen workbook in the browser, and saves the links in one write of `suppliersales/weekly` (the same transaction as saving one link: one get, one set). A clash with another writer is refused and asks for a reload. Nothing is kept on the phone. [Import portion map](supplier-sales.md#import-portion-map)

## Staff requests on the supplier rows, 3 December 2026

Opening Supplier order reads today's unfilled staff order lines once: one query, about one read per open request (minimum 1). Before it ran only on the Staff requests chip. The answer is kept for the day in the page and shared by every supplier, so switching suppliers, Use and Record read nothing more. Refresh reads it again with the catalogue. A cache-only answer is a failed read, never an empty list. No writes. [Brief](supplier-requests-options/brief.md).

## Supplier sales suggestions, 22 November 2026

[Sales suggestions](supplier-sales.md#private-data-and-read-budget) use one direct server read of `suppliersales/weekly` when requested in the authorised Supplier order workspace. The same document holds the latest normalised report and its links. Publishing or editing reads the current revision in a transaction and writes one document when the content changed. An identical retry writes nothing. Review and calculations reuse memory, with zero startup reads, listeners, polling or per-item queries. The existing private backup and PIN copy include the one record. These are expected source costs. Confirm them in the final read-budget check before release.

**Since 1 December 2026** every publish also saves its week to `supplierSalesWeeks` in the same transaction: one small overlap query (up to 2 documents), one read of that week and one extra write. The planning weeks (one query, up to 8) are read only when a chef opens Sales links, an import or Order from sales (once Plan order or prep). Since 13 December 2026 saving or leaving out links reads only `suppliersales/weekly` again (1 read), not the weeks: they never depend on the links. [Sales planning](supplier-sales.md#sales-planning)

## Tutorial videos in Guides, 19 November 2026

The Videos group in Guides reads nothing: the videos' titles and steps travel in `js/tutorials.js`. Opening a video guide reads its links once a day per phone and person: `tutorials/staff` (1 read), and `tutorials/chefs` too for a chef or the admin (1 more). About 1 to 2 reads per person on a day they open one, no listener. The admin's links box reads both records from the server when it opens (2 reads); Save writes both in one batch (2 writes). Both records are small (a few kB at most). The moving previews (19 November 2026) are files on the site, not Firestore: no reads.

## April Fools, 17 November 2026

On 1 April only: one read per person per device (their own `fools/<1 April>_<staff id>`, from the server, on their first Home view that day) and one write per person (when their joke starts, with which joke it was). About 20 to 40 reads and 20 writes that day; none on any other day, no listener. The admin panel's April Fools row and its Preview read nothing. `docs/april-fools.md`.

## Function stock confirmations

On its order day, the last ingredient tick or a whole-booking check writes one service receipt in the chef's order transaction. Undo reopens it. Checking a booking also reads the other direct notice IDs and any additional rolled notices visible on today's list. Ordinary kitchen requests skip these reads. A changed receipt costs one document delivery per open Functions listener. At startup the existing service query includes receipts from yesterday onwards. [Function order](fn-order-ingredients-options/brief.md#audit-of-the-order-today-reminder)

Rules publication and the existing ten-minute job reconcile older clients. A run with no due bookings costs one empty query read, about 144 reads per venue for a quiet day on the timer. On a due day, each page reads up to 64 booking documents, the direct and rolled function lines in their ID range, and one receipt per eligible booking. A repeat writes only differences. The job reads the dated stock lines without opening supplier history.

## Function sent, lines off, 14 November 2026

[Function sent, lines off](fn-sent-tidy-options/brief.md): the phones decide from the functions and Sent listeners they already run, so no new listener and no read while a list shows. The slip on the phone that sends the last trip names what came off from the lists that phone holds, with no read (the service view reads nothing); when Orders is not loaded there it says "the Function stock line if it was not ordered". The 03:00 job reads the last 7 days' Sent ticks (one query), each function that has them, and four small queries a day from an all-sent function's day to today: about 8 to 36 reads a function a night, for 7 nights. It writes only the lines that come off, and stamps `config/main.pastEdit` when a past day changed (every phone's config listener hears it once).

## Fill from roster file, 14 November 2026

[Dishy picked fairly](dishy-fair-options/brief.md) (6 Dec 2026, a chef's Save of a day with a service left Not set, and Save the filled days): `teamsum/main` as already read once a kitchen day, plus one bounded query for the saved `team/<day>` records after its last day up to the day before the one saved: usually 0 to 7 reads, at most 63 (8 weeks plus a roster week, one record a day). Nothing when every service is set.

[Fill from roster file](roster-import-options/brief.md) (admin panel, Today's team, head chef's admin session only): reading the CSV costs nothing (the device reads the file). Choosing a file also reads the head chef's name links once (`config/rosterLinks`, 1 read; Link and Unlink write that one record). It reads that roster week's saved plans once from the server: the planner's existing bounded week query (`tmPlanLoad(true)`), up to 7 reads, 1 for an empty week. Each day is then saved with the existing dated Save (one write each, as by hand), or all at once with Save the filled days: one batch of one `team/<day>` write per filled day (up to 7), plus today's team stamp when today is one of them. No listener, no poll, no saved copy; the file is never sent or kept.

## Records and Filled for you, 13 November 2026

Since 14 November 2026 Reports, Transfers also reads the loans still out (`transferOpen`, open) once a session and on Refresh, 1 read a loan, at least 1, to list those older than its days. Counting every suggestion (E1) adds no read and no write: the counts ride the daily record each phone already sends. The nightly job reads `cooling/current` and `cooling/recorded` (2 reads a night) to keep each day's cooling batch for Records.

[Records](smart-book-options/brief.md) (admin only): opening the page reads `analysis/dashboard` once (kept in memory until Refresh; a reload opens with no day chosen, so it reads nothing more). A finished day's Food safety part reads nothing; Everything reads that day's wastage and transfer lines, `team/<day>` and `analysisDaily/<generation>_<day>` (about 10 to 30 reads, in memory); Print this month and Export CSV read nothing. The nightly analysis job adds the cleaning count (`scripts/records-core.mjs`): the open task revisions and each not yet counted day's completions, about 35 reads a day, once per day, and since 17 Dec 2026 that day's carried list `cleaningCarry/<day>` (1 read a day, only for days at most 15 days back), so Records can show a missed weekly job done late; deliveries come from the read it already makes. Since 26 November 2026 a day is counted only once Cleaning is switched on for the team, so a night that counts no day reads no cleaning job or tick; who was on a section comes from the team plans and picks the job already reads for `teamsum/main` (read earlier in the run, no new read). The Inbox's Missed row and the Records night by section read nothing more: both use the `analysis/dashboard` copy their page already holds. Weights and days (26 Nov 2026): a chef opening Repeat tasks reads `cleaningPlan/main` once (and on Refresh), 1 read, kept in the page's memory; staff never; the nightly backup reads it once. Filled for you (Wastage, Transfers, Orders) reads nothing: `summary/waste`, `summary/transfers`, the order learning and today's live lines are already on the phone.

## Trips and the two-way check, 14 November 2026

[The function handover](function-handover-options/brief.md): each Send on the service view writes one trip record (and, for the last trip of a round, the round's own Sent record in the same batch); each Confirm out or Undo writes one change to it. No new read, query or listener: the Sent ticks' listener (`fnsent`, `day` from yesterday) carries the trips, so each write costs one read on each device with the book open (source-derived: with 10 rounds, about 15 trips and 15 confirms a function night on 15 devices, about 450 to 600 reads, about 1% of the day). The admin Backup and the nightly backup read all of `fnsent` once a night, so its trips add to that read for good (about 30 records a function night); backing up only recent days is an open item.

## Clear for everyone, 9 December 2026

[Cancelled functions](cancelled-fn-options/brief.md): a tap on Clear for everyone (or its Undo) reads the booking once from the server, then writes the booking's `seen` alone. Every phone with the functions listener open gets that one booking again: about one read per open phone per clear. No new listener, no read at load, no read while a list shows.

## Who has said Got it to a function, 10 November 2026

[Functions ahead of time, step 4](function-ahead-options/brief.md): each Got it on Home's function card writes one small record (`fnseen`) once its Undo has gone, one per person, function, card and booking version, with no read; marks from before the change go once at the next open of Home. Nothing is sent with no signal. A chef's tap of Check who has seen it on a function's page is one query by `fid`, billed one read per record returned (at least 1), plus the rules' own lookups; never on open, no listener, no polling, nothing kept on the phone. The admin Backup and the nightly backup read the whole list once (a few records a week). These are source-derived costs, not measured live usage.

## Operandio shared confirmation, 10 November 2026

[Operandio cooling](operandio-cooling.md#shared-confirmation-10-november-2026) retains the named `cooling/current` live timer and adds one named `cooling/recorded` subscription for the current kitchen’s recording confirmations. Each authorised app pays one additional document read on subscription and on each accepted confirmation, including Firestore’s ordinary reconnect behaviour. There is no collection scan, per-person query, deadline polling or per-tick database work. Confirmation is one write; its server rules also read the current timer to enforce the exact run, elapsed stage and current 10:00 to 21:00 Queensland window, alongside existing session/config checks. Local presentation markers contain bounded event IDs, scoped to the device, and incur no database work. Browser/nightly export reads both named documents, one extra read per export, independently of the dated backup window. The later [daily window](operandio-cooling.md#daily-window-10-november-2026) adds no query, subscription, reset write or job: 21:00 expiry and 10:00 availability derive from the existing kitchen clock and server request time, while both raw records remain stored. New first starts add the immutable integer `windowAt` so a queued old start cannot become tomorrow’s batch. Legacy records stay readable; older clients need **Update** for new starts and the new display. These are source-derived costs, not measured live usage.

## Cleaning schedule extension, 9 November 2026

What each day takes (26 November 2026, results by section, step 4a): a chef opening the fold on Weights and days reads `teamsum/main` once (`cleaningStaffing()`), none when the page already holds today's count. The days are saved in the same `cleaningPlan/main` record and write as the weights do: one merged write per Save.

The chosen [M1 chef layout](cleaning-chef-options/implementation.md) adds no query, listener, persistent private cache or schema. Groups, six-row pages and global search use the loaded tasks. Repeat tasks reuses the loaded range, including existing post-save refreshes. Explicit import results identify their today-only range so returning to Week reloads the correct bounded week. Named same-range work-return actions do not schedule an extra refresh during a pending write.

Opening or refreshing Cleaning keeps the existing two bounded queries: applicable task revisions and today's occurrence states, or at most a week for canonical chefs. Explicit schedule import adds one bounded all-revision query, one missing-task batch and a normal two-query reload; repeating it never creates duplicate tasks. Every enhanced action writes current state plus one immutable audit snapshot atomically. Daily and week views do not read the action history. No startup cleaning query, listener, polling or private persistent copy is added. The nightly backup adds one action day-range query. Existing session/config rule lookups and task/audit validation reads remain separate server-rule costs. See [the feature contract](cleaning-schedule.md).

Section cleaning (25 November 2026) adds no query or listener. Cleaning reads every live task once per open or Refresh, so the 21 section jobs are 21 more reads per open per device once a chef loads them: 81 for a cook with all three lists loaded against 60 before (72 tasks, 1 for the day's completions, 8 rule lookups; `tests/read-budget.test.js`, budget 90). Every task a chef types in costs one more. Your section first (26 November 2026) adds no read: the section is the one the phone already holds and the Pack down link comes from the loaded tasks. This screen's section (step 3) is kept on the device and costs no read or write.

On 5 November 2026 the database refused every read from 13:00: the free plan's 50,000 reads for the day were used up (they reset at midnight in California, 18:00 kitchen time). The head chef asked what reads and writes what, and how to get the most out of the free plan. This note is the answer: every read and write in `js/`, `sw.js`, `scripts/` and the workflows, with measured costs where they could be measured.

How it was checked. Source review of every Firestore call. The server jobs' own GitHub logs for 4 and 5 November. Page costs measured with the test stand-in, which bills reads the way Firestore does (`tests/fake`), on a month of made-up data the size of this kitchen's (50 prep lines, 20 order lines and 8 wastage lines a day). Nothing was read from the real database, and the Firebase console's usage graph was not seen: the hour-by-hour split below is an estimate. The real rules also read about 4 records (session, PIN, device grant, settings) for each query or live list they let through; the stand-in does not bill those, so real costs are a little higher than measured.

## Prep lines for a later day, 18 November 2026

[Planned lines](prep-ahead-options/brief.md) add no startup read, listener or polling on today's page. Opening a later day keeps the existing listener on that day while it is on screen (1 read when it is empty, 1 per line). A day nobody opened that held planned lines makes the next rollover read every day back to the last written one (at most 7 day reads, only after such a day). The nightly backup reads the next 28 days of prep lines (about 28 reads a night while they are empty). Since 19 Nov 2026, from the evening (`nightNow()`), opening the add sheet on today's list reads tomorrow's planned lines once (1 read a line, 1 when none), kept 10 minutes in memory, for the night list's double-up check.

## Prep standards addition, 8 November 2026

[Section prep standards](prep-standards.md) adds no startup read, listener or polling. The admin rollout switch defaults off, so staff surfaces make no catalogue reads until enabled; its boolean uses the existing config listener and one merge write per change. On first use, Refresh, a new day or reopening after 30 minutes away, staff load the selected section’s active catalogue to completion, up to 1,000 items. Management explicitly loads 100 records per page including archives. Each query returns at most 101 records, with the extra record detecting continuation; empty queries cost at least one read. Typing and search reuse memory. Each acknowledged edit writes one record. Nightly/manual backup and kitchen-PIN copy include every current and archived standard; they are permanent configuration, not dated records eligible for backup-cache reuse. These are source-derived costs, not measured live usage.

## Supplier template and split addition, 9 November 2026

[Template sequence imports](supplier-workspace.md#template-order-updates-9-november-2026) reuse the loaded catalogue for review. Apply reads the catalogue once, then the existing current-document transaction read and two writes per changed supplier. No-op sequences save nothing. A first explicit supplier split also reads the original supplier's latest order in one query, at most two documents, to retain the visible history boundary across clock offsets. This first attachment includes an existing destination with no history source. Its paired transaction reads the two current catalogue documents and writes their two next revisions plus two audits atomically. Re-importing an attached split does not repeat the latest-original-order lookup or change its immutable `historyItems` mapping. Exact existing-supplier and item matching use the loaded catalogue, with no per-item query. A failed or partial apply refreshes the review with one further catalogue query; retry is explicit.

A split supplier's history merges its own bounded stream with original history through its immutable split timestamp, because an existing destination can already have orders in the same period. Supplier selection, Refresh and each Older orders tap return up to 20 recent orders from at most two queries of 21 documents each, including lookahead: at most 42 order reads per page. Empty queries cost at least one read. Separate last-emitted snapshot cursors and exhaustion flags advance each stream; unconsumed rows are queried again on the next explicit page request. Exhausted streams need no further query. There is no scan to find a matching item, buffered history or persistent private copy. The store caps explicitly requested pages at 50 selected rows, at most 51 documents per queried stream. The first-attachment baseline lookup remains a separate one-row query with one continuation document, at most two reads. Ordinary suppliers retain one query of at most 21 order reads using already loaded catalogue metadata. Parent lines are mapped in memory through `historyItems`, with legacy identity matching when the map is absent. Original order documents are not copied or rewritten, and there are no per-item history reads.

Orders no longer reads or caches the supplier catalogue after C was chosen on 9 November 2026. The flat request list and compact cut-off disclosure use the existing request/configuration data and the confirmation listener (today and tomorrow; the next 8 days since 17 Nov 2026, which adds a read only for a tick rolled past a closed cut-off or made days ahead, a few a day at most). This removes the former first-open catalogue query, at least one read and otherwise one per supplier, plus its refresh after an acknowledged catalogue change. Supplier workspace reads and transactions remain as above. No new listener, polling or persistent private cache. These are source-derived costs; synthetic browser checks are not measured production usage. [Chosen Orders contract](order-list-options/brief.md#chosen-c).

## Where 50,000 reads a day go

Supplier last-order references (9 November 2026): selecting or refreshing an ordinary supplier reads its latest 20 saved orders in one query, at most 21 order reads with lookahead, replacing the previous latest-only query of at most 2. A split supplier uses the chronological merge above, at most 42 order reads per page. Opening Order history reuses the loaded page. Each Older orders tap advances bounded history, with no automatic scan or per-item query. The individual Last order column may show an older purchase from those loaded pages even when the latest batch omits that item. Typing and recording reuse the in-memory reference; record transactions retain their existing reads and writes. No new listener or persistent private cache. The existing-destination repair's synthetic read-budget checks remain pending until recorded in the pull request. [Contract and checks](supplier-workspace.md#each-items-last-order-9-november-2026).

| Source | Reads a day now | Notes |
| --- | --- | --- |
| Phones, tablets and laptops | about 44,000 by 13:00 on 5 Nov | See the next table. |
| Nightly backup | about 2,500 to 2,800 | Reads 45 days of everything. About 4,000 once 45 days of data exist. Since 14 Dec 2026 also KBSnap's numbers and fixes (2 reads), Chef looked (one range query, at most 4 a night, about 180 for 45 days) and the station closes (one query a day for the last 14 days, 45 on Sundays and the first night, about 4 to 5 stations a night): about 20 to 250 more a night, up to about 400 on a Sunday, estimated from the code (`docs/backup-recovery.md`). |
| Cleaning carried list on the page (16 Dec 2026) | 1 a Cleaning open | Opening Cleaning on today (and Refresh) reads `cleaningCarry/<today>` once with today's list, whether Cleaning is on for the team or only for chefs (17 Dec 2026); 4 rule lookups with it. Night close's reads leave it out. A missing or lost list is read again on the next open, never kept as empty. `cleaningLoad()` in `js/prep.js`, `js/cleaning.js` |
| Cleaning carried list (16 Dec 2026) | about 150 | The 03:00 run after the analysis, whether Cleaning is on for the team or only for chefs (17 Dec 2026): `analysis/carry` (1), the job revisions in force in the last 31 days (about 100), then each needed tick record by its exact id: every carried candidate's last turn (about 30), and the days since only for a job missed on it. A missing record still costs a read; capped at 3,000. Writes `cleaningCarry/<today>` and deletes the week from 15 to 21 days back, by name, with no read. `scripts/cleaning-carry.mjs`, `docs/cleaning-schedule.md` |
| Nightly analysis | about 1,770, plus about 400 for Today's team (the Dishy count, 6 Dec 2026, and the usual break times, 9 Dec 2026, for `teamsum/main` come from the same plans) | Reads 90 days, about 280 of them empty days before the book started. Since 7 Nov 2026 also 8 weeks of `team/<day>` plans (up to 56) and 30 days of section picks (`shifts`, about 12 a day) for `teamsum/main`. |
| Nightly learning and summaries | about 800 | Reads every learning claim ever, growing each night. |
| Publish rules | 0 to 200, 850 on 4 Nov | Only when the rules change; 6 runs by hand on 4 Nov. |
| Cut-off pushes | 5 to 15 | GitHub runs the 10-minute schedule only 3 to 7 times a day (a reliability problem, not a cost one). |
| Lock probe | about 6 | Weekly. |
| Click tests, live click tests, emulator checks | 0 | They use the stand-in or the emulator. |

The server jobs use about 6,000 a day now and will use 11,000 to 12,000 once the 45-day and 90-day windows fill with data (around 30 November and mid-January).

## What a device costs (measured)

| Event | Reads | Repeats |
| --- | --- | --- |
| A phone or tablet opens the prep list, first time today | about 1,050 (1,400 if last night's summaries are missing) | Once a day per phone, but again after every shared-tablet lock (10 minutes idle), every handover and every change to a past day: the 14 days of past prep lines (`loadPast()`, about 800) are kept on the phone only until then (`clearPrivateCache()`). |
| A chef opens the order list, first time today | about 920 | 14 past days of order lines (`loadOrdHist()`, about 420), same rules as above. |
| A reload (an update, the 04:00 refresh, reopening) | 70 to 95 | Every live list starts again from nothing: the cache is in memory only. |
| The admin panel on a report page (Insights, Team, Wastage, Transfers, Learning, a person, Proofreader) | 2,100 to 2,400 now, about 3,500 to 4,000 once 60 days of data exist | Every open and every reload: `loadStats()` reads 60 days whatever period is picked, and the Proofreader adds 30 days of order lines. The panel reopens on its last page. |
| The admin panel on Dashboard or Today | about 140 | |
| Cover numbers from KBSnap (13 Dec 2026) | 3 | The covers card on the admin Inbox and the head chef's Today at a glance: `kbsnap/days`, `team` and `fixes` when it first shows and on Refresh, kept in memory; 1 read and 1 write on a save. Head chef and admin only. The nightly mail read and cover lines write on the server. `docs/kbsnap.md`, checked by `tests/covers-chef.test.js` |
| Backup and overnight checks (14 Dec 2026) | 1 | The admin Inbox reads `analysis/jobs` with `analysis/dashboard` and `analysis/health` when it opens and on Refresh (3 reads, 2 before), kept in memory. The Overnight check writes it whole, 1 write per live venue a run (about 2 to 6 a day), and reads nothing from Firestore. `docs/overnight-checks.md` |
| Settings' Backup row, the last real copy (14 Dec 2026) | 0 to 1 a visit | The owner's Settings reads `analysis/jobs` once a visit when its About and help group is drawn (the row always shows for the owner), through the Inbox's own read (`jobsRead()` in `js/prep.js`); none when the Inbox or an earlier visit read it under an hour ago, none on a redraw, none for anyone else. Kept in memory only. `tests/read-budget.test.js` (settingsJobs). `docs/overnight-checks.md` |
| The admin's Error log (11 Dec 2026) | up to 300 | On open and on Refresh only: the last 14 days, at most 300 records. An update that reopens a laptop on it opens the Inbox instead. Each device writes at most 40 records a day, none read. `docs/error-log.md` |
| Supplier order | about 100 | |
| Functions lists | about 20 | Every reload, unlock and sign-in on every device. |
| Pings on a locked kitchen screen (1 Dec 2026) | the pings for everyone not ended yet, then 1 per change | Only on a screen the head chef turned on: once a kitchen day, after a reload, or 5 minutes after a refused answer; a lock does not restart it ([locked pings](locked-pings.md)). |
| Cooling on a locked kitchen screen (14 Dec 2026) | 2 (`cooling/current` and `cooling/recorded`), then 1 per change, about 4 a day | Only on a screen the head chef turned on: once a kitchen day, after a reload, or 5 (30 if refused) minutes after a failed answer. Under 20 a day for two screens ([locked pings](locked-pings.md)). |

What multiplied it on 4 and 5 November: 48 new versions in a day. A screen left open reloaded for each one, up to every 10 minutes (once an hour since this audit), and every phone picked up reopened reloads too. A laptop left on a report page pays 2,000 or more each time.

## Writes, deletes and storage

About 800 writes a day (4% of the free 20,000) and 30 to 50 deletes (under 1%). A quarter of the writes happen without a tap: the visit count on every reload (`activity`, up to about 120 a day), the head chef's device grant on every load, and the view and search counts. Stored data grows about 1 MB a day, mostly index entries, so the free 1 GiB lasts about 2.5 years; only the `daily` records are cleaned up.

One real risk: **Move PIN** copies every record with one read and one write each. Once about 160 days of data exist it needs more than 20,000 writes, and a year of data is about 50,000 reads and 50,000 writes in one tap, which would stop the book for the day.

## Plan C chosen (head chef, 13 November 2026)

The head chef chose **Plan C**: Plan B's small reads stay, and the Firebase project moves to the pay as you go (Blaze) plan with a budget alert. A day past the free 50,000 reads then costs a cent or two instead of stopping the book until 18:00, as it did at 13:00 on 5 November. The server jobs alone grow from about 6,000 to 11,000 or 12,000 reads a day by mid-January (above), so the margin shrinks without it.

What the head chef does (a session cannot: it needs the billing account):
1. Firebase console, the project, Upgrade (bottom left, under the plan's name), choose Blaze, and pick or create the billing account.
2. Google Cloud console, Billing, Budgets and alerts, Create budget for this project only: US$5 a month (or the same in the account's currency), alerts at 50%, 90% and 100% to the head chef's email. A budget alert warns; it does not stop spending, so a runaway read loop shows as an email, not an outage.
3. Tell the next session it is on. Nothing in the book changes for the switch itself: the free amounts still apply each day, and the read budget test (`tests/read-budget.test.js`) keeps the reads small.

Turned on early on 14 November 2026 (kitchen time). On 20 November 2026 the head chef set up both follow-ups in Cloud Shell: Google's scheduler starts the cut-off push job every 10 minutes (7.3), and Firestore's own backups keep Leichhardt's whole database every day for 7 days and every Sunday for 14 weeks (4.3, `docs/backup-recovery.md`). The same day the head chef chose to keep the encrypted GitHub backup nightly for every venue: a venue on the free plan cannot have Google's backups ([venues](venues.md)), and with Plan C on its reads cost cents at most. Later: the twice-daily check of the real read count (6.1). The timer ran every 10 minutes from the start (564 runs by 24 Nov 2026, all passed), so since 24 Nov 2026 the push offer promises a push an hour before each cut-off again (`pushHTML()` in `js/prep.js`).

**The push timer (7.3, 20 Nov 2026).** A Cloud Scheduler job, `cutoff-push`, in the Leichhardt project (region `australia-southeast1`, every 10 minutes, time zone Australia/Brisbane) asks GitHub to run `.github/workflows/cutoff-push.yml` on `main`, which sends for every venue. It signs the request with a fine-grained GitHub token, "Cut-off push timer": this repository only, Actions read and write, made 20 Nov 2026 for one year. GitHub's own 10-minute schedule stays as a fallback; one run at a time (`concurrency`) and `pushsent` keep a push from going twice. The first test run, 20 Nov 2026 08:46, passed. Cloud Scheduler's free allowance covers one job.
- **The night jobs hang on it too** (14 Dec 2026): each run's Night watch job starts Nightly learning, Nightly backup and Fold recipes at their time, and Lock probe and Flaky test report on Mondays ([night watch](night-watch.md)), with the built-in token, not this one.
- **Renew the token before 19 Nov 2027**, or the timer stops quietly and pushes come late again (from 1 Oct 2027 the overnight check opens an issue saying so, and one whenever the timer has not run for 3 hours: [overnight checks](overnight-checks.md); after renewing, move the dates in `scripts/overnight-check.cjs` and here to the new token's end), and the night jobs fall back to GitHub's own timer, hours late. On GitHub: Settings, Developer settings, Fine-grained tokens, Cut-off push timer, Regenerate token. Then in Cloud Shell, the token alone first, then the update:
  ```
  read -s -p "Paste the NEW GitHub token, then Enter: " TOKEN; echo
  gcloud scheduler jobs update http cutoff-push --location=australia-southeast1 --update-headers="Authorization=Bearer $TOKEN" --format=none
  gcloud scheduler jobs run cutoff-push --location=australia-southeast1
  unset TOKEN; clear
  ```
- **Check it.** `gcloud scheduler jobs describe cutoff-push --location=australia-southeast1 --format="yaml(state,lastAttemptTime,status)"` and `gcloud logging read 'resource.type="cloud_scheduler_job" AND resource.labels.job_id="cutoff-push"' --limit=4 --format="table(timestamp,httpRequest.status,jsonPayload.status)"`. GitHub answers 204 when it worked, 403 when the token lacks Actions write or this repository (the first try on 20 Nov 2026), 401 for a wrong token.
- **Never print the job without `--format`.** `create`, `update` and a plain `describe` print its headers, the token included. The first setup did, and the token was replaced the same day.

## The decision: Plan B now, Plan C later (head chef, 5 November 2026)

The head chef chose **Plan B, free with headroom**: stay on the free plan and read less, aiming at 12,000 to 20,000 reads on a normal day. **Plan C** (Plan B plus the pay as you go plan as a safety net) comes later, on the head chef's word. The four plans and every option, with what each saves, are on the head chef's page "Kitchen Book Read Budget"; this note keeps the same numbers so any session can carry on.

| Plan | What it is | Reads a normal day | Cost |
| --- | --- | --- | --- |
| A, free, tidied up | 1.1, 2.4 to 2.7, 4.1, 5.4, 6.2 | 35,000 to 50,000 | free, still near the limit on busy days |
| B, free with headroom (chosen 5 Nov 2026, kept in C) | A, plus 2.1 to 2.3 and 4.2 | 12,000 to 20,000 | free |
| **C, free with a safety net (chosen 13 Nov 2026)** | B, plus pay as you go with a budget alert, 4.3 and 7.3 | 12,000 to 20,000 | normally US$0; a day like 5 Nov a cent or two |
| D, just pay | pay as you go and 1.1 only | 60,000 to 100,000 | under US$0.50 a month now, growing, no cap |

## Every option

Saves: reads a day on a normal day. Head chef: changes how the book works for the team.

| # | Option | Saves | Risk | Status |
| --- | --- | --- | --- | --- |
| 1.1 | Release windows: ready pull requests merge only 15:00 to 16:30 and 22:30 to 09:30 (to midnight until 8 Nov 2026, to 02:30 until 15 Nov 2026); `urgent` merges when green (`docs/auto-merge.md`) | 5,000 to 15,000 on busy days | low | done 5 Nov |
| 1.2 | A screen left open takes an update nobody asked for at most once an hour | thousands on release days | low | done 5 Nov |
| 1.3 | Screens left open update only between services and overnight | 1,000 to 5,000 | low, head chef | not chosen |
| 1.4 | Personal phones keep a copy of the data (persistent cache) | 12,000 to 15,000 | high: reverses #387 and the private-data rule, head chef | not chosen |
| 2.1 | Day digests: the 03:00 job writes one record per past day with its prep and order lines (`digest/<day>`, `scripts/analysis.mjs`, `docs/admin-intelligence.md`); a past-day fix is caught by the day-named stamp (2.4) | makes 2.2 and 2.3 possible | medium | done 5 Nov (rules published 5 Nov 18:13, Publish rules run 228) |
| 2.2 | Prep and order list hints from the day digests instead of 14 days of lines (`loadPast()`, `loadOrdHist()`, `digestRead()`); the order rollover reads the last written day only (`ordRoll()`) | 20,000 to 35,000 | medium | done 6 Nov, #565 (`tests/past-digests.test.js`) |
| 2.3 | Admin reports and Proofreader from digests plus today's live lines (`loadStats()`, `loadOrdStats()`); Refresh reads the digests again | 10,000 to 30,000 on admin days | medium | done 6 Nov, #565 (`tests/past-digests.test.js`) |
| 2.4 | A past-day fix names its day (`markPast()`, `pastCheck()`): `pastEdit.pDays`, `pPrev`, `pFor` (and `oDays`, `oPrev`, `oFor`); a reader trusts the days only when `pFor` is the current `p` and `pPrev` is no newer than its copy, otherwise it reads every day as before | about 7,000, removes a 50,000 worst case | low | built with 2.2, 5 Nov |
| 2.5 | One date-range query instead of one per day | 1,000 to 3,000 | low | not needed once past days come from digests (2.1) |
| 2.6 | After an update nobody asked for, a report page reopens on the Inbox (the Dashboard until 8 Nov 2026; the same reads) (`startTab()` in `js/prep.js`, flag `lk.upd.auto` from `js/upkeep.js`) | 2,000 to 4,000 per laptop reload | low, head chef | done 5 Nov |
| 2.7 | Live lists restart only when access changed (`accessChanged()`); sections once a day (`loadSections()`, `lk.secs`); the functions list starts one listener, not two or three (`watch()` in `js/functions.js`); its 15-day bound left out (see below) | 2,000 to 4,000 | low to medium | built 7 Nov (`tests/live-lists.test.js`) |
| 2.8 | A shared tablet keeps the past-day hints through a lock | about 13,000 today, less after 2.2 | privacy, head chef | not chosen |
| 3.1 | Order the rule checks so most requests look up fewer records | 2,000 to 5,000 | medium | later |
| 3.2 | PIN sign-in as a claim on the account (a server function), so rules read no session records | 5,000 to 10,000 | medium to high, needs pay as you go | Plan C or later |
| 4.1 | Trim the nightly jobs: delete old analysis without reading it, skip days before the book started, recent learning claims only, one range query for the summaries | about 1,200 now | low | built 7 Nov: the first three (`scripts/analysis.mjs`, `scripts/nightly-learn.mjs`, `scripts/analysis-check.mjs`); the summaries' one range query left out (it needs a collection-group query on `lines` and its index in production, for about 40 reads a night) |
| 4.2 | Analysis and backup read only changed days, full run on Sundays | 1,700 now, 8,000 by January | medium | built 7 Nov: the analysis reads the last 14 days and the days a fix names, the rest taken as published (`REUSE_DAYS`, `scripts/analysis-check.mjs`); the backup takes the same older days from last night's encrypted file (`PREV_BACKUP`, `scripts/backup-reuse-check.mjs`); every day on Sundays; past wastage fixes name their days too (`wDays`, 7 Nov 2026) |
| 4.3 | Firestore's own scheduled backups (storage, no reads) replace the read-heavy nightly backup; keep a weekly encrypted copy | 2,500 to 4,000 | medium, head chef, needs pay as you go | Google's backups on for Leichhardt since 20 Nov 2026 (daily 7 days, Sundays 14 weeks); the encrypted backup stays nightly for every venue (head chef, 20 Nov 2026) |
| 5.1 | Visits counted once a day; adds and ticks counted nightly | about 300 writes | low | not chosen |
| 5.2 | Stop indexing free-text fields | stored size down 50 to 70% | medium | later |
| 5.3 | Keep 13 months of lines, older ones as monthly digests | keeps storage flat | medium, head chef | later |
| 5.4 | Move PIN refuses a copy past a day's free limit, or copies recent days only | prevents a whole-day outage | low | built 7 Nov: reads everything first, refuses past 15,000 records or 20,000 reads with nothing written, keeps the refusal 7 days (`movePin()`, `tests/move-pin-guard.test.js`); copying recent days only was not built (it would hide old wastage history, a head chef call) |
| 6.1 | A twice-daily check of the real read count warns before the limit (needs Monitoring Viewer on the service account) | warning | low | later |
| 6.2 | The read-budget test bills the rules' reads, the Proofreader and Manage functions | stops it creeping back | low | built 7 Nov (`__fake.ruleBill`, `tests/read-budget.test.js`) |
| 6.3 | The pages say when the reads are used up and when they come back | | | done 5 Nov |
| 7.1 | Cut-off push schedule off the busy minutes | some missed pushes | low | until Plan C |
| 7.2 | A free outside timer starts the push job every 10 minutes | most missed pushes | medium (a token outside GitHub) | not chosen |
| 7.3 | Google's own scheduler runs the push job | all missed pushes | low, needs pay as you go | Running since 20 Nov 2026 (The push timer, above) |

Build order for Plan B: 1.1 and 2.6 (done 5 Nov), then 2.1 with 2.4 (one rules change: the digests and day-named stamps), then 2.2 and 2.3, then 2.7, 5.4 and 6.2, then 4.1 and 4.2. 2.2 and 2.3 measured on the stand-in (`tests/read-budget.test.js`, a week of history with the nightly summaries): a staff phone's first open of the day (prep, orders, wastage, transfers) from 284 reads to 79, and the admin panel's past prep and order lines from 257 reads to 60 (the index and 59 digests). With this kitchen's real numbers (50 prep and 20 order lines a day) that is about 1,200 down to about 90 per phone per first open, and 3,600 down to about 100 per admin open. 2.7 measured on the stand-in with a 40-line day and 12 sections (`tests/live-lists.test.js`): the admin unlock read today's prep list twice (92 reads) and the sections twice (24), because the owner grant on top of the head chef's PIN started every live list again; now once each (46 and 12). A line added under a section on another phone cost every open phone a read; now none, and a reload the same day reads no sections. With this kitchen's numbers (50 lines a day, about 15 sections, the admin device reloaded 10 to 30 times a day and 3 or 4 phones open) that is about 1,500 to 3,000 reads a day. The functions list: asked for again while the Firebase files loaded (an access change and its event, a sign-in), `watch()` started a listener each time and could stop only the last, so on every open two or three listeners read every booking ahead and kept reading every change to one, on every device with the book open. Now one (`tests/live-lists.test.js`: 3 starts and 36 reads for 12 bookings before, 1 and 12 now; a booking changed on another phone 3 reads before, 1 now). Its 15-day bound is left out: the listener starts only on a reload or a new kitchen day, and the function sheet, its print copy, `#/fn/<id>` and Manage functions find a booking in it by id, so a bound needs a second read for those. It saves about 1 read per booking more than 15 days ahead per reload. Look again if the Firebase console shows `functions` among the top readers.

5.4 and 6.2 measured. Move PIN read about 2,000 records' worth of empty days before it had copied anything and wrote as it read, so a book of 20,000 records would have used the day's free writes. It now reads first and writes nothing past the caps (`tests/move-pin-guard.test.js`: 10 of 17 checks fail on the old code). With the rules' own lookups counted (6.2: about 4 records per request from a phone with a session), they are a large share of every open: 264 of 923 reads on a staff phone's first open, 612 of 1,238 on the admin's, 124 of 203 with the digests. That is what 3.1 and 3.2 would cut. Check the real read count in the Firebase console (Firestore, Usage) after each step and note it here.

Prices (US dollars, checked 5 Nov 2026): reads past the free 50,000 a day cost $0.03 per 100,000; scheduled backups are billed for storage (about $0.000041 per GiB a day), not reads; each record the security rules look up is a billed read, once per request. Budget alerts warn; they do not stop spending. Sources: cloud.google.com/firestore/pricing, firebase.google.com/docs/firestore/pricing, firebase.google.com/docs/firestore/backups.

Also found and fixed (7 Nov): Manage functions (`#/functions`, `loadList()` in `js/fnedit.js`) read every booking again, up to 400, on each functions event while it was open: a change to `config/main`, a booking changed on any phone, coming back to the app, the signal coming or going. A laptop left on it read the whole list tens of times a day. Now `changed()` lays the live list over it (`LK_FN.live()`: today and later, deleted ones included), with no reads. The whole list is read on open, on Read again, at a change once it is 30 minutes old, and when a booking from today on leaves the live list (deleted, or moved into the past). Measured with 12 bookings ahead (`tests/live-lists.test.js`): a booking changed and one added cost 4 reads of the whole list before, none now; a deletion 6, now 1; a settings change and a return to the app 3, now none.

Also found: the cut-off push schedule mostly does not run on GitHub (64 runs in 13 days instead of about 1,900), so reminder pushes are often late or missing (7.1 to 7.3).

To measure again: `tests/read-budget.test.js` and the stand-in's `__fake.bill` (each billed read with its path). The biggest call sites: `loadPast()`, `loadOrdHist()`, `loadStats()`, `loadOrdStats()`, `markPast()` and `pastCheck()`, `accessChanged()` and `clearPrivateCache()` in `js/prep.js`; the functions listener in `js/functions.js`; `scripts/nightly-backup.mjs`, `scripts/analysis.mjs` and `scripts/nightly-learn.mjs`.
