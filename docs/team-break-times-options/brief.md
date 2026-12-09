# Usual break times and the 2 hour split (Today's team)

Head chef, 9 December 2026: "In our Today's team, we learn when we usually set staff breaks and what time we send the majority on breaks, and then pre-set break times for staff. Can we also make the default selected break duration 2 hours?"

Asked two questions, the head chef chose:

- **2 hours is the split on long days.** On a day of 9 hours or more the split is 2 hours instead of 2.5, everyone together, shown as "Split 2 h". Short shifts keep their 30 minute break. A 2 hour break now counts as a split everywhere (Home, On break now, Your day, the chef hat).
- **The usual break is filled in by itself.** When someone is put on a service, their usual break appears straight away, not saved, for the chef to check and Save.

## What it does

- `TM_SPLIT` is 120 (was 150) in `js/prep.js`. Spread them on a long service and + Break on a long day start on a 2 hour split, 4.5 hours in. A 2.5 hour split is still offered and still a split. A 2 hour break saved before today now reads as a split.
- The nightly job (`scripts/analysis.mjs`) already reads 8 weeks of saved plans for the usual sections. `teamBreaks()` in `js/analysis-core.js` counts, from the same read, the start the kitchen uses most for a split (2 hours or more) and for a meal break, per weekday and service. It needs 3 days or more and a clear top (days, then people). A tie gives nothing. It goes in `teamsum/main` as `brk`.
- On Today's team, Add staff, Add a service and Fill from the roster file call `tmBrPreset()` for each person once their services and hours are in. Someone with no break that day gets the usual break: a split on a day of 9 hours or more, else a 30 minute meal break. It goes through `tmBrDefault()`, so it is inside their hours and still to come today. A meal break moves up to an hour off someone already on break then; a split stays with the others. With no usual time, or a time not free, nothing is filled in.
- The line under the list names what was filled in: "Usual breaks filled in: Ann split 14:30, Bo split 14:30." The roster summary says how many people got one. Nothing is saved until Save.

## Council: quick check

`Verdict: Build (quick check, no new tab, button, pop-up or step; the head chef chose the design)`

**Round 1, is it needed.** Yes. Breaks are set every day by hand, and the kitchen sends most people at the same times each weekday. The nightly count already reads the plans, so the learning costs no read. The 2 hour split is the head chef's own number.

**Chef first.** The chef fixes a wrong time where it shows, in the same picker as before. Plain words: "Usual breaks filled in", "the usual on Saturdays". Nothing to type. The default comes from what the kitchen did, not a setting to look after.

**Where it goes and how loud.** Inline, in the existing break line under each person, and one sentence in the existing line under the list. No new piece, nothing over a list, no sheet.

**Taps on a 390 px phone.** Before: Add staff (3 taps for one person and one service), then + Break and a time picker (2 to 3 taps) for each person. After: the same 3 taps, and each break is already there; changing one is the old 2 taps. For 6 cooks about 12 to 18 taps fewer. Lines: the same (each break line was going to be there once set).

**Try to break it.**

- *A learned time feeds itself.* A chef who accepts the filled-in time adds another day of it. That is what "usual" means, and a change the chef makes counts the same way, so a new habit takes over after 3 weeks of that weekday.
- *History from before the 2 hour split.* A 2.5 hour split and a 2 hour one both count as a split. Only the start is learned, never the length, so old 2.5 hour splits do not bring 2.5 hours back.
- *Today after the usual time.* Nothing is filled in: never a different time picked instead.
- *A late or failed nightly count.* `tsFresh()` gives nothing, so nothing is filled in (the rule the usual sections follow).
- *Someone who already has a break.* Left as they are. Same as last week, Undo, Put back and Spread them are unchanged.

**Reads.** None new. `teamsum/main` is read once a kitchen day by `tsLoad()` already, for the planner's chefs (`tsCan()`).

**Rules and saved data.** No rules change: the break is saved as `{ id, sh, at, len }` as before. An older phone reads a 2 hour break as 120 minutes, not a split, until it updates. Rolling back puts the split at 2.5 hours and ignores `brk`.

## Tests

- `tests/analysis-core.test.js`: `teamBreaks()`, the 3 day rule, a tie, a break for someone not on the service, a start off the quarter hour, old 2.5 hour splits.
- `tests/team-break-times.test.js` (new): a long day gets the 2 hour split at the usual time together, a short day the usual meal break, the next person moved off it, nothing saved before Save, today after the usual time and no usual time fill nothing.
- `tests/todays-team.test.js`: Spread them and + Break on a 10:00 to 22:00 shift start on a 2 hour split.
- `tests/team-hours.test.js`: Mo's long day across three services takes a 2 hour split, and his 2nd break an hour after it.
- `tests/roster-import-ui.test.js`: Fill from the roster file fills the usual breaks, the card counts them, Save keeps them.
- `tests/proofs/team-break-times.proof.js`: the proof sheet, old book beside new (`npm run prove -- team-break-times`).
- `scripts/analysis-check.mjs`: `teamsum/main` carries `brk`.
