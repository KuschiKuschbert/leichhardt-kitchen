# Show nights: taking the hotel's events further (council round 1, 17 Dec 2026)

**Status: round 1 done (Build smaller, 5 of 5). Round 2 (designs) waits for the owner. No change to the book.**

## What was asked (owner, 17 Dec 2026)

After the acts were built (14 Dec, [events brief](../events-options/brief.md#ticketed-shows-and-their-acts-owner-14-dec-2026)): "Can we take that to over 9000? Show me how before we improve and start coding."

The [proposal](proposal.md) lists 12 ways, sorted by what the hotel's ticket listing gives at no cost, what needs an owner decision, and what is never kept. The [evidence packet](packet.md) holds the contracts every reviewer read. [Today's pictures](today/): Implemented app, click-test stand-in, made-up shows, origin/main 9df4c28. Five fresh reviewers (`opus`), role-based analysis, not research with staff.

**What the listing can and cannot say** (read 17 Dec 2026): 12 Leichhardt shows, NYE then 28 Jan to 27 Aug 2027 (6 comedy, 5 music, the NYE party), each with genres. It has no tickets sold, no capacity, no sold-out flag and no doors time, so **it cannot say how busy a night will be.** Only the kitchen's own KBSnap covers can, later.

## Verdict: Build smaller (5 of 5)

| Reviewer | Verdict | Main point |
| --- | --- | --- |
| Cook mid-service | Build smaller | I never open Functions and events in service, so 1 to 5 are planning help, not a service win. Only item 8 would reach my bench, and only as one quiet line on ticketed show days. First choice: the show in the printed prep sheet's header (item 9). |
| Head chef | Build smaller | Problem 1 is real and cheap: 12 shows booked months ahead show 14 days out, after the roster is written. Twelve new things for one or two shows a month is too much. Ship the season ahead with Cancelled first; bring the covers back once show nights prove they change the kitchen. |
| Skeptic | Build smaller | The card already shows the act, the kind and the time. Problems 2 to 4 are guesses with no covers behind them. Items 8 to 12 reopen choices already made. Before the season goes live, the shows must say when they were last read. |
| New starter | Build smaller | Items 1 to 4 keep "Not functions" true. A show on Prep or the prep sheet reads like a job for me. Months ahead, every date needs its month ("Thu 28 Jan"), and the season needs its own fold. |
| Keeper of the book | Build smaller | Items 1 to 3 cost no new read and ask nothing new of the search. Give ticketed shows their own horizon instead of raising the 21 days, or every weekly event repeats for eight months. The genre needs its own field: the kind is cut at 20 characters and the week strip prints it whole. |

## What to build, item by item

| Item | Keep | Defer | Cut | Result |
| --- | --- | --- | --- | --- |
| 1 The season ahead | 5 | | | **Build** |
| 2 Genre on the line | 5 | | | **Build**, its own field, at most two words |
| 3 Early and late shows on one line | 3 (cook, new starter, keeper) | 1 (head chef) | 1 (skeptic) | **Build** |
| 4 Cancelled said, not vanished | 4 | 1 (skeptic) | | **Build**, "Cancelled" only from the listing's own flag, never guessed from a show going missing |
| 5 New show in the Inbox | 1 (cook) | 4 | | Defer |
| 6 Book the band's meals from the show | 1 (cook) | 4 | | Defer |
| 7 What the last show did (covers) | | 5 | | Defer: waits for cover stats stage 2 and enough show nights |
| 8 On the day on Home, Prep or the screens | | 2 (cook, keeper) | 3 | Not now: reverses the 13 Dec choice; the owner's call |
| 9 The show on the printed prep sheet | 1 (cook) | 3 | 1 (new starter) | Defer; the cook's first choice, the new starter's worry (reads like a job) |
| 10 The act's photo | | | 5 | Cut |
| 11 Doors and set times from the description | | 2 | 3 | Cut (reverses "never a description"; descriptions hold prices) |
| 12 A link to the show page | | 1 | 4 | Cut |

**Disagreement:** item 9 (the cook wants the show on the paper on the bench; the new starter says paper on the bench reads like a job). Item 3 (the skeptic would cut it). Item 8 (cut or later; nobody wants it now).

## Corrections to the proposal (keeper, checked by the lead)

- `IsRescheduled`, `TourName` and `AvailabilityDate` are **not** among the fields the job asks for (`TICKET_FIELDS`, `scripts/events-core.mjs`). Only `Categories` and the dates are free. So "Moved to" is out; "Cancelled" comes from `IsCancelled`, already asked for.
- Item 5 would need one more read a day in the Inbox and a record of shows already seen. Item 7 cannot say when the rush comes: KBSnap keeps lunch and dinner totals, no time of day.
- Item 6's prefilled form must not overwrite a draft kept on the device.

## Leading break-it findings

| Scenario | Evidence | Repair before readiness |
| --- | --- | --- |
| **A stale ticket list looks up to date.** The ticket search fails but What's On reads: the job keeps last night's shows and writes `okAt: now`, `failedAt: 0` (`scripts/nightly-events.mjs`, `readEvents()`), so the card says nothing. True today, for 21 days; a season would freeze for months. | Reproduced in source (lead read it) | A separate read time for the shows, and an old-shows line in words. Its own fix, before the season. Check in `scripts/events-check.mjs` |
| **The season vanishes on a failed night.** Carried shows are clamped to 21 days (`carry()` in `buildDays`), so a failed search drops everything past day 21; with item 5 they would all come back as "new". | Source (keeper); Risk | Keep carried ticketed shows to their own horizon. Emulator case in `scripts/events-check.mjs` |
| **A cancelled last show stays on.** The last show to come is cancelled, the search answers no shows, `hadShows()` keeps last night's list, and the cancelled show is carried as on. | Source (keeper); Risk | Tell "no shows" from "all cancelled". Emulator case |
| **A long genre breaks two places.** `evDay()` cuts the kind at 20 characters; Today's team's week strip (`tmEvWord`, `js/prep.js`) prints it whole. | Source (keeper) | A separate genre field; tests in `tests/fn-events.test.js`, the week strip, `tests/safe-text.test.js` |
| **A wrong day months ahead.** "Sat 19" with no month is fine for 14 days, a trap for August. | Risk (new starter) | The month on every season date |

## Chef first and What it records

- **Fix where you see it:** fails for a wrong genre or a stray show: it is fixed in the job's word list, not on the card (head chef). Accepted as before (13 Dec): the hotel's listing is the source.
- **Plain words:** pass: "Shows ahead", "Cancelled", genres as the hotel writes them.
- **What it records:** nothing new that nobody sees; items 1 to 4 show on Functions and events and Today's team's week. **Replaces:** nothing.

## Contract fit

Needs work. Items 1 to 4 stay on Functions and events, inside the 13 Dec placement. Unresolved: the stale ticket read shown as current (conflicts with the old-list contract and Flighty's "no stale status shown as live"); "Cancelled" in words, never red alone (red is a failed save); and not evidenced: a season fold at 390 px with a function today, where the closed line must keep Service view on the first screen, and the 1920 front of house screen.

## Next

1. **A fix first, no council (a bug in what is built):** the shows say when they were last read, kept apart from What's On's read time.
2. **Round 2, if the owner says go:** the design frame, three designs for items 1 to 4 (where the season sits, how genre and Cancelled read, the month on far dates), seven scorers, one recommendation.
3. **The owner's calls:** item 8 (show-day line on Home, Prep or the screens) and item 9 (the prep sheet header) stay off unless the owner wants them in round 2.
