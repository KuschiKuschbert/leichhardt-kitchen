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

[Verdict line to come]
