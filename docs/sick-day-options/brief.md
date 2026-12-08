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

To come: the design frame, three designs with previews, scores, a mix of all three and one recommendation.
