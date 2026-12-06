# Fair Dishy: proposal and evidence packet (round 1)

6 December 2026. Source commit `cda6f4d` (main). Nothing is built. Role-based analysis, not research with staff.

## The problem

Since 5 December the chef sets Dishy on Today's team by hand: one picker per service ("Dishy  Lunch [Larder ▾]  Dinner [Grill ▾]"), saved with the day (`team/<day>.dishy = [{ sh, sec }]`). Sections, not names (head chef, 5 Dec 2026). The head chef now asks (6 Dec 2026):

> "Can we make it random and fair for the people that are rostered on that day and night? I want to spread the dishy load equally and random by section but not the same person again before everyone else has done dishes."

Who has it: the head chef and sous chefs, every day they plan the team (about 7 days a week, 2 services). Today they pick from memory, so the same cooks can end up on the dishes, and nobody can show it was fair.

## The head chef's answers (6 Dec 2026, before the council)

1. **Two cooks on the Dishy section: both count** as having done dishes. Dishy stays saved by section. No new saved field, no rules change.
2. **One tap, the chef saves.** A "Pick fairly" chip on the existing Dishy line fills Lunch and Dinner in the draft. The chef can still change either picker, then the one Save as now.
3. **Everyone on a section** takes turns, the head chef and sous chefs too when they are on a kitchen section for that service.
4. **Same as last <weekday> stops copying Dishy.** It copies people, sections and breaks; Dishy is then picked fairly.

## The change

- **Fair rule.** For each service, in time order (Lunch, then Dinner): the candidates are the sections someone is on for that service. Each section's "last Dishy" is the most recent day any of its people was on a Dishy section (never counts as oldest). The section whose people did dishes longest ago wins. A tie (common in the first weeks, when nobody has history) is broken at random, with the random order seeded by the day and service, so every phone and every tap gives the same answer for the same draft. After Lunch is picked, its people count as done today, so Dinner goes to someone else when anyone else is on. Result: nobody is picked again while someone rostered that service has gone longer without, which is "not the same person again before everyone else". When only people who have all done it are on, the one who did it longest ago is picked.
- **History, no new read.** The nightly job (`scripts/analysis.mjs`, 03:00) already reads 8 weeks of `team/<day>` plans to build `teamsum/main`. It adds `dishy: { <person>: <last day> }` from those plans (join `dishy` with `on`). The planner already reads `teamsum/main` once a kitchen day (`tsLoad()`). Saved days after the nightly's last day (today, and saved days ahead in the week being planned, already read by the planner's one week read) are added in the browser. Drafts never count.
- **The chip.** On the Dishy line, beside the pickers: "Pick fairly". It fills services with people on them that are Not set (or all services? see open question). Then a line under it in the Filled for you style: "Picked fairly: Lunch Larder (Ann, last did dishes 28 Nov), Dinner Grill (Sam, never yet). Not saved yet." The pickers stay; the chef can override. Undo by changing a picker, or not saving.
- **No history yet** (nightly not run, or `teamsum` stale or failed): it still picks among the rostered sections at random, and says so: "No dish history yet: picked at random."
- **Same as last <weekday>** no longer copies Dishy.

## Cost

- Reads: none new (teamsum/main and the week read are already made by the planner). Writes: none new (the same Save).
- Rules: no change. `teamsum/main` is written by the server job.
- Files: `js/analysis-core.js` (a `teamDishyLast()` beside `teamStints()`), `scripts/analysis.mjs` (one more field), `js/prep.js` (the chip, the pick, `tsClean()`), maybe a few lines of `css/app.css`; tests in `tests/todays-team.test.js` and a node test for the pick and the nightly join. Docs: this brief, `docs/prep-book.md`, `docs/session-map.md`, README line.
- Risk: medium-low. The pick only fills a draft. A wrong pick costs a chef changing a picker.

## Taps and lines (Implemented app numbers from `docs/dishy-options/brief.md`, mocked browser, 390 x 844)

| | Today | Proposed |
| --- | --- | --- |
| Set Dishy for Lunch and Dinner, plus Save | 4 + Save | 1 + Save (override still 2 per service) |
| First person row at 390 px | 410 px | about 410 to 440 px (the chip may wrap the Dishy line; the note line under it adds about 20 to 40 px until saved). Not measured |
| Same as last <weekday> on an empty day | fills Dishy | leaves Dishy Not set; one more tap (Pick fairly) |

## Current contracts (excerpts)

- **Dishy (chosen 5 Dec 2026, `docs/dishy-options/brief.md`):** pickers per service on one plain line above the sticky services head (`.tm-dishy`), not sticky, said once, no row tags. "Not set", the sections someone is on for that service, "No Dishy" (saved as its own answer). A section with nobody on it: "! Nobody on Fryer at Dinner. Pick another section or Not set." Home: "Grill + Dishy" in the board's accent while the shift shown has it, else "Dishy at Dinner". Cleaning gives the Night KP jobs to the last service's Dishy section. The Dashboard shows a quiet "Not set / Dishy for Lunch and Dinner" row.
- **A plan's one-line setting (`docs/design-patterns.md`):** a choice for a whole service sits on one plain line above a list's sticky head, one existing picker per service, never inside the sticky head. A choice that points at nothing says so in bold words, no colour band. Said once.
- **Filled for you (`docs/design-patterns.md`, head chef 13 Nov 2026):** when the book fills a box from what it knows, a neutral word tag (never green or orange), one line right under the boxes says what was filled and where from, with a 44 px button to empty it. It fills only empty boxes, never over what was picked.
- **Today's team (`docs/prep-book.md`, Today's team):** one dated draft, one Save, Save off with nothing to save; the planner reads `team/<day>` for the week once and `teamsum/main` once a kitchen day; suggestions (Usually, Often) only from a fresh nightly count (made today or yesterday), never from old plans without saying so.
- **Never guess, never save nothing (CLAUDE.md):** no match or more than one: show a card that says so.
- **One clock:** days by `dayNow()` (Queensland).
- **Colours:** people surfaces are sage; a green draft assignment is not Saved; amber is attention (Too few); red only a failed Save. The chip is a neutral `.chip`.

## Where it goes (rule excerpt, `docs/design-patterns.md`)

Inline is the start. A fold is for detail a cook wants sometimes. A sheet or pop-up on a service page needs the head chef's OK. Loud is for a consequence. Say it once. Check the opening screen on the busiest day at 390 px. Devices: phone 390, kitchen tablet 768, five section screens 1920 x 1080 touch read from the bench, laptop 1280.

## Design misses that apply (`docs/design-misses.md`)

- 15 Nov, a shift like Smoker: a choice most days never need was on the everyday path. Ask: is the chip on the everyday path when Dishy is already set?
- 10 Nov, On today: each fact shown twice. Ask: does the "Picked fairly" note repeat what the pickers say?
- 9 Nov, the planner was noisy with a whole real day on it. Ask: judged with a whole real day?
- 19 Nov, Prep's opening screen on the busiest day.

## Chef first

- Fix where you see it: yes, the same Dishy line on Today's team, in the chef's role. Override is the existing picker.
- Plain words: "Pick fairly", "last did dishes 28 Nov", "never yet", "No dish history yet: picked at random". Nothing to upload. Works with no history (random).

## Design references to test

Todoist (a known default, visible and editable), Duolingo (each tap answers truthfully: says who and why), Headspace (one word: Dishy), Linear (reuse the picker and chip, no second control), Flighty (real data: last did dishes on a real date, never stale data presented as live).

## Open questions for the council

1. Should "Pick fairly" fill only services that are Not set, or replace all (a re-pick)? Replacing a chef's choice goes against Filled for you.
2. Should the chip hide once both services are set (the Smoker miss) or stay as "Pick again"?
3. Should the pick happen by itself when the day has people and Dishy is Not set (zero taps), as a Filled for you draft? (The head chef chose one tap.)
4. Is "last did dishes" by day enough, or should Lunch and Dinner count apart (a cook on Lunch Dishy and on Dinner the same day)?
5. Planning ahead: picks for Tuesday made on Sunday cannot see Monday's draft. Saved days only count. Is that fair enough?
