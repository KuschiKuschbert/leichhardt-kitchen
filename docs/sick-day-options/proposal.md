# Proposal: mark a person sick on Today's team

Owner's request, 7 December 2026: "In the Today's team page, where chef, admin or sous chef assign sections, we need a button or something for a person that is sick that day and can't be rostered. We obviously have to account all dependencies with that."

Source: `main` at `a5022fb`. No code is changed until the head chef chooses.

## The problem in the kitchen

A cook rings in sick, usually before or early in the shift. The head chef or a sous chef opens Today's team to rework the day. Today the only tool is **Take off <service>**, two taps per service (tap, then Tap again), on each of the person's lines, then Save. Undo covers only the last Take off.

**Who:** the head chef (admin panel, laptop or phone), the sous chefs (`#/team` and the chef panel, own PIN, often on a phone). **How often:** not stated by the head chef. A kitchen of 9 to 15 people sees a sick call most weeks [to confirm with the head chef]. It lands at the worst time: the morning rush or just before dinner.

## Measured today (Implemented app, test stand-in, sous chef Sam on `#/team`)

Fixture `fixture.cjs` (made-up staff): Mo is rostered 10:00 to 21:00, cut into Lunch, All day and Dinner, on Larder, with a break at 15:00. Larder has Dishy for Dinner. Dinner's busy time 18:00 to 20:00 needs 6. Run: `baseline-run.cjs`, output `measured-baseline.txt`.

| Task | 390 px | 768 px | 1920 x 1080 |
| --- | --- | --- | --- |
| Take Mo off the whole day, then Save | 7 taps (6 + Save) | 7 | 7 |
| A one-service cook | 3 taps (2 + Save) | 3 | 3 |
| Sideways scroll, errors | none | none | none |

What the planner already does after the Take offs (before Save): Mo's break goes; the Dishy line says "! Nobody on Larder at Dinner. Pick another section or Not set."; the Save dock's amber band says "Too few 18:00 to 20:00: 4 on, 6 needed"; the dock says "Mo is not on this day now: Undo, or Add staff".

What is lost after Save: **Mo vanishes from the day with no trace.** Nothing says Mo was rostered, or why Mo is off. The other sous chef who opens the page at 16:00 sees a short Dinner and does not know whether Mo was forgotten, swapped or sick. Staff Home's On today does not show it either. The roster file never refills a saved day, but a day saved with nobody on reads as Not set and can be refilled.

Screenshots: `baseline-390.png`, `baseline-768.png`, `baseline-1920.png` (before), `baseline-off-390.png` (after the Take offs, before Save), `baseline-after-390.png` (after Save).

## The change (to be designed in round 2)

One action per person on Today's team: **Sick today** (on a future date: Sick on <day>). One tap (maybe a second to confirm), then the existing one Save.

What it does, in the draft:
1. Takes the person off every service that day, with their breaks and roster hours (as Take off on each line does now).
2. Keeps them visible on the planner as **Sick** (who marked it, when), with Undo that puts back every service, section, break and roster hour.
3. The existing warnings follow by themselves: Dishy "Nobody on Larder", the Too few band, Still no section.
4. Save writes it with the day.

### Data: a separate list, never a mark inside `on`

`team/<day>` gains `sick: [{ id, by, at }]` (at most 40), sent only when not empty, as `ok` and `dishy` already are. The person is **removed from `on` and `br`**. Every reader that treats anyone in `on` as working is then right with no change: old phones on an older saved shell, the nightly `teamStints()`, `teamUsual()` and `teamDishy()` in `js/analysis-core.js` (training counts, usual sections, Dishy fairness), `tmShortOf()` (Too few), `mySec()` and `tmSecAuto()` (a cook's default section), Home's On today, Cleaning's section and `cleaningDishy()`, the night close.

### Dependencies to handle (the owner asked for all of them)

| Part | What must happen |
| --- | --- |
| Rules, `teamOk()` | `keys().hasOnly(...)` refuses a new field: add `sick` (list, size at most 40). Looser: publish before the code. Emulator check and a `client-shapes` row. |
| `teamClean`, `tmFrom`, `tmOut`, `tmSig` | Keep `sick` checked (known person ids, one entry each); a person in `sick` is never also in `on`. The draft is dirty when it changes. |
| `teamSave`, `tmRsSaveAll` | Send `sick` only when not empty. |
| Copy last <weekday> (`tmUseLast`) | Never copies sick. Copies last week's person back on only if they are on the plan there. |
| Clear this day | Clears sick too, says so. |
| Roster file (`tmRsDrafts`) | Fills only unsaved days, as now. A saved day with nobody on but someone sick counts as set (`tmSet()` looks at `sick` too), so a refill never puts a sick cook back on. |
| Add staff, Add a service | Offering a sick person asks first: "Mo is sick today. Put back on?" (or Undo sick first). |
| Too few, Accept (`tmOkKeep`) | No change: Mo is not in `on`. The band says why if useful ("Mo sick"). |
| Dishy and its fair fill | No change: Mo's section is empty. The fair fill already picks only sections someone is on. |
| Inbox (`dishyNeed()`, team Not set) | A day where everyone left is sick still reads as set. |
| Staff side | Mo's own Home, Your day, chip and prep line: Mo is not on the plan, so they show nothing of the day for Mo (Mo is at home). On today for everyone else: see Privacy. |
| Training counts, usual sections | Unchanged: sick days are not worked days. |
| Backup, nightly backup, PIN move, `backup-recovery-check` | The field rides in the team record already copied whole; add a sick entry to the recovery check's synthetic day. |
| Week strip | Works on any editable date, so "sick Tuesday to Thursday" is one tap on each day. |
| Tests | `tests/todays-team.test.js` (or a new `team-sick.test.js`), `tests/rules/` (emulator and client shapes), `tests/roles.test.js`; `tests/safe-text.test.js` only if any free text is added (none proposed). |

### Two questions only the head chef can answer (named, not decided)

1. **Privacy.** `team/<day>` is read by every signed-in kitchen phone. "Sick" is health information about a named person. Options: everyone sees "Mo: sick"; everyone sees a neutral "Mo: off today" and only the planner shows Sick; or nothing on staff Home. A field inside the record cannot be hidden from staff by the rules, only on screen.
2. **Covering.** Stop at "Mo is out", or also offer to move someone onto Mo's section? The second is more scope.

No free-text reason is proposed: it keeps health details out of the book and needs no new safe-text check.

## Cost

- **Reads:** none. The planner already holds the day; staff phones read the same record as now.
- **Writes:** none extra; it rides the existing Save.
- **Rules:** one field, looser, publish first.
- **Files:** `js/prep.js` (about 80 to 150 lines), `css/app.css` (a few lines), `firestore.rules`, tests, `docs/prep-book.md`, `README.md`, `docs/head-chef-decisions.md`. Possibly `js/admin-dashboard.js`, `scripts/backup-recovery-check.mjs`.
- **Risk:** the team record is read by every phone. An older phone ignores `sick` (it reads `on`, which no longer holds Mo), so a revert is safe: old code ignores the field.

## Where it must work

The planner is the same code in three places: `#/team` (sous chefs, head chef's Google device), the chef panel (`chefPage('plan')`) and the admin panel (`adminPage('plan')`). Widths: 390 px, 768 px and 1920 x 1080 (touch) for the service view; 1280 px and 1920 x 1080 for the admin panel.

## Chef first

- **Fix where you see it:** yes. The chef who takes the call marks it on the page they are already on, in their role. Nothing goes through the admin panel.
- **Plain words:** "Sick today", "Mo is sick today", "Undo". No codes.

## Design references to test

- **Things 3:** today versus a later day; the occasional action tucked away, the frequent ones visible. Sick is occasional: it must not crowd every row.
- **Flighty:** what matters now: the Too few band and Dishy already say it; Sick must explain the gap, not add a second alarm.
- **Duolingo:** the tap answers at once with words and a real Undo.
- **Headspace:** one calm word.
- Not relevant: Airbnb (no new job detail), Todoist (no quick add), Linear (no new navigation).
