# Show nights: taking the hotel's events further (council round 1, 17 Dec 2026)

**Status: built (owner, 17 Dec 2026: "I take the recommendation"; the fix shipped first, #1202). The mix M is on the Events at the hotel card, with the night job's season, genre and cancelled shows and the break-it repairs below. No new chip, tab or page for functions and events.**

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

## Next (round 1)

1. **A fix first (a bug in what is built): done, 17 Dec 2026.** The shows say when they were last read, kept apart from What's On's read time ([events brief](../events-options/brief.md#the-shows-own-read-time-owner-17-dec-2026)).
2. **Round 2: below.** The owner said go on 17 Dec 2026, "keep the whole app kitchen first": no new chip, tab or page for functions and events.
3. **The owner's calls:** item 8 (show-day line on Home, Prep or the screens) and item 9 (the prep sheet header) stay off.

## Design frame (UI and UX designer, 17 Dec 2026)

- **Must stay visible:** on the busiest day (a function today and a show tonight, 390 px) the card stays one closed line and Service view stays on the first screen. The line says "Today: 19:30 [show]", and "Cancelled" if tonight's show is. Nothing else joins the closed line.
- **Loudness:** nothing new earns loud. Service view stays the loudest thing. "Cancelled" is plain ink words, never red (a failed save) or amber. The old-shows line keeps its attention edge.
- **Devices:** phone: the closed line, the season behind it. Tablet (768): Service view's foot is near the bottom of the first screen, so anything added above the functions pushes it off. Section screen: not where planning happens. Front of house 1920: the empty width can hold a season column with no extra height. Laptop: the season can be open.
- **Placements:** the season (a) inside the existing Next week fold, (b) a fold of its own, (c) Today's team's week through its existing week arrows (no chip, read or page; `LK_FN.events(d)` has no 14-day cap). Genre inline on the grey line, or the season only, never in the strip (its day cells are about 50 px at 390). Early and late shows in the time column, or after the name. Cancelled in words on the row (a strike alone is not enough); the strip skips a cancelled show; the night job keeps cancelled shows (today it drops them). The month on every far date (month headings alone fail).
- **Fiftieth use:** the same 11 shows sitting open on the everyday path at 768 and 1920; "Cancelled" lingering on the phone's closed line.

## The three designs (17 Dec 2026)

Each design needs the same night job work (not drawn): ticketed shows kept to their own horizon (all the listing holds, the weekly events stay at 14 days), the genre in its own field from the listing's categories ("Music" left out, two words at most), a cancelled show kept for 14 days with its flag. No design adds a read, a rule, a chip, a tab, a page or a sheet.

- **A, In the Next week fold (changes the least).** The two weeks stay. Next week's fold ends with its own closed line, "Shows ahead · 9 shows, to 27 Aug"; a tap lists every show past the 14 days, each date with its month ("Thu 28 Jan"). The genre joins the grey line on every show, this week included ("Concert · Acoustic, rock · one-off"). Two shows one night stack their times in the time column. A cancelled show keeps its row: "Cancelled:" in bold words, the name struck through. Today's team unchanged.
- **B, A shows fold of its own (rethinks the card).** The weeks stay quiet, no genre. The season is a fold of its own at the card's foot, "Shows ahead · 9 shows, to 27 Aug", under month headings ("January 2027"), each date with its month, the genre in its grey line. A second show is said after the kind ("Comedy · also 20:00"). A cancelled show says "Cancelled" in its grey line, nothing struck. On the 1920 front of house screen the shows are a third column beside the two weeks: the next five, then "More shows · 4" folded.
- **C, Plan them in the week (removes the most from the card).** Functions and events keeps its 14 days, with the genre and Cancelled in words, and one quiet line at its foot: "Next show after these two weeks: Thu 31 Dec, No Strings: NYE Party. 8 more to 27 Aug, on Today's team's week." The season lives on Today's team's week, where the roster is planned: the existing ‹ › arrows reach any week the hotel lists shows for; a show day's word in the strip says "Show 20:00" ("Cancelled" for a cancelled one); under the strip one line per show that week, with its act and genre ("Thu 28 Jan 20:00 Rapper Example - Summer Tour with special guest A Support, Concert · Hip hop, rap").

**How they differ:**

| | A | B | C |
| --- | --- | --- | --- |
| Where the season sits | Inside Next week's fold, its own closed line | Its own fold at the card's foot; a third column at 1920 | Today's team's week (‹ › arrows), one foot line on the card |
| Genre | Every show line, both weeks too | The season only | Every show line, and Today's team's show line |
| Two shows one night | Stacked in the time column | "also 20:00" in the grey line | "18:00 and 20:00" in Today's team's line |
| Cancelled | Bold "Cancelled:" and the name struck | "Cancelled" in the grey line | Bold "Cancelled:", and "Cancelled" in the strip |
| Grouping | A plain list, the month on each date | Month headings and the month on each date | A week at a time |

## Measured (Preview, 17 Dec 2026)

Click-test stand-in, origin/main 9df4c28 plus this branch. A function on today (Club lunch) and a show tonight. Made-up season of 11 shows over 8 months ([designs/common.js](designs/common.js)), drawn by [study.cjs](study.cjs). Ann (cook) at 390 and 768, Fay (front of house) at 1920, Sam (sous chef) on Today's team. "Now" is today's card drawn from the same shows. Pictures: [previews/](previews/) (`<design>/<view>-<width>.png`), numbers in [previews/study.json](previews/study.json). The designs redraw the card after the page draws; the real shell, header and Functions band are in place.

| Measure | Now | A | B | C |
| --- | --- | --- | --- | --- |
| Service view top, 390, card closed (screen ends 776) | 484 | 484 | 484 | 484 |
| Service view top, 390, card opened by a tap | 958 | 1009 | 1008 | 1026 |
| Service view top, 768 (screen ends 1024) | 843 | 863 | 894 | 911 |
| Service view top, 1920 front of house (screen ends 1080) | 896 | 896 | 1025 | 924 |
| Taps to see a show 6 weeks ahead, phone with a function today | not shown | 3 (closed line, Next week, Shows ahead) | 2 (closed line, Shows ahead) | 8 on Today's team (open it, the date list, › six times) |
| Taps to see it at 1920 | not shown | 1 | 0 (next five), 1 for the rest | not on the front of house screen |
| Taps to see tonight's show | 0 | 0 | 0 | 0 |
| Sideways scroll, page errors | none | none | none | none |
| New reads, rules, chips, pages | | none | none | none |
| Files to change (besides the night job) | | `js/functions.js` | `js/functions.js`, `css/app.css` (three columns) | `js/functions.js`, `js/prep.js` (Today's team's week) |

Not evidenced in the preview: the night job's work, Extra large text, the tablet in landscape, a section screen at the bench, Today's team on a real far week (C's preview draws the week of 25 Jan in place of this week, so its date button still says 17 December).

## Round 2 scores (17 Dec 2026)

Seven scorers, each given the packet, the pictures and the numbers above, scoring 1 to 10.

| Scorer | A | B | C | Main point |
| --- | --- | --- | --- | --- |
| Cook | 8 | 5 | 4 | A keeps my week where it was. C hides the shows where I never go. |
| Head chef | 8 | 6 | 4 | A plans the season with no new place. C's 8 taps and sous-only Today's team lose front of house. |
| Skeptic | 6 | 3 | 5 | B's 1920 column pushes Service view to 1025, off the screen on the fiftieth use. A's fold inside a fold does not say shows are inside. |
| New starter | 6 | 7 | 3 | Stacked times read as a range (18:00 to 20:00). A strike is hard to read. |
| Keeper | 8 | 6 | 4 | C's › arrows cost 1 to 7 reads a tap; "Cancelled" in a roster cell reads as a cancelled shift. |
| Screen designer | 7 | 5 | 4 | Month headings repeat the month already on every date. B's grey "Cancelled" is too quiet. |
| UI/UX | 7 | 4 | 5 | "9 shows" counted the cancelled one. A nested fold costs a tap with no word on it. |
| **Total** | **50** | **36** | **29** | A first for 6 of 7 scorers; the new starter put B first. |

## The mix (M, 17 Dec 2026)

| Part | From | Taken or left, and why |
| --- | --- | --- |
| Genre on every show line | A | Taken: the cook and head chef plan by kind of crowd, this week too. |
| "Cancelled:" in bold words | A, C | Taken, without A's strike (hard to read, the new starter). Never red or amber. |
| Two shows one night | A | Times stacked, and "2 shows" in the grey line so they do not read as a range. |
| Season in its own fold at the card's foot | B | Taken, but closed at every width (B's 1920 column failed the fiftieth use). Not inside Next week (A's fold in a fold hid it). |
| The closed line says what is inside | new | "Shows ahead · 8 shows, to 27 Aug · 1 cancelled": the count leaves the cancelled show out and names it. |
| Month on every date, a year line where the year turns | A, B | Taken; month headings left out (they repeat the month). |
| Two columns when open at 1100 px and wider | B | Taken: the open season takes half the height on the front of house screen. |
| Today's team's week | C | Left out: 8 taps, sous chefs and the head chef only, reads on every arrow, and "Cancelled" in a roster cell reads as a cancelled shift. |

**What M is.** The card as it is now, with the genre on every show and "Cancelled:" in words. Under both weeks one closed line, "Shows ahead · 8 shows, to 27 Aug · 1 cancelled"; a tap lists every show past the 14 days, each date with its month, "2027" where the year turns, two columns on a wide screen. Pictures: [previews/m/](previews/m/), with `fn-cancel-390.png` for a cancelled show tonight.

| Measure (Preview) | Now | M |
| --- | --- | --- |
| Service view top, 390, card closed (screen ends 776) | 484 | 484 |
| Service view top, 390, card opened | 958 | 1009 |
| Service view top, 768 (screen ends 1024) | 843 | 914 |
| Service view top, 1920 front of house (screen ends 1080) | 896 | 948 |
| Taps to see a show 6 weeks ahead, phone with a function today | not shown | 2 (closed line, Shows ahead) |
| Taps to see it at 1920 | not shown | 1 |
| Tonight's show, cancelled, phone closed line | | "Today: Cancelled: 19:30 Solo Sin..." |
| Sideways scroll, page errors | none | none |

**Contract fit.** No new chip, tab, page, sheet, read or rule. The fold is the card's existing closed-line pattern. "Cancelled" is plain ink. Service view stays on the first screen at 390, 768 and 1920 (768: its foot at about 962 of 1024).

**Reference fit.** Things 3 (a quiet Upcoming list behind one line), Flighty (the cancellation said in words on the row, not only a colour).

**Main downside.** Nothing of the season is seen at a glance: 2 taps on a phone with a function today, 1 at 1920. The 768 tablet loses 71 px above Service view.

**Review status.** M is the lead's synthesis of the seven scores. It was drawn and measured, not scored again by the council.

## Break-it findings for whichever design is built

| Finding | Repair |
| --- | --- |
| Phones not yet updated would show a cancelled show as on, and the strip would print "Concert 19:00". | Keep cancelled shows outside `days` (their own list), or ship the phone change before the night job keeps them. `ticketDays` counts cancelled shows in `shows`. |
| Two sessions one night with one cancelled would merge into one row. | Merge only when the name, the day and the cancelled flag match. |
| The new fold snaps shut when the card redraws (the toggle memory knows `ev-next` and `ev-all` only). | Add `sn-ahead` to the toggle memory. |
| The season can go stale with no words. | The old-shows line (built in the fix) also shows on the season's closed line. |
| `evDay` drops the id; days 14 to 20 hold weekly entries; `ticketDays` and `carry()` stop at today + 20. | The season gets its own end date and list in the night job, not `days`. |
| A postponed show vanishes without a word. | Keep it like a cancelled one, said "Postponed". |

## Recommendation (round 2)

**Recommend M.** It keeps A's strengths (first for 6 of 7), takes B's own fold and wide-screen columns without B's 1920 column, and answers the scorers' main points (no strike, "2 shows", the count without the cancelled one, no fold in a fold). Building it changes `js/functions.js` and the night job (`scripts/nightly-events.mjs`, `scripts/events-core.mjs`) with the break-it repairs above, and the click tests and events check with them. The owner chooses; nothing is built until then.

## Built (owner, 17 Dec 2026)

The owner took the recommendation. What was built, and how each break-it finding was met:

- **The night job** (`scripts/events-core.mjs`, `scripts/nightly-events.mjs`): the record keeps `shows`, every ticketed show from today on (at most 60), each `{ id, d, t, n, a, k, g, x }`, `x` "c" for cancelled and "p" for postponed. Cancelled and postponed shows are only ever in `shows`, never in `days`, so a phone not yet updated never shows one as on. The genre `g` comes from the listing's categories (`genreOf()`: "Music" and the kind's own words left out, two at most, a long word or a $ refused) and is also on the ticketed entries in `days`.
- **Never an empty season:** a failed What's On night, a failed search, or a search that suddenly answers nothing keeps last night's `shows`. `hadShows()` counts a season whose next show is months away. A listing whose only shows are cancelled is a good read (it counts `listed`, cancelled ones too), so a cancelled show comes off instead of being kept as on.
- **The card** (`js/functions.js`, `evShows()`, `evOn()`, `evMerge()`, `evAhead()`; `css/app.css`): the genre on every show's grey line; "Cancelled:" or "Postponed:" bold in ink before the name, the kind not said, nothing struck; two sessions of one name, day and state on one row with stacked times and "2 shows"; a cancelled show never counted as an event; the phone's closed line "Today: Cancelled: 19:30 ..."; Shows ahead at the card's foot, closed at every width, its line saying "5 shows, to 20 Nov · 1 cancelled" ("Old list" first when the shows are old); opened, each date with its month, a year line where the year turns, two columns at 1100 px and wider, its line kept to shut it. It stays as the person left it when the page draws again. A show the ticket listing cancelled that What's On still lists under its name is said once, as cancelled (found by the code review).
- **Today's team:** `LK_FN.events()` still reads `days` only, so the week strip never shows a cancelled show. `js/prep.js` is not changed.

Tests: `scripts/events-check.mjs` (genre, season, cancelled kept apart, failed nights, a far-only season, cancelled only), `tests/fn-events.test.js` (the season block), `tests/safe-text.test.js` (`g` and `shows`), proof `tests/proofs/show-season.proof.js` (11 of 11 on the new book, 4 fail on the old one).
