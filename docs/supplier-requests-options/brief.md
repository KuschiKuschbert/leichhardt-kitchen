# Staff requests on the supplier order: council study

3 December 2026. **Status: the council's advice, for the head chef to decide. Nothing in the app has changed.**

The owner asked for automations of work kitchen users do by hand. The smart book audit found two hand steps around staff requests and the supplier order ([audit](../smart-book-options/audit.md), register C, rows C7 and C8; [smart book brief](../smart-book-options/brief.md), What to build, step 5, I7: "staff requests on the supplier row, no bulk tick, its own study"). The owner asked for a full service council first. This is that council.

## The question

- **C7.** Recording a supplier order (Suppliers, a supplier, Review order, Record order placed) never ticks the staff requests on the Order list that matched that supplier's items. The page says "Nothing is ticked off here." The chef goes back to Orders and ticks each one. An unticked request rolls over to tomorrow by itself.
- **C8.** Staff requests are read only when the chef taps the Staff requests chip, each visit. The amount staff asked for is in a strip above the rows, never on the item's own row.

The audit's proposal: after Record, one "Mark 5 matched requests ordered" with Undo (C7); read the requests on open and show "Asked 6 L, Ann · Use" on each matched row (C8). The audit's risks: part orders, alias matches, two places for one job.

## What the council saw

The [round 1 packet](round-1-packet.md) is exactly what every reviewer got: the proposal, the code excerpts, the contracts, the measurements, the service rules and the council's sections (design references, Try to break it, Where it goes, Chef first). Source commit `2b10f6e`.

### Measured today (Implemented app)

The click-test stand-in for Firebase, signed in as Bo (head chef), synthetic fixture: 10 catalogue items on one supplier, 8 open Order lines, 5 of them matched to 4 items (Milk 6 L twice, a test stock request 2 kg, Milk bun 2 packs, Lemons 1 box). Web fonts are blocked in the stand-in, so heights are close to, not exactly, the real fonts. Screenshots: [shots/](shots/), numbers: [shots/measurements.json](shots/measurements.json).

| What | 390 x 844 | 768 x 1024 | 1280 x 900 | 1920 x 1080 |
| --- | --- | --- | --- | --- |
| Supplier page on open: complete item rows above the Review bar | 0 (first row at 522 px, bar at 708 px) | 2 | 1 | 3 |
| After the Staff requests chip | 0 (the strip is 344 px; first row at 888 px) | 0 | 0 | 1 |
| Orders: complete request lines on the opening screen | 5 of 10 | 10 of 10 | Not measured | 10 of 10 |

| Task | Taps today |
| --- | --- |
| See what staff asked for on a supplier | 1 (the chip), plus one query |
| Put an asked amount in a To order box | Typing (or + taps where the order unit is confirmed) |
| After Record, tick the matched requests | 1 (Orders tab) + 1 per request: 6 for this fixture, with a scroll at 390 px |

After Record, the strip still lists all five requests as open ([1280 px](shots/supplier-1280-recorded.png)): the request read is not repeated after Record.

The code matters for the risks. Matching (`matchRequests()` in `js/supplier-core.js`) is exact: the whole request name, lower case with spaces tidied, must equal one item's name or one confirmed alias, and a name shared by two items matches nothing. "Milk" never catches "Milk bun". The wrong-match risk is a wrong alias typed in Manage catalogue, or one word that means two things to staff.

Real cases the fixture shows: two open requests for one item (Milk 6 L twice); a part order (Milk bun: 2 packs asked, 1 pack ordered); a unit difference (Milk asked as 6 L, ordered by the 2 L bottle); an unmatched request (Eggs, no alias) that must stay on Orders.

## Round 1: should we build it?

**Verdict: Build smaller (5 of 5).** Build C8, the amount staff asked for on the item's own row with a Use the chef taps. **Cut C7's bulk tick.** All five, independently, said the same, and the [round 1 reviews](round-1-reviews.md) are copied as given.

Why, in their words:
- **A wrong "Ordered" is the worst result** (cook, new starter). The cook stops chasing the request and the stock is not there. The fixture already holds three cases a bulk tick would get wrong: a part order, a doubled request and a unit difference.
- **It changes an approved rule.** The owner's choice C for Orders (9 Nov 2026) says "Item completion still means actually ordered" and the request and supplier records "stay independent". A tick from the supplier page is a proposed departure from that, not a design detail (all five).
- **The need is small and not measured.** About 6 taps, once per supplier order, by a chef; nothing breaks if a tick waits, because roll-over brings the request back (head chef, skeptic).
- **C8 is the useful, safe part.** Use is one tap and fills nothing by itself, so "a hint is never a value" holds (head chef, skeptic, keeper).
- **The strip already fills the phone.** At 390 px it leaves no item row on the opening screen; the amount must move onto the row and the strip must shrink or fold, not grow (all five).

**What to cut, exactly:** the "Mark n matched requests ordered" button and any write to Orders lines from the supplier page.

### Disagreement, one line each

- **What replaces C7 after Record.** Head chef and keeper: one quiet line, "5 staff requests still open · Orders", no ticks. Cook: a tick per request, only where the amount ordered covers what was asked. New starter: each matched request with its own Tick, part orders said in words ("Asked 6 L, ordered 4 L"). Skeptic: nothing.
- **Read on open or on the chip.** Keeper: on open is fine if `tests/read-budget.test.js` is raised with the reason. Skeptic: reads on every open are spent for nothing when no request matches. The others did not say.
- **Use with a different unit.** Skeptic: offer Use only when the asked unit is the order unit (Milk asked as 6 L, ordered by the 2 L bottle). Others did not raise it.
- **The strip.** Head chef: show only the unmatched requests. Keeper: fold it. Skeptic and cook: replace it with the line on the row.

### Chef first

- **Fix where you see it: fails today.** An unmatched request (Eggs, no alias) can only be linked by typing an alias in Manage catalogue, Item, More item details (head chef). A "Same as..." on the unmatched line was suggested. It is now in [chef-first.md](../chef-first.md)'s list; it is a separate change for its own council check.
- **Plain words: fails today.** "matches TEST FULL CREAM MILK 2L", "Delivery: 2026-12-04" and the small orange "Staff asked for this" are not plain (new starter). After Record the side card says "An order is marked as placed" while the strip says "Nothing is ticked off here" and Orders says "0 of 10 ordered": three words for one state.

### Leading Break-it findings (round 1)

| Scenario | Role and state | Expected | Observed or hypothesis | Impact | Evidence | Smallest repair or check | Disposition |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Part order ticked | Sous chef records Milk bun 1 pack against 2 asked, then a bulk tick | Request stays open, or says 1 of 2 | Bulk tick marks it ordered | Cook expects 2, gets 1 | Risk / Not evidenced (fixture shows the case) | No bulk tick | Fixed by cutting C7 |
| Unit difference on Use | Head chef taps Use on Milk asked "6 L", order unit 2 L bottle | 3 bottles, or no Use | Hypothesis: "6" goes in a bottles box, 12 L ordered | Over-order | Risk / Not evidenced | Use only when the units agree, or fill "6 L" as typed with the unit shown | Carried to round 2 |
| Stale list after Record | Another chef ticks on Orders while the supplier page is open | The supplier page never overwrites their tick | The list is not read again after Record (seen at 1280 px) | Overwritten `orderedBy`, or a wrong "still open" count | Checked in the stand-in: the strip still lists all five after Record | No write from this page; any "still open" count says when it was read, or reads once after Record | Carried to round 2 |
| Failed read looks like none | No signal in the cool room when the page reads on open | "Could not read staff requests", Try again | Hypothesis: an empty answer reads as "No staff requests" | Chef orders without them | Risk / Not evidenced | A failed or cached read is never "none"; a click test with the read failed | Carried to round 2 |

## Round 2: the design frame

Written by a fresh UI and UX designer before anything was drawn (as given, lightly shortened to its points):

1. **Must stay visible (390 px, busiest day):** the due cut-off band; the supplier and the search; at least one complete item row above the Review bar (today none: the first row starts at 522 px, and at 888 px after the strip); on each matched row, the asked amount in plain words, inside the row where it can be; a failed or offline read says so and never shows as "no requests".
2. **Loudness budget:** nothing in this feature earns loud. A missed asked amount costs a short order, but the request rolls over, so nothing is lost for good. The cut-off band stays the loudest thing. The asked line is quiet ink, orange only on Use. The read-failed state is the one piece that must never be too quiet.
3. **Devices:** phone, the row line only, never a strip above the rows; tablet, the same, the room shows more rows; section screen, not evidenced as a place chefs order (if used, the amount and Use read as row text); laptop, who and when beside the amount, nothing new opens.
4. **Placements:** the asked amount and Use: inline on the row (said once, adds height) or in the row's Details (no height, a tap, hides the main fact). The strip: unmatched only inline; a fold with a count ("3 not linked · Show"; slimmest, Eggs easy to miss); or removed (cleanest, nothing says Eggs exists). After Record: nothing; one line "5 staff requests still open · Orders" (must say when it was read); or a sheet listing each request (a new pop-up, needs the head chef's OK, not recommended). Unit difference: words only, no Use; or a converting Use ("6 L → 3 bottles?"), not evidenced as safe.
5. **Fiftieth use:** the same Milk request seen on every open until someone ticks it on Orders; two Milk lines giving two amounts on one row; a "still open" line that never reaches 0 because ticking lives elsewhere.

Not evidenced: row heights after the change (now measured below), real fonts, contrast, real match rates, and whether the supplier page is a service page for rule 2 (the frame treated it as one).

## Round 2: three designs

All three keep round 1's cut: no bulk tick. All three put the asked amount on the matched row, in the spot the existing "Top up 7 kg · Use" chip uses (`.su-count`), and take away the small orange "Staff asked for this" so the fact is said once. **Use** is offered only for one request whose amount is in the item's order unit (the skeptic's unit rule); two requests or another unit show words only ("Asked 6 L twice · Ann 10:40 and 13:00 · bought by the bottle"). Use fills the box; nothing fills by itself.

They differ in when the requests are read, where the requests that match nothing go, and what happens after Record.

| | A: Words on the row | B: Read on open, said once | C: Check them at Review |
| --- | --- | --- | --- |
| Central idea | Today's flow, with the strip replaced by the row line | Nothing to tap to see requests; nothing above the rows | Compare asked and ordered side by side before Record, and tick only what is covered |
| When requests are read | On the Staff requests chip (as today) | When the supplier opens, plus once after Record | When the supplier opens |
| Asked for filter | Switches on after the chip (as today) | Offered with its count, not pressed | Offered with its count, not pressed |
| Requests that match nothing | One line above the rows: "Not on this list: Cream 2 L, Gloves L 1 box, Eggs 2 trays, Cling wrap. They stay on the Order list." | A fold below the list: "4 staff requests are not on this list · Show" | Named at Review: "Not on this list, still on the Order list: ..." |
| After Record | Nothing new ("Order recorded for Fri 4 Dec. Nothing was sent to the supplier.") | One quiet line in that message: "5 staff requests for these items are still open (read 14:02). Check the amounts and tick them on the Order list." | Review lists each matched request with a tick box: covered ones can be ticked; a part order, two requests or another unit cannot ("Ordering 1 pack, less than asked. Stays open on the Order list."). Record ticks only what was ticked, with Undo |
| Writes to Orders lines | None | None | Yes, the chosen ones, through `W()` (a departure from choice C: the head chef's call) |

Previews: drawn on the real Supplier order page in the stand-in (the page as it is today, changed in the browser by [preview/designs.cjs](preview/designs.cjs)), so the shell, rows and fonts are the app's. **Preview**, not Implemented app. Same fixture as round 1, Bo (head chef).

| Design | 390 px list | 390 px rows | 768 px | 1280 px | 1920 x 1080 | Review / after Record |
| --- | --- | --- | --- | --- | --- | --- |
| A | [A-390-list](preview/A-390-list.png) | [A-390-rows](preview/A-390-rows.png) | [A-768-list](preview/A-768-list.png) | [A-1280-list](preview/A-1280-list.png) | [A-1920-list](preview/A-1920-list.png) | [A-1280-recorded](preview/A-1280-recorded.png), [A-390-recorded](preview/A-390-recorded.png) |
| B | [B-390-list](preview/B-390-list.png) | [B-390-rows](preview/B-390-rows.png) | [B-768-list](preview/B-768-list.png) | [B-1280-list](preview/B-1280-list.png) | [B-1920-list](preview/B-1920-list.png) | [B-1280-recorded](preview/B-1280-recorded.png), [B-390-recorded](preview/B-390-recorded.png) |
| C | [C-390-list](preview/C-390-list.png) | [C-390-rows](preview/C-390-rows.png) | [C-768-list](preview/C-768-list.png) | [C-1280-list](preview/C-1280-list.png) | [C-1920-list](preview/C-1920-list.png) | [C-390-review](preview/C-390-review.png), [C-1280-review](preview/C-1280-review.png), [C-1280-recorded](preview/C-1280-recorded.png) |

### Measured (Preview) and counted

Taps for the fixture's job: see what staff asked for, fill the four matched items, record, then close the five requests. Counted by walking the previews; C's ticks at Review and the "still open" line are drawn, not working code.

| | Today | A | B | C |
| --- | --- | --- | --- | --- |
| Taps to see what staff asked for | 1 (chip) | 1 (chip) | 0 | 0 |
| Fill the four amounts | type 4 boxes | 3 Use + type Milk | 3 Use + type Milk | 3 Use + type Milk |
| Close the five requests after Record | 1 (Orders) + 5 ticks = 6 | 6 | 6 (the line links to Orders) | 2 ticks at Review, then 1 + 3 on Orders = 6 |
| First item row at 390 px (opening screen) | 522 px on open; 888 px after the chip | 576 px after the chip | 522 px | 522 px |
| Complete item rows above the Review bar | 390: 0; 768: 2; 1280: 1; 1920: 3 (0, 0, 0, 1 after the chip) | 390: 0; 768: 1; 1280: 1; 1920: 2 (Asked for on) | 390: 0; 768: 1; 1280: 1; 1920: 2 | as B |
| A matched row's height | 390: 260 px; 768: 150; 1280/1920: 151 | 390: 277; 768: 211 to 214; 1280/1920: 193 | as A | as A |
| Reads | 1 query on the chip | as today | 1 query per supplier open + 1 after Record | 1 query per supplier open |
| Writes to Orders | 0 | 0 | 0 | 1 per chosen request |
| No sideways scroll at 390, 768, 1280, 1920 | yes | yes | yes | yes |
| Orders at 390 px: complete request lines | 5 | 5 (Orders unchanged) | 5 | 5 |

A query costs about one read per open staff request (minimum 1). In this fixture C saves no taps: only two of five requests are fully covered, so the Orders trip is still needed.

<!-- SCORES -->
