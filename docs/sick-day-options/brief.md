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

### How they differ

| | A | B | C |
| --- | --- | --- | --- |
| Way in | inside a Take off's answer | its own button and an inline name list | the search box |
| Off state | the row, in place | one line at the top of the list | a fold at the foot |
| Staff | nothing | one quiet line | nothing |
| Found by | someone already taking them off | anyone looking at the toolbar | someone who searches or reads the placeholder |

## Round 2: scores

To come.
