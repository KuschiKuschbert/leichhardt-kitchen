# Sick today on Today's team

Owner's request, 7 December 2026: a button or something on Today's team for a person who is sick that day and cannot be rostered, with every dependency handled. Proposal: [proposal.md](proposal.md). Evidence: [evidence-packet.md](evidence-packet.md), [measured-baseline.txt](measured-baseline.txt). Source `main` at `a5022fb`.

## Round 1: should we build it?

**Verdict: Build smaller** (four of five; the new starter said Build, kept small and quiet). Five fresh reviewers, the same packet, no lead opinion given. Role-based analysis from source and the test stand-in, not research with staff.

| Reviewer | Verdict | In one line |
| --- | --- | --- |
| Cook mid-service | Build smaller | The gain is the trace at 16:00. No button on every row: put it where Take off lives, then fold the person to one line with Undo. |
| Head chef | Build smaller | Real and at the worst time, cheap data. A Sick on all 15 rows is the Smoker miss again: one quiet Off sick beside Add staff, a grey line at the foot. |
| Skeptic | Build smaller | Take off and the warnings already do most of it; what is missing is a trace after Save, not speed. Offer "whole day" from the first Take off's line. |
| New starter | Build | The blank after Save is the trap. Say it once in words: "Mo: sick, not saved yet", then "Mo: sick (Sam, 07:40)". |
| Keeper | Build smaller | Cheap if three dependencies are fixed; release the data carry-through before any screen writes it. |

### What is cut or changed (the smaller build)

1. **No new control on every row.** Three reviewers named the 9 Nov planner noise and the 15 Nov Smoker misses. Where it goes instead is round 2's main difference: beside Add staff, or in Take off's own line.
2. **Covering stays out** (all five). The Too few band, the Dishy line and the section picker already point at the gap.
3. **Staff never see the health word** (all five). Cook, head chef and new starter: staff see "off today" or nothing, the planner says Sick. Keeper and skeptic go further: `team/<day>` is read by every phone, and the coding rule says what staff must not see is locked in the rules, not hidden on screen. So either the record stores a neutral **Off today** (the skeptic's choice: the chef already knows why), or "sick" lives in a chef-only record (more reads and its own version check). **The head chef's call.**
4. **Undo after Save** must be honest. Either each entry keeps what was taken off (`was: [{ sh, sec, from, to, roster }]`) so Put back restores services, sections and roster hours after a reload, or the words say Undo works only before Save.
5. **Leave `tmSet()` alone** (keeper, skeptic). It has about ten callers (the chip, week strip words, the stamp line, the Inbox, the break board). Instead `tmUseLast()`, the roster fill (`tmRsAdd`, `tmRsSaveAll`) and Add staff skip or ask about an off person.
6. **Two-step release** (keeper). Today's `teamClean()` keeps only the fields it knows, and `teamSaveNow()` sends only `on`, `br`, `ok` and `dishy`, so a phone on the older saved shell would load a day with the new field, drop it, and save over it with no error. Checked in source at `a5022fb` (`teamClean()`, js/prep.js). Step 1 carries the field through load, draft and every Save (no screen), as Dishy's step 1 did; step 2 adds the screen once phones have updated.

### Break-it findings (round 1)

| Scenario | Expected | Observed or hypothesis | Status | Smallest repair or check |
| --- | --- | --- | --- | --- |
| An older phone saves after Mo was marked off | Mo stays off | Old `teamClean()` drops the field; the Save writes the day without it | Checked in source; the save path Risk / Not evidenced | Two-step release; a client test that loads a day with the field, changes a section, saves, and finds it kept (fails on today's code) |
| Dishy on a section left empty (Mo on Larder, Larder Dinner Dishy), Take off then Save | Dinner Dishy re-picked or the chef told | Dinner stays on Larder after Save; the fair fill re-picks only services Not set. Cleaning would give Larder the close dishes | Checked in `fixture.cjs` (`measured-baseline.txt`); Cleaning and Inbox Risk / Not evidenced | A separate fix, today, with or without this feature: a section left empty clears its Dishy to Not set so the Save's fair fill picks again. Its own pull request and a test that fails on today's code |
| Put back after Save and a reload (Mo can do Dinner after all) | Dinner, Larder, 17:00 to 21:00 come back | With only `{ id, by, at }` nothing is left to rebuild from; Add a service falls back to the service's hours and the roster flag says "Not on the roster" | Risk / Not evidenced | Keep `was` in the entry, and a client test of Put back after Save |
| The roster file on a week with off days | Everyone else filled, off marks kept | If `tmSet()` counted off, those days read Saved and nobody is filled; if not, the fill puts Mo back on and the Save drops the mark | Risk / Not evidenced | The roster fill skips off ids on that day; a roster-import test with a day holding only an off mark |
| Copy last <weekday> | Copies who worked | `tmUseLast()` copies `rec.on`, so an off person is not copied; that is right, as long as nobody expects them copied | Source review | A check in the click test |

Also to check when built: the Records day view reads `team/<day>` raw (js/prep.js, around line 9400); what it shows for an off person is Not evidenced.

## Owner's answers after round 1 (8 December 2026)

- **The word: a neutral Off today, everywhere.** Saved and shown as Off today on the planner and anywhere staff look. No health word in the book; the chef knows why. Field `off: [{ id, by, at, was }]` in `team/<day>`, no extra reads. The control may still be found by a chef looking for "sick" (its label or hint can say "Sick or off today"), but nothing saved says sick.
- **The Dishy bug** found in round 1 is fixed in its own pull request, now.

## Round 2

### Design frame (UI and UX designer, before anything was drawn)

1. **Must stay visible at 390 px on the busiest day:** the date and Saved state, the Dishy line, the Too few band and Save, and the first row (495 px down today, `baseline-390.png`). Off today adds one line at most above the rows. Its answer in the dock replaces today's four-line Take off sentence and names the empty section once.
2. **Loudness:** the amber Too few band stays the one loud thing (missing it means a short Dinner). Off today is quiet ink; missing it costs a question at 16:00. Open for the designs: a red Tap again arm (as Take off, so Mo is not marked for Mia) or none, since Put back undoes all. None would be a departure for the head chef to choose.
3. **Devices:** phone, the way in sits in the top block; tablet, "Sam, 07:40" on one line; section screen, names and sections read once from the bench, and a staff Off line must not break that (Home there Not evidenced); laptop 1280, the same flow.
4. **Placements:**
   - Way in: [1] Off today beside Add staff with a name picker (findable, hint "Sick or off", but a new sheet needs the head chef's OK and it is idle most days, the Smoker miss); [2] Find a person's match offers it inline (no new control, harder to find); [3] the first Take off's answer offers Off all day (found only by starting).
   - Off state: [1] the row shrinks to one line where Mo was (scattered); [2] "Off today: Mo (Sam, 07:40)" under the services line (seen on opening, costs a line); [3] a fold at the foot naming who (quietest, unseen on a phone). Before Save: Not saved yet. A later date: Off Wednesday.
   - Put back: one tap on the off line; Add staff sends Mo there, no second path.
   - Staff: nothing, or a quiet "Off today: Mo" under On today (answers "where's Mo?" but names an absent person).
   - Warnings keep their loudness; after Save Dishy relies on the Dishy fix landing.
5. **Fiftieth use:** a week off is one mark per day; a way-in button idle most days.

### The three designs

All three share one core, built in the preview (`preview-prep.patch`, `preview-css.patch`, drawn with `window.__off`): the action takes the person off every service that day with their breaks, keeps what it took (services, sections, roster hours, breaks), and saves with the day as `off: [{ id, by, at, was, br }]`. **Put back** restores all of it, even after Save and a reload. The dock answers in one sentence: "Mo is off today. Not saved yet. Nobody on Larder at Lunch, All day and Dinner now." The existing Too few band and Dishy line do the rest. No arm on the off action in any design: Put back undoes it in one tap. (The previews run on `main` without the Dishy fix, #1053, so Dinner's Dishy still shows Larder after Save there.)

**A. From Take off (changes the least).** No new control anywhere. A chef starts as today with Take off on one service; the answer line under it adds "Sick or off: off all day". That takes them off the rest of the day. The person's row then shrinks to one line where it was: "Mo  Off today  Sam, 07:40  Put back". Staff see nothing. Screens: `A-open-390.png`, `A-off-390.png`, `A-off-768.png`, `A-off-1920.png`.

**B. Off today beside Add staff (rethinks the flow).** A second toolbar button, **Off today**, opens an inline list in the page (no sheet): "Who is off today? Sick or off: tap their name." with a name chip for each person on the day. One tap marks them. Every off person is on one line under the services line: "Off today  Mo Sam, 07:40 Put back". Staff see a quiet "Off today: Mo" at the foot of On today, inside View today's full team. Screens: `B-open-390.png`, `B-pick-390.png`, `B-off-390.png`, `B-off-768.png`, `B-off-1920.png`, `B-pick-1920.png`, `B-home-390.png`.

**C. Through Find a person (removes the most).** No new button. The search box says "Find a person, or mark them off". While a search is on, each matching row has "Off today" by the name. Off people fold into one line at the foot of the list, "Off today: Mo", which opens to who marked it and Put back. A search also finds an off person. Staff see nothing. Screens: `C-open-390.png`, `C-off-390.png`, `C-off-768.png`, `C-off-1920.png`.

### Measured (Preview, the implemented app with the preview patch, test stand-in, sous chef Sam on `#/team`, `fixture.cjs`, `measured-preview.txt`)

| | Today | A | B | C |
| --- | --- | --- | --- | --- |
| Mark Mo (3 services) off all day, then Save | 7 taps | 4 (Take off, Tap again, off all day, Save) | 3 (Off today, Mo, Save) | 3 taps and 2 letters (the box, "mo", Off today, Save) |
| A one-service cook | 3 | 3 | 3 | 3 and letters |
| First row's top at 390 px (opening screen) | 481 px | 481 | 531 (+50: the toolbar takes a second line) | 481 |
| At 768 / 1920 x 1080 | 484 / 407 | same | same | same |
| After Save: where it says Mo is off | nowhere | Mo's own row, one line, in name order | one line under the services line, near the top | a closed fold at the foot of the list |
| Put back after Save and a reload | not possible | 1 tap | 1 tap | 2 (open the fold, Put back) |
| Put back restores services, sections, roster hours, break | no | yes | yes | yes |
| Staff see | nothing | nothing | "Off today: Mo" in View today's full team | nothing |
| Sideways scroll, page errors (390, 768, 1920) | none | none | none | none |
| New controls on the everyday screen | | none (one link inside an answer) | one button | none (placeholder words) |
| Build | | smallest | middle | small |

C's Put back reads 1 tap in `measured-preview.txt` because the script opened the fold before it reset its count; it is 2.

### How they differ

| | A | B | C |
| --- | --- | --- | --- |
| Way in | inside a Take off's answer | its own button and an inline name list | the search box |
| Off state | the row, in place | one line at the top of the list | a fold at the foot |
| Staff | nothing | one quiet line | nothing |
| Found by | someone already taking them off | anyone looking at the toolbar | someone who searches or reads the placeholder |

## Round 2: scores

Seven reviewers read the designs, the screenshots and `measured-preview.txt`. All seven found them structurally different (the way in, where the off state sits, what staff see); the data core is the same in all three.

| Reviewer | 1st | 2nd | 3rd | Takes | Rejects | Recommends |
| --- | --- | --- | --- | --- | --- | --- |
| Cook mid-service | B | A | C | B's top line, B's staff line, A's link as a second way in | C's fold | B on one toolbar line at 390, plus A's link |
| Kitchen screen designer | A | B | C | A's way in, B's one off line | B's button and picker, C's placeholder and fold | A's way in plus B's line |
| UI and UX designer | A | B | C | A's way in, B's top line (shown only while someone is off), C's "a search finds an off person", B's staff line if the head chef wants it | B's button, C's fold and placeholder | A + B's line + C's search |
| New starter | B | A | C | B's top line, A's link as a second door | C's placeholder as the way in | B plus A's link, the 1920 shift fixed |
| Head chef | B | A | C | B's top line and staff line, A's link | C's fold | B on one line at 390, date fixed at 1920 |
| Keeper of the book | B | A | C | B's way in and line, A's "no arm, Put back undoes" | C's fold, a second way in | B on the shared core |
| Skeptic | A | B | C | A's row in place, B's words "Sick or off" | B's button, C's fold, a staff line | A |

**Tally:** B first for four (cook, new starter, head chef, keeper), A first for three (screen designer, UX, skeptic), C last for all seven. Every reviewer keeps an off line that is seen on opening; six of seven put it at the top (B's line). Five take A's "off all day" link. Nobody keeps C's fold.

**Where they disagree:** whether a button that sits idle most days earns its 50 px at 390 (the Smoker miss). The cook, the new starter and the head chef say a chef looking for "sick" must find it without starting a Take off. The screen designer, UX and the skeptic say the everyday screen should not pay for it. Tried after the scores (`oneline-run.cjs`, `M-oneline-390.png`): all three toolbar controls do fit on one line at 390, keeping the first row at 481 px, but Find a person shrinks to 88 px and its words cut to "Finc". So the 50 px is the price of a readable search box.

### All three blended

| | Verdict |
| --- | --- |
| A + B + C as drawn | Worse than one design (all seven): three ways in and two places for one fact break Say it once |
| B's button + B's line + A's link | Better than B alone (cook, new starter, head chef; UX if the button goes) |
| A's link + B's line, no button | Better than A alone (screen designer, UX, skeptic) |
| C's search finding an off person | Only UX takes it; small, it can come later |

### Break-it findings (round 2)

| Risk | Where | Repair and the check that fails first |
| --- | --- | --- |
| Off and on at once: Add staff, Copy last, or the roster fill puts Mo back on while his off mark stays (keeper, skeptic) | Source, all designs | Add staff, Copy last and the roster fill clear the off mark; `teamClean` and `tmOut` let `on` win. Check: mark Mo off, add him to Dinner, Save, no off mark. **Repaired in the mix preview for Add staff**; Copy last and the roster fill are for the build |
| The roster's Save all drops `off` (keeper) | Source | One shared builder for the day record. Check: a roster import test that marks someone off, saves all and finds the mark kept |
| `teamClean` lets too much through (keeper) | Source | Caps on `off`, `was` and `br`, ids checked and de-duplicated. Check: an emulator row (`off` allowed, at most 40, oversize refused) and a shape test |
| An older phone's Save drops `off` (skeptic, round 1) | Source | The two-step release: carry `off` through first, then the screen. Check: a test that fails on today's `teamClean` |
| Put back brings back a service already over (skeptic) | Measured | Put back skips a service whose end has passed and says so. **Repaired and measured in the mix preview at 16:00** |
| Opening the list at 1920 drops the date into an empty column (cook, screen designer, UX, new starter, head chef) | Measured, `B-pick-1920.png` | The list is the first line of the list, under the date. **Repaired in the mix preview: the date moves 0 px at 390, 768 and 1920** |
| The dock says "Not saved yet" twice and names the empty section in the dock and the Dishy line (screen designer, UX) | Measured | Build: one "Not saved yet" in the dock |
| Not evidenced | | Contrast in dark mode, keyboard focus, a failed Save with an off mark, Extra large text, the staff line on a section screen at 1920, the Records day view |

### The mix, previewed (M: B's button and line, A's link, the staff line; `mix-run.cjs`, `measured-mix.txt`)

| | Measured |
| --- | --- |
| Mark Mo off all day, then Save | 3 taps (Off today, Mo, Save) at 390, 768 and 1920 |
| From a Take off's answer ("Sick or off: off all day") | 3 taps to off (Take off, Tap again, off all day), then Save |
| First row's top on opening | 531 px at 390 (+50), 484 at 768, 407 at 1920 (no change) |
| Opening the name list moves the date | 0 px at every width |
| The dock after marking | "Mo is off today. Not saved yet. Nobody on Larder at Lunch, All day and Dinner now." |
| After Save and a reload, at 16:00 | "Off today  Mo  Sam, 14:00  Put back" under the services line |
| Put back at 16:00 | 1 tap; Mo is on All day and Dinner again with sections, hours and breaks; "Lunch is over, so not put back." |
| Add staff puts Mo on | the off mark goes |
| Staff, View today's full team | "Off today: Mo" |
| Sideways scroll, page errors | none at 390, 768, 1920 |

Screens: `M-open-390.png`, `M-pick-390.png`, `M-pick-1920.png`, `M-off-390.png`, `M-off-768.png`, `M-off-1920.png`, `M-link-390.png`.

## Recommendation

**Build the mix: B's Off today button and its one off line, with A's "Sick or off: off all day" in a Take off's answer, on the shared core.** A chef who looks for it finds it in the toolbar (3 taps, against 7 today); a chef who starts the old way is offered it at the first Take off. After Save the 16:00 sous chef sees who is off, who marked it and when, near the top, with Put back one tap away. Put back skips services already over, and Add staff clears the mark, so nobody is off and on at once.

**Main downside:** the Off today button sits idle most days and pushes the first row 50 px down on a 390 phone (481 to 531 px). Wider screens do not change. While someone is off, the off line adds one more line above the rows, so the mix goes past the design frame's "one line at most" on a 390 phone.

**The head chef's choices:**
1. **The button.** Keep it (findable, +50 px at 390 every day), or A's link alone (no change to the everyday screen, found only by starting a Take off, 4 taps).
2. **No red Tap again on the off action.** Put back undoes it in one tap. Take off keeps its arm.
3. **The staff line** "Off today: Mo" in View today's full team. Keep it (answers "where's Mo?"), or leave staff seeing only who is on.

**Build steps, each its own pull request:**
1. Carry `off` through: the rules allow the field (emulator check and a client shapes row, published before the code), `teamClean` keeps and caps it with `on` winning, Save, the roster's Save all, Copy last, Clear this day and the Records day view handle it, `backup-recovery-check` knows it. No screen change. Old phones on this code keep a mark they cannot show.
2. The screen: the chosen way in, the off line, Put back, the staff line if chosen, tests in `todays-team`, `roles` and `roster-import`.

## The head chef's choice (8 December 2026)

The owner chose every recommendation: the Off today button and its name list, plus "Sick or off: off all day" after a Take off; no Tap again on the off action; the staff line in View today's full team. Built in the two steps above.

## Build

### Step 1, 8 December 2026: every save keeps who is off (nothing on screen yet)

- `team/<day>` may carry `off: [{ id, by, at, was: [{ sh, sec, from?, to?, roster? }], br: [{ sh, at, len }] }]`, sorted by person, sent only when not empty. `at` is 0 in the draft until a Save shares it, then the Save's time.
- `js/prep.js`: `tmOffClean()` checks it entry by entry (one entry per person, at most 40, 12 services, 2 breaks, roster hours checked as for `on` by the shared `tmHrsClean()`; someone on a service that day is left out, so nobody is on and off at once). `teamClean()` keeps it, `tmFrom()` puts it in the draft (`f.off[person]`), `tmOut()` sends it sorted, leaving out anyone on a service, so `tmSig()` reads a saved day as unchanged. `tmRecord()` is now the one builder of the day record for `teamSaveNow()` and the roster file's `tmRsSaveAll()` (ok, Dishy and off, each only when not empty); `tmOffStamped()` stamps the draft after the write. `tmAddShift()` clears a person's mark; `tmUseLast()` and `tmRsAdd()` leave out anyone marked off that day (Same as last says "Everyone on last Tuesday is off ..." when nobody is left); Clear this day keeps who is off, so a Clear then Same as last never puts them back on.
- Code review (medium): Clear dropped the marks, so Same as last after it could put someone off back on (fixed: Clear keeps them); Same as last said no team was saved when everyone on it was off (fixed); a mark read with no time took the next Save's time (fixed: it keeps the record's `upd`); the services cap borrowed Dishy's (own constant now); the roster fill leaves someone off out without a word (step 2 names them in the roster summary, when a chef can mark someone off); README not in step (the line comes with step 2, when the team sees it, as for Dishy).
- `firestore.rules`: `teamOk()` allows `off`, a list of at most 40. Looser: publish before step 2 can send it. Step 1 never sends it (nobody can set it yet), so its merge and the rules can go in either order.
- Not changed: the Records day view lists who was on from the raw record and ignores `off` (step 2 may add it); the backup copies `team` whole, so `off` is backed up and restored with it; the nightly counts read `on` only.
- Tests: `tests/todays-team.test.js` (a day saved with someone off, stored with a repeat, a broken entry, a person both on and off, a roster time that does not hold and a third break, opens with Save off; a Save of sections keeps the clean list; Save is off after; Same as last on a day where Bo is off fills in Ann only and keeps Bo off). All three checks fail on the code before step 1. `tests/rules/rules.test.mjs` (set, next version with 40, a save without it, staff refused, 41 refused, a map refused), `tests/rules/client-shapes.test.mjs` (the save shape for every role).

### Step 2, 8 December 2026: the screen (the owner asked for it the same day)

- **Off today** beside Add staff (Off <weekday> on a later day; only on a day that can be changed). It opens "Who is off today?" with the day's names, as the first line of the plan, so nothing above it moves. One tap on a name marks them: every service and break off, kept for Put back. No Tap again.
- **"Sick or off: off all day"** in a Take off's answer: it puts that service back first, then marks them, so Put back returns it too.
- **The off line** under the services line while anyone is off: "Off today  Mo  Sam, 14:00  Put back" ("not saved yet" before Save). Put back returns the services not yet over today, with their sections, roster hours and breaks, and names the ones that were over. Read only on a past day (no Put back).
- **The dock** says it once: "Mo is off today. Not saved yet. Nobody on Larder at Lunch, All day and Dinner now." Too few and the Dishy line do the rest; Save picks Dishy again for a section left empty (#1053).
- **Add staff** puts someone off back on and says "No longer off: Ann."; the roster file's summary names anyone it left out because they are marked off.
- **Several off at once** (the owner, 8 Dec 2026, for a venue with many cooks): the list holds only people on a service that day, and stays open after each name; focus moves to the next one, "Nobody else is on today." when none is left, Close or Save ends it. Two off: 3 taps (open, two names), was 4; three off: 4, was 6.
- **Put back when nothing can come back** (every service over, or no longer set up): the mark stays and says why, "Ann stays off. Dinner and Lunch are over, so not put back." Add staff is the way back. Off today, its names and Put back do nothing while a Save is on its way. Home shows the off line also on a day nobody is on yet (code review, 8 Dec 2026).
- **Staff** see "Off today: Mo" under who is on in View today's full team. **Records** lists "Off: Mo" after the day's team.
- Tests: `tests/todays-team.test.js` (the list is first and moves nothing, one tap, the dock words, the line, focus on Put back, the saved record with what was taken, Put back at 16:00 skips Lunch and saves Dinner with hours and break, the Take off link, Add staff, staff Home), `tests/safe-text.test.js` (a name with markup on the off line and on Home), `tests/design-patterns.test.js` (the class names, Off for the day in `docs/design-patterns.md`).
- Implemented app, mocked browser (`step2-run.cjs`, `measured-step2.txt`, the round 2 fixture): the first row starts at 531 px at 390 x 844 (481 before, as the mix preview), 484 at 768, 407 at 1920; Mo off in 2 taps then Save; no sideways scroll or page errors at any width. Screens: `S2-open-390.png`, `S2-pick-390.png`, `S2-pick-1920.png`, `S2-off-390.png`, `S2-off-768.png`, `S2-off-1920.png`.
