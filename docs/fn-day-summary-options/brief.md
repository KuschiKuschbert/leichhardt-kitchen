# Functions: a card for each day, and the day's prep (brief)

Asked by the owner, 5 December 2026: a button next to each day on Functions (`#/fn`) for a summarised list of the whole day's prep, and a card around each day's functions. The owner chose both pieces and the full council. [Proposal](proposal.md), [evidence packet](packet.md), [baseline study](study.cjs) with [today's pictures](today/).

## Round 1 (6 December 2026): Build smaller, 5 of 5

Five fresh reviewers (Opus), each given the proposal and the packet. Role-based review on the click-test stand-in; nobody watched a cook use the page.

| Reviewer | Verdict | The one change |
| --- | --- | --- |
| Cook mid-service | Build smaller | Fix the totals line's day rule first; Day prep as a closed fold under each upcoming day |
| Head chef | Build smaller | Fix the overnight count, then fold the ingredients into the totals box; no new button; each platter links to its recipe (Chef first) |
| Skeptic | Build smaller | Fix the day rule as its own fix; turn "To make for the day" into a fold with the summed ingredients; card edge only if 390 px loses no lines |
| New starter | Build smaller | Totals by round and kitchen day with a "Stag night, after midnight" line under Tuesday; the summed ingredients inline in the same box, not behind a new button |
| Keeper of the book | Build smaller | One shared day helper (`prepCounts`, its entries, `M.platterNeeds`) used by the totals line, the new list and Prep's tomorrow block |

**What to cut:** the new "Day prep" button (a third prep word on the date line; it breaks the 390 px row and puts "Print prep sheet" and "Day prep" side by side with no clue which is which). The summed ingredients go into the existing **To make for the day** box as a fold, closed by default. The day card is a light edge, kept only if it loses no lines at 390 px.

**Disagreement:** on Today. The cook and the skeptic say a Today list repeats Prep's "What the platters need" (say it once); the head chef and the new starter put it in every day's box, Today included. The owner answered Both.

### Break-it findings

| Scenario | Evidence | Repair or check |
| --- | --- | --- |
| Overnight function: To make for the day says 7 Pizza on Mon, the print sheet 5; Tuesday's line leaves out the after-midnight round | **Reproduced** (`today/study.json`, `checks.agree`) | One day helper by round and Queensland kitchen day; a test with the stag night that fails on today's code |
| Prep's tomorrow block (`fnNeeds()`) and Orders' What it needs count a function's whole lines on its booking date: a list built on `prepCounts` would be a fourth number for that round | Risk (read in the code, not run) | The same helper for Prep's tomorrow block, in the same change, or say why not |
| `fnNeeds()` drops a platter with no recipe card before the sum can report it: the list looks complete | Risk (read in the code) | Show `missing` platters in words at the top of the list |
| The page redraws whole on each server answer ("Up to date, HH:MM" changes), so an open fold would shut mid-read | Risk (read in `js/app.js`) | Keep the open day in the module's state, like `pageDays`; a test that a snapshot leaves it open |
| An offline or cached list shown as a finished day's prep | Not evidenced | Draw only when `known()`; an old copy carries the same warning as the print sheet |
| A total with an amount "To come" reads as final | Not evidenced | Say it on the closed line ("2 amounts to come") as well as in the row |

### Contract fit

One sum (`M.platterNeeds`): passes. No reads, writes or rules: passes. One day rule: **fails today**, before anything is built. Where it goes: fits as a fold; a sheet would need the head chef's OK (service rule 2). Say it once: at risk for Today.

## The owner's answers after round 1 (6 December 2026)

- **Scope: the smaller version.** No new Day prep button. The day's To make for the day box opens to the added-up ingredients. A light card around each day.
- **The number fix first, in its own pull request** (#1038).
- **The day rule: booking day, everywhere.** A function's platters, its after-midnight round too, count on the day it is booked, as the prep list does. The Print prep sheet changed to match (#1038), so the To make for the day line, the print sheet and the new list share one number. Break-it finding 1 is repaired there; finding 2 falls away (Prep and Orders already count by booking day).
- **Today too.** Every day's box opens the same way, Today included (the cook and the skeptic had said Today repeats Prep).

## Round 2

Design frame, then designs A, B and C on this scope.

### The design frame (UI and UX designer, 6 December 2026)

- **Must stay visible at 390 px:** today's date, Service view and the first card's Next out line. Today the band already pushes every card below the first screen (0 of 8). The day card may add no more than about 8 px above the first card; the ingredient list starts closed.
- **Loudness:** Service view keeps the orange. Nothing new earns loud colour. The closed line must say a platter with no recipe card in words (it is left out of the sum, so it gets made short), in the existing dark red text at most, never a fill. "2 amounts to come" sits on the same line, quiet.
- **Devices:** phone and tablet, one column, amount first. Section screen (1920, page stops at 1240): the open list can run in two columns or beside the cards; date, counts and amounts readable from the bench, 44 px targets. Front of house: Fay reads and prints; the day card mainly shows where a day ends.
- **Placements:** the card (a full light edge; a left rule; an edge from 768 px and a rule on a phone). The list (a fold inside To make for the day; the box opens sorted into make, check and order; a sheet needs the head chef's OK). The toggle (the box heading; a quiet line at its foot). Today's buttons (inside the card, or above it). Recipe links (each made ingredient; only the platter name; none).
- **Fiftieth use:** Mon to Wed each with a print button and a fold reads as the same thing again and again; a fold left open pushes Upcoming down every visit; Today's open list repeats Prep's.
- Not evidenced: how long a busy day's list is; whether cooks prep from Functions or from Prep; whether the front of house screen is used by touch.

### Designs A, B and C (previews over the app: `DESIGN=a node docs/fn-day-summary-options/study.cjs`)

Previews only, laid over the real page on the click-test stand-in ([`designs/`](designs/), pictures in [`previews/a`](previews/a/), [`b`](previews/b/), [`c`](previews/c/), `*-open.png` with Monday open). Same busy week as the packet, plus one bracketed amount on Antipasto and the Aussie Platter's card taken away, so every design shows "To come" and a missing card. The sum is `M.platterNeeds()` over the functions booked that day (booking day, #1038). No reads, writes or rules in any design. The open state would be kept in the module by date in a build (the page redraws whole); the previews do not exercise a redraw (Not evidenced).

**A, "The box opens" (changes the least).** A full light edge around every day, Today included with its buttons inside. The To make for the day box keeps its place at the foot of the day; its heading is the toggle and says what is inside: "22 ingredients · 2 amounts to come", and the platter with no card in dark red words under the counts. Open: one ingredient a row, amount first, "for N platters", house-made ones linked to their recipe; two columns from 900 px.

**B, "Prep beside the cards" (rethinks the layout).** A left rule on a phone, the edge from 768 px. The box keeps its platter counts and ends with a quiet line, "Show the day's ingredients (22) · 1 platter has no card · 2 to come". Open, the list is sorted the way a cook works it: **Make** (house recipes, linked), **Check you have it** (kept in stock), **Order**, amounts on the right. From 1100 px the box sits in its own column beside the day's cards (the cards go to one column), so opening it never moves the cards.

**C, "The day's prep comes first" (removes the most reading).** Each day is a card whose tinted head holds the date, "3 functions · 25 platters", then the day's platters on one line ("13 Antipasto · 5 Pizza · ..."), each linked to its recipe card, then the toggle "Ingredients for the day (22) · No card: Aussie · 2 amounts to come". Open: amount first, one a row, two columns from 900 px. The box at the foot goes (say it once). The prep for the day reads before the functions.

**How they differ:** where the summary sits (foot of the day in A and B, head in C); the toggle (box heading in A, a foot line in B, a line under the platter counts in C); the list (flat in A and C, grouped by make, check and order in B); wide screens (below the cards in A and C, beside them in B); the card on a phone (full edge in A and C, a rule in B); what links to a recipe (made ingredients in A and B, platters and made ingredients in C).

| Measured (preview, Ann, `study.json`) | Today | A | B | C |
| --- | --- | --- | --- | --- |
| Taps to see a day's ingredients from Functions | none (not on screen) | 1 | 1 | 1 |
| Page height, 390 px, all closed (screens) | 3.48 | 3.86 | 3.80 | 3.54 |
| First function card top, 390 px (px) | 655 | 663 | 657 | 783 |
| Cards wholly in view, 390 / 768 / 1920 | 0 / 2 / 3 | 0 / 2 / 2 | 0 / 2 / 2 | 0 / 1 / 2 |
| Monday open adds, 390 / 1920 (px) | | 869 / 409 | 886 / 707 | 741 / 375 |
| Page height, 1920, closed (screens) | 2.37 | 2.56 | 2.27 | 2.37 |
| Sideways scroll, closed or open, any width | none | none | none | none |
| New reads, rules, saved data | | none | none | none |
| Build size | | 1 PR | 1 PR | 1 PR, removes the foot box |

The Today card at 390 px: A 990 px (was 878), B 958, C 873. Monday's card: A 669 (was 573), B 632, C 563.

### Round 2 scores (seven fresh reviewers, Opus, 6 December 2026)

Role-based review of the previews; nobody watched a cook. Every reviewer ranked **A first**.

| Reviewer | Ranking | Take from the others |
| --- | --- | --- |
| Cook mid-service | A, B, C | B's Make, Check, Order groups |
| Head chef | A, C, B | C's platter links to their recipe card; reject the groups (Prep already sorts) |
| Skeptic | A, B, C | B's rule on a phone; drop the ingredient count; groups only if the head chef confirms them |
| New starter | A, B, C | B's verb toggle "Show / Hide the day's ingredients"; "Amount to come" in full; keep "for N platters"; reject the groups for now |
| Keeper of the book | A, B, C | `.tm-fold` for the toggle; B's groups with Orders' own headings; C's missing card on the closed line |
| Kitchen screen designer | A, B, C | B's groups; reject the 3 px ink phone rule (it is the urgent edge); links under 44 px fail |
| UI and UX designer | A, B, C | B's groups, C's closed-line wording, a rule on a phone |

**Why C lost:** it moves Today's first card 128 px down at 390 px, so Next out leaves the first screen (the 19 Nov opening-screen miss), and cards in view at 768 px fall from 2 to 1. **Why B's column lost:** at 1920 it squeezes the cards into one column and leaves a 700 px gap when open.

**Disagreement:** the make, check and order groups (five take them, the head chef and the new starter would leave them out: Prep already sorts that way, and "To order" under To make for the day may muddle who orders). A full edge or a rule on a phone (the screen designer warned the 3 px ink rule reads as urgent).

### Break-it findings, round 2

| Scenario | Evidence | Repair or check in the build |
| --- | --- | --- |
| A server answer redraws `#/fn` while a day is open: the fold shuts mid-read | Risk (the previews never redraw) | Open days kept in the module by date; the toggle carries `data-fn` so focus comes back; a test that fires an answer with Monday open |
| Midnight with Monday open: Monday becomes Today, open, and pushes the service cards down | Risk | Drop open dates before today at each draw; the 04:00 refresh clears the rest; a clock test |
| An offline or old copy shown as the day's prep | Risk | The list only when `known()`; an old copy carries the same words as the print sheet |
| A link to a platter with no card (C linked Aussie to a page that does not exist) | Checked in code (`c.js`) | Link only when the card exists (the mix does) |
| A recipe changed while the list is open | Risk | `lk-rx` does not redraw `#/fn`; the next answer does. Say so in the note, or redraw on `lk-rx` |
| Ingredient links about 22 px tall | Checked in the previews | Whole row is the target, 44 px (the mix's rows are 44 px; the platter links in the counts are still inline text) |
| The stag night: closed line, print sheet and list agree; the cancelled Hens do stays out | Checked in the previews (booking day, #1038) | A click test with the stag night |

### The recommended mix (lead synthesis, previews in [`previews/mix`](previews/mix/))

**Recommend A's box, opened in place, with B's groups and the others' words.** Taken: A's place (the box at the foot of each day, Today too) and its plain missing-card sentence; the toggle is the book's fold (`.tm-fold`) with B's verbs, "Show the day's ingredients" then "Hide the day's ingredients", plus "2 amounts to come", and no ingredient count; B's groups with Orders' own headings, **Made in the kitchen**, **Check you have**, **To order**, amount first and "for N platters"; C's platter links, only where a card exists; the missing card said once, in dark red words outside the fold ("No recipe card for Aussie. Its ingredients are not in the list below. Check before prep."); on a phone a quiet 2 px edge, from 768 px the full light edge. Rejected: C's summary at the head and B's column beside the cards (both cost the opening screen or leave a gap); the 3 px ink rule.

| Measured (preview, Ann) | Today | A | Mix |
| --- | --- | --- | --- |
| Taps to a day's ingredients | not on screen | 1 | 1 |
| Page height 390 px, closed (screens) | 3.48 | 3.86 | 3.88 |
| First card top, 390 px | 655 | 663 | 657 |
| Cards in view 390 / 768 / 1920 | 0 / 2 / 3 | 0 / 2 / 2 | 0 / 2 / 2 |
| Monday open adds, 390 / 1920 | | 869 / 409 | 1051 / 767 |
| Sideways scroll | none | none | none |

**Main downside:** the page is about 0.4 of a screen longer at 390 px with everything closed (each day's box gains the fold line, and a missing card adds its sentence), and an open day runs about a screen on a phone. Service view and the first card stay where they are, which the service rules ask for. At 1920 the day card costs one whole function card on the first screen (3 to 2). Service rule 4 reason: the added lines are the day's prep, which is nowhere on the page today, and the fold keeps them away until asked.

**Review status:** a lead synthesis from the seven reviews. It adds no flow the reviewers did not see (the toggle, groups, words and edge are each from a reviewed design), so no follow-up round was run. Not evidenced until the build: the fold surviving a redraw and midnight, the offline state, Fay, 44 px on the platter links, reading from the bench.

## Chosen (6 December 2026) and built

The owner chose **the recommended mix** (and marked the overnight count fix, #1038, ready). Built in `js/functions.js` (`dayBoxHTML()`, `dayNeeds()`, `dayAmt()`, open days in `DAYP` by date, the `day-prep` tap), `css/app.css` (`.fn-daycard`, `.fn-dp-*`) and `js/prep.js` (`LK_PREP.dupKey`, so the day's ingredients key the way Orders does). The decision is at the top of [head-chef-decisions.md](../head-chef-decisions.md).

**Implemented app on the click-test stand-in** (`OUTDIR=built node docs/fn-day-summary-options/study.cjs`, pictures in [`built/`](built/)), the same week and tweak as the previews, Ann, source this branch:

| | Today's page | Preview (mix) | Built |
| --- | --- | --- | --- |
| Page height 390 px, closed (screens) | 3.48 | 3.88 | 3.88 |
| First card top, 390 px | 655 | 657 | 657 |
| Cards in view 390 / 768 / 1920 | 0 / 2 / 3 | 0 / 2 / 2 | 0 / 2 / 2 |
| Monday open adds, 390 / 1920 (px) | | 1051 / 767 | 1051 / 764 |
| Sideways scroll | none | none | none |

The build matches the chosen preview. **Checked in `tests/function-day-prep.test.js`** (the stand-in, 20 checks): every day is a card, Today too; the stag night counts in full on Monday and the cancelled hens do is left out; platter links only where a card exists; the missing card in words while shut; the fold is 58 px tall; the groups in Orders' order; Amount to come; every row "for N platters"; an ingredient name with markup shows as text; Hide keeps the focus; a server change redraws the page and the open day stays open with the focus on its button; no sideways scroll open at 390, 768, 1280 and 1920; each day opens on its own; no reads or writes from opening; Fay (Functions only) opens it too. **Source review only:** an open day before today is dropped at the next draw after midnight; an old copy adds "From the copy of ... Check the latest changes before prep." inside the open list; a recipe changed while the list is open shows at the next functions answer (`lk-rx` does not redraw `#/fn`). Not yet checked live: reading from the bench on a section screen.

**Proposed 14 December 2026, held for the owner:** the day keeps its quiet 2 px left edge at every width and loses the raised box from 768 px, so the function cards are the one raised level ([Smaller and flat](../events-options/brief.md#smaller-and-flat-proposed-14-dec-2026-held-for-the-owner)).

## On paper (6 December 2026)

After the build went live the owner asked that the prep sheet print as neatly as the run sheets, and that the rule be kept. Quick check, not a full council: no tap, button or screen line is added. **Verdict: Build.** A first try put the day's ingredients on a second page of the tile sheet; the owner sent a run sheet as the look wanted. A second try made a portrait page with the functions, the platters and the ingredients, and dropped the tiles. The owner chose: keep the tiles, and the new page shows only the functions as tiles and the platter count. Print prep sheet now prints that day page in the run sheet look, then the landscape platter tiles as before. Checked on the stand-in: a function booked that day with a round after midnight counts in full on its booking day; drafts, cancellations and other days stay off; a typed name prints as text. Pictures: `built/print-page-1.png` (the day page), `built/print-page-2.png` (the tiles). The rule for any later print is in [function printing](../function-printing.md#anything-a-chef-prints-6-dec-2026).
