# Sales links made simple, through the recipe cards

13 December 2026. **Council in progress: round 1 done (Build smaller), round 2 designs to come.** Nothing in the book has changed. Role-based analysis by fresh reviewers given the same evidence packet, not research with staff. All data in the screenshots is made up.

## The problem

The owner, after using it: "we have to look at the supplier item link again in our supplier order after a sales report upload. there seems to be some sanity or understanding issue, a normal chef does not understand the technicality, can we make it simpler to read and understand for chefs without losing the functionality, maybe have less clicks for the chef?" Then: "can we make it even smarter somehow and easier for the chef?" and "like we have a lot of recipes available, can we link those items then to recipes?"

After the Sunday sales import, every dish the till sold has to be linked to supplier items, or ignored, before **Plan order or prep** appears on the order sheet. The head chef's first real report had 103 till products (1 Dec 2026). Only the head chef or a verified admin can change a link; a sous chef can plan but not fix a link.

## Measured today

Implemented app at main `3c89ad8`, head chef, Chromium with system fonts, the click-test stand-in for Firebase, a made-up dated report of 45 dishes named after the book's own recipe cards, six made-up meat items with their order units set.

| Task | Taps | Boxes typed |
| --- | --- | --- |
| Import the week | 6 | 2 dates |
| Link one dish to a kg item (250 g Rump) | 9 | 4, with one refused Save |
| Link one dish to a case item (schnitzel, 30 a case) | 6 | 2 |
| Ignore one dish | 3 | 0, one dish at a time |
| Plan order or prep to Use in draft | 7 | 3 and a date |

Sales links shows 20 dishes a page. Complete dish rows in view: 1 at 390 px, 6 at 768 px, 8 at 1920 x 1080. No sideways scroll at any width.

### What goes wrong (reproduced with made-up data)

1. **A hidden "1" refuses a right answer.** Choosing a supplier item fills Portion unit with "kg" and the conversion with "1". The card says 250 g, so the chef types g. Save is refused: "The conversion does not match those units." The form's own hint says to leave that box blank. The refusal shows at the top of the page, above the list, far from the form. [Picture](previews/now-link-refused-390.png)
2. **The plan counts in the wrong unit.** The order row counts rump in kg. The plan asks again for "Usable on hand (g)" in a second, empty box. 1.5, meant as kg, was read as 1.5 g. The plan said: "Order 5.249 kg. Demand 5250 g, usable 1.5 g, due in 0 g. Each order unit contains 1000 g. Rounded up to 5.249 kg." [Picture](previews/now-plan-390.png)
3. **Words a chef has to ask about.** "Catalogue item", "Portion unit", "Supplier order unit", "Portion units in one order unit", "conversion", "1 planning week · 1 with trading dates", "Include current weekly totals", "Weekly average 9750 g across 1 week", "Adjust expected demand, optional (g)". Supplier item and catalogue item mean the same thing. Ignore still asks "Exclude this from sales suggestions?", though sales suggestions went on 1 Dec 2026.
4. **No worked sum.** Nothing shows what a link adds up to before Save, so a g and kg slip (1,000 times) or a wrong count in a case goes through quietly.
5. **The dock offers Review order while linking**, the wrong next step (also noted by the 1 Dec portion council). On a phone the item search beside Sales links is squeezed to "Ite".

Two things in the pictures come from the test set-up, not the book: the date boxes read 12/13/2026 because the test browser is set to the United States, and the list shows both "250 g Rump" and "250G Rump" because the made-up report had both names.

Pictures of today: [after the import](previews/now-after-import-390.png), [Sales links](previews/now-links-390.png) ([768](previews/now-links-768.png), [1920](previews/now-links-1920.png)), [the link form](previews/now-link-form-390.png), [Ignore](previews/now-ignore-390.png), [a linked row](previews/now-row-plan-390.png), [the plan](previews/now-plan-390.png) ([768](previews/now-plan-768.png), [1920](previews/now-plan-1920.png)).

## What the recipe cards already know

Counted in `js/data.js` (the book's recipe file; the head chef's in-book changes sit over it). 142 recipes: 81 dishes and 61 house batches or components. 56 of the 81 dishes have at least one ingredient amount the book can read; 25 are all "[Qty]" (To come). 174 direct ingredient lines have amounts (78 in g, 32 each, 32 pieces, 15 ml), 106 are "[Qty]" and 156 point to a house recipe (sauces, chips and salad). Ingredients shared by several dishes: chips 9, chicken schnitzel 7, garlic bread 5, sweet chilli sauce 5, milk bun 4. "1 slice" does not read as an amount today.

The cards do not say whether an amount is raw or plated (the beef cheeks card says "raw, untrimmed"; the steaks say nothing). A link needs the amount **as bought**, with trim and cooking loss, so a card's amount can only be a starting point the chef confirms. How many real till names match a card, and how many ingredients match a supplier item, is **not evidenced**: the real export and catalogue are private.

## Round 1: should we build it?

**Verdict: Build smaller, 5 of 5.** Every reviewer said: fix the traps, the plan's units and the words first, with no recipe matching needed; then let the recipe cards fill the same link and the same one Save.

| Reviewer | Verdict | Main point |
| --- | --- | --- |
| Cook | Build smaller | The real pressure is a chef ordering at "ORDER NOW, in 1 h", where trap 2 bites. Nothing new on the order rows: 0 complete rows show at 390 px already. A card gives the plate weight, not the bought weight with trim. |
| Head chef | Build smaller | Trap 2 makes a wrong order. Most of the value is cheap (plan unit, the hidden "1", the refusal by Save, plain words, ignore several at once). Count real card matches against the private export before relying on them. Storage (a), memory (i). Incoming not 0 by itself. |
| Skeptic | Build smaller | Fixing the traps, words, sum and bulk ignore answers "simpler, fewer clicks". Recipe linking speeds a mostly one-off setup and adds a wrong amount that looks right. Five doors to one store already. |
| New starter | Build smaller | You can get it wrong and not notice. One name for each thing (supplier item and catalogue item; "250 g Rump" and "250G Rump"). Saving and Saved show nowhere near the form. |
| Keeper | Build smaller | Storage (a), memory (i): (b) would stop older phones opening Sales links at all. One batch Save, not one per dish: each link Save reads the planning weeks again (about 360 reads for 45 dishes one by one, about 8 in one Save). Key ingredient memory on name and note. |

Conditions carried into every design:

1. **Units first.** The plan counts in the row's own unit and answers in the order unit, with the sum written out (pieces against cases too). No hidden conversion: the count in a case is asked only when the catalogue does not know it.
2. **The worked sum before Save**, in the supplier's unit, with the last recorded order beside it, or "No recent order to compare" in words.
3. **The card is a starting point.** "Card: 250 g a plate" beside its own as-bought amount (trim or cooking loss), never copied silently. A size in the till name that differs from the card ("300g Rump Special" against the 250 g card) cannot be confirmed in one tap. A "1" with no unit asks the unit. A dish is linked only with every part counted or named as not counted ("Counts 1 of 3 parts. Not counted: sauce of choice, chips (house)").
4. **One store, one Save.** Storage (a): the card fills the existing link fields; nothing new is stored on a link and no catalogue alias is written. Ingredient memory (i), worked out from saved links, keyed on the ingredient's name and note. Confirming many dishes is one revision-checked Save with counts, like Import portion map.
5. **Nothing new on the order sheet's rows.** Notices stay in Sales links or the opened plan. Use in draft takes only a finished answer.
6. **Incoming is never 0 by itself.** It fills only from a recorded order arriving in time; otherwise the chef types it. Starting it at 0 would change the approved "confirmed incoming stock" rule: the head chef's call.
7. **The cover day** runs to the day before the delivery after the one being ordered, moves at the cut-off (not midnight or 04:00), and says so in words ("Covers Mon 14 to Wed 16 Dec").
8. **Words and feedback.** Plain words, one name for each thing. Saving, Saved ("Linked 21:52 by Bo") and a refusal show beside the Save that caused them. The dock while linking does not offer Review order.
9. **Fix where you see it.** An opened plan names where its numbers come from ("From the 250 g Rump card") with a way to the link for the head chef and to the card; a sous chef sees who to ask.
10. **A card changed in the book** is compared with the link only when the head chef's recipe changes are synced on this device, so the book never offers to undo the head chef's own change.

### Break-it findings from round 1

| Scenario | Evidence | Disposition |
| --- | --- | --- |
| A plated amount copied as the bought amount, or a 300 g till item confirmed against the 250 g card, under-orders every week and stays inside a 10 times check | Risk, not evidenced | Condition 3; tests for both |
| Pieces counted on hand read as cases (12 pieces as 12 cases), schnitzel ordered as 0 | Risk, not evidenced | Condition 1; a test with pieces against cases |
| A dish shows as linked when a sauce of choice, a "[Qty]" line or house chips are skipped | Risk, not evidenced | Condition 3, the part count on the row |
| Storage (b): one link with a new field stops older phones opening Sales links, importing or saving | Checked in source, not run | Storage (a) only |
| "1 Chicken schnitzel" on the French card (hand cut, 340 to 380 g) and the Mexican card (panko, 350 g): memory reuses one supplier item for both | Card data checked; matching not evidenced | Memory keyed on name and note; a node test with both cards |
| The default cover day one delivery short, or changing across the cut-off without a word | Risk, not evidenced | Condition 7; a core test a minute either side of the cut-off and midnight |

## Round 2: designs

All pictures are **Preview** measurements: the book's real Orders page at commit 3c89ad8, head chef role, the click-test stand-in with made-up Northside items and a made-up 45 dish week, Chromium, the book's own fonts, with each design's part put in place of today's. They show the main look, not every state. Taps are counted from the design's walk, not clicked in a built page.

### The design frame (UI and UX designer, before anything was drawn)

1. **Must stay visible.** The head chef at 390 px after a big import: one count, said once, split into to link, linked and not on these orders, with its way in, and at least one whole row with its To order box below it (today there are none). A chef ordering at "ORDER NOW in 1 h" keeps the cut-off band, item, par, last order, On hand in the row's unit, To order and Review order. An opened plan shows the answer in the supplier's unit and where it came from. Nothing new on rows.
2. **Loudness.** ORDER NOW is already loud, so no second amber. One new thing earns loud words: an amount far from the last recorded order, beside Save and Use in draft. Missing it orders rump 1000 times wrong. The to-do count stays the quiet amber count. Red only for a failed Save.
3. **Devices.** Phone: one dish open at a time, Save above the dock. Tablet: more dishes in view, the card amount beside the as-bought box. Section screen: more rows; the plan's source and sum beside its boxes. Laptop: the list beside the open dish, so the chef keeps their place. Which device the head chef links on: not evidenced.
4. **Placements.** The list: inline (no new door, but 1 row fits at 390 today) or its own page with its own dock (more room, one more name). One dish: under its row (keeps your place, pushes the next dish off a phone), a sheet (lands back on the list, needs the head chef's OK) or a step page with Next dish (quick for 103, slow to fix one). Ingredient memory: the first dish asks and later dishes show it filled with Change, or one card per supplier item with all its dishes (fits a setup page). The plan: under its row (today) or a sheet (room for the source, hides the row, needs the OK). The setup: inside Sales links, or Import portion map becomes the one setup page (one name fewer, but it was the head chef's 1 Dec choice). Five doors to one store today; count them after.
5. **Fiftieth use.** Dishes that cannot link (25 cards still "[Qty]", house sauces) sit in To do, the count never reaches 0 and stops meaning anything. Next: the far-from-last-order words firing after a function week.

Every design below keeps: no stored recipe field (the card fills the existing link fields), plain words, the worked sum in the supplier's unit before Save, a dish counted as linked only with every part accounted for, the waiting-for-card-amounts dishes out of the to-do count, and no new rows on the order sheet beyond what each design names.

### A: fix it in place

Same places as today, every step mended. Sales links stays inline under the order: a count ("27 to link · 12 linked · 6 not on these orders"), To link and All dishes, tick boxes with one bar for "Not on these orders". Each dish row says what its card says ("Recipe card: 250 g Rump a plate") and has **Check**. Check opens the link under its row: the card's line, the supplier item with Change, "Bought for one plate" with g and kg, the trim hint, the worked sum with the last order, what is not counted, then Save link. The dock says "Linking 250 g Rump. Nothing saved yet. Back to the order". The plan, renamed **Order from sales**, opens under its row: the days in words, Sales need, On hand from the row, a Coming box that starts empty, the answer "Order 4 kg" with its sum, Use in draft and where it came from with Change link. Tomorrow's prep is a chip inside it.

Pictures: [list 390](previews/A-list-390.png), [768](previews/A-list-768.png), [1920](previews/A-list-1920.png); [one dish 390](previews/A-link-390.png); [plan 390](previews/A-plan-390.png), [1920](previews/A-plan-1920.png). The plan picture shows the Coming box after the chef typed 0.

- **For:** nothing to relearn; every fix is where the chef already looks; each Save is small and named; a sous chef sees the same rows.
- **Against:** one Save per dish, so a 45 dish week is still 27 Checks and Saves, and each Save reads the planning weeks again (about 8 reads each); the list scrolls long on a phone; the plan inline pushes the next rows down.

### B: one card per supplier item, one Save

Sales links is turned around: one card per supplier item, with every dish whose recipe card uses it, already ticked from the cards ("RUMP STEAK GRAIN FED · on 4 recipe cards": 250 g Rump, 500 g Rump, Steak Sandwich ticked; 300g Rump Special unticked because its size differs, "type what one plate uses"). One trim or cooking loss box per item, the week's sum against the last order. An ingredient with no clear supplier item asks once ("Chicken schnitzel, hand cut. Which supplier item is this?"); the panko schnitzel is its own card because its card's note differs. Folds: items that are fine, dishes not on a card (tick, Not on these orders), waiting for card amounts. One Save in the dock: "Save 5 changes". The plan becomes a sheet, answer first: "Order 4 kg", Use 4 kg in draft, Close, the sum, then folds for Change days, on hand or coming and Where the 5.3 kg comes from. The sheet's first state asks "Anything else coming before Thursday? Nothing coming / Type it"; the picture shows it after Nothing coming.

Pictures: [list 390](previews/B-list-390.png), [768](previews/B-list-768.png), [1920](previews/B-list-1920.png); [plan sheet 390](previews/B-plan-390.png), [1920](previews/B-plan-1920.png).

- **For:** the chef checks a supplier item once for all its dishes, which is how they order; one Save for the week, about 8 reads; the plan answer is the first thing read.
- **Against:** the list is no longer by dish, so "where is the Steak Sandwich?" needs Find; ticks already on can be saved without being read; the plan is a sheet on a service page (the head chef's OK); one Save of many changes needs a clear conflict answer if a sous chef saved in between.

### C: a Sunday setup page, and the row does the rest

Setup moves to its own page, the Import portion map page with a second source: **From the recipe cards** or From the order workbook. Step 1 Match asks only what the book cannot settle ("2 need you": "Is it CHICKEN SCHNITZEL 340-380G? Yes, this one / Find another"; "300g Rump Special: no card is that size"), with the rest in folds (31 matched, 7 not on a card set to Not on these orders, 6 waiting for card amounts). Step 2 Check the sums shows one card per supplier item and puts the far-from-last-order warning first ("Last week: 64 kg from the cards. Your last Northside order: 12 kg. That is 5 times your last order"), with "Leave it out for now". One Save in the dock: "Save 38 links, 7 left out". On the order sheet the row's existing quiet plan button becomes "From sales 4 kg · Use" with one line under it: "Covers to Wed 16 Dec, with 1.5 kg on hand and nothing else coming. How".

Pictures: [step 1 390](previews/C-match-390.png), [768](previews/C-match-768.png), [1920](previews/C-match-1920.png); [step 2 390](previews/C-check-390.png); [row 390](previews/C-row-390.png), [1920](previews/C-row-1920.png).

- **For:** the week's setup is a few answers and one Save; the loud warning is the one the frame allows; ordering from sales is one tap on the row.
- **Against:** the row button assumes nothing else is coming (round 1 said never 0 by itself) and adds a line to the row; it changes the portion page the head chef chose on 1 Dec; the setup page is one more place, and a one-off fix mid-week has to go back to it or to Sales links.

### Side by side

| | Today | A | B | C |
| --- | --- | --- | --- | --- |
| Link one dish its card knows (250 g Rump, kg item) | 9 taps, 4 boxes, one refused Save | 2 taps (Check, Save link), 0 boxes | 0 taps for the dish, 1 Save for all of its item | 0 taps for the dish, 1 Save for the week |
| Link a dish with no card (Coke) | 6 taps, 2 boxes | 5 taps, 2 boxes | 5 taps, 2 boxes, in the same Save | Not on these orders by default; a link by hand goes back to Sales links |
| Leave out 5 dishes | 15 taps (3 each) | 6 taps (5 ticks, 1 bar button) | 6 taps, in the same Save | 0 taps (set by default, shown in a fold) |
| The made-up 45 dish week (about 30 on a card, 2 to ask, 7 not on a card, 6 waiting for card amounts) | about 280 taps, about 38 Saves | about 75 taps, about 32 Saves | about 15 taps, 1 Save | about 6 taps, 1 Save |
| Plan to Use in draft | 7 taps, 3 boxes and a date | 2 taps, 1 box | 3 taps, 0 boxes | 1 tap, 0 boxes (assumes nothing coming) |
| Dish rows in view on Sales links, 390 / 768 / 1920 | 1 / 6 / 8 | 3 / 5 / 5 | 4 / 4 / 4 (dishes inside an item card) | not a list (questions and item cards) |
| Places to learn | 5 doors | 3 (Sales links, Import portion map, Order from sales) | 3 (Sales links, Import portion map, the plan sheet) | 3 (Sales links for one-offs, the setup page, the row button) |
| Levels | order, Sales links, dish | order, Sales links, dish | order, Sales links (one Save) | order, setup page, 2 steps |
| Build size, estimated | | 3 pull requests | 4 | 4 |
| Relearning | | low | medium (grouped by item, plan in a sheet) | medium to high (setup moves, row button changes) |
| Reads per week's setup | about 300 to 360 (8 a Save) | about 250 (8 a Save) | about 8 | about 8 |
| Rules | | none | none | none |
| New pop-up needing the head chef's OK | | no | yes (plan sheet) | no, but two departures (nothing coming; portion page) |

The 45 dish row counts walk the made-up week; a real 103 dish week scales them. Today's taps come from the measured walk; A, B and C from the design walk (Preview).

### How they differ

| | A | B | C |
| --- | --- | --- | --- |
| Unit of work | one dish | one supplier item, all its dishes | the whole week, questions only |
| Where setup happens | inline under the order | inline under the order, regrouped | its own page, two steps |
| Save | one per dish | one for all changes, in the dock | one for the week, in the dock |
| The plan | inline under its row, typed Coming | a sheet, answer first, asks about Coming | on the row's own button, assumes nothing coming |
| The loud warning | in the worked sum, quiet | in the worked sum, quiet | first on Step 2, in warning words |

[Scores, the mix and the recommendation: to come]

