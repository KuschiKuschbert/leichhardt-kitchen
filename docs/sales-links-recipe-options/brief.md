# Sales links made simple, through the recipe cards

13 December 2026. **Chosen, 13 December 2026: the recommended mix, fixes first** (owner: "go with the mix, start with the fixes first"). Step 1 is being built; see Chosen at the end. Nothing in the book has changed. Role-based analysis by fresh reviewers given the same evidence packet, not research with staff. All data in the screenshots is made up.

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

- **For:** nothing to relearn; every fix is where the chef already looks; each Save is small and named. A sous chef reads the same rows; only the head chef or the admin saves links (`firestore.rules`, `headWrite()`).
- **Against:** one Save per dish, so a 45 dish week is still 27 Checks and Saves, and each Save reads the planning weeks again (about 8 reads each, fixable: see Round 2 results); the list scrolls long on a phone; the plan inline pushes the next rows down, and at 390 its answer sits under the dock.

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
| Dish rows in view on Sales links, 390 / 768 / 1920 | 1 / 6 / 8 | 3 / 5 / 5 (only 5 dishes drawn; all fit at 768 and 1920) | 4 / 4 / 4 (dishes inside an item card) | not a list (questions and item cards) |
| Places to learn | 4 (Link item, Import portion map, Plan order or prep, Plan recipe prep); 5 if the recipe cards came as their own place | 4 (Sales links, Import portion map, Order from sales, Plan recipe prep) | 4 (Sales links, Import portion map, the plan sheet, Plan recipe prep) | 4 (Sales links for one-offs, the setup page, the row button, Plan recipe prep) |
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

## Round 2 results

Seven fresh reviewers scored the three designs from the same packet, frame and pictures: the cook, the head chef, the skeptic, the new starter, the keeper, the kitchen screen designer and the UI and UX designer. This is role-based analysis of still pictures, not research with staff. Scores are out of 10, 10 best for the kitchen, as each reviewer gave them.

| Reviewer | A | B | C | Their recommendation |
| --- | --- | --- | --- | --- |
| Cook | 6 | **7** | 4 | B's linking and answer-first plan, under its row (no sheet), with C's warning |
| Head chef | 6 | **7** | 4 | A's mends first with no matching, count real card matches, then B's item cards with A's plan and C's warning |
| Skeptic | **7** | 5 | 3 | A, with B's item total and C's warning; recipe matching in the second pull request |
| New starter | **7** | 5 | 4 | A, plus one Save for several dishes, B's Coming question and C's warning |
| Keeper | **7** | 4 | 5 | A, then C's setup as a recipe card source on Import portion map |
| Kitchen screen designer | **7** | 6 | 5 | A as the base, C's setup page, B's answer first and Nothing coming |
| UI and UX designer | 6 | **7** | 4 | B's item cards with A's plan inline, answer first, and C's warning |
| **Total of 70** | **46** | 41 | 29 | A first for 4, B first for 3, C last for 6 |

All seven said the designs differ in structure: the unit of work (a dish, a supplier item, the week), where setup happens and how Save works. B's item cards come back as C's Step 2.

### Where they agree

- **Reject C's button on the order row**, 7 of 7. It brings back the With sales chip the head chef found too loud on 1 Dec, assumes nothing else is coming (the contract says confirmed incoming), adds a line to every linked row, sits beside today's "Top up 0.5 kg · Use" (two answers on one row, the wrong one 8 times short), measures 36 px high in 13 px orange words, and would read the planning weeks every time the order sheet opens.
- **Never start a quantity for the chef.** All three designs filled the card's plate amount in as the bought amount, and B started trim at 0 % with the dishes ticked (round 1 condition 3). Trim and Coming are asked: "No trim / Add trim" and "Nothing coming / Type it", nothing chosen at first, Save or the answer waiting until the chef taps one.
- **No default leave-outs.** C set 7 dishes not on a card to Not on these orders. A missed till name would be left out by name every week and under-ordered quietly.
- **The plan under its row, answer first**, not a sheet: the cook, the head chef, the UI and UX designer and the screen designer. The answer and Use come first so they are not under the dock at 390.
- **C's far-from-last-order words beside Save**: the one loud thing the frame allows, in the warning words the portion page already uses.

### Where they split

Where the week's many links are saved. B's item cards with one Save inline (cook, head chef, UI and UX designer); C's setup as a second source on the Import portion map page, which already saves once with a revision check, keeps the chef's choices when the save is stale and plans again after Load the latest (keeper, screen designer); or A dish by dish (skeptic, new starter). The keeper's point decides it for the lead: B would be a second batch editor in `js/suppliers.js` (198 KB) beside the portion page's, and round 1 asked for no third way to write links. C's Step 2 already shows B's item cards. The head chef and the skeptic both said: build A's mends first, with no recipe matching, then count how many real dishes match a card before building the week's setup.

The keeper's fix was checked in the source: `prepareHistory()` in `js/supplier-sales-core.js` reads only the weeks' report rows, never the links, so a Save that changes only links (`kind === 'link'` in `saveSalesChange()`, `js/suppliers.js`) need not read the eight planning weeks again. That takes A's one-dish Save from about 8 reads to none. Sous chefs read Sales links and cannot save them (`headWrite()` in `firestore.rules`), so the second writer is the admin.

### Corrections the reviewers found in the pictures

- A, B and C all filled the plate amount in as the bought amount (condition 3). Fixed in the mix.
- The last Northside order said 10 kg, 20 kg and 12 kg in different pictures while the rows say "No order yet". The mix says "No recent order to compare" for rump; the ribs warning assumes one recorded 12 kg order (made up).
- A's counts did not add up (27 + 12 + 6 = 45 left the 6 waiting nowhere). The mix: 21 to link, 12 linked, 6 left out, 6 waiting = 45.
- A compared one dish's week with the item's whole last order. The mix shows the item's total beside the dish.
- The preview cards used a shadow the book's depth test refuses. The mix has none.
- Words a new chef would ask about: "Not on these orders" (which orders?), "Check" against "Link", "% on top of the card amounts", "order workbook", "Leave it out for now" against "7 left out". The mix uses "Leave out" for a dish that uses nothing the kitchen orders here (said once under the list), "Link" on every row, "Trim or cooking loss?", "the protein order sheet" and "Not now, keep in To link".
- Reviewers read the orange count and question words as red. They are the book's attention orange (`--small-ink` on `--hit`, `.su-attn`, `docs/colour-coding.md`, Shared meanings); red stays for a failed Save only.

### Mix of all three

| From | Part | Take or reject | Why, and the app principle | Cost or conflict | Evidence |
| --- | --- | --- | --- | --- | --- |
| A | Sales links by dish, Link under its row, tick bar | Take, as the base | Fix where you see it; one name each (Linear) | One Save per dish for one-offs, now without the week re-read | A-list, A-link; source check above |
| A | Dock "Linking 250 g Rump. Nothing saved yet" | Take | Honest feedback where the eye is (Duolingo) | None | A-link |
| A | Plan under its row with Change link | Take | No pop-up; the source named with a way to fix it | Pushes the next rows down while open | A-plan |
| A | One Save per dish for the whole week | Reject for the week | About 32 Saves; condition 4 asks one Save for many | Kept for one-offs | Keeper, skeptic |
| B | Answer first, "Use 4 kg in draft" | Take, inline | What matters now first (Flighty) | None | B-plan |
| B | "Anything else coming? Nothing coming / Type it" | Take | A default the chef confirms, never guessed (Todoist) | One tap more than C | B-plan; cook, new starter |
| B | The item's week total beside the dish | Take, as one line | The whole job in one place (Airbnb) | One line in the open link | Skeptic |
| B | Item cards inline with one Save in the dock | Reject inline; kept as C's Step 2 | A second batch editor beside the portion page's | | Keeper |
| B | The plan as a sheet | Reject | Service rule 2; the answer works inline | | 5 of 7 |
| B | Dishes ticked, trim 0 % | Reject | Never guess a quantity (Todoist) | | 7 of 7 |
| C | Setup as a recipe card source on Import portion map: Match, then Check the sums, one Save | Take | Setup off the order path (Things 3); one store, one Save, existing stale handling | Changes the head chef's 1 Dec page | Keeper; `js/supplier-portion.js` |
| C | "5 times your last order" by Save | Take | The frame's one loud thing, in words | Needs a recorded order; otherwise "No recent order to compare" | C-check |
| C | Default leave-outs | Reject | Never guess | | Skeptic break-it 1 |
| C | "From sales 4 kg · Use" on the row | Reject | 1 Dec "too loud", confirmed incoming, 44 px | | 7 of 7 |

All three can blend into one flow because each takes a different place: A owns Sales links and the plan, B gives the plan its order and its question, C gives the week's setup to the page that already exists for it. Blending B's inline item cards as well would put one list in two orders beside a second Save, so that part stays out.

### The combined design

Pictures: [Sales links 390](previews/M-list-390.png), [768](previews/M-list-768.png), [1920](previews/M-list-1920.png); [one dish 390](previews/M-link-390.png); [the plan asks first 390](previews/M-plan-ask-390.png); [the plan answers 390](previews/M-plan-390.png), [1920](previews/M-plan-1920.png); [setup step 1 390](previews/M-setup-390.png), [768](previews/M-setup-768.png), [1920](previews/M-setup-1920.png); [step 2 390](previews/M-check-390.png).

1. **Sales links** (A): "21 to link · 12 linked · 6 left out · 6 waiting for card amounts", then "15 of them are on a recipe card. **Link from the recipe cards**". To link and All dishes, Find a dish, tick bar "Leave out / Clear". Each row says what its card says and has **Link**. Ticking a dish brings the bar "N ticked · Leave out · Clear". Dishes waiting for card amounts sit in a fold and do not count in To link.
2. **One dish** (A, with B's total): the card's line with a way to the card, the supplier item with Change, "Trim or cooking loss? No trim / Add trim, in %" (nothing chosen at first), the sum ("39 sold x 250 g = 9.75 kg last week. With 500 g Rump and Steak Sandwich, RUMP STEAK GRAIN FED came to 19.4 kg. No recent Northside order to compare"), what is not counted, Save link / Leave out / Cancel, and the dock "Linking 250 g Rump. Nothing saved yet. Back to the order". The picture shows the first state: nothing chosen, Save link off, "Answer trim to save".
3. **The plan** (A's place, B's order), renamed **Order from sales**: first "Anything else coming before Thursday? Nothing coming / Type it" with the days and the need in words; once answered, "Order 4 kg for Mon 14 to Wed 16 Dec, until Thursday's delivery", Use 4 kg in draft, the sum with "nothing, you said", Change days, Change coming, where it came from with Change link, and Tomorrow's prep instead.
4. **The week's setup** (C, on the Import portion map page): "Link from the recipe cards", with From the recipe cards or From the protein order sheet. Step 1 Match asks only what the book cannot settle ("2 need you · 13 matched"), with 13 matched, 6 not on a card (they stay in To link) and 6 waiting in folds. Step 2 Check the sums: one card per supplier item, "2 to answer · 3 supplier items ready", "That is 5 times your last order" with Open the cards / Not now, keep in To link, trim asked per item, and the dock "Ribs and rump stay in To link until answered. Nothing saved yet. Save 10 links". The Save keeps what is ready, as the portion page does today, so an unanswered item never holds the whole week back near a cut-off.

| | Today | Mix |
| --- | --- | --- |
| Link one dish its card knows | 9 taps, 4 boxes, one refused Save | 3 taps (Link, No trim, Save link), 0 boxes |
| Link a dish with no card | 6 taps, 2 boxes | about 5 taps, 2 boxes |
| Leave out 5 dishes | 15 taps | 6 taps |
| The made-up 45 dish week | about 280 taps, about 38 Saves | about 18 taps, 1 box, 2 Saves (the week's setup and one Leave out) |
| Plan to Use in draft | 7 taps, 3 boxes and a date | 3 taps (Order from sales, Nothing coming, Use 4 kg in draft), 0 boxes |
| Dish rows in view on Sales links, 390 / 768 / 1920 | 1 / 6 / 8 | 4 / 8 / 8 |
| Places to learn | 4 (Link item, Import portion map, Plan order or prep, Plan recipe prep); 5 if the recipe cards came as their own place | 4 (Sales links, Link from the recipe cards, Order from sales, Plan recipe prep unchanged) |
| Reads for the week's setup | about 300 to 360 | about 8 |
| New pop-up, tab or rule | | none |

Preview measurements, counted from the design walk; no sideways scroll at any width and no control under 44 px in the mix pictures (harness log). The mix list draws ten dishes with nothing ticked, as today's was measured. Link from the recipe cards is an outlined button where Import portion map is today, not a filled one: the frame keeps one loud new thing, the warning. The frame's laptop layout (the list beside the open dish) is not drawn. Plan recipe prep (a house component such as a sauce, from sales) stays as it is in Sales links; the card reader could serve it later, in its own study.

### Contract fit (the mix)

| Check | Result | Evidence |
| --- | --- | --- |
| Service rules | Works: Link is one tap from its row; no new tab, bar button or sheet; nothing over a list; taps fall for every task | Tables above |
| Nothing new on order rows (round 1, 1 Dec) | Works: the plan opens from today's row button, renamed | M-plan |
| Confirmed incoming | Works: Coming is asked; a recorded order arriving in time may fill it, said in words | M-plan-ask |
| Surface and state colours | Works in the pictures: steel Orders cover, attention orange for counts and the warning words, filled orange only for the action, no green until Saved, red only for a failed Save | `docs/colour-coding.md`; M-list, M-check |
| Contrast and focus | Worked from tokens by the screen designer: white on the filled button 5.05:1, orange words 5.59 on white and 5.05 on the tint, grey on beige 6.21, focus ring 3.39. Rendered contrast, focus order and reduced motion: not evidenced | Screen designer |
| Saving, Saved and a failure beside Save | Not evidenced (still pictures) | Condition 8 |
| Two writers, a stale week's Save, an open dish form | Covered by the portion page's revision check on paper; the open form needs a change | Keeper follow-up; click tests below |
| Cover day at the cut-off and midnight; pieces against cases | Not evidenced | Keeper's checks below |
| The 1 Dec portion page | Departure for the head chef's choice: it gains a second source and a plainer name | M-setup |

### Reference fit

| Principle | A | B | C | Mix |
| --- | --- | --- | --- | --- |
| Linear: one name and place for each action | Works | Needs work (two nouns: items and dishes) | Needs work (a row button with a new meaning) | Works (Link, Leave out, Order from sales) |
| Things 3: setup apart from today's work | Needs work (setup in the order) | Needs work | Works | Works (the week on its own page, one-offs in place) |
| Airbnb: the whole job in one place | Needs work (one dish against the item's whole order) | Works | Works | Works (the item total beside the dish) |
| Todoist: never guess a quantity | Needs work (plate amount filled in) | Needs work (ticks, 0 %) | Needs work (nothing coming, leave-outs) | Works (asked, nothing chosen) |
| Flighty: what matters now first | Needs work (answer last) | Works | Needs work (an old answer on the row) | Works (answer first, after one question) |
| Duolingo: honest feedback | Works (Nothing saved yet) | Works | Works | Works in the pictures; Saved and failed not evidenced |
| Headspace: plain words | Needs work ("Check", "Not on these orders") | Needs work ("% on top") | Needs work ("order workbook") | Works in the pictures; to read with the head chef |

### Break-it findings

| Finding | Status | In the mix |
| --- | --- | --- |
| C's default leave-out saves a missed till name as left out every week | Checked in source (an ignore is stored by name, `js/suppliers.js`) | Removed: not on a card stays in To link |
| Trim never asked, so whole rump is under-ordered by the trim every week | Risk, not evidenced | Trim asked; Save off until answered |
| Two Use buttons on one row, one 8 times short | Checked in source (today's top-up button) | No row button |
| A Save per dish reads 8 weeks again each time | Checked in source | Links-only Save skips the re-read |
| One week's need against one order when the supplier delivers twice a week | Risk, not evidenced | Proposed, not drawn: compare with the last order for the same cover days; a core test |
| Round 1 findings (hidden conversion, g against kg, refusal away from Save, cover day at the cut-off) | Reproduced (the first three), Risk (the cover day) | Fixed in step 1; core test either side of the cut-off and midnight |

### Recommendation

**Recommend A's Sales links and plan as the base, with B's answer-first plan, Coming question and item total, and C's week setup on the Import portion map page with its far-from-last-order warning. Build it in steps, A's mends first.**

1. **Step 1, no recipe matching:** the plan in the row's unit, answered in the order unit, under its row, answer first after "Anything else coming?"; the hidden conversion gone; the refusal beside Save; the worked sum before Save; tick several and Leave out with Undo; plain words, one name each; the dock while linking; a links-only Save without the week re-read. This fixes the trap that orders wrong at ORDER NOW.
2. **Step 2:** the recipe card reader (direct lines like "250 g Rump", name and note together, "1" with no unit asks) filling the one-dish Link, with the trim question and the item total.
3. **Before step 3:** the head chef counts, on the real book, how many dishes match a card. Nothing from it goes in this public repo.
4. **Step 3:** the recipe card source on the Import portion map page, Match and Check the sums, one Save.

Why it beats the single designs: it keeps A's places, which four reviewers ranked first and which needs no new pop-up, and takes the week from about 280 taps to about 18 with one revision-checked Save, which A alone cannot. It uses the portion page's existing Save instead of adding B's second one, and drops every guessed quantity the reviewers caught.

**Checks before release** (keeper): click tests for both orders of the two writers and for an out-of-date week's Save; a read count for one Save; node tests for the card reader, a trim left unanswered, pieces against cases, and the cover day either side of the cut-off, midnight and 04:00; the built 390 page after an import shows a whole order row.

**Main downside:** two ways to save links remain (one dish in Sales links, the week on the setup page), and the setup page changes the page the head chef chose on 1 Dec. Until step 3, the first big week stays at about 75 taps.

**Review status:** a lead synthesis from the seven reviewers' named takes and rejects, then a focused follow-up on the combined pictures from the keeper and the skeptic. Both gave the mix 8 of 10. Their findings, now in the design or the build list:

- **The setup Save that stayed off** (skeptic): with ORDER NOW in 1 h and the one unanswered trim off screen, nothing would be saved. Risk, not evidenced. Changed in the pictures: Save keeps what is ready and the rest stays in To link.
- **Today's par top-up still on the row** (skeptic): "Top up 0.5 kg · Use" sits just above "Use 4 kg in draft" when the plan is open. Checked in source. Build: hide the top-up while the plan is open, so the row has one answer.
- **Two ways of writing links** (keeper): both write the same record with one revision check. If the admin saves first, the week's Save is refused, the chef's choices are kept and Load the latest plans again from the current links (`planPortionMap()`). On the same device a dish linked in between moves to "Different from the book" and stays as the book has it. The page must say so in words; the record keeps one time and name for all links, not one per dish, so it says "Links changed since you opened this page. 250 g Rump kept as the book has it. Use the card instead?"
- **A dish form left open** (keeper, seen in code, not run): a one-dish form open when the setup page saves would hold an old revision and be refused as "changed on another device". Build: close it when the setup page opens, or update its revision when its own dish did not change.
- **Trim starts with nothing chosen** (both): the one-dish picture is now drawn that way, with Save link off until answered.
- **One door, not a fourth** (skeptic): the Import portion map button becomes "Link from the recipe cards", with the protein order sheet as the page's second source.
- No new listener or rule. A links-only Save drops to about 1 read.

### For the head chef to choose

1. The mix as recommended, or A, B or C on its own.
2. The departure: may the Import portion map page gain the recipe cards as a second source, named "Link from the recipe cards"?
3. The new words: "Leave out" (was Ignore, then Not on these orders), "Order from sales" (was Plan order or prep), "Link" on every row.
4. Still open from round 1: which part hurts most today, and has a wrong amount reached an order?

## Chosen

13 December 2026, the owner: "go with the mix, start with the fixes first". The mix as recommended, built in the steps above. Step 1 (today's traps, no recipe matching) comes first. The portion page departure, the new words and the open questions are taken as part of the mix; the words are checked again with the head chef on the built pages.

**Step 1 built, 13 December 2026** (pull request 1076). Sales links opens on To link under one count that adds up; each dish in kitchen words; the one-dish form fills the unit, works out the conversion whenever the units allow it, asks "How many g in one case" only when it cannot, and says the sum back as you type with the last order when it is loaded; refusals in the form; Leave out (once Ignore) with ticks for several in one save and Undo; the dock says which dish is open. Order from sales (once Plan order or prep) gives the answer first and asks one question about anything else coming; the par top-up hides while it is open. A links-only Save reads 1 document, not the 8 weeks. Proof: `tests/proofs/sales-links-plain.proof.js`, 10 of 10 checks on the new book, 9 fail on the old.

One change from the pictures: the days run **from today**, not from the delivery day, because On hand is today's count and has to last until the next delivery. The line reads "To last until the delivery on Thu 17 Dec: sales from today to Wed 16 Dec." Starting on the delivery day would under-order by the days before it. The days come from the cut-offs; on a holiday, or with no next cut-off, the date boxes show instead.

Still to do: step 2 (the recipe card reader filling the one-dish Link, with the trim question and the item total), the head chef's count on the real book before step 3, then step 3 (the recipe cards on the Import portion map page, one Save). On the order row, a staff request chip ("Asked 2 kg · Ann 13:00 · Use 2 kg") still shows beside an open plan; it is a staff request, not the par top-up, so it stays.

**Step 2 built, 13 December 2026** (pull request 1080). Link fills the one-dish form from the dish's recipe card: the card line above its supplier item, found from the same line's earlier link or one clear name match and said which; "Trim or cooking loss? No trim / Add trim, in %" with nothing chosen and Save off until answered (the trim goes on top: 250 g and 10 % is 275 g); a count with no trim and its unit asked; a till name's other size left for the chef; what the card does not count, in one line; the item's whole week in the sum. A dish with no card, or several, offers the cards to choose from. A saved link is not filled over. Only the usual fields are saved (storage (a)); memory is worked out from the saved links each time (memory (i)). Proof: `tests/proofs/sales-links-cards.proof.js`, 9 of 9, 8 fail on step 1.

**The till's own names, 13 December 2026** (pull request 1093). The head chef's phone showed step 2 rarely filling anything: the till names a dish its own way (a serve size, Add lines for toppers, specials in brackets), so a card's name almost never matched. The book now offers the one likely card ("Looks like the Prawn Topper card") and Link asks "Is it the recipe card Prawn Topper? Yes, fill from it", with the other cards under it; nothing fills until Yes, and a serve size (Small) leaves the amount to the chef. This is step 3's Match question ("Is it ...? Yes, this one / Find another") brought to the one-dish form first. Quick check: Link on a dish with a likely card is 2 taps to a filled form (Link, Yes), against 4 or more and a search before (Link, open the card picker, search, choose); the row gains the same one line a card match already had. Proof: `tests/proofs/sales-links-guess.proof.js`, 6 of 6, 4 fail on step 2.

Not in step 2, as the brief has them: the "waiting for card amounts" fold, Link from the recipe cards on the Import portion map page (step 3), and comparing a saved link with a card the head chef changed (condition 10). Before step 3, the head chef counts on the real book how many dishes match a card.

**Smarter and easier, 13 December 2026** (pull request 1094). The head chef asked for Sales links to be smarter and easier, and chose three of the four ideas offered (step 3 stays next): biggest sellers first, the same link for a till name's variations, and remembering the trim. Quick check, not a full council: each is a small change inside the Sales links already chosen, with no new page, tab, top bar button or sheet, nothing over a list, and nothing saved that was not saved before.

- Most sold first. Before, To link ran A to Z, so a dish sold 40 times could sit on page 3 behind dishes sold once or twice. Now the biggest sellers lead page 1, and one line says how far the links reach and how many of the most sold take it to 80 %. Taps: none added. Lines at 390 px: one hint line more (two lines when wrapped) under the counts.
- The same link for a till name's variations. Before, each variation was its own full form: Link, choose the item (or answer the card), the amount and unit, Save, five taps or more and the typing each time. Now, after the first Save, one tap links the ticked variations the same way. The offer sits under the chef's own status line after their save, not over the list. Try to break it: a serve or a size never matches ("(Kids)", "(300g)", "- Small" against "- Large"); a link or a Leave out already saved is never written over; a dish the sums would hold is left out of the save; every name is shown, ticked, so one that differs can be unticked; Undo takes them back.
- The trim said before. Before, the same 10 % was Add trim and typing 10 for every dish on that item. Now it is one tap on "10 %, same as 500g Rump". Try to break it: nothing is chosen for the chef; it is worked out from the saved links each time and never stored (the link fields are unchanged); two different answers show as two chips; a count (1 schnitzel) and no trim give none.

Proof: `tests/proofs/sales-links-smarter.proof.js`, 8 of 8, 6 fail on the book before.

**Step 4: link from the recipe cards, 14 December 2026** (pull request 1096; the brief's step 3). The owner, shown two versions of the page with tap counts: "go with version 1 and rename the button". The Import portion map button is now **Link from the recipe cards**, and the protein order workbook is the page's second source (a chip at the top), as the brief's "one door, not a fourth" said.

- **Step 1, which card?** One question for each dish the till names its own way, most sold first: "Is it the Steak Sandwich card? Yes / Choose another". Till names that differ only in brackets are one question ("Steak Sandwich, 2 till names", "Yes, all 2"). Choose another opens the cards, with "None of them: keep it in To link". An answer folds to one line. Dishes whose name is a card's name are already answered, in a fold. Dishes with no card, or several, and dishes linked or left out already are not asked.
- **Step 2, supplier items and trim.** Each ingredient the cards name is asked once for every dish that uses it ("Is it TEST TOPSIDE STEAK? Yes, this one / Find another"), unless an earlier link already says which item it is. Each supplier item then asks its trim once (No trim, the trim another dish's link holds as one tap, or Add trim), a pack count when the catalogue has none ("How many pieces in one carton?"), and a serve the card cannot give ("Kids: you type the serve"). A worked sum shows on the first card: "250 g on the 250g Rump card + 10 % = 275 g as bought". Each item says its week from the cards and what was ordered in the same days, when the order history is loaded; at 3 times as much or more it says so in red, with **Keep in To link**. Card lines with no supplier item are in a Not counted fold, each with "Choose its supplier item". Save says what it saves ("Save 4 links"); a dish waiting for an answer stays in To link.
- **One Save**, the portion page's own: one revision-checked write of the links, as the workbook import. A link or Leave out already saved is never written over. Nothing new is stored: the parts keep the usual fields.

Quick check, not a full council: the page, its Save and its place were chosen in the mix; version 1 was the owner's choice between two drawn versions. Taps for a made-up week of 90 dishes: about 115 taps and about 30 Saves one dish at a time, against about 34 taps, 1 typed box and 1 Save here (version 2, one tick list, was about 15 taps). On the Sales links page the button keeps its place, with one line above it ("4 dishes look like a recipe card and 1 matches one by name. Link them in one go."). Reads: none new; the order compared is the history the supplier page already holds, and an item without it says "No recent order to compare."

Try to break it: nothing is chosen for the chef except a name that is the card's own name, which is shown in its fold with Choose another; an ingredient found only by its name is asked, never assumed; a pieces count with no pack size waits for the count; one item in two kinds of unit (g on one card, pieces on another) is two answers, never added together; a card missing from the book stays in To link with the reason; a damaged till name shows as words only; Back to step 1 keeps every answer.

Not in step 4: comparing a saved link with a card the head chef changed later (condition 10), and the head chef's count on the real book of how many dishes match a card (the owner chose to build first).

Verdict: build (quick check). Proof: `tests/proofs/sales-links-many.proof.js`, 8 of 8, 7 fail on the book before.

**Card changed, 14 December 2026** (this pull request; condition 10). The owner asked what was next for the sales links and chose "build the card-changed warning". When the head chef raises a line on a recipe card in the book after its dish was linked, and the link now counts less than that line, Sales links says so on the dish: "Card changed by Bo on Sat 12 Dec. Topside steak is now 180 g, was 150 g. Check this link with Change." The order page's Sales links count and the To link chip include these dishes; the count line says "2 with a changed card".

Quick check, not a full council: a line on a row of the Sales links page already chosen, no new page, tab, sheet, button or setting, nothing over a list, nothing new saved (storage (a)). Taps to fix the link are as before (Change, type, Save), but before this nothing said the card had moved. Lines at 390 px: the changed dish shows in To link with its Card changed line, four or five lines wrapped (five with the till note); a dish not changed shows as before. Three designs were drawn and judged by three reviewers (the book's keeper, a chef, the skeptic): "show the short, offer only what is sure" scored 7, 6.5 and 6 of 10, ahead of "compare with every earlier version" (6, 5 and 4) and "check every linked dish against its card" (4, 6 and 5).

**The owner's choice, 14 December 2026: safe now, Update later.** The first build also offered **Update to 198 g**: the link's own trim on the new card, in one tap. To do that the book has to know which supplier item of the link is the raised line, and a saved link does not keep that: each part holds the item and its amount, not the card line it was linked for. Nine rounds of review tried rules on names and amounts, and each rule put a raise on the wrong item in some case: another dish's link fits a line by its amount alone, sometimes by chance; a "Mozzarella" line on a margherita took the buffalo ball, though the pizza cheese was the line; a "Cheese" line took the cheese sauce; the pancakes' "Cream" line took the batter's milk; one shared word dropped the right item (Shredded lettuce, Sliced tomato, Beef gravy). The owner was shown this and chose "Safe now, Update later": the line says the raised card line and asks to check the link with Change. It names no supplier item and offers no amount, so it can never order the wrong item. Next, links made or fixed from the recipe card keep which card line each item is for, and Update comes back, exact, for those links: two pull requests, a reader first so every phone can open a link with the new detail, then the writer (Open items). The reader is built (15 December 2026): a part may carry `line` and `lineQ`, every phone keeps them, a Change on the same item keeps the line with the card's amount now, and a copy to another till name drops it (`docs/supplier-sales.md`, The card line on a link). Quick check: nothing on screen changes, no read, no rules change.

**Step 2, the writer and Update, 15 December 2026.** Quick check, verdict Build. The owner chose "Fill again from card" for links made before the card line existed. A link filled from the dish's own card saves each part's card line and the card amount it was filled from (never a guessed or chosen card, a till size or a serve); Link from the recipe cards does the same for the dish's own card by name, when one card line made a supplier item for the dish. Change on a linked dish offers **Fill again from the recipe card**. A raised line whose part has its line shows **Update to 198 g** beside Change: the part's own trim on the new amount, in one tap, with Undo. Every raised line of the dish needs its own part, or there is no Update for any of it. Taps for the fix: Update 1, Change 3 plus typing the new amount. Lines on a 390 px phone: a dish with Update gains one line, the button row with Update and Change under the words (Change sits beside the words without it); the words stay as long, Check this link with Change becomes the new amount. Every other row is as before. Reads: none new (the links and the card changes are already on the phone). No rules change. Proof: `tests/proofs/sales-links-update.proof.js`.

**The trim memory chip, 15 December 2026** (fix, no council). An old link's amount was read against any card line it fits: 165 g of topside on a raised 180 g Steak Sandwich card showed "83 %, same as Steak Sandwich" on the 90 g bacon line, and Link from the recipe cards offered the topside for the bacon. Now a part with its saved card line is read against that line only; a part without one is read against a line it counts, and not at all while its dish shows Card changed. No new taps, lines or reads.

**Update old links, 15 December 2026.** Quick check, verdict Build. The owner chose "Update old links" from three next steps: links saved before the card line existed are filled again on Link from the recipe cards in one go, so a raised card offers Update. Round 1: needed, as Update works only for links saved with their card line, and one by one each older link is Change, Fill again, trim, Save (about 4 taps, plus typing). Round 2, three ways: a button on each row (as many taps as Change), a Fill again sweep without a check (fast, but a trim answered for an item could rewrite other dishes' amounts unseen), or the recipe cards page with one question and every changed amount said (chosen). Try to break it: one trim for an item would rewrite every old dish (each dish keeps its own amount where it counts the card); an unchanged link would save nothing (it still saves its lines); a hand-added item the card does not make would be dropped (it stays); a link holding another item for a card line the card fill gives an item would count it twice (the dish stays as it is, with the reason); a guessed card, a till size or serve and a link already with lines are never offered; the save has Undo. Taps for 10 older dishes: about 40 one by one, 4 to 6 here. Lines on a 390 px phone: the hint above Link from the recipe cards gains one sentence; step 1 gains one question (about 8 lines, 3 once answered); step 2 gains a heading, one row per changed amount and one fold line. Sales links itself is unchanged. Reads: none new. No rules change. Proof: `tests/proofs/sales-links-old.proof.js`.

**Steak sizes from the cards, 15 December 2026.** Quick check, verdict Build, with a fix first. The owner chose "Steak sizes from cards". Round 1: needed, and a test with the book's own Rump cards found a fault on the live page: the 250 g and 500 g Rump cards share the Rump line, so one answer filled both sizes with the same supplier item, a linked 250 g gave the 500 g its item without asking, and a pre-cut steak was linked in grams with a trim and then "how many g make one carton". Round 2, three ways: a size picker on every steak line (a new control), the till size typed per dish as now (typing per dish, and the fault stays), or each sized card asked on its own with a pre-cut item of the same weight as 1 piece (chosen: no new control, the question already on the page). Try to break it: a pack size in a bulk item's name (CHIPS 2.5KG) is not a cut (only items counted in pieces are); a pre-cut item of another weight is never matched by name, and chosen by hand asks pieces; two sizes with the same bulk item are still one Yes; the saved card line is unchanged, so Update and Card changed read old links as before; a dish with no card is not guessed. Taps for the two Rump sizes with pre-cut steaks: before, about 2 choices, 1 trim and 1 carton count, with the 500 g wrong; now 2 Yes. With a bulk rump: one Yes, the same as before, and each size now asks once by name when only one size was linked before. Lines on a 390 px phone: the size joins the question's heading; one more question when two sizes name different items. Reads: none new. No rules change. Proof: `tests/proofs/sales-links-steak.proof.js`.

How a line is said (`cardShort()` in `js/supplier-sales-core.js`, from the saved links, the cards as the book shows them and the head chef's change records in `js/overlay.js`: the card before the change, who and when):

- **The raised line, and only when the link is short of it.** The same line on both cards (name and note, once on each); a part of the link counted it before the change and is now short of it; and no part counts it now, or the link's parts count fewer of the card's lines because of it. A part counts a line in the same kind of unit, as the line plus a trim under 50 %: 150 g on the card is counted by 150 g to 224 g bought, 1 bun by 1 to 1.4 buns (1 slice and 2 slices are one kind of count). Each part counts one line at most (`linesCounted()`): the chips' 220 g fits a rump raised to 180 g, but the 200 g chips line needs it, so the rump is said; 50 g of beetroot and 50 g of tomato count the 50 g tomato line and a beetroot line fixed at 60 g between them, so nothing is said. Fewer lines because of it: with it as it was, the parts count more of the card now, or raising it alone on the card before makes them count fewer. A link that counts only some lines (the proteins) leaves the others free to fit a part by amount, which is why a line no part counts now is said on its own. So the line clears itself once the link counts the new card, and never shows for a link made from the newest card.
- **The till note.** A till name with the old size adds "The till name still says 250 g." (g, gm, grams, kg, ml and L).
- **A serve size** in the till name ("Kids Spaghetti Bolognese") is the card's own serve, as a card is found only by its own name, so its raise is said like any other.
- **Renamed or changed again.** A card renamed in the book says "The card is now called ...". A was is said only for the head chef's first change on the book file this phone has; after a second change, or while the owner's newer card waits for the head chef's choice, the line says the card as it is ("The card says Topside steak, 180 g."), and the card is never found by a name only the newer file has.
- **Never said:** a card line that went down (the link may hold a trim), a raise the link's trim still covers, a till size that is on neither card, a line that changed between a count and a weight (nothing shows it went up), a line twice on a card, a line with no amount (a house recipe, To come), and a card with nothing before to compare with (folded into the book file by the nightly fold, or made in the book).
- **Only with fresh cards.** The dishes are compared only after this phone looked for the head chef's recipe changes after the sales links came in (one read of the recipe index), and the look ended well. Otherwise a card changed again on another phone could be said as it was. No signal: nothing is said. A look not ended after 20 seconds, or a failed look, leaves the cards unsaid until the book's next look ends well, with no read of its own; a look that started before the sales read never says them (still running after 20 seconds, this phone looks once more when it ends, or when the order page opens again); nothing is read with the order page closed. The look runs only when a dish is linked to a supplier item.

A sous chef sees the line with "Ask the head chef to update it." Limits, said plainly to the owner: a card changed only in the book file (`js/data.js`, by a pull request) is not compared, nor a dish linked to a card it only looks like; once the nightly fold takes a change into the book file it is no longer said; a card that went down is never said; a part linked for another line of the card, or for a house recipe's own ingredient, can keep a line said or hide one when its amount happens to fit, as the link does not say which line it is for: on the real cards with every line linked, 28 of 3,603 raises are not said, all with a trim of 20 % or more where another line's part fits the raised line; with half the lines linked, 19 of 1,265, where a line no part was linked for takes the raised line's part by amount (the platter's 100 g leg ham and the 100 g salami raised to 110 g) and another part fits the raised line; with only the raised line or the protein linked, none. Setting such a part aside, as the rule before round 10 did, finds 14 of the 19 but leaves 10 lines said after Change: not taken. Two lines of the same amount both raised stay said together until both are fixed. The words only ask the chef to check.

**Review.** Nine rounds of adversarial review of the Update design (two to four finders a round, each checked by a verifier that tried to refute it). What they fixed and still holds: the look for fresh cards (a time limit, a failed look, a look started before the sales read, no read with the order page closed), till sizes in gm and grams, counts that change their word (1 slice, 2 slices), folded and book-made cards said for good, an AVC-only rename said as a new name, a was after a second change or Keep mine, a renamed card found by a name only the newer file has, the count line counting dishes as cards. Each rule that paired a line with a supplier item failed in turn (another dish's link in rounds 4 to 8, the line's own name in round 9, a name with nothing else that could be the line after it), which led to the owner's choice above. Round 10, on the new rule (by hand, as the review agents had used up their week): a sweep of the real cards, each dish linked from its card before at trims of 0 to 45 %, one line raised by 10 % to 100 %, then fixed with Change. It found the line stuck after Change when two lines share an amount (the burger's 50 g beetroot and 50 g tomato: 237 of 4,638 raises stayed said, and as many were said on a link made from the new card; 32 more were said with the trim covering the raise), and every raise on a kids card missed (the till's serve word). Fixed: each part counts one line at most, and a serve word is the card's own. A check before opening the pull request found that the fix, swept only on links of every line, missed links of some lines: a card line no part was linked for took the raised line's part by amount (the rump's 165 g fits a 120 g chips line), 266 of 1,265 raises with only that line linked and 52 of 451 with the protein alone, where the rule before round 10 missed none. Fixed: a raised line no part counts now is said. After, on links of every line, half the lines, the raised line only and the protein only: none stuck after Change, none said on a link from the new card, none said with the trim covering it, no wrong or lowered line, and missed as in the limits below; with two lines raised at once (735 cases), both said in 706 and nothing left once both are fixed. Each rule has a check that fails without it (mutation runs: 22 of 24; the other 2 change no result).

Verdict: build (quick check). Proof: `tests/proofs/sales-links-card-changed.proof.js`, 10 of 10, 8 fail on the book before.
