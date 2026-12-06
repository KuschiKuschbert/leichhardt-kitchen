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
