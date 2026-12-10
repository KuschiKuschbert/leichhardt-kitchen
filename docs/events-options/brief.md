# The hotel's events in the kitchen book: council round 1 (10 Dec 2026)

**Status: round 1 done. Nothing built. The owner answered round 1's questions; round 2 is next.**

## Owner's answers (10 Dec 2026)

- **Ticketed Events: hold for now.** What's On and the event pages only, until the hotel's own Ticketed Events page shows gigs again.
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

1. **What's On and the event pages only, with a plain read.** The Ticketed Events page waits until the hotel's own page shows gigs again (head chef, skeptic, keeper). This departs from the owner's choice of 10 Dec: the owner's call.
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
