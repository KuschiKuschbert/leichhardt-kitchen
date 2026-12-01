# Sales suggestions in Supplier order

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

The trial is on in the Leichhardt book, for confirmed protein links. Other venues use their own settings.

Open **Sales links** in the workspace. Link a report product to one or more active catalogue items (by their supplier and item IDs, which do not change). For each link, confirm:

- how much is bought per sale, with cooking or trim loss;
- how that converts to one catalogue order unit.

**Ignore sales item** hides a product that does not matter. A missing, ambiguous or archived item needs review. A changed pack, order unit, par unit or conversion pauses the link until a chef confirms it again. Confirmed links are used again for the next report.

### On the order sheet

Each matched amount says it is a sales suggestion and which week it covers. Open it to see the sales, portions and conversions behind it.

- **Beside To order** (head chef, 1 December 2026, after the full council). The suggestion and **Use in draft** sit directly under the To order box, before **On hand**. On a phone they touch the box (34 px below it, was 85 px with On hand between). From 720 px they stay on the row's second line beside On hand. The closed line says the week and, in ink, "On hand not taken off." [Council, options and measurements](supplier-sales-inline-options/brief.md)
- **With sales chip.** It sits after In this order, with the number of items. One tap lists only the items with a suggestion, so the chef walks down them and uses each one; All brings every item back. It shows only when it narrows the list: when the report gives this supplier some suggestions but not every item. While it is pressed it is scrolled into view on a phone. If it drops its filter (the report is read again, or gone), the whole list comes back. It reads, saves and fills nothing, and the Review bar and typed amounts stay in view. Tap All before Review: while it is on, below-par and staff-asked items are hidden.

- The book adds up every confirmed part for an item, then rounds up once.
- Countable units round to a whole unit. Metric amounts round to 0.001 of their order unit.
- It is a weekly estimate. The chef decides how to split it across deliveries, and allows for stock, demand and functions.
- **On hand** and the par suggestions keep their own controls.

Publishing a report changes no **To order** field.

- **Use in draft** puts one suggestion into an empty field and puts the cursor there.
- When the field already has an amount, **Keep** and **Replace** show both amounts with their unit. The chef must choose.
- **Review order** and **Record order placed** work as before. The chef still places the order the supplier's usual way. Only Record order placed writes the history. [Supplier workspace](supplier-workspace.md#behaviour)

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
- confirmed links with their catalogue IDs and conversions (an ignored link has no parts);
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

## Try sales planning

The head chef approved a trial on 29 November 2026. In **Chef hat → Supplier order**, open **Sales links** or the weekly import review and choose **Try sales planning**. Turn it on for each session in which a new week should join the planning history. A chef can include the existing approved weekly totals. Import the original dated export in the trial to add trading dates for that week.

**Set up pre-cut items.** In Sales links, choose the purchased cut and size by its supplier catalogue item. For a dish using one pre-cut steak, confirm one piece per sale and the number of pieces in its order unit. Separate purchased sizes need distinct catalogue items. Multiple dishes can use the same purchased item. Confirm each link against the dish and current supplier pack. An existing weight-based link continues to mean weight until a chef changes it.

**Order for the next delivery.** Open **Plan order or prep** on the linked supplier row, choose the last service day to cover and check the expected demand. Enter usable stock and confirmed incoming stock available in time. The planner subtracts both before rounding to the supplier’s order unit. Use **Use in draft** to transfer the amount. A typed figure has the usual Keep and Replace controls. Placing and recording the order remain separate chef actions.

**Get ready for tomorrow.** On the same row choose **Tomorrow’s prep**, choose the kitchen section, check the item and count what will still be usable. The target is the greater of expected demand and the section minimum. The suggestion is the shortfall, with a floor of zero. **Review in Prep** opens the ordinary editable Add sheet. The admin can plan tomorrow on the normal dated list. A chef with Add permission can use the existing night list once it has started. Only the ordinary confirmed prep task reaches staff.

**Make a recipe component.** In Sales links choose **Plan recipe prep**. Select each POS product, the actual dish and its fixed linked ingredient, then choose **Include dish**. The same prepared component can serve several dishes. The calculation uses their combined demand, the chosen section minimum and the amount still usable. It shows the recipe yield for reference. Dish selections in this form last for the current planner session. Check them again when the kitchen changes a recipe. Costing choices, alternatives and unclear portions require chef review.

**How the estimate works.** The trial reads up to eight recent approved planning weeks. Dated rows must reconcile to the weekly report. A weekday estimate uses matching recorded trading days. If a necessary day has no evidence, enter expected demand for that service or period. A weekly total alone cannot establish tomorrow’s sales. Missing items across an entire week provide no observation. Figures describe sales while the product was available; a sell-out or function may warrant a chef adjustment. Wastage remains available through the existing log.

**Storage and recovery.** The ordinary weekly report and links keep their original format and access roles. Each enrolled week has a separate private document in `supplierSalesWeeks` keyed by starting date. Re-importing the same week replaces its figures. Changing totals without supplying a day breakdown clears its prior day figures. Old apps can continue publishing the original weekly document. A current app reconciles an observed older-client correction with the archive. If an old app corrects and then replaces a week again before any current app observes it, the archive retains its last verified copy.

There is no new startup read or listener. Opening planning reads up to eight saved weeks. Selecting a section for Prep reads its active standards. Publishing a changed ordinary report can recheck the incoming and outgoing dated documents. An enrolled report checks overlapping periods and its revision, then saves the weekly report and history atomically. Manual and nightly backup include the enrolled weeks. Publish the additive rules before enabling the trial in the live client. Older rules still support ordinary report publishing; trial history requires the new rules.

**First kitchen check.** Compare one pre-cut item against the supplier sheet at the next order and compare tomorrow’s suggested portion count with the physical count. Keep a note of an early sell-out or excess production. The test suite uses synthetic reports, supplier links and stock counts.

**Workflow check.** The opt-in reuses the inline supplier control and the dated Prep Add sheet chosen for the kitchen. A synthetic full-app comparison found the same complete supplier rows and visible To order fields before the change, with the trial off and with the trial on and Sales links folded. At 390 × 844 those counts were 0 and 1. At 768 × 1024 they were 2 and 2. At 1280 × 900 they were 1 and 2. At 1920 × 1080 they were 3 and 3. The ordinary field is still one tap. A browser test followed twelve expected flank sales and 160 g of usable Cowboy Butter through to an editable 800 g suggestion on tomorrow’s sheet.
