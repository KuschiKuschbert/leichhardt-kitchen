# Sales suggestions in Supplier order

**Since 1 December 2026 the order sheet shows sales planning only** (head chef: "Don't try it. Send it live. Everything else is just too loud."). The weekly line beside To order and the With sales chip described in the history below are removed. [Sales planning](#sales-planning)

Chosen 22 November 2026 and built. Checked with made-up data. Leichhardt's rules were published first and passed the live Lock probe before the book changed.

## File uploads and personal reminders

Open the chef hat, select your panel and open **Kitchen → File uploads**. In **Admin → Kitchen**, choose **Overview**. File uploads sits beside the first section heading. Find also recognises job names such as upload, sales, roster and catalogue.

- Weekly sales opens Supplier order. A head chef or verified admin reviews and publishes the POS file. A sous chef can check the latest approved report and give the export to the head chef or admin.
- Supplier catalogue opens the existing JSON importer for the head chef or admin. Weekly roster opens the admin’s Humanforce CSV importer inside Team → Today's team. **Other file types** gives directions for guide pages and drawing-library pieces, which need a guide or drawing.
- The sales pilot controls sales and reminder availability. **My sales reminder** belongs to the signed-in person at that kitchen. Turn it on, choose a weekday and Queensland time, then save. A new preference starts off. An opted-in person sees a due action in their private panel when they open Admin Inbox or the chef Dashboard.
- The reporting week runs Sunday to Saturday. Each Sunday starts a new reminder cycle for the seven completed days ending the day before. Once the selected weekday and time arrive, the app checks the dates on the accepted report. The cue clears for everyone with that expected week when their panel next checks the confirmed report. Choosing a file, changing a product link or handing a report to another person does not publish it. An unavailable check leaves the status unknown. The 04:00 device lock is independent of the weekly schedule.

[Screenshots from the implemented app](weekly-sales-reminders-options/room-proposal.md#implemented-app) · [File types and role access](weekly-sales-reminders-options/upload-inventory.md)

## The Sunday job

1. Open **Chef hat → Supplier order** and choose **Import sales report**.
2. Choose one POS export, CSV or XLSX, with **Product Name** and **Quantity** columns.
3. Check the venue and the seven trading days it covers (finished days, Queensland time, first and last day included). If the export does not say, confirm them.

Repeated product rows are added together. A negative row is shown for review: confirm it is an adjustment outside this order, or choose a corrected report. A quantity the book cannot read needs a corrected file.

### Sales links

Sales is on in the Leichhardt book. Other venues use their own settings.

Open **Sales links** in the workspace. It opens on the dishes still to link, under one line that adds up to the whole week: "3 to link · 4 linked · 2 left out · 1 not sold". **To link** and **All dishes** switch the list; **Find a dish** searches it. Each row says where the dish stands in kitchen words ("Not linked yet", "Linked: 250 g of BEEF RUMP", "The supplier item’s pack changed. Check the link.").

**Link** or **Change** opens one dish (by supplier and item IDs, which do not change). For each supplier item it uses, type what one sale uses, as you buy it, with any trim or cooking loss in the amount. Choosing the item fills its unit; the hint names its pack and how it is ordered. The book works out the conversion to the order unit whenever the units allow it (g to kg, a 1 kg bag, a case of 10 kg). Only when it cannot (pieces in a case, a new order unit) does the form ask "How many g in one case". Under the amount, the sum says it back as you type: "40 sold x 250 g = 10 kg in the sales week. That is about 1 case from X. Last order: 8 kg, Fri 11 Dec." A refusal shows just above Save link and takes the focus. While a dish is open, the dock at the bottom says so and gives **Back to the order**.

**Leave out** (once called Ignore sales item) keeps a dish out of the sums, after a yes. To leave several out at once (drinks, sides), tick them in the list and choose **Leave out 2** in the dock: one save, and the line after it names them with **Undo** while nothing else has changed. A missing, ambiguous or archived item goes back to To link. A changed pack, order unit, par unit or conversion pauses the link until a chef confirms it again. Confirmed links are used again for the next report.

**From the recipe cards** (13 December 2026, step 2 of the mix). A dish still to link says what its card says ("Recipe card: 250 g Rump and 1 more"), when its till name is a card's name, short name or AVC name (spacing, case and the season tag set aside). **Link** then fills the form from the card:

- each card line with one clear supplier item becomes a part: the item the same line (name and note) was linked to for another dish, else one clear match by name; the form says which, so the chef checks it;
- a weighed amount ("250 g") asks **Trim or cooking loss?** first, nothing chosen: **No trim** uses 250 g, **Add trim, in %** puts the trim on top (10 % is 275 g), said in words; Save link stays off until it is answered;
- a count ("1" schnitzel) fills 1 with no trim question, and asks its unit when the card wrote none;
- a till name with another size than the card ("300g Rump Special" against the 250 g card) leaves the amount for the chef to type;
- the form names what it does not count here (a line with no supplier item, house recipes, amounts to come), with **Count another line from the card**;
- the sum adds the item's whole week: "With 500g Rump, RUMP STEAK GRAIN FED comes to 16.35 kg in the sales week."

**The till's own names** (13 December 2026). On the head chef's phone the till names rarely matched a card's name: "Chicken Wings - Small" is Fried Chicken Wings, "Cookie - Dessert" is the Skillet Cookie, "Add Prawns 1 - (Pasta/Salad Mod)" is the Prawn Topper. When no card has the name, the book looks for the one card whose name holds every word the till name has, after setting aside $$, numbers, Add, Special, a serve size, then the words in brackets if that finds none (`dishGuess()`). An Add line goes to the topper or side when several cards share its word. The row says "Looks like the Prawn Topper card"; **Link** asks **Is it the recipe card Prawn Topper?** with **Yes, fill from it**, and **Or fill from another card** under it. Nothing fills until Yes. More than one card, or none: no guess ("Chicken" alone, "$$ Sauce Dianne"). A serve size in the till name (Small, Large, Half, Kids, Mini, Double, Entree) leaves every amount to the chef: "The till name says Small. The card is the usual serve: type what one small serve uses, as you buy it." Once linked, the till name stays linked, so each is answered once.

No card has the name, or more than one, and no single likely card: the form offers the cards to fill from. A link already saved is never filled over; its card shows for reference. Only the usual link fields are saved: the card and the trim answer stay on the screen. The cards are the book's own, with the head chef's in-book changes; reading them costs nothing.

**Smarter and easier** (13 December 2026, the head chef's ideas 1 to 3). Nothing new is saved for any of them; each is worked out from the week's links, the catalogue and the cards already on the phone, with no read.

- **Most sold first.** To link and All dishes run from the most sold dish down (the name breaks a tie), so the dishes that count most are on the first page. One line under the counts says how far the links reach, left out dishes set aside: "Most sold first. Linked so far: 9 % of dishes sold. Link or leave out the top 4 to reach 80 %." A drink sold often leads the list too: leaving it out also moves the line on. The second sentence shows only to a chef who can link, in To link with nothing searched, where the list starts with exactly those dishes (`salesCover()`).
- **The same link for a dish's other till names.** After **Save link**, the till names that differ from the saved one only in the words in brackets ("Chicken Parma (Special)(Mexican)" and "(Texan)", or plain "Chicken Parma") and have no link yet are offered under the status line: **Link these the same way?**, what one sale uses in words, a tick box for each (all ticked), **Link 2 the same way** and **No**. A size, a count or a serve in the brackets ("(300g)", "(2 pc)", "(Kids)", "(Regular)") is never offered, and a size outside the brackets ("- Small", "- Large") is part of the name, so it never matches another size (`siblingKey()`). A dish already linked or left out is never written over; one the sums would hold for review is left to link on its own. One save, then **Undo** takes the new links off again while nobody else saved.
- **The trim said before.** When the card's amount asks **Trim or cooking loss?**, the supplier item's other links show the trim they hold, worked out from each linked dish's card (275 g on the 250 g card is 10 %): a chip **10 %, same as 500g Rump** sits between **No trim** and **Add trim, in %**. Nothing is chosen for the chef. Two different answers show as two chips, the most used first; no trim is not offered as a chip, since No trim is one tap already (`trimMemory()`, the card by its name or the one card it looks like).

**Link from the recipe cards** (14 December 2026, step 4; the button was **Import portion map**). Links many dishes in one go. One line above the button says what the cards can answer: "4 dishes look like a recipe card and 1 matches one by name. Link them in one go." The page opens on the recipe cards; **From the protein order workbook** at the top is the [Import portion map](#import-portion-map) as before. The head chef or the verified admin links the dishes.

1. **Step 1 of 2: which card?** One question for each dish whose card is only a likely one (`dishGuess()`), most sold first: **Is it the Steak Sandwich card?** with **Yes** and **Choose another**. Till names that differ only in the words in brackets are one question ("Steak Sandwich, 2 till names", **Yes, all 2**). **Choose another** opens the cards, with **None of them: keep it in To link**. An answer folds to one line with **Choose another**, and the next question's Yes takes the focus. Dishes whose till name is a card's name are answered already, in a fold with Choose another. Dishes with no card or several, and dishes linked or left out already, are not on the page and are not changed (`cardWeek()`).
2. **Step 2 of 2: supplier items and trim.** Every card is read at once (`cardPlan()`):
   - each ingredient found only by its name is asked once, with every dish that uses it: **Is it TEST TOPSIDE STEAK? Yes, this one / Find another**; an ingredient an earlier link already names its item for is not asked;
   - each supplier item then asks its own questions once: **Trim or cooking loss?** for a weighed item (No trim, the trim another link holds as one tap, or Add trim, in %), with the sum on the first card ("250 g on the 250g Rump card + 10 % = 275 g as bought"); "How many pieces in one carton of X?" when the catalogue gives no count; a serve the till name sets, which the card cannot give: "Chicken Schnitzel French (Kids), 7 sold: what does one kids serve use, as you buy it, in pieces?";
   - each item says its week from the cards and, with the supplier's order history loaded and reaching back to the sales week, what was ordered in the same days: "This week: 11 kg as bought, from the cards. Ordered in the same days: 3 kg." At 3 times as much or more: "That is 3.7 times as much. Check the amounts on the cards before you save.", with **Keep in To link** for its dishes;
   - one item in two kinds of unit (g on one card, pieces on another) is answered twice and never added together;
   - card lines with no supplier item sit in **Not counted**, each with **Choose its supplier item**; the dishes that stay in To link are listed with the reason.
3. **Save N links** counts the dishes ready and saves them in the import's one revision-checked save: "Saved 14:00. 4 linked, 3 stay in To link." A dish waiting for an answer, or kept, stays in To link. **Back** keeps every answer. Nothing new is stored: each part keeps the usual link fields.

**Card changed** (14 December 2026, condition 10 of the brief). A linked dish whose recipe card the head chef raised in the book, so the link now counts less than a line of the card, shows in To link with a line: "Card changed by Bo on Sat 12 Dec. Topside steak is now 180 g, was 150 g. Check this link with Change." The chef fixes the link with Change as before. The count line says "2 with a changed card", and the order page's **Sales links (N)** and the To link chip count these dishes too. With such a dish in To link, the line on how far the links reach leaves out "Link or leave out the top N", as the list no longer shows only the dishes to link first.

- Worked out on the phone by `cardShort()` in `js/supplier-sales-core.js` from the saved links, the cards as the book shows them and the head chef's change records (`js/overlay.js`: the card before the change, who and when). Nothing new is stored, and the comparison itself reads nothing.
- No supplier item is named and no amount is offered (the owner's choice, 14 December 2026: safe now, Update later). A saved link does not keep the card line each item was linked for, and no rule on names and amounts told them apart safely in nine review rounds. The words only ask the chef to check.
- A line is said when it is the same line on both cards (name and note, once on each), a part of the link counted it before the change and is now short of it, and no part counts it now or the link's parts count fewer of the card's lines because of it. A part counts a line in the same kind of unit, as the line plus a trim under 50 % (1 slice and 2 slices are one kind of count). Each part counts one line at most (`linesCounted()`): the chips' 220 g fits a rump raised to 180 g, but the 200 g chips line needs it, so the rump is said; a 50 g tomato line and a 50 g beetroot line fixed at 60 g are both counted, so nothing is said. A link of the proteins only is said when its line goes up, though the part fits another card line by amount (165 g of rump and a 120 g chips line no part was linked for). So the line clears itself once the link counts the new card. A serve size in the till name ("Kids Spaghetti Bolognese") is the card's own serve: a card is found only by its own name.
- A till name with the old size adds "The till name still says 250 g." (sizes in g, gm, grams, kg, ml and L). A renamed card adds "The card is now called ...". A was is said only for the head chef's first change on the book file this phone has; after a second change, or when the owner's newer card waits for the head chef's choice (Keep mine stamps the newer file on the copy), the line says the card as it is ("The card says Topside steak, 180 g."), with no was, and never finds the card by a name only the newer file has. A card renamed in the book is found by its name before the change only on the first change.
- Never said: a card amount that went down (the link may hold a trim), a raise the trim still covers, a till size on neither card, a line that changed between a count and a weight (1 pc, now 200 g: nothing shows it went up), a line twice on a card, a line with no amount (a house recipe, To come), and a card with nothing before to compare with: folded into `js/data.js` by the nightly fold, or made in the book. A newer card the book shows by itself (taken, `docs/recipe-fold.md`) is the file's card, so nothing is said for it.
- Limits: a part linked for another line of the card, or for a house recipe's own ingredient, can keep a line said or hide one when its amount happens to fit; the fold ends it. On the real cards with every line linked, 28 of 3,603 raises are not said, all with a trim of 20 % or more; with half the lines linked, 19 of 1,265 (a line no part was linked for takes the raised line's part by amount); with only the raised line or the protein linked, none. Two lines of the same amount both raised stay said together until both are fixed.
- Compared only after this phone looked for the head chef's recipe changes after the sales links were read, and that look ended well (`freshCards()` in `js/suppliers.js`, `LK_PREP.rxSync(true)`): no signal, or the phone showing the book file alone after a failed draw, and nothing is said. The look runs only when a dish is linked to a supplier item. After a failed look, or one not ended after 20 seconds, the cards stay unsaid until the book's next look ends well; then they are said, with no read of their own. A look of the book's that started before the sales links came in never says them: if it is still running 20 seconds on, this phone looks once more when it ends (1 read), or, when it ended while the order page was closed, as the page opens again. Nothing is read while the order page is closed.
- A sous chef sees the line with "Ask the head chef to update it."

**The card line on a link** (open item 21, step 1 of 2, 15 December 2026). A saved link part may carry `line`, the card line's name and note key from `cardLines()` (`topside steak | `), and `lineQ`, the card's amount for that line as it said then (`150 g`). Both or neither, plain text of up to 400 characters, no control characters: `validateLink()` refuses anything else. Every phone reads and keeps them since step 1 (live 15 December 2026, 06:38).

**Step 2, the writer and Update** (head chef, 15 December 2026: "Fill again from card"). Links made from the recipe card save the line, and a raised line offers **Update to 198 g**.
- **Saved from the card.** A part the Link form filled from the dish's own card (the card with the till name, `dishCard()`) saves its line and the card amount it was filled from, when it is the usual serve (no till size, no Small or Kids serve) and the amount saved counts that line (`cardLineIn()`). A guessed card (Is it X? Yes), a card chosen from the list and a copy to another till name save none. **Link from the recipe cards** does the same per dish: a row names its card line only when the card is the dish's own by name (never one said Yes to or chosen for the till name) and one card line made that supplier item for the dish (`cardPlan()` `cardLine` and `cardQ`); the workbook never does.
- **Fill again from the recipe card.** Change on a linked dish whose card has its name shows the card and this button. The card fills the form again: the supplier items it finds take the card's amounts and ask trim again (the dish's own trim is one of the chips); an item the card does not name stays. Save as usual. One button inside Change, nothing on the list.
- **Update.** Under Card changed, when every raised line has exactly one part saved for it and no till size, the row says "Update keeps the same trim: 198 g as bought for one sale." with **Update to 198 g** beside Change (head chef only; a sous chef is still told to ask the head chef). `lineUpdate()` keeps the part's trim on the new line (165 g on 150 g is 10 %, so 198 g on 180 g), in the part's own unit, and refuses a part short of its old line, a lower line, a change of unit or a trim of 50 % or more. One tap saves through the same checks as Save, changes only that amount and `lineQ`, and says "Updated Steak Sandwich to 198 g, with the same trim." **Undo** puts the link back as it was, and the warning with it. A card found by its old name (renamed) never offers Update. Change took 3 taps and typing for the same fix.
- Change on the same dish and the same supplier item keeps the line, with `lineQ` set to the card's amount now, when the amount saved still counts that line (the line plus a trim under 50 %, `cardLineFor()`): the chef saved the link against the card as it is. A different item, a line the card no longer has exactly once (renamed, or twice on the card), an amount short of the card (165 g kept against a 180 g line), or cards not looked at since the sales came in drop the detail, so a later Update never works from an amount the link did not cover.
- **What other links remember** (head chef, 15 December 2026: "fix the trim memory chip"). The trim chip (`trimMemory()`) and the item an earlier link names for an ingredient (`cardMemory()`) read each part against its saved card line when it has one, exactly. A part with no saved line is read against a line it counts (the line plus a trim under 50 %), and not at all while its dish's card changed under the link (Card changed): 165 g of topside kept against a raised 180 g card is no trim on any line, so no "83 %, same as Steak Sandwich" on the 90 g bacon, and Link from the recipe cards never offers the topside for the bacon. The recipe cards page passes the same Card changed list.
- Linked the same way to another till name, the copy has no card line: that dish has its own card. An import of the portion map that finds the same link keeps the saved one with its detail; a replaced link has none.
- **Update old links** (head chef, 15 December 2026: "Update old links"). Links saved before the card line existed are brought up to date in one sitting on **Link from the recipe cards**. A dish is offered when it is linked with at least one supplier item, none of its parts has a card line, its card has the dish's own name (never a guessed or chosen card), and its till name has no serve or size (`cardWeek()` `again`). The line above the button says "12 dishes linked before can be brought up to date from their cards." Step 1 asks once for all of them: **Linked before: 12 dishes with their own cards. Fill them again from their cards?** with **Yes, all 12** and **Not now**. Step 2 fills each dish from its own card as for any dish: the supplier item for each card line from the links saved before, one clear name (asked once) or the chef. Then the dish's own saved part for that item keeps its amount when it counts the card line now, so the trim asked for an item never rewrites another dish's amount; under a card raised after the link (Card changed) the same trim goes on the new amount, as Update does (`keptAmount()`). A supplier item the card does not make stays in the link (`planPortionMap()` `keep`), and a link that keeps its amounts still saves its card lines. Every amount that changes is said before Save ("Now 198 g of TOPSIDE STEAK. Was 165 g of TOPSIDE STEAK.") with **Keep as it is**; the rest fold into "9 keep their amounts and gain the card line". A dish stays as it is, with the reason, when a question is still open, an old item is gone from the catalogue, two card lines share its one supplier item, or its link has another supplier item for a card line the card fill gives an item ("Its card's Shortcut bacon line is BACON RASHER here, and its link has SHORTCUT BACON. Check it with Change."): two items would count one line. Only the dishes sold in the sales week on the page are offered; an older link for a dish not sold that week stays until it sells, or is changed with Change. Save says "Bring 12 up to date" (or "Save 3 links, bring 12 up to date") and the status "Saved 21:52. 3 linked, 12 brought up to date, 2 stay in To link." **Undo** then puts every link back as it was, while nobody else has saved. Taps: about 4 per dish one by one with Change; here 4 to 6 for all of them (the page, Yes, Next, each name asked once, Save).
- Supplier order loads the core again (`?v=12`) when a copy in memory has no `sameLink()`, and the weekly sales reminder in `js/prep.js` uses the same address. The recipe cards page loads at `supplier-portion.js?v=5` (`api: 4`). No rules change: the server checks only that links are a list of at most 1,000.

Amounts in Sales links say one of a counted unit in the singular ("1 piece", not "1 pieces"), as the rest of the book does since 6 December 2026.

Saving links reads only the one weekly document again: the planning weeks never depend on the links, so they are not read again.

### On the order sheet

A linked item shows **Order from sales** after **On hand** (once Plan order or prep). Nothing else on the sheet changes: no weekly line under **To order** and no **With sales** chip (both removed 1 December 2026). [Sales planning](#sales-planning) says how a plan works.

- The book adds up every confirmed part for an item, then rounds up once to the supplier's order unit, after taking off usable and incoming stock.
- Publishing a report changes no **To order** field. **Use in draft** puts a planned amount into an empty field; with an amount already there, **Keep** and **Replace** show both and the chef chooses.
- **Review order** and **Record order placed** work as before. The chef still places the order the supplier's usual way. Only Record order placed writes the history. [Supplier workspace](supplier-workspace.md#behaviour)

### Before 1 December 2026

The weekly suggestion sat beside **To order** with **Use in draft**, and a **With sales** chip listed only the suggested items. It was a whole week's sales with On hand not taken off. The council's study and measurements are kept below and in [the inline options brief](supplier-sales-inline-options/brief.md).

## Import portion map

Chosen by the head chef on 1 December 2026 after the full council. [Council, designs and measurements](sales-portion-import-options/brief.md)

The head chef keeps every portion in the protein order workbook. Its **Portion Map** gives each sales product its order item and quantity per sale, in that item's unit, or Ignore. **Order Settings** gives each order item's unit (kg or each), pack size and yield. The import reads only those two sheets, in the browser, and keeps nothing else from the file.

**Before the first import**, set the order unit and par unit of each supplier item in Manage catalogue. The import refuses an item with no order unit, because setting it later would pause every link to it.

1. In Sales links choose **Link from the recipe cards**, then **From the protein order workbook** (head chef or verified admin), or open `#/suppliers/upload/portion`. Choose the workbook. (Before 14 December 2026 the button was called Import portion map.)
2. **The first import** goes one order item at a time. Each step shows the catalogue item matched by name (never guessed: no clear match, or an item the map marks "to confirm", stays empty), whether the units agree, and every dish that uses the item with its amount and last week's sales. An each item bought by the case asks how many pieces are in one case, with the workbook's pack size only as a hint. Dishes from the week's sales that are not in the map but share a word are offered, unticked, with an amount to enter.
3. **A later import** takes each order item's catalogue item and count from the links already saved, and opens on what needs attention; the rest is folded.
4. **Check** counts what will be linked, left out and left in To link, then shows: products whose link differs from the book, with both amounts (**Keep the book** is chosen until the chef taps **Use the map**); the products that stay in To link with the reason (partial recipes, items still to confirm, items without an order unit); a total for each supplier item with its dishes; the dishes to leave out. Links not in the map stay as they are.
5. **Save** carries the counts and writes the links in one revision-checked save, the same as saving one link. "Saved 21:52. 12 linked, 5 left out, 3 stay in To link." The order draft and the report are not changed. If another device saved first, the import says so, keeps the choices, and saves after Load the latest.

After a weekly report is saved from a workbook that also has a Portion Map, one quiet line counts what the map would change and opens the import with the same file. It saves nothing itself. The import lives only in this person's supplier session: a reload or a handover clears it.

## Council and choice

**Verdict: Build smaller.** Four of five reviewers said Build smaller, one said Build. The trial tests one thing: do one export and reusable links save Sunday ordering time against the workbook? All six reviewers ranked A first in round 2. The reviews used made-up evidence. Time with the kitchen team is still to be measured.

| Preview | Approach | Taps to use one suggestion, after the report is confirmed | Whole order rows at 390 / 768 / 1280 px |
| --- | --- | --- | --- |
| Before import | The manual job today | Typed by hand | 2 / 4 / 2 |
| A, Inline | Amount and action beside To order | 1 for an empty field | 1 / 3 / 2 |
| B, Review first | A checklist, then one action for all | 2 | 0 / 0 / 0 in the checklist, then 1 / 3 / 1 on the order sheet |
| C, Sales list | A sales view, then the cursor in the matching field | 2 | 0 / 0 / 0 in the sales view, then 1 / 3 / 1 on the order sheet |

The head chef chose a small mix based on A:

- From A: the amount and its action beside the chef's own field (Todoist: quick entry where you work).
- From B: the amount being kept is shown, as **Keep** and **Replace** in the item row. The separate checklist and the one action for all were dropped, so the draft stays in view.
- From C: the calculation opens in the row, and the cursor goes to the changed field (Things 3: occasional detail within reach). The separate sales view was dropped.

The mix was checked in the whole app with made-up Firestore data.

### Measured

The three previews were measured in Chromium with system fonts at 390×844, 768×1024 and 1280×844. Nothing scrolled sideways. Every labelled button and input (not tick boxes) was 44 px or taller. A cost one whole row on phone and tablet and kept a **To order** box in view. A wrong-venue file and a duplicate were blocked, and Keep kept a typed amount. The previews used a simple shell and made-up chef access, from main at `826aff9`.

In the built book, Import sits in the workspace heading and Sales links shares the item search row. The order sheet showed 0 / 1 / 0 whole rows and 1 / 2 / 0 order fields in view at 390 / 768 / 1280 px, the same before the import and after linking with the review closed. On the desktop fixture the first amount sat below the fold both times. Typing into a field in view is still one tap. Use in draft on an empty field is one tap. Browser checks cover Keep and Replace on a typed amount and the cursor coming back to the field.

## Private data and read budget

The report and the links share one document with a revision number: `kitchens/<pin>/suppliersales/weekly`. It holds:

- the latest approved seven days, when there is one;
- product names and quantities, tidied;
- confirmed links with their catalogue IDs and conversions (a dish left out has no parts);
- for an item linked from the recipe card, the card line it is for and the card's amount for that line then (`line`, `lineQ`; below).
- the revision and who wrote it.

The file is read in the browser. The original file, prices, sales values and margins are thrown away. Real reports and product data stay in the signed-in workspace, never in this repo.

Who can do what, checked by the server in the venue's own kitchen:

- A signed-in authorised chef can read it.
- The head chef (canonical PIN) or a verified admin can publish a report or change links.

Shared screens use the normal lock and handover. A report under review, a pending action or an answer from an earlier session stays with that session. [Private access](private-kitchen-access.md#access-contract), [device sessions](device-sessions.md#the-daily-boundary-and-work-in-progress)

Supplier order reads this document when requested. The private panel also checks it when a personal weekly reminder comes due. Nothing at startup, no listeners, no per-item reads, no polling, no copy kept in the browser. A publish or link change checks the revision in a transaction, then writes once. The same retry twice changes nothing. A clash with a newer revision asks for a reload and a fresh review. The document is in the private backups and the kitchen PIN copy. [Firestore usage](firestore-usage.md#supplier-sales-suggestions-22-november-2026)

## Verification and release

- CSV and XLSX through the chooser and the review: wrong venue, days other than seven finished trading days, duplicates, a corrected file, a failed or clashing save, the same retry. Sums for several dishes into one item, metric and pack conversion, a link paused after a catalogue change.
- The whole signed-in app with its reminders and review bar at 390, 768 and 1280 px, with large text, long labels and reduced motion. Rows and **To order** in view before and after import. 44 px controls, contrast, keyboard focus, Keep and Replace, the one-field edit. Steel work edges, warm paper, named attention, a failure that says so, green only for success the server confirmed. [Design patterns](design-patterns.md), [surface and state colours](surface-colours.md#selected-design)
- A slow or failed read is never shown as "nothing there". Saving, confirmed, failed, back online and Try again all keep the form and typed amounts. Lock and handover with private work and a request still in flight. [Action feedback](action-feedback.md#the-rule), [loading and motion](loading-motion.md#behaviour)
- Browser and emulator role checks: signed out and staff refused, sous chef read only, head chef and admin publish. Publishing, linking and using a suggestion never record an order. Publish the added rules at the venue before the book that needs them, then check signed-in access and the live Lock probe after Pages publishes. [Rules publication](rules-publication.md)
- The first real Sunday report: check the export shape, the venue, the protein links and conversions. Compare the time and the orders with the workbook before the trial grows. Real supplier data only in the signed-in workspace.

Rollback: revert the client change to take the sales controls off. Keep the snapshot private, and keep the supplier catalogue, drafts and recorded orders working.

## Sales planning

The head chef approved a trial on 29 November 2026 and made it the book's sales view on 1 December 2026, with no Try switch. Every published report joins the planning history. The import reads the trading dates from the first file pick when the export has them; otherwise the week is saved as weekly totals. **Include current weekly totals** in Sales links adds a report published before then. To add trading dates to such a week, import the same dated export again: it replaces that week's figures.

**When it reads.** Opening Supplier order reads the one weekly document, as before, and loads the planner once a report is in. The planning weeks (one query, up to eight) are read only when a chef opens **Sales links**, an import or **Order from sales**, and again after a report is published, a week is added or Refresh, once they have been read. Saving or leaving out links does not read them again (13 December 2026).

**Set up pre-cut items.** In Sales links, choose the purchased cut and size by its supplier catalogue item. For a dish using one pre-cut steak, confirm one piece per sale and the number of pieces in its order unit. Separate purchased sizes need distinct catalogue items. Multiple dishes can use the same purchased item. Confirm each link against the dish and current supplier pack. An existing weight-based link continues to mean weight until a chef changes it.

**Order for the next delivery.** Type what is on hand in the row's **On hand**, then open **Order from sales** (13 December 2026; once Plan order or prep). The answer comes first, in big type: "Order 3.8 kg", or "Enough on hand for these days", with **Use 3.8 kg in draft** under it. Under that, the sum: Sales need, On hand (your count) and Coming, and one plain line of arithmetic with the rounding to the supplier's order unit.

- **The days** come from the supplier's cut-offs: from today (On hand is today's count) to the day before the delivery after this one. "To last until the delivery on Thu 17 Dec: sales from today to Wed 16 Dec." When the book cannot tell (a holiday, no next cut-off), it shows the date boxes instead. **Change days** opens them too.
- **On hand** is the row's count, in its unit; kg and g convert. A blank count asks for it, never treats it as 0.
- **Coming** is asked once: "Anything else coming before Thu 17 Dec?" with **Nothing coming** and **Type it**. When an order for this delivery is already placed, it asks what is still coming.
- **The need** comes from the planning weeks. When they have no trading days, or after **Change the need**, the chef types it.
- While the plan is open, the row's par top-up hides, so there is one suggestion on screen. A typed figure has the usual Keep and Replace controls. Placing and recording the order remain separate chef actions.

**Get ready for tomorrow.** On the same row choose **Tomorrow’s prep**, choose the kitchen section, check the item and count what will still be usable. The target is the greater of expected demand and the section minimum. The suggestion is the shortfall, with a floor of zero. **Review in Prep** opens the ordinary editable Add sheet. The admin can plan tomorrow on the normal dated list. A chef with Add permission can use the existing night list once it has started. Only the ordinary confirmed prep task reaches staff.

**Make a recipe component.** In Sales links choose **Plan recipe prep**. Select each POS product, the actual dish and its fixed linked ingredient, then choose **Include dish**. The same prepared component can serve several dishes. The calculation uses their combined demand, the chosen section minimum and the amount still usable. It shows the recipe yield for reference. Dish selections in this form last for the current planner session. Check them again when the kitchen changes a recipe. Costing choices, alternatives and unclear portions require chef review.

**How the estimate works.** Planning reads up to eight recent approved planning weeks. Dated rows must reconcile to the weekly report. A weekday estimate uses matching recorded trading days. If a necessary day has no evidence, enter expected demand for that service or period. A weekly total alone cannot establish tomorrow’s sales. Missing items across an entire week provide no observation. Figures describe sales while the product was available; a sell-out or function may warrant a chef adjustment. Wastage remains available through the existing log.

**Storage and recovery.** The ordinary weekly report and links keep their original format and access roles. Each enrolled week has a separate private document in `supplierSalesWeeks` keyed by starting date. Re-importing the same week replaces its figures. Changing totals without supplying a day breakdown clears its prior day figures. Old apps can continue publishing the original weekly document. A current app reconciles an observed older-client correction with the archive. If an old app corrects and then replaces a week again before any current app observes it, the archive retains its last verified copy.

There is no new startup read or listener. Opening planning reads up to eight saved weeks. Selecting a section for Prep reads its active standards. Publishing a changed ordinary report can recheck the incoming and outgoing dated documents. An enrolled report checks overlapping periods and its revision, then saves the weekly report and history atomically. Manual and nightly backup include the enrolled weeks. Publish the additive rules before enabling the trial in the live client. Older rules still support ordinary report publishing; trial history requires the new rules.

**First kitchen check.** Compare one pre-cut item against the supplier sheet at the next order and compare tomorrow’s suggested portion count with the physical count. Keep a note of an early sell-out or excess production. The test suite uses synthetic reports, supplier links and stock counts.

**Workflow check.** The opt-in reuses the inline supplier control and the dated Prep Add sheet chosen for the kitchen. A synthetic full-app comparison found the same complete supplier rows and visible To order fields before the change, with the trial off and with the trial on and Sales links folded. At 390 × 844 those counts were 0 and 1. At 768 × 1024 they were 2 and 2. At 1280 × 900 they were 1 and 2. At 1920 × 1080 they were 3 and 3. The ordinary field is still one tap. A browser test followed twelve expected flank sales and 160 g of usable Cowboy Butter through to an editable 800 g suggestion on tomorrow’s sheet.
