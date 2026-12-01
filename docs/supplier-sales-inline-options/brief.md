# Sales suggestions beside To order

**Replaced the same day.** On 1 December 2026 the head chef removed the weekly line and the With sales chip and made sales planning the book's sales view: "Don't try it. Send it live. Everything else is just too loud." [Sales planning](../supplier-sales.md#sales-planning). This brief is kept as history.

1 December 2026. **The head chef chose A with the council's five repairs, and it is built.** The head chef asked: "for the sales report functionality, with those suggestions, can we have that in line with the to order items somehow? I believe it would improve the workflow by a lot." They confirmed it is Supplier order, and that they do the Sunday order on their phone. After a quick check and a first draft (A and B below, pull request 949), the head chef asked for the full council.

This is role-based analysis by independent reviewers, not research with staff. Every reviewer was a fresh agent given the same evidence packet: the current contracts, the design references, Try to break it, Where it goes, screenshots and measurements. No reviewer was given the lead's opinion.

## The problem

Each item with a sales suggestion showed "Sales suggests 20 kg", the week and **Use in draft** on its own line at the bottom of the row. On a 390 px phone On hand sat between it and the To order box (85 px apart). Finding the suggested items meant scrolling the whole sheet: on a 30-item synthetic sheet with six suggestions, the six Use buttons spread over 2,391 px on a phone.

## Round 1: should we build it?

**Verdict: Build smaller, 5 of 5.** Keep A (the suggestion directly under To order) and B (a way to reach only the suggested items). Cut C (the sales figure on Review order): four cut it, the new starter wanted a preview first. C's preview was drawn for round 2 ([previews/review-check-390.png](previews/review-check-390.png)) and no round 2 reviewer brought it back.

| Reviewer | Verdict | Main point |
| --- | --- | --- |
| Cook | Build smaller | A is a clear win at no cost; the chip cut In this order to "In..." and "Sales suggests 2" reads like an amount |
| Head chef | Build smaller | A is cheap but small; B is where time is saved, not yet proven at real scale; ship with other supplier work |
| Skeptic | Build smaller | A is close to cosmetic; B is the real gain if it narrows the list; Review figures would read as a shortfall |
| New starter | Build smaller | Use now sits by the box it fills; the "check what you have" words were folded in the sums |
| Keeper | Build smaller | No reads or rules; the chip row and the list can fall out of step on a refresh |

Round 1 repairs carried into round 2: rename the chip (**With sales**), put it after In this order, hide it when it would list the same items as All, redraw the list when the chip drops its filter, and say "before stock" on the closed line.

## Design frame

A fresh UX and interaction designer wrote the frame before anything was drawn:

- **Must stay visible on the phone:** the supplier, the due cut-off, and for each suggested item its name, To order box, suggestion with Use, week and the stock words. Today none of that fits the opening screen: the top bar, cut-off band and page controls fill it. Slimming those is outside this change.
- **Loud:** only the due cut-off band. Nothing here earns loud; a missed suggestion costs time, not a mistake. The stock words must not be too quiet either.
- **Devices:** the phone is where the order is done. Tablet, laptop and section screens show more rows, not a panel of sums.
- **Placements offered:** a chip after In this order; a dock line that jumps to the next unused suggestion; a "From sales" group at the top. Stock words on each line or once. A sheet or own page would bring back the checklist dropped on 22 November.
- **Fiftieth use:** a weekly estimate offered to every delivery that week; two Use buttons on one row (par top-up and sales); a filter left on hiding below-par items.

## Round 2: three designs

All three keep the suggestion under the To order box (implemented), one-tap Use, Keep and Replace, and no new read, write, sheet, pop-up or tab.

| | A Filter chip | B Next in the dock | C From sales group |
| --- | --- | --- | --- |
| Reaching the suggested items | **With sales 6** chip after In this order: one tap, hides the rest until All | A dock line "From sales: 0 of 6 in draft" and Next, jumping to the next unused one | The six move to a first group, "From sales · week to Mon 30 Nov · before stock" |
| Stock words | on every suggestion line | once, in the dock | once, in the group heading |
| Catalogue order | kept | kept | the six move to the top |
| Taps to use six suggestions | 8 (chip, 6 Use, All) | 12 (Next and Use six times) | 6 |
| Use buttons / rows in view while working, 390 px | 2 / 2 | 2 / 1 | 2 / 2 |
| Review dock height | 68 px | 139 px | 68 px |
| Span of the six Use buttons, 390 / 768 / 1920 px (today 2,391 / 1,567 / 1,375) | 1,451 / 977 / 773 | 2,391 / 1,567 / 1,375 | 1,451 / 977 / 773 |

Preview measurements: DOM edits drawn over the implemented app (branch `claude/jolly-rubin-npclxu`), a 30-item synthetic Northside sheet with six suggestions, head chef role, touch on, system fonts. No sideways scroll and no page errors. Screens: [today](previews/today-390.png), [A](previews/A-390.png), [B](previews/B-390.png), [C](previews/C-390.png).

### Scores

Seven fresh reviewers: the five from round 1, the kitchen screen designer and a second UX designer (not the one who wrote the frame). All agreed the designs differ structurally: A hides rows, B moves the view, C moves the rows.

| Reviewer | Ranking | Recommendation |
| --- | --- | --- |
| Cook | A > C > B | A, with the pressed chip kept in view |
| Head chef | A > C > B | A with round 1's fixes |
| Skeptic | A > C > B | A, pressed chip in view, redraw proved by a failing test |
| New starter | C > A > B | C's group with A's words on every line |
| Keeper | A > C > B | A with round 1's fixes |
| Screen designer | A > C > B | A, chip in view, stock words beside the amount and not muted |
| UX designer | A > C > B | A |

With three points for first, two for second and one for third: **A 20, C 15, B 7.** A ranked first with six of seven; B ranked last with all seven.

**Why not B:** the dock grows from 68 to 139 px on every visit and leaves one row in view on the phone; "0 of 6 in draft" reads as a target when the chef splits the week across deliveries (the 13 November update band miss, Duolingo: progress must be real work). **Why not C:** it changes the catalogue order for everyone all week, the MEAT jump counts no longer match the MEAT section, the orange category heading would also mean "from sales", and the sales read lands after the sheet draws, so six rows could jump to the top while someone types (Linear: one consistent frame; nothing shifts a live list).

### Mix

Every reviewer rejected blending all three: a chip, a jump and a group are three routes to the same six rows with three states to keep in step, and B's dock cost stays. The new starter's two-way mix (C's group with A's line words) was rejected by the other six for the reasons against C. Taken from the others into A: the stock words on every line (all), stated plainly (new starter: "before stock" is unclear in a second language; On hand is the field below), and not in muted grey (screen designer: too quiet is a miss).

## Recommendation

**Recommend A, Filter chip, with these repairs:**

1. The chip reads **With sales** with its count, and sits after In this order.
2. It is hidden when it would list the same items as All.
3. When the chip drops its filter (a sales refresh, no report), the whole list redraws, with a browser check that fails on the current code first.
4. The pressed chip is scrolled into view after each redraw, so on a phone the filter is never on without a readable sign.
5. Each suggestion line says the stock words plainly and not in muted grey, for example "Week to Mon 30 Nov. On hand not taken off."

**Main downside:** a filter you can forget. With With sales on, below-par and staff-asked items stay hidden until All is tapped, and the chef must tap All before Review.

**Not evidenced, to check before ready:** the five repairs in the implemented app at 390, 768 and 1920 px and at Extra large text; rendered contrast, dark mode, keyboard focus and reduced motion; a real Sunday order timed against today. A sales report goes stale after a week, and each row still says its week; nothing ages the chip.

## Chosen and built

The head chef: "go with A and the five fixes" (1 December 2026). All five repairs are in pull request 949:

1. The chip reads **With sales** with its count and sits after In this order (`filterChips()`).
2. It is left out when every item on the sheet has a suggestion.
3. When it drops its filter, `refreshCounts()` redraws the whole list.
4. `keepChipInView()` scrolls a pressed filter chip into the unfaded part of the chip row after each redraw, sideways only.
5. The closed suggestion reads "Week to Mon 30 Nov. On hand not taken off." in ink (`.su-sales-week`). Use in draft stays level with the amount (`.su-sales-sug`).

**Implemented app**, the whole signed-in book, head chef, synthetic data, system fonts:

| Check | Result |
| --- | --- |
| Gap from the To order box to Use in draft | 34 px at 390 (was 85 on main), 32 to 35 px from 768 px |
| Height of a row with a suggestion | 290 → 304 px at 390, 154 → 168 px at 768, 155 → 169 px at 1280 and 1920: the stock words take one more line |
| Complete rows / To order fields in view, two-suggestion sheet | 390: 2 / 2, 768: 4 / 5, 1920: 5 / 6, unchanged; 1280: 4 / 5 → 4 / 4 |
| 30-item sheet, With sales pressed | 6 rows listed; the pressed chip in view at 390, 768 and 1920 px and at Extra large text; no sideways scroll |
| Extra large text at 390 px | Use 43 px under the box, 44 px tall, row 475 px, no sideways scroll |

Browser checks, `tests/supplier-sales.test.js` (60 pass, 17 new in this pull request): the label and its place after In this order, the pressed chip in view after the tap and after a + on a filtered row, the stock words in ink, the chip left out when every item is suggested, and a held sales read: with the chip on, Refresh, then + shows every item under All. That last check holds the sales read and the order history read with the stand-in's `stall` (a history read that lands first redraws the list and hides the fault). It fails on the first build, where the list stayed filtered under All, and passes on the fix.

Still to check on a real Sunday: the time against today, and whether the With sales list is used and All tapped before Review.

## Break-it findings

| Scenario | Evidence | Disposition |
| --- | --- | --- |
| Chip on, a sales refresh, then +, − or On hand: the chip row shows All pressed while the list stays filtered, then the list jumps when the read lands (keeper, skeptic, UX) | Risk, read from the code (`refreshCounts()` swaps only the chips) | Repaired (3). Checked in the click-test stand-in with the sales read held |
| On a phone a full redraw scrolls the chip row back to its start, so the pressed chip sits past the edge ("Wit...") and a below-par or staff-asked item is hidden without a sign (skeptic, screen designer, cook) | Seen in the A preview at 390 px | Repaired (4). Checked at 390, 768 and 1920 px and Extra large text |
| A whole week is ordered on top of stock, or onto one delivery, because Use sits above On hand and the stock words were inside the sums (new starter, skeptic, cook, head chef) | Risk / Not evidenced | Repair 5 built; check the first real Sunday |
| B: the dock count goes stale after typing, Next lands behind the taller dock | Risk | Not built |
| C: six rows jump to the top while typing when the sales read lands | Risk | Not built |

## Contract fit

A fits: inline, the existing chip, no new colour, sheet, pop-up or read. Adding a chip to the approved filter list (`docs/supplier-order.md`) is a proposed change for the head chef's OK, not a violation; it sits in mild tension with the 22 November reason "the draft stays in view". B changes the approved Review dock and would need the head chef's OK. C changes the catalogue order and what a category heading means.

## Reference fit

| Principle | A | B | C |
| --- | --- | --- | --- |
| Todoist: act where you work | Works: stock words beside each Use | Needs work: words only in the dock | Needs work: words scroll away with the heading |
| Linear: one pattern, one frame | Works: same chip as Below par | Needs work: a second jump beside the category jumps | Needs work: catalogue order changes |
| Things 3: today's work in view | Needs work until the pressed chip stays in view | Works: nothing hidden | Works: suggested items first |
| Duolingo: progress shows real work | Not relevant | Needs work: 0 of 6 reads as a target | Not relevant |
| Flighty: no stale status as live | Not evidenced: nothing ages the chip | Needs work: the count stays all week | Not evidenced |
| Headspace: one name, plain words | Works after the rename and the plain stock words | Works | Needs work: category style means two things |

## The first build (before the council)

- The suggestion row comes before On hand (`salesRowHTML` before `.su-count` in `rowHTML`, `js/suppliers.js`). From 720 px `.su-count { grid-row: 2 }` keeps On hand on the second line, so tablet and wider layouts do not move. The trial's Plan order or prep row stays after On hand (`salesPlanHTML`).
- `salesIds()` and a chip first named **Sales suggests**, before the council's repairs. Lazy file `js/suppliers.js?v=36`. No reads, writes, listeners, saved fields or rules.
- Implemented app, the whole signed-in book, synthetic data: the gap from the box to Use is 34 px on a phone (was 85); row heights and complete rows in view unchanged at 390, 768, 1280 and 1920 px; Extra large text at 390 px fits with no sideways scroll. `tests/supplier-sales.test.js`: 53 checks, 10 new; the 390 px placement check fails on the old code.

## Rollback

Revert the pull request. No saved data changes.
