# The hotel's events in the kitchen book: council round 1 (10 Dec 2026)

**Status: chosen 13 Dec 2026 (owner): F2 with front of house seeing events, 14 days by default, and one Events card across the top of a page called Functions and events. Being built.**

## Owner's answers (10 Dec 2026)

- **Ticketed Events: hold for now.** What's On and the event pages only, until the hotel's own Ticketed Events page shows gigs again. *Lifted 14 Dec 2026 (owner): the ticketed shows and their acts are read each night, see [Ticketed shows and their acts](#ticketed-shows-and-their-acts-owner-14-dec-2026).*
- **The kitchen roster is written a week ahead** (in Humanforce). So events must show a week ahead where the chefs plan, not only on the day.
- **Next ask:** see how events, and the kind of event (concert, bingo, comedy and so on), change the kitchen's numbers from KBSnap. So round 2 also gives each event a kind, and the events are kept by day from the start, because past dated events drop off the hotel's site. The cover numbers path is the [cover stats](../cover-stats-options/brief.md) stage 2.

The [proposal](proposal.md), the [evidence packet](packet.md) and today's [pictures](today/) (Home, the chef panel and Today's team, Implemented app on the click-test stand-in, synthetic data, made by [today.cjs](today.cjs)). Role-based analysis by five fresh reviewers, not research with staff.

## What was asked (owner, 10 Dec 2026)

The hotel's events in the kitchen book before any front of house work, mainly for rostering. Read the What's On page, and the Ticketed Events page in a browser the way a visitor does (owner's choice, 10 Dec 2026).

## Verdict: Build smaller (5 of 5)

| Reviewer | Verdict | Main point |
| --- | --- | --- |
| Cook mid-service | Build smaller | Useful at 14:00, not at 19:30: Parmi Thursday changes what I prep, Leichhardt Live at 21:00 when I want my break. Keep it off Prep, recipe cards and the functions strip (the 19 Nov miss left one Prep line on a phone). Cooks: one quiet line in On today on Home, tonight's kitchen events only. |
| Head chef | Build smaller | Most of the list is weekly and already known; about three dated events a month. Read the website once to fill the list, then the chef owns it: Add, Change, Hide on Today's team's week, each named and undoable (Todoist's quick add, which the proposal left out). Drop the ticketed read for now. |
| Skeptic | Build smaller | The owner's call stands; the scope does not. Who works is set in Humanforce before Today's team, so events there may come too late for rostering (Not evidenced). Show dated events, with a cheap Hide, on Today's team's week; leave Home alone; no browser. |
| New starter | Build smaller | "Tradie Club" and "Leichhardt Live" say nothing to a new cook. Start each line with what it means for the kitchen ("Food special", "Pub night") so it is not mistaken for a function. "When not read" and "Time to come" read wrong: say "Day not on the website", "Time not on the website". Chefs first, not Home yet. |
| Keeper of the book | Build smaller | The read is nearly free: `summary/{id}` is already readable by the kitchen and written only by the server key (firestore.rules, `match /kitchens/KITCHEN_PIN/summary/{id}`), and `dayCache()` with `loadWSum()` is the pattern, so no new read rule. A Hide is a phone write: its own rule, its own record the nightly job never rewrites. The browser is all cost while the page is empty: own job and timeout if kept. |

**Disagreement:** where cooks see it. The cook wants one quiet line on Home for tonight; the new starter and the skeptic want chefs only for now. How much the chef owns: the head chef wants Add, Change and Hide; the skeptic and keeper want Hide only, for the rules room (about 26,000 bytes left).

## What to cut (common ground)

1. **What's On and the event pages only, with a plain read.** The Ticketed Events page waits until the hotel's own page shows gigs again (head chef, skeptic, keeper). This departs from the owner's choice of 10 Dec: the owner's call. (Ticketed shows added 14 Dec 2026, owner: see the last section.)
2. **Where the chefs plan first:** Today's team, the day and its week. Not on Prep, recipe cards or the functions strip (all five). Home for cooks is a round 2 choice.
3. **Kitchen meaning first:** each line says what it is for the kitchen from the group it sits in ("Food special", "Pub night"), then the hotel's name and the time in 24-hour. Never looks like a function or a job to tick.
4. **The record:** `summary/events`, written by a nightly job in its own step with its own timeout; a `day` field; the phones keep it for the day with `dayCache()`, even when it is old, so a failed night does not make every device read again on every load.
5. **Plain words:** "Day not on the website", "Time not on the website", "Couldn't read the hotel's website last night: showing Tuesday's list".
6. **Hide (at least):** a chef hides an event that is not kitchen work, in its own record the server never rewrites, keyed by a stable id, named, attributed and undoable; hidden events stay in a fold. Whether chefs also add and change events is round 2.

## Leading break-it findings

| Scenario | Expected | Hypothesis | Evidence | Smallest check | Disposition |
| --- | --- | --- | --- | --- | --- |
| The hotel's ticketed search answers "not found" and the page says "no events scheduled" | "Ticketed gigs not read", last good list kept | A read that "worked" saves an empty list | Seen live by the lead on 10 Dec 2026 (the 404 and the sentence); the save is Risk / Not evidenced | A server-script check with that page saved as a fixture | Ticketed read deferred (cut 1); the check is needed if it comes back |
| A December read of "Friday 1st January", or the 03:00 run on 1 Jan | The right year | The year taken from the runner's UTC date, or a weekday that does not match | Risk / Not evidenced | Use the nightly jobs' Queensland day helper; a node check with 24 Dec, 31 Dec and 1 Jan under `TZ=UTC`; a weekday that does not match the date is "Day not on the website" | Required before build |
| The Strand venue runs the same job | Nothing written | `venues/*.json` has no events address, so Leichhardt's site lands in the Strand's book | Read in source (keeper); Risk / Not evidenced | A venue file field for the events address; a check that a venue without one writes nothing | Required before build |
| A chef hides an event; the next night's read, or the hotel renames it | It stays hidden | The nightly rewrite or a changed link brings it back | Risk / Not evidenced | Hide in its own record, a stable id; a rules emulator check for every role | Required before build |
| Events on Today's team come after the roster is set | The busy night is seen while rostering | Humanforce sets who works first | Skeptic, from `docs/todays-team-options/brief.md`; Not evidenced | Ask the owner when and how far ahead the kitchen roster is written | Question for the owner |

## Chef first

- **Fix where you see it:** Hide where it shows, in the chef's role (all five). Correcting a day or a time is the website's, unless round 2 gives chefs Change.
- **Plain words:** kitchen meaning first; "not on the website" wording; no "scraper", "sync" or "feed".
- **Upload what they have:** nothing to type or upload.

## Evidence and contract fit

Contract fit: the read path **Works** if it reuses `summary/{id}` and `dayCache()` (keeper, read in source); the hide write and the browser departure **Need work**; placement, taps and lines **Not evidenced** (no design). The pictures are a baseline only; the cook's Home pictures show the "Your section today" sheet over Home, and Today's team shows a saved day whose rows the fixture did not fill ("Who's working?"), not an unset day as the packet first said.

Before any release: 390, 768 and 1920 x 1080 on a busy day with events on screen, a stale-list line and a hidden event; `tests/read-budget.test.js` and `tests/safe-text.test.js` lines (`esc()`, links checked as https on the hotel's own site); the rules emulator for Hide; the rules size check.

## Next

1. Answered by the owner (above).
2. Round 2: a design frame and three designs for where events show (Today's team, and whether cooks see a line on Home), with Hide or a chef-owned list, scored by seven reviewers.
3. The KBSnap side of the cover numbers (a copy of each night's report with the venue in it, to the book's own mailbox) is planned with the owner outside this brief; the book's side gets its own branch.

# Round 2: where the hotel's events show (10 Dec 2026)

**Status: scored. Recommendation: the mix (M), led by A.**

## Design frame (UI and UX designer)

- **Must stay visible:** the planned day's events, one line each, time first, above who is working. The week sits behind the date line, and the date line says what is inside when it matters (for example "NYE Thu 31").
- **Cooks:** one quiet line on Home on a day with an event, nothing on a day without.
- **Loudness:** nothing here earns loud. Missing a weekly special costs nothing; the most it costs is a short dinner for a one-off outside the usual services (Breakfast with Santa at 08:00), which earns a bold time at most.
- **Empty and failed:** "No events on the hotel's website this week" is not the same as "Couldn't read the hotel's website last night"; the second says so with the day of the last good read.
- **Fiftieth use:** weekly repeats become wallpaper; a stale line looks current; a wrong kind spoils the KBSnap comparison later.

## The three designs

Each is laid over today's book on the click-test stand-in by [study.cjs](study.cjs) ([designs/](designs/)), synthetic week from the real What's On (7 to 13 December, one-off Sun 20), Thursday 10 December 14:00, Sam the sous chef planning; Ann the cook on Home. **Preview** measurements, not the implemented app. Pictures: [previews/](previews/) (`today/`, `a/`, `b/`, `c/`), numbers in [study.json](previews/study.json).

- **A, On the day.** An "At the hotel today" section under the date line: each event one line, time first ("All day" for a food special), with Hide on the line. The week strip (the date chip) gets one word under each day ("Trivia 18:30", "Live 21:00", "Special"). Hidden events wait in a fold at the bottom ("1 hidden event"). Home: one quiet line at the top of "With you today".
- **B, The week at the hotel.** One closed fold under the date line: "At the hotel this week · 7 events · one-off Sun 20". Open, it lists Monday to Sunday, one-offs bold. Tapping an event opens a sheet (a new pop-up on a service page: the head chef's OK) with its kind as chips, Change time, Hide this week, Hide every week. Home: a row in "Your day" ("At the hotel today · All day").
- **C, Only what is different.** One quiet line for the usual week ("Usual this week: Steak and Trivia Tue, Wings Wed ... See them"). A one-off gets its own block on its day, with its kind, Change kind and "Not kitchen work". Home shows a line only on a one-off day.

## Measured (Preview, 390 x 844 unless said)

| | Today | A | B | C |
| --- | --- | --- | --- | --- |
| Add staff starts (px from top) | 239 | 380 | 301 | 371 (469 on a one-off day) |
| First person row starts | 460 | 602 | 523 | 592 (691) |
| Person rows seen without scrolling, 390 | 2 | 1 | 1 | 1 |
| Rows seen, 768 / 1920 | 3 / 3 | 3 / 3 | 3 / 3 | 3 / 3 |
| First row, 1920 | 407 | 547 | 467 | 502 |
| Week open (date chip): first row, rows seen | 592, 1 | 762, 0 | 1226, 0 (fold open too) | 724, 1 |
| Home, cook: "Prep by section" starts | 555 | 593 | 626 | 555 (615 on a one-off day) |
| Taps: see today's events (chef) | none | 0 | 1 (open the fold) | 0 one-off, 1 usual (See them) |
| Taps: see the week | none | 1 (date chip) | 1 (fold) | 1 (See them) |
| Taps: hide one event | none | 1 (Hide) | 3 (fold, event, Hide, then Done) | 1 one-off (Not kitchen work); usual via See them |
| Taps: Add staff (main job) | 1 | 1 | 1 | 1 |
| New pop-up on a service page | no | no | yes (event sheet) | no |
| Sideways scroll at any width | no | no | no | no |

Every design costs one person row on a 390 phone with the date line closed; Add staff stays one tap. B costs least height closed (62 px) but most taps; A costs most height (141 px) and fewest taps; C sits between, and only grows on a one-off day.

## Scores (1 to 10, higher is better)

Seven fresh reviewers saw every design, the frame, the packet, the code and the pictures. Role-based analysis of Preview stills, not research with staff.

| Reviewer | A | B | C | Their pick |
| --- | --- | --- | --- | --- |
| Cook mid-service | 7 | 4 | 6 | Mix led by A |
| Head chef | 7 | 4 | 6 | Mix led by A |
| Skeptic | 5 | 3 | 6 | Mix led by C |
| New starter | 7 | 5 | 4 | Mix led by A |
| Keeper of the book | 7 | 4 | 5 | Mix led by A |
| Kitchen screen designer | 7 | 4 | 6 | Mix led by A |
| UI and UX designer | 7 | 4 | 6 | Mix led by A |
| **Average** | **6.7** | **4.0** | **5.6** | 6 of 7 for an A-led mix, 7 of 7 for a mix |

All seven: the designs differ in structure, not only in look.

**Where they agree.** A's day lines and the words under each day in the week strip (the week ahead where the roster is planned, no extra tap). The kind must be on every line and changeable there, because the covers comparison needs it; B is the only design that drew it, and its sheet is the wrong place (service rule 2, 3 taps to hide). No event on the charcoal Your day board as a row as loud as Your section (B), and none in the sage On with you card (A and C: a people surface). C's bold time for a one-off.

**Where they disagree.** Home for cooks: the cook wants a line on any event night during their shift, time first ("21:00 Live music"); the head chef, the skeptic and the UI and UX designer want Home only on a one-off day. The mix takes the one-off rule (quietest on the fiftieth use); a shift-time line is a later change if cooks ask. The skeptic would lead with C (usual events folded away); the others say C's "Usual this week" sentence hides the very nights the covers will compare and needs hand-written short names (Never guess).

## The mix (M)

[designs/m.js](designs/m.js), pictures in [previews/m/](previews/m/).

- **Today's team, under the date line:** a small "At the hotel" label, then each event one line: time first ("All day" for a food special), the name, its kind underneath in small words, then **Change** and **Hide**. No caps heading and no daily "read 03:00" line: the read line shows only when the list is old or the read failed.
- **Change** opens the kinds in place on that line (Food special, Live music, Trivia, Bingo, Comedy, Concert, Sport, Family event), with the words "Kind for Thu 10 Dec only". No sheet.
- **Week strip:** one word under each day with an event ("Trivia 18:30", "Live 21:00", "Special"), readable on the chosen day too.
- **A one-off:** its time on its own line, bold, then the name and "Family event · one-off".
- **Hidden:** a fold at the bottom, "Hidden at the hotel (1)", with Show again.
- **Home:** nothing on a usual day. On a one-off day, one small line on the Your day board: "08:00 to 10:00 Breakfast with Santa at the hotel".

| Measured (Preview, 390 x 844 unless said) | Today | A | B | C | M |
| --- | --- | --- | --- | --- | --- |
| Add staff starts | 239 | 380 | 301 | 371 | 315 |
| First person row | 460 | 602 | 523 | 592 | 537 |
| Person rows seen, 390 / 768 / 1920 | 2 / 3 / 3 | 1 / 3 / 3 | 1 / 3 / 3 | 1 / 3 / 3 | 1 / 3 / 3 |
| First row, 1920 | 407 | 547 | 467 | 502 | 484 |
| Week open: first row | 592 | 762 | 1226 | 724 | 697 |
| One-off day: first row | 460 | | | 691 | 566 |
| Home, cook: Prep by section, usual day / one-off day | 555 | 593 | 626 | 555 / 615 | 555 / 585 |
| Taps: see today / the week / hide / change kind | | 0 / 1 / 1 / none | 1 / 1 / 3 / 2 | 0 or 1 / 1 / 1 / 1 (one-off only) | 0 / 1 / 1 / 2 |
| New pop-up on a service page | | no | yes | no | no |

M costs one person row on a 390 phone (77 px, about half of A) and nothing at 768 or 1920. Add staff stays one tap. While a chef changes a kind, the kinds take the screen's room until they pick one (first row at 738).

## Contract fit

| Check | M | Evidence |
| --- | --- | --- |
| Surface purpose | Works | Quiet paper lines on the sage Today's team page; nothing on the sage On with you card; on Home a small line, not a row, on the charcoal live board |
| State meaning | Not evidenced | Saved, Hide's Undo, a kind change's feedback, old list and failed read are not drawn |
| Words without colour | Works | Kind in words; one-off in words and bold |
| Real contrast | Not evidenced | The selected-day strip word was invisible in A (ink on ink, reproduced by the skeptic); fixed in M with `color: inherit`, contrast to measure in the build |
| Service continuity | Works with a cost | One person row at 390, said and measured; no pop-up; Add staff one tap |

## Design references

| Principle | A | B | C | M |
| --- | --- | --- | --- | --- |
| Things 3: today apart from upcoming | Works | Needs work (week only) | Works | Works |
| Flighty: real times, now and next | Works | Works | Needs work (usual events in a sentence) | Works; the read line shows only when old |
| Todoist: known defaults, editable | Needs work (no kind) | Works, in a sheet | Needs work (one-offs only) | Works: kind shown, changed on the line |
| Headspace: words on actions | Needs work ("Hide" alone) | Works | Works ("Not kitchen work") | Needs work: Hide's reach goes in its answer ("hidden every week, Undo") |
| Linear: one fold style | Works | Needs work (underlined summary) | Works | Works (the page's own fold) |

## Break-it findings

| Scenario | Evidence | Disposition |
| --- | --- | --- |
| Selected day's strip word unreadable (ink on ink) | Reproduced, a/team-week-390.png | Fixed in M; measure contrast in the build |
| A rushed Hide removes Parmi on every device, every week | Risk | Hide answers with its reach and Undo; the hidden fold names it |
| Change kind on a Friday also changes Saturday and every Friday | Risk / Not evidenced | Per day correction, said in words ("for Thu 10 Dec only"); the nightly job keeps corrections by a stable id |
| A failed read looks like a quiet week | Risk / Not evidenced | Its own line: "Couldn't read the hotel's website last night. Last read Tue 8 Dec." |
| A phone opened between 00:00 and 03:00 keeps yesterday's list all day | Risk | Cache by when the record was read, not by the phone's day |
| Next week's plan is empty | Risk | The record holds at least 14 days ahead |
| Corrections and hides need a chef write; `summary` is admin only | Needs work | Their own small record, rules on the emulator for every role, about 26,000 bytes of rules left |

## Recommendation

**Build M**, the mix led by A. It shows the day and the week where the chefs roster, keeps each event's kind correct for the covers comparison without a sheet, keeps Home quiet except on a one-off day, and costs half of A's height. Main downside: one fewer person row on a 390 phone on every day with an event. Before release: the implemented app at 390, 768 and 1920 on a busy day, with an old list, a failed read, a hidden event, Undo and Extra large text; the read budget and safe text tests; the rules emulator for the chef's write.

For the head chef: B's sheet is not recommended, so no pop-up needs your OK. Your call is whether cooks also see a line on Home on event nights in their shift (the cook's ask), or only on one-off days (the mix).

# Design F: events read-only on Functions (owner, 13 Dec 2026)

**Asked by the owner after round 2:** merge events with functions. Events are read only, so they can sit with the functions and show well ahead, about two weeks, so the head chef remembers to roster for them. Drawn by [fnstudy.cjs](fnstudy.cjs) over the real Functions page (`#/fn`) with the busy synthetic week from the [day summary study](../fn-day-summary-options/study.cjs); [designs/f.js](designs/f.js); pictures in [previews/today-fn/](previews/today-fn/) and [previews/f/](previews/f/), numbers in [fn.json](previews/fn.json). **Preview**, Sunday 13 Dec 2026 14:00.

- **Functions, Today:** under Service view and Print prep sheet, a small "At the hotel" label and the day's events, time first ("All day" for a food special), the name, the kind in small words.
- **Upcoming (7 days, or 14 with the page's own Show the next 14 days):** the same lines under each function day's heading. A day with events and no function gets a short row of its own, in date order ("Fri 18 Dec · 21:00 Leichhardt Live · Live music"). A one-off's time and name are bold. Days with neither still fold into one grey line.
- **Read only:** no Change, no Hide, nothing a chef saves, so no new rules. The kind is the nightly read's suggestion from the name; a wrong one is corrected in the nightly read's word list. Entries that are not events (The Pass loyalty app) are left out by the nightly read.
- **Today's team:** only the word under each day in the week strip ("Trivia 18:30", "Live 21:00"), from design M, as the reminder where the roster is planned. No lines under the date, no Home line for cooks.
- **Not on** the dark functions strip at the top of Prep (round 1, all five), nor Home.

| Measured (Preview) | Functions today | F |
| --- | --- | --- |
| Page length, 390 / 768 / 1920 (screens) | 3.25 / 2.61 / 2.25 | 3.89 / 2.99 / 2.60 |
| Page length, 390, 14 days | 3.68 | 4.95 |
| Today's first function card starts, 390 / 1920 (px) | 610 / 646 | 706 / 701 |
| Event lines, 7 days / 14 days | | 9 / 16 |
| Taps: see the next 14 days of events (from Functions) | | 1 (Show the next 14 days) |
| Taps: a function's Service view or Print prep sheet | 1 | 1 |
| Chef saves, new rules | | none |
| Sideways scroll | no | no |

F costs about 100 px before today's first function card on a phone and lengthens the page by about two thirds of a screen for 7 days. Prep, Orders and Today's team rows are untouched (the strip words show only with the week open). Same nightly read and the same one read a day per device as M.

## F against M: seven scores (1 to 10, higher is better)

The same seven reviewers' roles, fresh agents, each given F, M, the packet, the code and the pictures, told to judge F on its merits (not because the owner proposed it, nor M because the council had). Role-based analysis of Preview stills.

| Reviewer | M | F | Their pick |
| --- | --- | --- | --- |
| Cook mid-service | 6 | 7 | F |
| Head chef | 6 | 7 | F, 14 days ahead by default |
| Skeptic | 6 | 7 | F, repaired |
| New starter | 6 | 7 | F, repaired |
| Keeper of the book | 6 | 7 | F, repaired |
| Kitchen screen designer | 6 | 7 | F, repaired |
| UI and UX designer | 6 | 7 | F, repaired |

All seven: F and M differ in structure. **Why F wins:** nothing to save, no chef write and no new rule for it (about 26,000 bytes of rules left); Today's team keeps its rows; Functions already splits today from the days ahead (Things 3) and has the two weeks. **What F loses:** Fix where you see it. A wrong kind or a stray entry is fixed in the nightly read's word list, not by the chef. All seven put the kind correction with the covers comparison (cover stats stage 2), where the kind first matters.

## Break-it findings (F)

| Scenario | Evidence | Disposition |
| --- | --- | --- |
| Names squeezed on a phone in events-only rows ("Leichhardt / Live") | Reproduced, f/ann-390-whole.png | Fixed in F2: one two-column line everywhere |
| A gig read as a booked function (the cards say "EVENT 17:30"; the label was hidden on events-only rows) | Risk | Fixed in F2: "At the hotel" on every group |
| A failed read looks like a quiet week, and "read 03:00 today" stays true-looking | Risk | Fixed in F2: the read time shows only when old or failed (f2-failed/) |
| A guessed kind spoils the covers comparison unseen | Risk | F2 shows "Kind to come" when the word list has no match |
| Today's first function card pushed 96 px down | Measured | Fixed in F2: a day's hotel lines go below its functions (first card 610 px, as today) |
| Front of house only staff (Fay) cannot read `summary`: the rules give it to kitchen readers only | Source review (keeper) | Owner's choice below; if yes, a narrow read rule for the events record, on the emulator, published before the code |
| The roster for next week is written midweek; the page shows 7 days unless Show the next 14 days is tapped | Risk (head chef) | Owner's choice below |

## The repaired F (F2)

[designs/f2.js](designs/f2.js), pictures in [previews/f2/](previews/f2/) and [previews/f2-failed/](previews/f2-failed/).

| Measured (Preview) | Functions today | F | F2 |
| --- | --- | --- | --- |
| Today's first function card, 390 / 1920 (px) | 610 / 646 | 706 / 701 | 610 / 646 |
| Page length, 390 / 768 / 1920 (screens) | 3.25 / 2.61 / 2.25 | 3.89 / 2.99 / 2.60 | 4.00 / 3.21 / 2.81 |
| Page length, 390, 14 days | 3.68 | 4.95 | 5.21 |
| Taps: Service view, Print prep sheet | 1 | 1 | 1 |
| Taps: two weeks of events | | 1 | 1 |
| Chef saves | | none | none |

On Today's team, the week strip words say "Live music 21:00", not "Live" (the new starter).

## Recommendation (13 Dec 2026)

**Build F2:** the hotel's events read-only on Functions, under each day's functions, labelled "At the hotel", two weeks ahead with the page's own button, "Kind to come" instead of a guess, the read time only when old or failed; and the week strip words on Today's team. Not on Prep, the functions strip or Home. Main downside: a chef cannot correct a kind or remove a stray entry on screen; that waits for the covers comparison. **For the owner:** (1) F2 or M; (2) should front of house only staff see the events too (a narrow read rule); (3) should Functions open on 14 days, or stay at 7 with the button.

## Chosen (owner, 13 Dec 2026)

**F2, with three changes:** front of house only staff see the events (a narrow read rule for the events record); Functions opens on 14 days; the page is called **Functions and events** and the events sit in **one card across the top**, labelled "Events at the hotel" with "Not functions: nothing to prep or send", instead of lines inside each day. Preview: [designs/f3.js](designs/f3.js), [previews/f3/](previews/f3/) and [previews/f3-failed/](previews/f3-failed/).

- The card lists this week's events (today and the next six days) and next week's behind a fold on a phone; on a wide screen the two weeks sit side by side.
- **Measured (Preview):** today's first function card and Service view start at 1215 px on a 390 phone (610 before), below the first screen; 1046 px on the 1920 front of house screen (646 before), Service view still in view. Page length at 390 with 14 days: 3.96 screens (3.68 before).
- From F2: "Kind to come", the read line only when old or failed, the week strip words on Today's team ("Live music 21:00").

## Built (13 Dec 2026)

- **The nightly read** (`scripts/events-core.mjs`, `scripts/nightly-events.mjs`), a step in Nightly learning for a venue whose file names an events page (`venues/leichhardt.json`, `events.page` and `events.skip`). It keeps each event's name, days, start time, a kind word and whether it is a one-off, for today and the next 20 days, in `summary/events`, and today's list by month in `summary/events-<yyyy-mm>`. Never a price or a description: a name or a when line with a $ is refused.
- **Days are never guessed.** They come from the line under the title only: "Every Friday & Saturday" repeats, "Sunday 20th December" is one day (its weekday has to fit the year), and "Starting 7th January...", "1 November - 31 December", "Exclusive Thursday Deals" and "Everyday discounts" give no days. A time comes from that line, or from the description when it names exactly one time (Leichhardt Live: 21:00); two times give none (Beer Garden Sessions: Fridays and Saturdays 17:00, Sundays 15:00, so no time). Weekly offers whose page says "unavailable on public holidays" skip Queensland's full public holidays (Boxing Day, New Year's Day, the 28 Dec holiday).
- **Skipped as not events for the kitchen** (the venue file, for the owner to check): The Pass loyalty app, Uni Club, Tradie Club, We Are Mobilise, No Set Spend on Sundays. Kids Eat Free stays (more kids' meals on Mondays and Tuesdays).
- **A failed read is never an empty list:** What's On down, linking to no events, or most event pages without a title and when line, keeps the last good days and sets `failedAt`; one bad page keeps its own last entries. The step never turns the night red.
- **The page:** Functions and events, 14 days, the Events at the hotel card on top. Front of house only staff read `summary/events` (rules); every other summary stays kitchen only. One read a day per phone (`lk.ev`). No record yet: no card. A failed read with nothing kept: one quiet line, never "Nothing on at the hotel".
- **Today's team:** one word and a time under each event night in the week strip ("Trivia 18:30", "Live 21:00", "Special" for a food special with no time).
- **Departure from the preview:** a row with no time leaves the time empty instead of "All day" (Beer Garden is not on all day; the book never claims a time it was not given). A one-off's end time goes on its small line ("Family · one-off · until 10:00").
- **On a phone with a function on today** (owner, 13 Dec 2026, after the first build): the card is one closed line, "Events at the hotel · Today: 18:30 Trivia Night +1", so Service view stays on the first screen (Implemented app, 390 x 844: Service view at 944 px with the card open, back on the first screen with it closed). A tap opens it in place. "Old list." starts the line when the list is from an earlier night. With no function today, and on the tablet and wider, the card is open. The skip list was checked by the owner.

## Smaller and flat (owner, 14 Dec 2026)

**Asked (owner, 14 Dec 2026):** "I think we need to build the events and functions events a bit smaller and style it more according to our guidelines." Read as both pieces on Functions and events: the Events at the hotel list and the function cards (whose small line starts "EVENT 13:45"). Not live: a draft pull request with the `hold` label until the owner says yes.

**Council: quick check.** It is a change on an existing page and adds no tab, button, pop-up or step. The lead answered the round 1, Chef first and Where it goes questions. Four fresh reviewers (Opus) then checked the build, each with one lens: the design guidelines; the service rules, devices and Chef first; a break-it pass that ran the click tests at 320 to 1920 px and at the largest text; and every other page that shares the function card's styles. This is role-based analysis on the click-test stand-in, not research with staff.

**What changes**
- **The events are a flat list, no box.** The dashed edge, the rounded corners and the paper fill go. A function is the raised card and an event is a flat row on the page, so the two are not taken for each other. The heading is the page's own section heading (`h3.fn-sec-h`, like Today and Upcoming functions) with "Not functions: nothing to prep or send" beside it. "From the hotel's website, read each night." sits at the heading line's end, the way "Up to date" sits on Today's. "the next 14 days" is off the heading: This week and Next week show the span.
- **Neutral grey week labels** (`.ev-wl`, one level under the heading) instead of orange: nothing in the list asks for action.
- **Tighter rows** (0.95rem, rules and space only). On a phone the columns are narrower, the names start in one straight column, and a kind moves down whole ("Food special", never "Food / special").
- **Both folds are the page's own fold** (`.tm-fold`): Next week, and the one closed line on a phone with a function on today. The closed line keeps its words and its single 44 px tap.
- **Function cards a little smaller:** the name 1.3rem (was 1.45rem), less padding, and the Cancel row tighter (the button stays 44 px). The small line keeps its time and its guest count whole (`.fn-nw`), so "guests" no longer sits alone on a line at 360 px or at large text.
- **One raised level:** each day keeps its quiet 2 px left edge at every width. The raised, bordered box it became from 768 px goes, so the raised function cards are no longer boxes inside a raised box.

**Measured (Implemented app, click-test stand-in, a busy synthetic week: two functions today, four more in the next 14 days, the hotel's usual week of events and one one-off; Ann at 390 and 768, Fay at 1920; old book `origin/main` 65a4add against this branch):**

| | Before | After |
| --- | --- | --- |
| Events at 390, no function today | 581 px | 426 px |
| Event rows on the first screen at 390, no function today | 6 | 9 |
| First function at 390, no function today | 995 px | 840 px |
| Events at 768 | 423 px | 346 px |
| Events at 1920 | 387 px | 302 px |
| Service view's foot at 768 x 1024, a function today | 1094 px, below the first screen | 1012 px, on it |
| Service view's foot at 1920 x 1080 (front of house), a function today | 1116 px, below the first screen | 1025 px, on it |
| Service view's foot at 390, a function today (closed line) | 700 px, on it | 705 px, on it |
| Whole page at 1920, a function today | 3182 px | 2927 px |
| Taps: open the closed line, or Next week | 1 | 1 |
| Sideways scroll, 320 to 1920 px, normal and largest text | none | none |

No visible lines are lost and no taps are added. The closed line is 50 px (was 46) because it now wears the shared fold.

**Where it goes:** inline, as before; nothing new over the list. The loudest thing stays the orange Service view (and New function for someone who may book). Events are ink and grey; an old list keeps its attention edge. **Chef first:** read only as before; the source line says where a wrong event comes from. **Reference fit:** Linear (one heading style for every section of the page), Things 3 (today's work raised, the hotel's list quiet), Headspace (short calm labels, each said once). **Contract fit:** one raised level (Depth levels); tokens only, no new colour; grey for ordinary information; Say it once; the shared fold; 44 px taps. The 13 Dec contract holds: 14 days, one closed line on a phone with a function today, open from 768 px, "Not functions: nothing to prep or send", Kind to come, the old-list and failed-read lines, never "Nothing on at the hotel", front of house sees it.

**Chosen by the owner, yes to all four** (14 Dec 2026: "yes to all four, take the hold off"; each changes an earlier chosen look):
1. The events lose the dashed edge chosen on 13 Dec. What tells them from functions now: flat rows against raised cards, and the words beside the heading.
2. Each day loses its raised box from 768 px (chosen 6 Dec, [day cards](../fn-day-summary-options/brief.md)). A day is grouped by its date, its left edge and space.
3. The week labels are grey, not orange.
4. "the next 14 days" is off the heading, and "From the hotel's website" moves to the heading line's end.

**Review findings and what was done:** the notes and comments described the old look and claimed an owner date (fixed: until the owner chose, this section, `docs/design-patterns.md` and the comments said proposed). One proof check could never fail (fixed: it awaits its answer). "Guests" still sat alone at 360 px and at large text (fixed with `.fn-nw`). Ragged names on a phone (fixed: one straight column, 20 px taller than ragged). Two folds built two ways and a skipped heading level in the opened closed line (fixed: both are `.tm-fold`; the labels are `h3` there). The Cancel row's button nearly touched its rule (fixed). Every other page that shares the card's styles (a function's own page, the service view, the booking list, Home, Orders, the printed sheets) was compared pixel for pixel and did not change.

**Not changed, for another day** (all four done the same day, below: [the rest](#smaller-and-flat-the-rest-14-dec-2026))**:** Cancel function on every card (a 54 px row with a red outline, as the head chef placed it); the word "Event" at the start of a function card's small line, beside "Events at the hotel"; older raw colours on the function pieces (`#3b3a36`, an undefined `--ink-soft`; no token has that value, so they move together, listed in [open work](../open-work.md) under Bringing the code in line); the failed-read line has no Try again.

**Said once:** opening the closed line on a phone hides its "Today: ..." words, since the first row below says the same (`.ev-short > details[open] > summary span`, checked in `tests/fn-events.test.js`).

**Checks:** `tests/fn-events.test.js` (the look: no box, the section heading, the grey label, the source line, a flat day with raised cards; each fails on the old code), `tests/design-patterns.test.js` (`ev-wl`, `ev-src`, `fn-nw`), the proof `tests/proofs/fn-events-smaller.proof.js` (14 checks, 10 fail on the old book).

## Smaller and flat: the rest (14 Dec 2026)

**Asked (owner, 14 Dec 2026):** "do all of them now please", for the four things left above. After the council's round 1: "take Cancel off the cards, keep Undo on the card". On the word: "yes to Starts, take the hold off".

**Council.** Cancel's place is a design choice, so it went to round 1 (five reviewers, Opus, each with the excerpts): the cook, the head chef, the skeptic, the new starter and the keeper. Four said Build, the skeptic Build smaller. All five favoured taking Cancel off the `#/fn` cards and keeping it last on the function's own page and on the booking list. The open point was whether the card keeps Undo cancel for its two minutes; most said yes. Round 2 was not run: the owner chose after round 1. The other three are fixes in the book's own contracts (Say it once, tokens only, the shared failed-read line) and got the quick check. This is role-based analysis on the click-test stand-in, not research with staff.

**Break-it findings and what was done**
- A wet thumb or a scroll on a shared section screen cancelled a booking at once, with no confirm, from any card. Fixed: Cancel is off the cards.
- Back to the list after a cancel left no Undo where the person looks. Fixed: Undo cancel shows on that card, for that person, for its two minutes, and only there.
- Click tests that cancelled from the cards would pass trivially once the button left. Fixed: the cancel journeys (`tests/function-cancel.test.js`, `tests/sweep-buttons.test.js`) start on the function's own page.

**What changes**
1. **Cancel off the cards (owner).** Cancel function stays last on the function's own page (`.fn-end`, with its line on what it does) and on the booking list. Undo cancel shows on the cancelled function's card (`.fn-card-actions`) for its two minutes, for the person who cancelled.
2. **"Starts" instead of "Event" (owner, 14 Dec 2026: "yes to Starts").** "Event 13:45" becomes "Starts 13:45" wherever it means the function's start time: the card's small line, the band, the strip, the function's own page and the booking list. "Event" then means only the hotel's events. The form's field and the printed sheet keep "Event start", where it is a field name.
3. **Try again on the events.** When the night's events cannot be read and the phone has no copy, the line is the book's shared failed-read line (`readErr()`): "Could not load the hotel's events." with Try again. One read per tap, only then, with "Loading the hotel's events." while it reads. An old list keeps its own line.
4. **The book's own colours.** The function pieces' raw `#3b3a36` and the undefined `--ink-soft` go: `--ink` for the lines that carry the work (times, platters, rounds, notes), `--muted` for the booking list's small line, like the card's. `tests/design-patterns.test.js` refuses either again.

**Measured (Implemented app, click-test stand-in, the busy synthetic week above; Bo, head chef; old book `origin/main` 04bc4f8 against this branch):**

| | Before | After |
| --- | --- | --- |
| A function card at 390, head chef | 161 to 232 px | 107 to 177 px |
| Cancel rows on the list (six functions) | 6, 55 px each, 330 px | none |
| A cancelled card, for the person who cancelled, for two minutes | Undo cancel in the same row | Undo cancel in the same row |
| Whole page at 390 / 768 / 1920 | 3030 / 3205 / 2816 px | 2702 / 2877 / 2598 px |
| A cook's card (Ann, 390) | 107 to 177 px | the same |

A head chef's card is now the size a cook's always was.

**Taps:** cancelling from the list is 2 taps (open the function, Cancel), was 1. Undo after a cancel is 1 tap, on the page or back on the list, as before. Try again is 1 tap, was a wait of up to 5 minutes. No visible line is lost and nothing new sits over a list.

**Checks:** `tests/functions-board.test.js` (no card has Cancel; after a cancel only that card has Undo, and it puts the function back), `tests/fn-events.test.js` (Try again in the shared line, one read per tap), `tests/design-patterns.test.js` (no `#3b3a36` or `--ink-soft`); each failed on the old code first. `tests/function-cancel.test.js` and `tests/sweep-buttons.test.js` cancel from the function's own page. The proof `tests/proofs/fn-tidy-rest.proof.js` (13 checks, 9 fail on the old book).

## Ticketed shows and their acts (owner, 14 Dec 2026)

**Asked:** "when we scrape the data for the events from What's On, can we find out the artists for live events?" **Answer, then "oh hell yes please".**

**What we found.** The hotel's What's On pages name no act: Beer Garden Sessions says "live acoustic sets", Leichhardt Live shows only a "Band" and a "DJ" slot. The Ticketed Events page fills its cards in the browser from its ticket seller's public event search. The page names that search, its public search key, its index and the venue. On 14 Dec 2026 it held 11 Leichhardt shows, each with its act (`Bands`), a support line (`SpecialGuests`), a start time, categories and cancelled or postponed flags.

**Built.** `scripts/events-core.mjs` (`ticketSearch()`, `ticketDays()`, `actLine()`) and `scripts/nightly-events.mjs` (`askTickets()`), with the page in `venues/leichhardt.json` (`events.ticketed`, same site as What's On, checked by `scripts/venues.cjs`).
- Each night the job reads the Ticketed Events page, finds the search on it, and asks it for this venue's shows. The key is read from the page each night: never in this repo, never printed in the log.
- Only the name, act, support line, start, categories, venue and the two flags are asked for. A price or description is never asked for or kept; a $ in a name or act is refused. A show at another venue is never kept, even if the search sends one.
- An entry is `{ id: 'oz-<show id>', n, a, t, e: '', k, one: true }`. The day and time are Queensland time from the show's start. The name drops the town and venue ("JEBEDIAH | ROCKHAMPTON | THE LEICHHARDT" is "JEBEDIAH"). The act line `a` is said after the name: "with Matt Smith (Thirsty Merc)". An act already in the name is not said twice, and a support line without "with" ("50th Anniversary Tour") is left out. The kind is Comedy from its category, Concert with a named act, else from the name.
- Cancelled and postponed shows are left out. A failed search, or one that suddenly answers no shows while last night had some to come, keeps last night's shows; the What's On list is read as usual either way (the Break-it row "a read that worked saves an empty list" above).
- On the card (`js/functions.js`, `evDay()` and `evRows()`) the act sits after the name in the normal text colour, before the grey kind line. No new tap, line or read: the same one record. Today's team's strip says "Concert 19:00".

**Council: quick check.** A small change on an existing card: no new tab, button, sheet or read. Taps: none added. Lines at 390 px: the usual week unchanged; a show with a long act wraps to two lines. Chef first: plain words, nothing to fix by hand (the hotel's own listing is the source). Loudest thing: unchanged (one-off names are bold). Reference fit: Airbnb (the job's time, place and who is on, together). Break-it: checked in `scripts/events-check.mjs` on the emulator (another venue, cancelled, prices, the UTC day before a Queensland 01:00 show, a failed or empty search).

**Window.** The job keeps 21 days and the card shows 14, so a show appears about two weeks out. On 14 Dec 2026 only the 31 Dec party was inside, with no act named; the first act (28 Jan) shows from about 14 Jan.

Proof: `tests/proofs/events-acts.proof.js`. Checks: `scripts/events-check.mjs`, `tests/fn-events.test.js`, `tests/safe-text.test.js`.

## The shows' own read time (owner, 17 Dec 2026)

Found by the [show nights](../show-nights-options/brief.md) council: a night the ticket search failed, or suddenly answered no shows, but What's On was read, the job kept last night's shows and still wrote `okAt: now`, `failedAt: 0`, so the card looked up to date. The owner said fix it.

- **The night job** (`scripts/nightly-events.mjs`) keeps `tixOkAt` (the last time the search answered) and `tixFailedAt` (a night it did not), only for a venue with a ticketed page. A night What's On fails keeps both as they were. `okAt` and `failedAt` stay What's On's.
- **The card** (`evHTML()`, `js/functions.js`): when `tixFailedAt` is later than `tixOkAt` and the list is not already old, one line in the old-list place: "Couldn't read the hotel's ticketed shows last night. The shows below are from Tue 15 Dec." The source line stays (What's On was read). On a phone with a function today, the closed line starts "Old shows." Said once.
- **Old phones** ignore the two fields; a copy saved today before the update shows no line until tomorrow.

Checks: `scripts/events-check.mjs` (a failed and an empty search mark it, a good one clears it, a failed What's On keeps it, a venue with no ticketed page has none), `tests/fn-events.test.js`. Proof: `tests/proofs/shows-read.proof.js`. Both new checks failed on the old code first.

