# Evidence packet: Functions day card and Day prep (5 December 2026)

**Label: implemented app on the click-test stand-in (`tests/fake/`), synthetic data, role-based review.** Source commit `40a73c9` of `main`. Measured with [`study.cjs`](study.cjs) (`node docs/fn-day-summary-options/study.cjs`, today's app), pictures and numbers in [`today/`](today/) and [`today/study.json`](today/study.json). Nobody has watched a person use these screens. Read the [proposal](proposal.md) first.

## The fixture (the same for every design)

Today Sun 6 Dec, 14:00: **Club lunch** (4 Antipasto, one round 14:30), **Birthday 60th** (2 Antipasto and 3 Pizza over rounds 14:10, 14:50, 15:30), **Central Queensland Beef Producers Annual Christmas Luncheon and Awards** (a long name: 120 guests, Antipasto 6, Seafood 4, Vege 2, Aussie 2 over two rounds). Mon 7 Dec: **Wedding reception** (3 Antipasto, 2 Pizza, 2 Seafood), **Hens do** (cancelled, 2 Yum Cha), **Stag night** (overnight: round 1 at 22:30 Monday with 3 Pizza and 1 Aussie, round 2 at 00:30 Tuesday with 2 Pizza and 1 Aussie). Tue 8 Dec: **Corporate lunch** (2 Antipasto, 2 Vege). Wed 9 Dec: **Quiz night** (2 Pizza, 1 Antipasto). Nothing on Thu, Fri, Sat, Sun. Roles: Ann (an ordinary cook) and Fay (front of house, Functions only). A design adds one bracketed amount ("[Amount to confirm]") on one ingredient and one platter with no recipe card to show the "To come" and missing states.

## What the page is today (`js/functions.js` `pageHTML()`, line ~2243)

- **Today** is `.fn-sec`: an `h3` with the date and "Up to date, 14:00" at the end, a rule under it, a button row (**Service view** in orange, **Print prep sheet**), the cards (`ul.fn-cards`, two columns from 900 px), then `totalsHTML()`.
- **Upcoming functions** (next 7 days, button to 14) is a `.fn-sec` heading, then one `.fn-day` per day that has a function: `.fn-day-h` (the date `h4` and **Print prep sheet**, on one line with wrap), the cards, `totalsHTML()`. Days with nothing booked fold into one grey sentence. Cancelled functions show as a card (struck name, "Cancelled") and stay out of the totals.
- `totalsHTML()` is the **To make for the day** box: a list of `qty x platter name`. Built by `dayTotals()` which adds a confirmed function's whole `lines` on its **booking date**.
- **Print prep sheet** (`prepButton()`, `printPrepSheet()`) counts with `prepCounts(f, day)`: each **round** on the kitchen day it falls on (an overnight round after midnight counts on the next day), an undated round on the booking date, sent rounds included, cancelled and draft out. Ingredients per platter, never multiplied. The button is off for a day with nothing.
- **Prep** `fnNeeds()` (`js/prep.js`) and the **Orders** "What it needs" fold both call `M.platterNeeds(entries, recipeOf, A, keyOf, stock)` (`js/functions.js`): the one ingredient sum. It returns items (kind made / check / order, `read`, `ranged`, `lo`, per function, the functions behind it) and `missing` platters with no card. An amount that is not clear ("handful", "[Qty]") has `read` false: "amount to come, never a guess". Prep covers today and tomorrow only.
- Reads: the page makes none of its own; `F.list` comes from the one functions listener, recipes from `LK_DATA`.

## Measured today (390 / 768 / 1920 x 1080, `study.json`)

| | 390 (touch) | 768 (touch) | 1920 x 1080 (touch) |
| --- | --- | --- | --- |
| Page height in screens (this fixture) | 3.48 | 2.71 | 2.37 |
| Function cards wholly in view on opening (the band is open) | 0 of 8 | 2 of 8 | 3 of 8 |
| Today block height | 878 px | 763 px | 669 px |
| Mon 7 Dec block (3 cards + totals) | 573 px | 573 px | 445 px |
| Tue 8 Dec block (1 card + totals) | 272 px | 272 px | 272 px |
| Day header line | 48 px (date and one button) | 48 px | 48 px |
| Sideways scroll | none | none | none |

At 390 px the functions band (about 270 px open) plus the page heading push the first card below the first screen. The Today header at 390 is 50 px tall because "Up to date" wraps. Pictures: `today/ann-390-whole.png`, `ann-768-whole.png`, `ann-1920-whole.png`, `ann-1280-whole.png`, `fay-1920-whole.png`, `ann-390-14.png`.

## Break-it finding 1 (Reproduced in this fixture): the totals line and the print sheet already disagree

Mon 7 Dec, the stag night's second round is after midnight on Tue 8 Dec.

| Day | To make for the day (`dayTotals`) | Print prep sheet (`prepCounts`) |
| --- | --- | --- |
| Mon 7 Dec | 3 Antipasto, **2 Aussie**, **7 Pizza**, 2 Seafood | 3 Antipasto, **1 Aussie**, **5 Pizza**, 2 Seafood |
| Tue 8 Dec | 2 Antipasto, 2 Vege (the block is there only for the Corporate lunch) | 2 Antipasto, 2 Vege, **1 Aussie**, **2 Pizza** |

So a day's total depends on which one a cook reads, and the Tuesday card list has no card for the stag night although Tuesday's prep includes its second round. A Day prep list must pick one rule and the totals line must follow it, or it will be a third number. The print sheet's rule (by round, by kitchen day) is the documented one (`docs/function-printing.md`: "Overnight functions contribute only rounds on that day"). Whether the card list should also show a "from Stag night, after midnight" line under Tuesday is a design question.

## Constraints a design must carry (facts, not options)

1. **One sum.** Ingredient totals from `M.platterNeeds()`; entries built from the same per-round, per-kitchen-day counts as the print sheet (`prepCounts`). No new adder.
2. **Cancelled and draft out.** The upcoming list includes cancelled functions on purpose, for the card. Sent and completed rounds stay in the day's total (the print contract).
3. **"To come".** A square-bracket or unreadable amount shows "To come" (the book's word), never a guess; a range ("6-8ea") says the range; a platter with no card says so.
4. **No new reads, writes, listeners or rules.**
5. **Both structures.** Today is `.fn-sec` with a button row, Upcoming is `.fn-day`. "A card per day" means Today gets one too (the owner's answer was Both).
6. **Placement is the design axis:** inline under the day's header (a fold), a sheet or modal (a new pop-up on a service page: needs the head chef's OK), or its own route (for example `#/fn/day/<date>`).
7. **Roles.** Ann (a cook) and Fay (Functions only) both read `#/fn` and print today. Check both. Anyone with the kitchen PIN can use Print prep sheet today.
8. The date line plus a button, plus another button, must not break at 390 px: Today already has Service view and Print prep sheet in a row, and the date header already wraps ("Up to date" on a second line).

## Contracts and rules (excerpts for the reviewers)

**Service rules (head chef, 5 Nov 2026):** (1) the main job of each work page is one tap from its tab; (2) no new tab, top bar or tab bar button, or pop-up on a service page without the head chef's OK; (3) nothing appears over a list during service unless it stops a mistake; (4) a change that adds taps or takes away visible lines says why it is worth it (count taps and lines on a 390 px phone, before and after).

**Where it goes, and how loud it is** (`docs/design-patterns.md`, 26 Nov 2026): Inline is the start. A fold (`.tm-fold`, `.o-cut-fold`) is detail a cook wants sometimes, not at every glance; the closed line still says what is inside and anything that needs action; never fold what stops a mistake; a card that already holds the whole thing has no second copy behind a fold. A bottom sheet (centred modal from 768 px) is a side task with its own choices; on a service page it needs the head chef's OK. Its own page is for a task with more state than one screen holds, that needs Back and a link. Loud is for a consequence; too quiet is a miss as much as too loud. Say it once: a fact appears once on a card. Check the opening screen on the busiest day at 390 px: if the work is pushed down to one line, slim the band, not the work. Devices: a phone (390), the kitchen tablet (768), the five section screens (1920 x 1080, touch and mouse, read from the bench, the page stops at 1240 px), the front of house screen for Functions (1920 x 1080).

**Design misses** (`docs/design-misses.md`, the ones that bear on this): 10 Nov On today on Home (each name listed twice, then again behind a fold: "Is any fact shown twice, including behind a fold?"); 19 Nov Prep's opening screen (function band plus cut-off bar left one line of Prep: "What does the opening screen show on the busiest day?"); 19 Nov the People page (every person an open form, 6,761 px page: "With a full roster, how many people on the first screen at each width?"); 22 and 23 Nov the opening-screen batch (a busy Functions band took room from the Orders checklist: the main thing moved lower at 390, 768 and 1280 px); 5 Nov I'm on it (new control left the words 58 px wide at 390).

**Current Functions decisions that bind:** `docs/function-printing.md` (Print prep sheet contract: per platter, never multiplied or guessed; a failed read is never an empty schedule); 8 Nov 2026 redesign step 5 (Today and Upcoming on one page, no tabs, so the coming days need no extra tap; days with nothing fold into one quiet line); 20 Nov 2026 (the freshness line "Up to date" placed on the Today heading line, about 50 px back above today's cards); the Functions page is read on the front of house screen (1920 x 1080).

**Colour and state (`docs/surface-colours.md`, `docs/colour-coding.md`):** Functions pages are quiet paper (reading); the service board and the band are charcoal; brand orange for the primary action (Service view); dark red only for Not confirmed and failures; the cancelled card is the existing pale-red card with a struck name and a Cancelled pill. A status is told in words as well as colour. Nothing here may add a new palette.

**Design references:** see the service council skill (Linear, Things 3, Airbnb, Todoist, Flighty, Duolingo, Headspace). For this change the relevant ones are Things 3 (today and upcoming distinct, details tucked away), Airbnb (a job's time, place, requirements together, cards that carry real information), Headspace (calm plain words) and Todoist (a known default, extra only when needed).

**Chef first:** fix it where you see it (a wrong amount: reach the recipe from where you see it); plain words, nothing technical.

**Try to break it, families to use:** confusion (wrong day, a cancelled function counted), repetition, failed reads (an empty cache looking like an empty day), time boundaries (Queensland midnight, overnight rounds, a day rolling over while the list is open), access (Functions-only person, a stale session), misleading presentation (a total that looks final while an amount is "To come").
