# Dishy picked fairly: council brief

## Chosen, 6 December 2026

**Set with the team, no button** (head chef: "we probably won't need a pick fairly button, we can just automate it day by day automatically since we will already know who will be on"). When a chef saves a day, each service left Not set that has someone on a section gets Dishy in that same Save, by the rule below. The roster file's Save the filled days does the same, day by day in date order, each day counting the days before it. The chef changes it with the picker or chooses No Dishy; a chosen Dishy is never replaced. No design round: the head chef chose the shape after round 1. Rejected: a Pick fairly chip (first chosen, then dropped as a tap nobody needs); a server job setting it each morning (a second writer to `team/<day>`, so a chef mid-edit could be told someone else saved).

## A section left empty, 8 December 2026

Found by the service council for [Off today](../sick-day-options/brief.md) (Break-it, round 1): a chef took the only Larder cook off Dinner and saved, and Dinner's Dishy stayed on Larder with nobody on it. The fair fill only picked services Not set, so nobody was set to do the dinner dishes, and Cleaning gave the close dishes to Larder. The owner asked for the fix on its own.

Now a Save also picks Dishy again for a service whose Dishy section nobody is on any more (taken off, moved, or a section taken off in Admin), while someone is on a section there (`tmDishyGone()`, `tmDishyOpen()`). The words say why: "Dishy picked fairly: Lunch Grill (nobody on Larder now; Ann: ...)". No Dishy stays a chef's choice. Until the Save the draft keeps the empty section, so the Dishy line still says "! Nobody on Larder at Lunch. Pick another section, or Save picks again." and Take off says "Save picks Dishy again." A Save that does not go through puts the empty section back in the draft (`tmDishyUndo()`), so the next Save picks again. A failed read of who did dishes saves the team as before and says Dishy is not set. No new read beyond the fair fill's own, no rule change.

Tests: `tests/todays-team.test.js`: Take off then Save picks Lunch again, says why and keeps Dinner's No Dishy (fails on the old code: four checks); the Save of sections that keeps a day's Dishy now moves a cook who leaves Larder still held.

## Build, 6 December 2026

- **Who did the dishes.** `teamDishy()` in `js/analysis-core.js` (node test in `tests/analysis-core.test.js`): from the 8 weeks of saved plans the nightly job already reads, everyone on a service's Dishy section did them, once per service; `scripts/analysis.mjs` puts it in `teamsum/main` as `dishy: { person: [last day, times] }` (about 1 KB, no new read). `tsClean()` in `js/prep.js` keeps it.
- **At the Save** (`teamSave()`, `tmRsSaveAll()`), only when a service is open: `tmDishyLoad()` takes the nightly count (already in memory, `tsLoad()`, however old) and reads the saved days after it up to the day before the planned day (one bounded query, usually 0 to 7 reads; with no count yet, from 5 Dec 2026, when Dishy began; at most 63 records). A broken saved day is left out, as the nightly count does. Drafts and later days never count. A service of the same day already set (by a chef or an earlier Save) counts as done today, so Dinner added later still sees Lunch's Dishy. `tmDishyFill()` rates each section by the person on it who has waited longest, then by its most recent person, then a random order seeded by the day, service and section (`tmSeed()`), so every phone gives the same answer. Lunch's pick counts as done for Dinner and for the next day.
- **Words.** The Save sentence ends "Dishy picked fairly: Lunch Larder (Ann: last did dishes 5 Dec, 1 time; Bo: not in 8 weeks), Dinner Pans (Sam: last did dishes 3 Dec, 2 times)." With no saved Dishy yet and a real choice: "Nobody has done dishes in the book yet, so it was picked at random." A person given both: "Dishy at Lunch too". A refused or failed write takes its own picks back out of the draft, so the next Save picks again. Words name "not since 5 Dec" until Dishy is 8 weeks old, then "not in 8 weeks". A failed read saves the team without Dishy: "Dishy not set: could not read who did dishes. Set it on the Dishy line." (the Dashboard's Not set row then shows too).
- **Same as last <weekday>** (`tmUseLast()`) no longer copies Dishy.
- **Rules:** no change (the same `team/<day>` shape; `teamsum/main` is written by the server job).
- **Tests:** `tests/todays-team.test.js` (the Save sets Larder and Pans for the shared-section case, which fails with a section rated by its most recent person; tomorrow's saved Dishy not counted; the words; a chef's Lunch kept; a failed read saves the team and says so; Lunch saved earlier counts for Dinner; a refused Save takes its pick back out; Same as last no longer copies), `tests/team-grid.test.js` (Still no section words end where the Dishy words start), `tests/roster-import-ui.test.js` (a day with no sections gets no Dishy), `tests/analysis-core.test.js`.
- **Code review (medium), fixed:** a same-day Dishy saved earlier was not counted; a pick stayed in the draft after a refused Save; the roster file's read could leave Save busy; an interrupted Save said nothing; "not in 8 weeks" claimed more history than the book has; the read's limit did not match its note; one broken saved day stopped every pick. Not changed: a later day saved before an earlier one is not counted for it (only days before count).
- **Before release:** the first night after merging fills `dishy` in `teamsum/main`; until then each Save reads the saved days since 5 Dec 2026 (a few reads). Measurements: no change to the page's layout (no chip), so the Dishy line keeps its implemented-app heights from the 5 Dec brief.

## Round 1 record

6 December 2026. Source commit `cda6f4d`. The head chef asked for Dishy to be picked at random and fairly among the sections rostered for Lunch and Dinner, "not the same person again before everyone else has done dishes". Proposal, evidence packet and the head chef's four answers: [proposal.md](proposal.md). Nothing is built. Role-based analysis, not research with staff; every height in this brief is a Preview estimate, none measured in the app.

## Round 1: should we build it?

**Verdict: Build (3 of 5); Build smaller (2 of 5: skeptic, keeper).** Cook, head chef, skeptic, new starter and keeper of the book, each a fresh agent given the same packet.

Why build: a real job twice a day, seven days a week, picked from memory today. One tap instead of four for the chef. No rules change, no new write, the same Save. It only fills a draft, so a wrong pick costs one picker change.

What the two Build smaller votes cut or fix (the lead takes all of them into the design):
- **Trust the history or do not call it fair** (skeptic). A random pick must never be labelled fair.
- **Count only saved days before the planned day** (keeper). A saved later day would make picks depend on the order days were planned.
- **Keep the pick in `js/prep.js`** (keeper): `js/analysis-core.js` loads lazily, for admin only. The nightly join goes in `js/analysis-core.js` with a node test.

All five agree on the open questions: fill only services that are Not set, never over a chef's choice (Filled for you); hide the chip once both services are set (a re-pick gives the same answer, the Smoker miss); one tap, not a fill by itself; by day is enough, and Lunch's Dishy counts against Dinner the same day; saved days only is fair once the gaps are closed and named.

Disagreement:
- **The note line** "Picked fairly: Lunch Larder (Ann, last did dishes 28 Nov)...": the skeptic says it repeats the pickers (the 10 Nov miss). The head chef wants more in it, a count to answer a complaint ("Ann: 2 in 8 weeks, last 28 Nov"). The lead: the note says who and why, which the pickers do not; it goes on Save.
- **The chip's words**: "Pick fairly" (the head chef's word) or "Pick by turn" (new starter: "fairly" also means "quite"). The head chef's call.

### Break-it findings (round 1)

| Scenario | Expected | Hypothesis or finding | Status | Smallest repair or check |
| --- | --- | --- | --- | --- |
| Shared section: Larder has Ann (Dishy yesterday) and Ben (never); Grill has Sam (3 days ago) | Ben, who has waited longest, gets a turn | A section rated by its most recent person: Grill wins, Sam repeats, Ben is shielded for weeks (cook, skeptic) | Risk, from the rule as written | Rate each section by the person on it who has waited longest; a tie goes to the section whose most recent person did it longest ago, then the seeded random. Node test for this exact case |
| A chef plans Monday on Sunday night, after saving Sunday's Dishy | Sunday counts | The nightly covers to yesterday (`scripts/analysis.mjs`), the week read starts Monday (`js/prep.js` planner week read): Sunday is in neither, so Sunday's Dishy section can be picked again | Risk, checked in source (skeptic, keeper) | On the tap, read the saved days after the nightly's last day up to the day before the planned day (one bounded range read, usually 1 to 7 records, only on the tap) |
| The nightly is late or failed | The pick still uses what is known, and says how far back | `tsFresh()` drops a record older than yesterday, so the chip would pick at random under a fair label | Risk, checked in source | Use the record however old it is, plus the range read above; name its end if the gap could not be read ("Dish history to 3 Dec") |
| `teamsum/main` or the range read fails (no signal) | Nothing filled, plain words | "No dish history yet: picked at random" is untrue after a failed read (keeper) | Risk | "Could not read who did dishes. Try again." Pickers stay Not set. "No dish history yet" only for a confirmed empty history |
| Last Dishy more than 8 weeks ago | Truthful words | Reads "never yet" (new starter, skeptic) | Risk | "not in 8 weeks" |

Survives (skeptic, from source): two phones picking for the same draft get the same answer; a person moved after the pick counts on the section saved.

Design references: Todoist (a known default, editable), Duolingo and Flighty (truthful words on real dates; never stale data presented as fair), Headspace (plain words on the action), Linear (the existing pickers stay the one control).

## The design after round 1 (superseded by Chosen above)

- **The chip** on the Dishy line, after the pickers: "Pick fairly" (or "Pick by turn"). Shows only when the day can be edited and a service with people on it is Not set.
- **The rule.** Per service in time order. Candidates: the sections someone is on for that service. Each person's last Dishy day comes from the nightly history (8 weeks) plus saved days read on the tap, only days before the planned day. A section is rated by the person on it who has waited longest (never in 8 weeks first); ties by the section's most recent person, then a random order seeded by the day and the service. Lunch's people count as done for Dinner that day.
- **The note** under the line, Filled for you style, until Save: "Not saved yet. By turn: Lunch Larder (Ben: not in 8 weeks), Dinner Grill (Sam: last 28 Nov, 2 in 8 weeks)."
- **Same as last <weekday>** no longer copies Dishy.
- **Costs:** the nightly adds `dishy: { person: [last day, times in 8 weeks] }` to `teamsum/main` (no new read there, about 1 KB). The tap makes one bounded range read of the gap days. No rules change.
