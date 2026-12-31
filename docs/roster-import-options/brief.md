# Fill Today's team from the Humanforce roster

14 November 2026, Queensland. Head chef request: fill Today's team from the Humanforce Weekly Department Roster Report (CSV export) while a read-only Humanforce API key is requested from Australian Venue Co IT. [Proposal](proposal.md), [evidence packet](evidence-packet.md). Role-based analysis, not research with staff.

**Status: the combined design chosen 14 November 2026. Steps 1 to 3 merged in #699 (live 14 November 2026). Step 4 (name links for nicknames) built and tested, rules first. The week-to-week measurement waits for a second roster.**

## Head chef answers after round 1 (14 November 2026)

1. Go on to designs, and measure the week-to-week change when a second week's roster is available (privately, never in the repo).
2. **Unmatched roster names are listed on a card with a link to Manage staff.** The import never adds people.
3. **Every book service a roster shift touches** is filled (the head chef's original rule stands; the Cook's leave-unticked option was declined). Since 15 November 2026 a shift set to hide on Today's team until someone is on it is never filled ([occasional shifts](../occasional-shifts-options/brief.md)). Since 16 November 2026 (head chef, [time line brief](../team-order-clear-options/brief.md)) each service gets **its own part** of the roster time: with All day dining 15:00 to 17:00, a 10:00 to 21:00 shift is Lunch 10:00 to 15:00, All day dining 15:00 to 17:00 and Dinner 17:00 to 21:00 (`plan()` adds `day`, the whole time, to show once), and a day saved with nobody on counts as empty.
4. **No wages processed.** The import takes the CSV and wipes every money cell in memory before anything else reads the file. The Excel export (no wage figures, real dates) was offered and declined. The downloaded file itself stays on the device; where the import may run was not answered and stays open.

## Round 1

**Verdict: Build smaller, 4 of 5.** Five fresh agents reviewed the proposal, the evidence packet and the stand-in screenshots at 390 and 1280 px (source commit `main` at 5d92379).

| Reviewer | Verdict | Decisive point |
| --- | --- | --- |
| Cook mid-service | Build smaller | Gains only when Home and the break board are not blank. A wrong fill that gets saved shows on every phone. Show roster times on the review and leave part-shift overlaps unticked. |
| Head chef | Build smaller | Real but modest: two or three chefs, once a week. Fill only empty future days, exact given-name matches and clear overlaps; everything else on one card. Put it inside Copy a day. |
| Skeptic | **Don't build (yet)** | Copy last weekday already fills an empty day in about 5 taps with sections and breaks. Measure how much the roster changes week to week and how many days go unsaved first. |
| New starter | Build smaller | Seven days filled, one shown, seven Saves: easy to save today and think the week is done. Keep one list of the seven days with written status on screen. |
| Keeper of the book | Build smaller | Cheap in reads (none for the file), but the day of each shift rests on an undocumented format. Fail closed: fill nothing unless every check passes. |

**Disagreement.** The Skeptic would not build until the gap is measured: how much a real roster changes between consecutive weeks and how often days go unsaved. The other four accept the need but cut the scope.

### Correction to the baseline

The packet's 130 taps a week compared the import with entering a week through Who's working?. The planner already has **Copy last <weekday>** (`tmUseLast`, `js/prep.js`): it fills an empty day with last week's shifts, sections and breaks, about 5 taps a day (read from source, not counted on the stand-in), so about 35 a week plus edits for what changed. The fair baseline is Copy last weekday plus the roster's week-to-week changes. Not measured yet: the import's own taps (export, getting the file onto the phone, file picker, review, seven Saves), the real week-to-week change rate and how many days go unsaved.

### Cuts the four Build smaller reviewers agree on

1. **Fill only empty, future days that were read from the server**, the way Copy last weekday does. A day already planned, a past day, or a day whose read failed or is still checking is not changed, and says so.
2. **Keep the seven dated Saves.** No Save week. Keep one list of the week's seven days on screen with written status: Filled, not saved; Saved; Already planned, not changed; Past, not changed. Filled is not Saved (Duolingo; colour rule: sage never means Saved).
3. **No new button.** Put Fill from roster file inside the existing "Copy a day or spread breaks" fold, beside Copy last weekday (Linear: one place for planner actions).
4. **Fail closed.** Parse quoted CSV properly. Require the seven known day columns, seven consecutive Monday to Sunday dates, Leichhardt Hotel and the Food department, and consistent shift groups on every row. Anything else fills nothing and says why, without echoing a row (rows carry wages).
5. **Never guess a name** (Todoist). Fill only exact matches; every other roster name goes on one card for the chef.
6. **Show each person's roster time** beside the services it fills, so a part-shift overlap is visible before Save (Flighty: real times from the data).
7. Keep the reader and converter separate, so the Humanforce API answer can replace the file later.

### Proposed changes to head chef decisions (for the head chef)

- **Adding people from the file.** The head chef asked to offer adding unmatched people under their given name. The Skeptic and the Keeper advise against adding people from the import in the first version: a nickname already in the book ("Dan") becomes a duplicate person, given and family name order differs between cultures, and each new person opens a first-PIN window. An access consideration was raised and needs private follow-up before this step is built. Smaller option: list unmatched names on the card and link to Manage staff.
- **Which services a shift fills.** The head chef chose every book shift a roster shift covers. The Cook advises that a shift only partly on a service (for example 11:00 to 15:30 has 30 of All day dining's 120 minutes) be shown but left unticked for the chef to decide.
- **Where it may run.** The Keeper advises offering the import only on a personal device, because the downloaded file with wages stays on the device.

## Break-it findings (round 1)

| Scenario | Role and state | Expected | Hypothesis | Evidence | Smallest repair or check |
| --- | --- | --- | --- | --- | --- |
| Shifts land a day off | Sous chef imports a file with a split shift, second location, quoted comma or changed export | Nothing filled; a card says why | Days come only from line 1's joined column names, so one unexpected group moves later shifts and still looks plausible | Risk / Not evidenced (one export matched, 47 of 47 shifts) | Converter tests on a synthetic file for each shape; each must fill nothing |
| Wrong person by given name | The book's "Sam" is a nickname or a different person; or the roster person is function-only in the book (`tmPeople` leaves out role `fnc`, read in source) | A card asks; nothing guessed | Shifts on the wrong person's Home, or a duplicate person offered | Risk / Not evidenced | Exact matches only; chef confirms anything else; no automatic adding |
| Lost or stale week | Chef imports, saves two days, then the 04:00 refresh, an update or the shared lock clears memory; or Humanforce changes midweek | Unsaved days stay recoverable or clearly unsaved; a re-import never overwrites sections or breaks set since | Drafts are memory only (`tmPlan.days`); a re-import either skips filled days or wipes later edits | Risk / Not evidenced. Checked in source: `tmPlanEditable` allows only today or later after a successful read, and the rules refuse a save whose version is not the next one | Click test: import, save two days, reload, read the week strip; fake clock across midnight |

Private follow-up: an access consideration about adding staff from a file. Kept out of this public note.

## Not evidenced yet

The import's own tap count; the week-to-week change rate; how often days go unsaved; how a split shift, a multi-location report or a different Humanforce version exports; Home for a newly added person.

## Round 2: three designs

All three keep the head chef's answers and the agreed cuts: inside the existing "Copy a day or spread breaks" fold, CSV only, money cells wiped first, fail closed with nothing filled, empty future days only, exact names only, unmatched names on a card with Manage staff, every service a shift touches, sections from usual sections (as Who's working? does), no breaks from the file, one dated Save for each date. Previews: [index.html](index.html) ([A](a.html), [B](b.html), [C](c.html)). Synthetic: ten made-up roster people, eight made-up book staff (two roster names unmatched: a second Sam and a two-word given name), today Tuesday 17 November, Monday past, Wednesday already planned, five days to fill.

| | A, Fill and go | B, Check, then fill | C, The week list |
| --- | --- | --- | --- |
| Central idea | The file fills at once; a short card says what happened; the planner stays the place to check and save | Review the whole week before anything fills; choose the days | The week list becomes the place to check and save; no switching days |
| Sequence | Choose file, filled, then per day: pick date, check, Save | Choose file, review by day, tick days, Fill, then per day: pick date, check, Save | Choose file, filled, then per row: Open (optional), Save that date |
| Where the work is | Existing worksheet per day | New review list, then existing worksheet | New week list with Open and dated Save buttons |
| Roster time shown | In the worksheet rows of the filled day | In the review list for every person | In Open under each day |
| Disclosure | Result card only | Days fold open one at a time | Days open one at a time inside the list |

**Structural difference.** A and B differ in sequence (fill first versus review first) and hierarchy (status card versus full per-person review). A and C differ in navigation and layout (save through the date picker versus save from a list row). B and C differ in sequence, layout and where Save lives. None are colour or spacing variants.

### Measured on the previews

**Preview**, not the implemented app: schematic page (no break board, reminders or real worksheet controls), 390 x 844, fallback fonts, made-up data, scripted with Playwright on 14 November 2026. Taps include the phone's file picker, assumed 2 (open Downloads, pick the file); not measured on a real phone.

| Measure | Before: Copy last weekday | Before: Who's working? | A | B | C |
| --- | --- | --- | --- | --- | --- |
| Taps to fill and save the 5 empty days | about 25 (5 a day, from source) plus edits for roster changes | about 75 to 110 for these 5 days (13 to 24 a day) | **19** | **20** | **9** |
| Brings sections | Last week's | Usual | Usual | Usual | Usual |
| Brings breaks | Last week's | No | No | No | No |
| Shows roster times | No | No | In the day's rows | In the review | Under Open |
| Rows visible at 390 after reading the file (from the result's top to the Save band) | n/a | n/a | 7 day rows with status, 1 unmatched name | Unmatched card, 4 day headers, first open day's first people | 6 day rows with Open and Save |
| Page height after reading (preview) | n/a | n/a | 2154 px | 2102 px | 2348 px |
| Navigation levels added | 0 | 0 | 0 (inside the fold) | 1 review step | 0 (inside the fold) |
| Build size (estimate) | 0 | 0 | 2 pull requests (reader and converter; fill and card) | 3 (adds the review) | 2 to 3 (adds row Saves on the existing save path) |
| Relearning | None | None | Low | Medium | Low to medium (Save in two places) |
| New reads or rules | None | None | None | None | None |

All three need breaks set afterwards (Spread them, about 3 to 4 taps for each service, not counted). Copy last weekday brings last week's breaks.

### Contract fit (lead's reading, for the scorers to test)

| Check | A | B | C |
| --- | --- | --- | --- |
| One dated Save per date, no Save week | Works | Works | Works: each row Save names its date. Needs work: two Save controls show at once (row and band) |
| Filled is not Saved (words, not colour) | Works: "Filled, not saved" with a dot; Saved with a tick and time | Works | Works |
| People surface sage; attention orange with words; Saved green with words | Works on preview tokens; contrast Not evidenced | Same | Same; the orange row Save buttons add strong emphasis in a people book: Needs work |
| No new tab, bar button or pop-up | Works | Works (inline review, not a sheet) | Works |
| Never guess a name | Works | Works | Works |
| Fail closed, no row echoed | Works in preview (one failure card) | Same | Same |
| Past and planned days untouched, said in words | Works | Works | Works |
| Failure and loading states | Not evidenced beyond the refused file | Same | Same; a row Save failure is Not evidenced |

### Reference comparison

| Principle | A | B | C |
| --- | --- | --- | --- |
| Todoist: quick entry, known defaults visible and editable, never guess | Works: defaults land in the editable worksheet | Works: everything visible before filling; slower | Works; defaults visible only under Open |
| Airbnb: who, when, service and status together | Needs work: times only inside each day | Works: the review shows all of it | Needs work: counts in the row, detail under Open |
| Things 3: this week's plan distinct from today's live board | Works | Works | Works |
| Duolingo: honest feedback, filled is not Saved | Works | Works | Works; risk of saving unseen days from a summary |
| Linear: one place for planner actions | Works: Save stays where it is | Works | Needs work: Save in two places |
| Headspace: plain words | Works | Works | Works |
| Flighty: real times from the data, no stale status as live | Works: the card says when the roster was read | Same | Same |

### Break-it scenarios for the scorers

1. **Saving unseen days (C).** A sous chef taps five row Saves without opening a day. Expected: each Save names its date; nothing hides a wrong fill. Hypothesis: a day-shifted file would be saved five times in a few seconds. Mitigated only by fail-closed parsing. Evidence: Risk / Not evidenced.
2. **Saving one day and leaving (A, B).** A chef saves today and leaves the page. Expected: the four other filled days stay as Filled, not saved, and Update or handover warns. Hypothesis: memory drafts are lost on the 04:00 refresh. Evidence: Risk / Not evidenced; the existing dirty-date guard (`tmAnyDirty`) is read in source.
3. **A second import after edits.** The chef sets sections and breaks on Thursday (not saved), then chooses the file again. Expected: a day with a draft is not empty, so it is not changed. Evidence: Risk / Not evidenced in all three.

## Round 2 scores

Six fresh agents (the five council roles and the kitchen screen designer) scored A, B and C out of 10 from the brief, the packet and the preview screenshots. All six said the designs differ structurally.

| Reviewer | A | B | C | Recommends |
| --- | --- | --- | --- | --- |
| Cook mid-service | 7 | 6 | 4 | A, with "Breaks not set" on each day |
| Head chef | 7 | 5 | 4 | A + B's unmatched-first order + C's day-row jump; measure the change rate before going further |
| Skeptic | 6 | 4 | 5 | A, built only after the week-to-week change is measured; a two-way A + C rows mix might beat it |
| New starter | 7 | 5 | 6 | A with C's rows as the way to choose each day |
| Keeper of the book | 7 | 6 | 4 | A, reusing the week list's status words and reading the file's week first |
| Kitchen screen designer | 7 | 5 | 4 | A + C's tap-a-day jump, no Save on the row |
| **Total** | **41** | **31** | **27** | |

**Agreed weaknesses.** A: the day list could not be tapped; the fold sits far below the date picker in the real page. B: the review is a rubber stamp (days come ticked) and the chef checks each day twice; the Fill tick shares a row with the fold header. C: row Saves publish days nobody opened, two Saves show at once, Save sits 8 px from Open, Open is read only, and `teamSave` has one save slot, so row Saves need a second save path.

**Faults found in all three (fixed in the combined preview):**
- The unmatched card said "pair them, then choose the file again". Pairing does not exist, and a second import only fills empty days, so it led nowhere.
- A and B kept "Filled 5 days, not saved" and the orange edge after every day was saved (`filled()` ignored saved).
- "Does not check out" is an idiom a new starter may not know.
- White on `--accent` measured 3.54:1 by token calculation (16 px bold needs 4.5:1). The book's dark Save (`.btn.dark`, `--accent-ink`) is 5.05:1. Round action buttons broke `--r-act` (8 px rectangles do something).
- The "Sam K" rule depended on who was in that week's file. Match the book's names instead: the given name, or the given name plus the family initial, exactly one.
- Next week's file needs that week read from the server before filling (up to 7 reads, one bounded query).

**Value is still open.** Breaks are not in the file. Spread them adds about 45 to 60 taps a week (estimate, not counted), so the import can cost more than Copy last weekday (about 25 plus edits, breaks included) unless the roster changes a lot from week to week. Not measured yet: no second week's file.

## Mix of A, B and C

| Source and part | Take or reject | Principle | Kitchen benefit | Conflict or cost | Evidence |
| --- | --- | --- | --- | --- | --- |
| A: fill into the existing dated drafts, one Save band | Take | Linear | Save stays where it is; uses `tmPlan`, `teamSave`, `svButton` | Day switching | All six reviewers |
| A: result card with counts | Take, fixed | Duolingo | Says what was filled and what was not | Must update when days are saved | New starter, Skeptic |
| B: review step with Fill ticks | Reject | Todoist, Linear | None over the worksheet | A second review; rubber stamp | Five of six |
| B: unmatched names first, with their days and roster times | Take | Todoist, Airbnb | The chef sees who is missing before checking days | Pushes the day chips down | Head chef, New starter |
| C: Save on each row | Reject | Linear, Duolingo | Fewer taps | Saves unseen days; second save path | All six |
| C: tap a day to open that date | Take | Airbnb | Replaces the date picker trip | Scrolling back to the chips | Five of six |
| Cook: "Breaks not set" | Take | Flighty | Nobody saves a day and thinks breaks are done | One line | Cook |

**All three blended** loses: B's review-first sequence is the opposite of A's and C's fill-first, and C's row Saves duplicate the band. The two-way blend, A plus C's day jump plus B's unmatched-first order, keeps one sequence and one Save.

## Combined preview

[mix.html](mix.html), lead synthesis of the reviewers' suggestions. The page follows the real Today's team order at 390 px (date picker, break board, Add staff, the day's rows, Whole day review, then the folds). Today is Friday 13 November and the file is next week, so the preview shows "Checking 16 to 22 November..." first. Book status words (Draft, Saved), the book's `.btn` and `.btn.dark` Save, round day chips for choosing a day.

**Preview** measurements (390 x 844, made-up data, file picker assumed 2 taps), scripted 14 November 2026:

| Measure | Combined | A |
| --- | --- | --- |
| Taps to fill and save the empty days | **16 for 6 days** (2 a day + 4) | 19 for 5 days (3 a day + 4) |
| Scrolling back to the day chips after each Save | 232 px the first time, then 1,191 to 1,511 px | Not measured (date picker at the top) |
| Date picker instead of chips | 22 taps for 6 days, little scrolling | n/a |
| Day chips visible at the top of the result | 2 of 7 (the unmatched card comes first) | 7 day rows (not tappable) |
| Page height after reading | 2,630 px | 2,154 px (schematic) |

After the follow-up (below) the preview's matcher and Save band were corrected and remeasured: 16 taps for 6 days; scrolling back to the chips 275 px the first time, then 1,234 to 1,553 px; no chips show at the top of the result because the two cards come first; page height 2,672 px.

### Focused follow-up on the combined preview

Review status: lead synthesis, then a focused follow-up from the four reviewers whose findings it answers. **All four prefer it to plain A**, with conditions.

| Reviewer | Verdict on the mix | Condition or remaining issue |
| --- | --- | --- |
| New starter | Better than A | Say how many days are still drafts after a Save (fixed in the preview); the import still sits in the bottom fold; a chip can say Saved with no breaks; no chip state for a failed Save |
| Kitchen screen designer | Better than A; contrast and corners fixed (5.05:1 computed, not rendered) | The chips are a second date picker. Move between days with the week list and keep the chips as status only. Two orange-edged cards compete |
| Keeper of the book | Better than A, on one condition | Chips must call the existing day selection (`tmPlanSelect`) and use the week list's words, including Checking and Retry; otherwise drop them and use the date picker |
| Skeptic | Better than A once the naming rule is back | The matcher had dropped the head chef's rule 3 (reproduced, now fixed in the preview); Manage staff can invite a nickname duplicate; still not shown to beat Copy last weekday |

**Disagreement.** The screen designer would move between days only with the existing week list (22 taps, little scrolling) and keep the chips as a status line. The New starter, Keeper and Skeptic accept the chips as a jump if they reuse the planner's own selection and words.

### Break-it findings from the follow-up

| Scenario | Evidence | Disposition |
| --- | --- | --- |
| Two roster Sams land on the book's one "Sam" | **Reproduced** in the preview's matcher (node, made-up names) | Fixed in the preview: rule 3 restored and no two roster rows may land on one book person; checked in node with a one-Sam book. The converter needs the same test |
| Unsaved roster drafts hold the 04:00 refresh on a shared tablet for days (`tmAnyDirty` counts every date) | Risk / Not evidenced, read in source | Carry into the build: a fake-clock test past two 04:00s; a rule for old drafts may need the head chef |
| The shared idle lock or a refused week read leaves chips saying Draft | Risk / Not evidenced | Chips use the week list's Checking and Retry; click test for lock, unlock, chip and Save |
| The Manage staff detour loses the drafts or adds a nickname twice | Risk / Not evidenced (the preview button does nothing) | The card names the book name it looks for (in the preview); click test import, Manage staff, Back |
| Days saved without breaks show no break board | Risk / Not evidenced | Check Home and the break board on the stand-in for a day saved with no breaks |

## Recommendation

**Recommend the combined design: A's fill into the dated drafts and one Save band, plus C's tap-a-day chips, plus B's unmatched-first card**, with the fixes above: the head chef's naming rule against the book's names with no double landing, chips that call the planner's own day selection and words (Draft, Saved, Checking, Retry), "N days still drafts" after a Save, "Breaks are not set", and the exact name each unmatched person is looked for under.

It beats A because one tap takes the chef to the day's real rows with roster times, and the card says what is left; it beats B and C because it keeps one review (the worksheet) and one dated Save. Relevant principles: Airbnb (who, when and status together), Duolingo (Draft is never Saved, in words), Todoist (never guess a name).

**Main downside.** Breaks are still set by hand, and scrolling back to the chips after each Save costs about 1,200 to 1,550 px (Preview). Against Copy last weekday, which brings breaks, it may not save time unless the roster changes a lot week to week, which is still not measured.

**Build order.** 1: the reader and converter alone, with node tests (no screen change). Use it privately on two real weeks to measure the week-to-week change; stop if the weeks mostly match. 2: the fill, card and chips in Today's team, with the click tests above and a complete-app measurement at 390, 768 and 1280 px.

**Open for the head chef.** Choose the combined design, plain A, or stop. Whether the import may run on the shared tablet (the downloaded file keeps its wages). The file as a new data source is a change to the Team page C contract ("no new data source") and needs the head chef's OK. Chips as a jump or as status only.

## Chosen (14 November 2026)

The head chef chose **the combined design** (the recommendation) and **the reader first, then measure**. Asked where the import may run, the head chef answered: **only on the admin account, in the admin panel**. So the import is not offered in the sous chefs' Today's team or on the shared tablet; step 2 places the combined design's card and day chips in the admin panel and fills the planner's dated drafts there. The file as a new data source for Today's team is accepted by that choice.

## Step 1: the reader (built 14 November 2026)

`js/roster-import.js`, shared by the phone (`window.LK_ROSTER`) and node, loaded by nothing in the book yet (not in `SHELL`, no route). It:

- splits the CSV into cells and **blanks every money cell as each cell is finished**, before anything else reads it; returns only names, dates and times, never a cost, award role or hours;
- **fails closed**: the 37 fixed column names, the title, a Monday to Sunday week whose seven day labels line up, the location and department (Leichhardt Hotel, Food), every row's report cells the same, each shift group under one of the seven known day names in day order, exactly one time in the right cell, no shift that ends before it starts (since 6 Dec 2026 a finish by 06:00 is the next morning, a late close: see below), no person twice, and line 1's names used up exactly; a refusal names the line, never a cell;
- **checks each day's total hours**: the shifts on a day must add up to at least the report's total for that day (breaks only take hours away). This catches a shift that slipped to another valid day (council's leading finding); the totals are used for the check only;
- puts each shift on **every kitchen shift it touches** (`services()`), and matches names to the book (`match()`): the given name, the family initial when two in the file share a given name, exactly one book person, never two file people on one book person; `plan()` lists each day's people and services, the unmatched people with the name looked for and their shifts, and shifts outside every service.

Checks: `tests/roster-import.test.js`, 61 node checks on made-up rosters (reading, wiping money and roles, 22 refusals, services, names including the two-Sams case, the plan). The slipped-day check fails on the reader without the day-totals rule. Run privately against the owner's real export (kept out of the repo): 10 people and 47 shifts, identical to the same week's Excel export.

**Next:** the owner adds a second week's roster CSV to the Drive folder; the reader compares the two weeks privately (how many shifts change), and step 2 is built only if that is worth it against Copy last weekday.

## Step 2: the screen (built 14 November 2026)

No second roster existed yet, so the head chef chose to build the screen now and judge it on the next real roster (option 1 in chat, 14 November 2026).

**Where.** The admin panel's Team room gets a **Today's team** page after Manage staff. It is the same planner the chef panel embeds (`teamPageHTML()`, `teamHere()` now includes `adminPage('plan')`). The roster block shows only there, and only for the head chef's admin session (`tmRsOK()`: `S.level === 'owner'`, `ownerHere()`, `teamOK()`). Chefs' `#/team` and the chef panel never show it (checked for the head chef and a sous chef on `#/team`).

**One departure from the combined preview.** The preview put the tool inside the "Copy a day or spread breaks" fold. That fold remembers its open state per date, so after the import selects another date the result would have been hidden in a closed fold. The roster block has its own grid row below the fold instead (`.tm-roster`, `grid-area: roster`), always visible on the admin page. This also answers the New starter's follow-up point that the import was hidden in the fold. The test fails without the grid row (the block jumped above the day's rows).

**How it works.**
1. Choose roster file opens the device's file picker. The reader loads on that tap (`LK_APP.load('js/roster-import.js?v=1')`); a file over 1 MB is refused.
2. The reader wipes money cells as it splits the file and refuses anything that does not fit the report (step 1).
3. The planner selects the first day of the roster week from today on, and reads that week from the server (`tmPlanLoad(true)`). A read that cannot start, fails, or is dropped by a lock fills nothing and says so.
4. When the week answer comes (`tmRsWeekIn()`), each day that was read, has no saved plan, no draft and is not past is filled through `tmAddShift()` (usual sections, never a guessed one). Other days are named: already had a saved plan, already had a draft, is past, could not be checked.
5. The block says how many days were filled as drafts and how many are saved, that breaks are not set, the people not in the book with the name looked for and their shifts (Manage staff one tap away), shifts outside every service, and one chip per filled day with the week list's own word (`tmDayStatus()`: Draft, Saved, Not set, Retry, Checking).
6. A chip selects that date (`tmPlanSelect()`, as the week list does) and moves to the planner heading. Each row says "Roster 10:00 to 21:30". Save is the existing dated Save; its message adds how many roster days are still drafts.
7. Memory only: a handover clears it with the other drafts (`tmReset()`); a privacy lock keeps the drafts, as for any planner draft.

### Implemented app measurements (stand-in, 14 November 2026)

Admin session, 390 x 844, made-up fixture (four book people, a roster of five, Wednesday already saved), fallback fonts, file picker assumed 2 taps.

| Measure | Value |
| --- | --- |
| Taps to fill and save the 6 empty days | **15** (Choose 1, picker 2, then a chip and Save for each day) |
| Same with the date picker at the top instead of chips | 21 (3, then 2 taps and Save for each day), no scrolling back |
| Scrolling from a chip to that day's rows | 1,093 to 1,408 px (the preview measured 1,191 to 1,553) |
| Before: Copy last weekday for 6 days | about 30 taps (5 a day, from source) plus edits for roster changes, breaks included |
| Breaks after the import | not set; Spread them about 3 to 4 taps a service (not counted) |
| Reads for the import | 1 bounded week query (counted 1 in the stand-in; up to 7 documents) |

The chips save 6 taps over the date picker at the cost of scrolling; both work, as the screen designer's follow-up asked.

### After the tap

| Action | Immediate response | Acknowledgement and location | Failure and reversal |
| --- | --- | --- | --- |
| Choose roster file | The device's file picker | Button says Reading the file..., then Checking the week..., disabled | Cancel picks nothing and changes nothing |
| A file that does not fit | Red words in the block: This file cannot be used. Nothing was filled. and the reason (the line, never a cell) | Stays until another file is chosen | Nothing filled; choose another file |
| A file that fits | The block lists what was filled and what was not | Draft on each filled day's chip and in the week list | Each date's existing Refresh discards its draft after a second tap; nothing was saved |
| A day chip | That date is selected; the page moves to its heading | Rows with roster times; Save names the date | The week list or another chip selects another date |
| Save | Existing Saving, Saved with a tick and the dated message | Adds "N roster days are still drafts." | Existing refusal and retry keep the draft |

### Checks

- `tests/roster-import-ui.test.js` (31 checks): the admin Team room has Today's team; the block shows outside the fold and below the rows (fails without the grid row); one bounded week read; 6 days filled as drafts; Wednesday named and unchanged; unmatched people with the name looked for; breaks not set; Manage staff one tap away; no cost or award role anywhere on the page; six Draft chips; nothing saved by the import; a chip selects Thursday; Thursday's rows with roster times; Save writes exactly the services each shift touches, nobody unmatched; the band and chip follow the Save; other days stay drafts; no sideways scroll at 390 and 1280 px; a slipped file refused in words with nothing filled and no name or cost in the message; a name with quotes and & shown as plain text; no tool for the head chef or a sous chef on `#/team`.
- Existing suites run locally, all passing: design patterns, admin navigation and hidden pages, roles (666), page roles, every Today's team file (notebook, week, quick add, quiet, row service, person, save dates, selected day, picker context, glance, header dates, shift tabs, report truth, `todays-team`), Home staff-first and roster, safe text and the read budget.

### Still open

- **Value:** measure on the next real roster how much changed from the week before, and whether the import beat Copy last weekday once breaks are set.
- **04:00 refresh** (Keeper): unsaved planner drafts hold the 04:00 refresh and silent updates, as they already did for any planner draft; an import can leave up to seven. Not changed here; save or discard the roster days the same day. A rule for old drafts would be the head chef's call.
- **Home for a day saved without breaks**, the Manage staff detour with drafts open and a chip during a privacy lock: covered by existing planner behaviour, not exercised in a dedicated test.
- The downloaded CSV keeps its wage columns on the device; the import runs only on the head chef's admin session.

## Step 3: Save the filled days (built 14 November 2026)

The owner asked to "let the sous chef see the imported team as well and let him edit the breaks on the day". Saved days were already visible and editable for the sous chefs; only the unsaved drafts were not. Offered two options (one tap to save every filled day; show roster times to the sous chefs, which needs a rules change), the owner asked what made most sense and accepted the recommendation: the button now, roster times later if the sous chefs need them.

**Quick check (small change on the admin-only roster block, no new page, tab or pop-up).** Main task, fill and publish the week from the file: 15 taps before (a chip and Save for each of 6 days), **4 after** (Choose 1, picker 2, Save the 6 filled days 1); Implemented app, stand-in, 390 px. Contract fit: a departure from the week planning contract's "no ambiguous Save week", chosen by the head chef for the roster only. The button names the count ("Save the 6 filled days"), says it saves without breaks, and the block names every saved day after the write (Duolingo: Saved only after the server answers; Linear: one place). Break-it: saving days nobody opened (the council's C finding) is accepted by the head chef; the reader fails closed, names are never guessed, only empty days are filled, staff see only their own day, and the sous chef checks the day before setting breaks. A refused or failed batch saves none of the days and keeps every draft.

**How it works.** `tmRsSaveAll()` sends one `W()` batch: a `team/<day>` record for each filled day that is still a new draft (not past, read, no saved plan, someone on it), each with the next version exactly as its own Save sends it, so the rules check every day as usual; plus today's team stamp when today is one of them, and one follow-up stamp when the save is acknowledged after midnight for the new day (as `teamSave()`). The single-day Save waits while it runs. Uses the shared Save button (`svButton()`, form key `rs`): Saving..., then Saved with a tick; then "Saved 6 days at 14:00: Mon 16, Tue 17, ... The sous chefs see them in Today's team and set the breaks." A failure says "Not saved: none of the days were saved, and the drafts are kept." with Try again.

| Action | Immediate response | Acknowledgement | Failure and reversal |
| --- | --- | --- | --- |
| Save the N filled days | Saving..., the button and chips off | Saved with a tick, then the dated list of days saved; chips say Saved | Red words stay: none saved, drafts kept, Try again. A saved day is changed later by opening it and saving again |

**Checks** (`tests/roster-import-ui.test.js`, now 43): the button names the 6 days; a refused write saves none and offers Try again with every day still Draft; Try again saves all six, each `v: 1` with its services and no breaks; Wednesday unchanged; Monday holds every service each shift touches; the block says All 6 filled days are saved and what was saved; every chip says Saved; then a sous chef on `#/team` opens Monday, sees the imported team without the roster tool, spreads the Dinner breaks and saves `v: 2` with the team unchanged. Screenshots: `built-saveall-390.png`, `built-saved-390.png`.

## Step 4: name links for nicknames (built 14 November 2026)

After #699 merged, the owner found "a big problem, sometimes we're given nicknames": a person in the book as "Kuschi" is on the roster under their full name, so the given-name rule never finds them. Offered three places to keep links (a private admin record; the staff list, which every kitchen phone reads; this device only), the owner chose the recommended private admin record.

**Quick check (small change on the admin-only roster block, plus one admin-only record).** No new page, tab or pop-up. Main task, linking a nickname: choose the person, Link (2 taps), once per person ever; every later roster then needs no taps for them. Contract fit: never guess (a link is the head chef's explicit choice; a person in the book with a link is found only through it); who sees what is locked in the rules, not only hidden. Break-it: links that cannot be read fill nothing (else a nickname could fall back to a given name and land on the wrong person); two roster names linked to one person are both listed; a link to someone taken off the staff list is ignored; an old cached reader without links refuses to run (`api: 2`).

**Data and rules.** `config/rosterLinks { links: [{ name, id }], upd, by }`, at most 80 links. Rules: `get`, `delete`, `create` and `update` only for `isAdmin()`, `list` never; only those three keys, `links` a list of at most 80. Looser for the admin only (a new record), so the rules are published before the code. Emulator: `tests/rules/client-shapes.test.mjs` rows for the read and the write (admin devices only, every other sign-in refused) and two refused shapes (another field; 81 links); `tests/rules/access.test.mjs` adds it to the private matrix (232 checks pass).

**How it works.**
1. Choose roster file now also reads the links (1 read). A read that fails, or answers only from the device's cache, fills nothing and says "Could not read your roster name links."
2. `LK_ROSTER.match(people, staff, links)`: a linked roster name goes to its person first; people in the book with a link are left out of given-name matching; two names on one person are both listed.
3. On the Not in the book card each name has a picker, "Link to a person in the book" (people already linked are not offered), and Link. Link with nobody chosen says so and saves nothing.
4. Link saves the whole list (one write) and adds that person's shifts to this roster's days that are still drafts from it, or still empty: "Linked Mary Jo Kahale to MJ. Added to Thu 19, Fri 20, Sat 21, Sun 22, not saved yet. Not changed: Wed 18 (saved, past or planned before). Add MJ there with Add staff."
5. Name links (N) folds the saved links, each with Unlink. Unlinking keeps days already filled: "Unlinked Mary Jo Kahale. Days already filled keep MJ; change them by hand if needed."

**Checks.** `tests/roster-import.test.js` (68): linked names, case and spaces, a linked book person not found by a given name, a link to someone gone, two names on one person, the plan with a link. `tests/roster-import-ui.test.js` (57): Link with nobody chosen; Link saves the record (`links`, `upd`, `by`); she leaves the list and her days are named; Wednesday unchanged; the fold lists the link; MJ on Thursday with her roster time and saved; the next roster matches her by the link; Unlink empties the record; links that cannot be read fill nothing.

## Step 5: roster hours saved with the plan (15 November 2026)

The owner said: "We seem to have somehow lost the working hours for imported rosters in Today's team". The hours had never been saved. They lived in the importing device's memory (`tmRs.times`), so a reload, the 04:00 refresh, an update or a lock lost them, and sous chefs never saw them; a split roster kept only its last shift. Asked who should see saved hours, the owner answered: "I thought we agreed that everyone on the day sees who's coming in when" (8 Nov 2026: staff see who is on today, with shift times, from Home).

**Quick check (small change to existing pages: no new tab, button, pop-up or step).**
- **Where the hours go:** each person's roster hours are saved per shift on their plan entry: `team/<day>.on[] = { id, sh, sec, from, to }`, from the import (`tmRsAdd()`).
- **Where they show:**
  - the grid's "Roster 10:00 to 21:30" line, now from the saved or draft plan (`tmHoursWords()`), with a split shown in order;
  - Whole day review;
  - the saved overview ("Lunch, roster 10:00 to 21:30");
  - Your day ("Lunch · 10:00 to 21:30", and "Lunch from 11:00" before the start);
  - each On today cell, as a quiet line under the name. Only "back 15:00" stays bold.
- **What changes nothing:** Copy last weekday never copies last week's hours. Removing a service removes its hours. A chef's later Save keeps them.
- **Contract fit:**
  - No new read, listener or rule: the rules check the list sizes only, confirmed on the emulator (`client-shapes.test.mjs`: chefs and admin allowed, staff refused, all 291 rows pass).
  - Every value is checked as whole minutes before it is drawn or saved.
  - Older code ignores the extra fields, so a revert loses nothing saved.
  - Reference fit: Flighty and Airbnb (real times with the person and place).
- **Lines:** the On today card on a 390 px phone, eight people on a double, all with hours: head chef 476 to 581 px, staff 396 to 486 px. Each cell gains one quiet line; this is the cost of "everyone sees who's coming in when". Taps are unchanged.
- **Break-it:**
  - A broken stored value (text, from after to, a fraction) is dropped, never shown or written back: checked.
  - A sous chef's Save after the import keeps every hour: checked.
  - Split shifts show each part: checked.
  - Old code: the new checks fail 8 of 8 on the code before this change.

**Checks:**
- `tests/team-roster-hours.test.js`: Home On today and its whole-day fold, Your day, the grid, the saved overview, Whole day, a Save keeping hours, removing a service, broken values, and Copy last weekday. It fails 8 times on the old code.
- `tests/roster-import-ui.test.js`: hours saved on Thursday and on all six days, seen on another phone by a sous chef, and kept through that sous chef's Save.
- 38 related files pass locally.

Screenshots: `roster-hours-home-head-390.png`, `roster-hours-home-staff-390.png`.

## Quick check: Rostered hours label (17 November 2026)

The head chef: "in our today's team, when I assign the sections for the day I'd like to see the rostered hours as well somehow highlighted or something so I don't have to look so long? Everything else in there is sweet." After a first try (the times in bold inside the grey sentence): "I was more thinking a color coded line or label with 'Rostered hours:' or something like that so it stands out even for the dumbest person."

- **Size:** a small change on an existing page (no tab, button, pop-up or step), so the council's quick check, no extra agents.
- **Needed:** yes. Each row said the hours, but in one quiet grey sentence with the breaks ("Roster 10:00 to 15:00 · No break yet"), so the eye had to read the whole line. Placing sections is the job where the hours matter (who opens, who closes).
- **What it does:** under each name, a label in the people colour: "ROSTERED HOURS" in small capitals, then the times in bold, each part of a split on its own line ("08:00 to 15:00", "17:00 to 21:00"). On a phone it is its own line under the name and + Break; from 600 px it sits under the name, so reading down the names reads the day's hours like a roster, beside the section pickers. The grey sentence under the bar now says the breaks ("No break yet", "Break 14:00 to 14:30"). Hours without a roster time (Copy last weekday, an older plan, a service added by hand outside the roster) get no label and stay in the sentence as before ("Lunch hours 10:00 to 15:00", "Lunch 10:00 to 15:00, Dinner 16:00 to 22:00"); a day with both reads "Rostered hours: 10:00 to 15:00" on the label and "Dinner hours 17:00 to 21:00 · ..." in the sentence. Screen readers hear "Rostered hours: 10:00 to 14:00 and 17:00 to 21:00".
- **Colour:** three were drawn at 390 px (`rostered-label-colours-390.png`): the light sage tint, the stronger sage of the people edge, and charcoal. The stronger sage is built: Today's team's own people colour (`--surface-people-edge`, the edge of its sage cover), loud on warm paper, ink text 6.2:1 measured. Charcoal was louder but is Save's and the selected tab's colour on this page, so it could read as a button; orange is attention and the Off the roster flag on the same rows; the success green means Saved. The head chef can swap it in one line of `css/app.css`.
- **Taps and lines:** no taps added. Rows measured (Implemented app: the stand-in, admin session, `docs/team-one-break-options/fixture.cjs`, fallback fonts; Gus, Ari, Mo before a break is set): 390 px 352, 223, 408 before, 386, 257, 442 after (one line, 34 px, per row); 768 px Ari 111 to 136, Gus and Mo unchanged; 1280 px Ari 111 to 136, Gus and Mo unchanged (the name column grows only while + Break is still beside the name). Worth it: the head chef asked for the hours to stand out, and on a phone the hours now sit on their own line instead of inside the sentence. No sideways scroll and no browser errors at 390, 768 or 1280.
- **Contract fit:** people colour for people information (surface colours: sage for people), with its words, so it works without colour; it is a label, not a status: it never says Saved or attention. Off the roster (`.tm-roster-flag`), Too few marks and the break warnings keep their look.
- **Reference fit:** Flighty: the time that matters gets its own labelled block. Airbnb: the person and their time together. Things 3: one strong label, the rest quiet.
- **Try to break it:** a shift name with markup is still escaped (the label has only times and fixed words; the sentence is escaped whole; checked, `tests/safe-text.test.js`). A split marks each part (checked). No roster hours, no label (checked: an older plan, broken stored values, Copy last weekday). Take off a service takes its part off the label, Undo puts it back (checked). A long name at 390 px still wraps without sideways scroll (checked in `team-hours`). Risk, not measured: 320 px and large text sizes (the label wraps inside itself; `max-width: 100%`).
- **Not changed:** Home's On today board and Your day, the saved overview.
- **Evidence:** `tests/team-roster-hours.test.js` (the label's words and parts, none for a service's own hours, colour and contrast, under the name; both fail on the code before), the row words in `tests/team-hours.test.js` and `tests/roster-import-ui.test.js` read the label then the sentence. Screenshots `rostered-label-before-390.png`, `rostered-label-after-390.png`, `rostered-label-colours-390.png`.

### Full roster times in the planner (22 Nov 2026)

The green Rostered hours label shows the original CSV start and finish across Today's team, in imported drafts and saved plans. Each imported assignment keeps the original pair in its optional `roster` field and the part inside its service in `from` and `to`. Existing plans display the roster hours they already saved. Minutes previously trimmed from those plans cannot be recovered from the saved entries alone.

## Fix: a late close past midnight (6 Dec 2026)

The head chef's roster for the week of 7 December was refused whole: "Line 4 has a shift that ends after midnight or before it starts." Two people close at 00:30 (10:00-00:30, 11:00-00:30). The reader refused any finish before the start, so a real late close stopped the import. A fix, so no council.

- **The reader** (`js/roster-import.js`): a finish before the start, by 06:00, is the next morning. The shift stays on the day it starts, with its finish as minutes past that day's midnight (10:00-00:30 is 600 to 1470). The day totals count the hours after midnight. Anything else that ends before it starts, or a shift that ends when it starts, is still refused: "has a shift that ends before it starts".
- **Each service's part** still stops at that service's own end, so the saved `from` and `to` stay inside the day. Only the whole roster time (`roster` on an entry, `day` in the plan) can run past 1440.
- **Saved plans** (`teamClean()` in `js/prep.js`) keep a whole roster time that finishes by 06:00 the next morning (`TM_LATE_END`). No rules change: the rules check the list's size only. An older phone drops the late finish and shows the person's service hours instead, so a rollback is safe.
- **On screen:** a time past midnight reads as the next morning's clock (`tmHHMM()`): "Rostered hours 10:00 to 00:30", never "24:30". Home builds a person's day from the service parts, so it shows the end of their last service, as it already did for any finish after the last service.
- **Evidence:** `tests/roster-import.test.js` (a late close reads, its totals count, Dinner stops at its own end; typos still refused; fails on the old reader), `tests/roster-import-ui.test.js` (the draft, Save the filled days and another phone all show 00:30 and keep 1470; 4 checks fail on the old team code).

## A second line, and holiday pay (28 Dec 2026)

A real public holiday week was refused: one person was on two lines, the second holding the shift worked on the holiday. A line directly under the same person, with the same hours and width, is now read as part of theirs. Line 1 names no days for it, so its groups sit under the first line's days, and the day totals still check it. An entry marked "Not Worked" counts in the day's hours and puts nobody on. Two worked shifts for one person on one day are still refused.

## The roster app's own CSV (28 Dec 2026)

The owner: "I would like the teams today from the Leichhardt kitchenbook to be able to also read and import that CSV ... it should either be the humanforce CSV or the Leichhardt roster app CSV." A second file for the same button, so the council's quick check: no new button, page, tap, read or rule.

- **Which file:** line 1 decides. The roster app's columns go to `readApp()` in `js/roster-import.js`; anything else is read as the Humanforce report, as before. Both give the same answer, so name links, empty days only, drafts and Save are unchanged.
- **Used:** the week, place, department, name, day, start and finish. Its hours, roles, ids and meal times are left behind. Breaks are filled from the kitchen's usual breaks, as with Humanforce.
- **Fails closed:** the file has no day totals, so each line's week and day number, date and day name must all agree. Changed columns, another venue or department, a week not from Monday, two shifts for a person on one day, or a name shared by two ids fill nothing. A file from before the app wrote dates is refused with what to do.
- **Evidence:** `tests/roster-import.test.js` (the same made-up week gives the same answer from both files; the refusals), `tests/roster-import-ui.test.js` (both files save the same people, services and hours), `tests/proofs/roster-app-csv.proof.js` (both checks fail on the old book).

## Breaks from the file (31 Dec 2026)

The head chef: "I'd like to also have their shifts with breaks automatically imported in today's team in the kitchen book." Asked what happens to the usual break, he chose: "humanforce break replaces the usual break pre-fill". Humanforce's own report has no breaks, so the Humanforce roster extension (a browser extension the head chef runs on the Humanforce page) now downloads the week in the roster app's columns, with each shift's unpaid break in `meal_start` and `meal_end`. Same button, same file picker, so the council's quick check.

`Verdict: Build (quick check, no new tab, button, pop-up, step, read or rule; the head chef chose what happens to the usual break)`

- **Which files:** anything in the roster app's columns, from the roster app or the extension. `readApp()` keeps a shift's break as `brk` and the roster says `breaks: true`. The Humanforce report says nothing about breaks and behaves as before, usual breaks included.
- **No break:** both cells empty (the extension), or one time twice (the roster app writes the shift's start in both). The rest columns are still left behind.
- **In place of the usual break:** `tmRsAdd()` in `js/prep.js` fills the file's break and never calls `tmBrPreset()` for such a file. Someone with no break in the file gets none: the file is the truth for that shift. Before this, a roster app file's meal times were dropped and the usual break was filled in.
- **Where it is saved:** as every break is, `{ id, sh, at, len }`, on the service whose hours hold its start (`tmBrSh()`, the rule the break line already uses). Nothing is saved until Save.
- **What the book cannot keep is named, never changed to fit:** a length that is not a full 5 minutes from 30 minutes to 4 hours ([break lengths](../break-lengths-options/brief.md), step 2), a start after midnight, or a break outside the person's hours on the kitchen's services. The card lists each with the person, day and times: "Breaks in the file the book cannot keep, not filled". The chef sets those by hand.
- **Fails closed:** one meal cell without the other, a time that is not a time, an end before the start, or a break outside its shift fills nothing, and the message names the line.
- **The reader is api 3, loaded as `?v=8`:** a copy left on a device that drops the breaks is refused, since the usual break would no longer be filled in its place.
- **Taps and lines on a 390 px phone:** the same taps to choose and save. Each break shows in the person's existing break line. The card's one hint sentence changes words; one more line only when a break cannot be kept.
- **Reads, rules, saved data:** no new read, no rules change, no new field. Rolling back drops the file's breaks and fills the usual ones again; days already saved keep their breaks.
- **After the cross-model review (31 Dec 2026):** a break that ends at midnight with its shift reads; a money value anywhere on a roster app line, or text after a cell's closing quote, fills nothing (before, money in a meal cell read as no break); linking a second roster name to someone already on a draft day leaves that day alone, so one name's hours never sit with the other's break; someone filled from such a file is not given the usual break when a service is added later; the card's words say what was filled, not what is on the page now. Known and left, older than this change: Home shows a break under the service it is saved on, so a break across a handover shows on the first service only.
- **Not evidenced:** a real file from the extension has not been put through the live book. The roster app can write 75 and 105 minute meal breaks, which the book cannot keep; whether to offer those lengths is the head chef's call.
- **Evidence:** `tests/roster-import.test.js` (breaks read, late closes, every refusal, the plan carries them), `tests/roster-import-ui.test.js` (the file's break in place of the usual one, none where the file has none, a 75 minute break named, Save keeps them), `tests/proofs/roster-file-breaks.proof.js` (all four checks fail on the old book).
