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

## Round 2: the scores

Seven fresh scorers read the packet, the frame, the three designs and their previews. Their answers are copied as given in [round-2-reviews.md](round-2-reviews.md). Scores are out of 10, 10 best.

| Scorer | A: Words on the row | B: Read on open | C: Check at Review | Their pick |
| --- | --- | --- | --- | --- |
| Cook mid-service | 6 | **7** | 4 | B, with A's named line instead of the fold |
| Head chef | 6 | **7** | 3 | B, with A's named line, no read after Record |
| Skeptic | **6** | 5 | 3 | A, the unmatched line folded, Use hidden after a newer order |
| New starter | 6 | **7** | 4 | B, with A's sentence and C's "still open" words |
| Keeper | 6 | **8** | 4 | B, no read after Record, with A's named line |
| Kitchen screen designer | 5 | **7** | 4 | B, with C's part-order words |
| UI and UX designer | 6 | **7** | 4 | B, unmatched named at Review, Asked and Use under To order |
| **Mean** | **5.9** | **6.9** | **3.7** | **B first for 6 of 7** |

**Every scorer rejects C's ticks.** They say it departs from the owner's choice C ("Item completion still means actually ordered"), saves no taps in this fixture (6 either way), and puts a tick box next to its own words "Tick it on the Order list when you record". It needs a new write path, transactions for `fn-` lines and Undo for several writes, and two writers could overwrite `orderedBy` (keeper). What the scorers keep from C is its plain words for a part order: "Ordering 1 pack, less than asked".

### Disagreement, one line each

- **The read on open.** Six take it: the main fact should not sit behind a tap. The skeptic would not: it is a change to the "read on a tap" contract and spends reads when nothing matches. Everyone agrees `tests/read-budget.test.js` must be raised with the reason if it is built.
- **The read after Record.** The head chef and keeper drop it: it costs reads for a count that can still be stale. The new starter, screen designer and UI and UX designer keep B's dated "still open (read 14:02)" line. The skeptic says any such count must come through `lkServerUp()`.
- **Where the unmatched requests go.** The cook, head chef and keeper want A's named line ("Not on this list: Cream 2 L, ... Eggs 2 trays"). The new starter wants that sentence as the title of B's fold. The skeptic wants the line folded. The screen designer rejects any strip above the rows. The UI and UX designer wants them named at Review, where every order passes.
- **Use.** The skeptic would hide Use when the item's last order is newer than the request, so a rolled-over request is not ordered twice. The screen designer says Use looks about 36 px tall (under 44), and that the grey "2 kg" hint beside it can read as a value. The new starter wants the filled box to look different from the hint.
- **Where Asked and Use sit.** The UI and UX designer would move them under the To order column. At 1920 the eye crosses the row from Use on the left to the box on the right.
- **Words after Record.** The new starter says three things talk at once: a green "✓ Ordered for Fri 4 Dec" chip that reads as all done, a peach "An order is marked as placed" card and the request line. Rename the chip (round 1 found the same: three words for one state).

### Contract fit

| Contract | A | B | C |
| --- | --- | --- | --- |
| Choice C: item completion means actually ordered; requests and supplier records stay independent | Fits | Fits | **Departs**: the head chef's call |
| A hint is never a value | Fits (Use is a tap) | Fits | Fits |
| Reads: read on a tap, `tests/read-budget.test.js` | Fits (as today) | **Changes it**: a read per open plus one after Record; the budget must be raised | Changes it: a read per open |
| A failed or cached read is never "none" (`lkServerUp()`) | As today | Needs the failed state built and click-tested | As B |
| Every write through `W()`, a second writer kept | No writes | No writes | Needs `W()`, `fn-` transactions, Undo and a second-writer test |
| Nothing over a list during service; at least one complete row at 390 px (the frame) | Pushes the first row to 576 px | First row stays at 522 px | As B |
| Taps for the main task | Seeing requests still 1 tap | 0 | 0 |

No design gets a complete item row onto the opening screen at 390 px. That was already true today, before any strip. It belongs to the supplier page's top half (Refresh, the tabs, the order card, Last order), which is outside this decision.

### Against the design references

| Reference | What it teaches here | Closest |
| --- | --- | --- |
| Things 3 | One calm list; each fact said once, in its place | B (the row line, nothing above the rows) |
| Todoist | One-tap add with Undo; nothing fills by itself | All three keep Use as a tap; C's batch tick with Undo is the only Todoist-style write |
| Flighty | Status says when it was true ("read 14:02") | B's after-Record line |
| Duolingo | After the tap, say what happened, by name | C's "Ticked on the Order list: Test stock request, Lemons. Undo" |
| Headspace | Plain, calm words; no alarm for something that rolls over | A's "Not on this list ... They stay on the Order list" |
| Linear | Dense rows, the state on the row, nothing that hides the list | B |
| Airbnb | A clear review step before you commit | C's Review list |

### Mixing all three

| From | Take | Leave |
| --- | --- | --- |
| A | The plain named sentence for requests that match nothing | The Staff requests chip; a line above the rows |
| B | Reading on open, once per visit, kept for the day in `M.requestsDay`; no strip above the rows | The fold that hides Eggs; the second read after Record |
| C | The plain part-order words ("1 pack ordered, 2 asked") | The tick boxes and every write to Orders |

A mix of B with A's sentence and C's words beats each design alone (cook, head chef, keeper, new starter, screen designer). The scorers agree that adding C's ticks back would undo round 1's cut.

### Lead synthesis: R, drawn after scoring

The mix above was drawn as one preview, R, so the head chef can see it. **The council scored A, B and C, not R.** R is the lead's synthesis of what the scorers asked for. Where they split, the bullet says which side R takes and why.

- **The rows.** Read on open, the same row line and Use as A, B and C. Use is hidden when the item's last order is newer than the request (the skeptic's roll-over repair; the last order is already on the row, so this needs no read). The fixture has no row where this rule applies: every matched item's last order (1 December or none) is older than its request, so the previews show Use on all three.
- **Requests that match nothing.** A's sentence, named in full, placed below the list where B's fold was, so the first row stays at 522 px: "Staff requests not on this list: Cream 2 L, Gloves L 1 box, Eggs 2 trays, Cling wrap. They stay on the Order list." The UI and UX designer's other place, at Review, is a choice for the head chef (the question below).
- **After Record.** The scorers split here. The new starter, screen designer and UI and UX designer kept B's dated "still open" line. The head chef and keeper dropped its second read, and the skeptic showed its count can go stale. R sides with the head chef and keeper: no second read and no count. The line says what was ordered against what was asked, which cannot go stale, and leaves the open count to Orders. One line from the list already held, with C's part-order words: "Staff asked for 4 of these items. Tick them on the Order list once they are ordered. Milk bun: 1 pack ordered, 2 asked."
- **A failed read** shows one plain line where the strip was, "Could not check staff requests. No signal. Try again", and no row lines. It never shows as "no requests".
- **No writes to Orders.** Choice C stands.

Previews (same stand-in and fixture). The failed-read shot shows only the line's words and place. It was drawn over a page whose read had worked, so the Asked for 4 chip beside it is wrong: with a failed read there is no count to show.

| 390 px list | 390 px rows | 768 px | 1280 px | 1920 x 1080 | After Record | Read failed |
| --- | --- | --- | --- | --- | --- | --- |
| [R-390-list](preview/R-390-list.png) | [R-390-rows](preview/R-390-rows.png) | [R-768-list](preview/R-768-list.png) | [R-1280-list](preview/R-1280-list.png) | [R-1920-list](preview/R-1920-list.png) | [R-1280-recorded](preview/R-1280-recorded.png), [R-390-recorded](preview/R-390-recorded.png) | [R-390-failed](preview/R-390-failed.png) |

Measured (Preview): R is the same as B for the list. First row at 390 px: 522 px. Complete rows: 390: 0; 768: 1; 1280: 1; 1920: 2. Matched row: 277 px at 390, 193 px at 1280 and 1920. No sideways scroll at any width. Reads: 1 query per supplier open (about one read per open staff request, minimum 1), none after Record. Writes: none. Taps: 0 to see the requests, 6 to close them on Orders (as today).

### Break-it findings (round 2)

| Scenario | Role and state | Expected | Observed or hypothesis | Impact | Evidence | Smallest repair or check | Disposition |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Double order after roll-over | Chef taps Use on Milk bun 2, records, nobody ticks on Orders; tomorrow it rolls over | No second order of the same packs | Use is offered again and the chef orders twice | Over-order | Risk / Not evidenced | Hide Use when the item's last order is newer than the request | In R |
| Failed read on open | Chef opens a supplier with no signal (B, C, R) | "Could not check staff requests · Try again" | Rows simply lack the line, which looks like no requests | Order goes out short | Risk; R's line is drawn (Preview), not built | Go through `lkServerUp()`; a click test with the read failed | In R, the click test is to come |
| Stale count after Record | Another chef ticks on Orders, then this chef records (B) | The count comes from a fresh server answer | The line shows 5 from the copy held | Wrong count | Risk / Not evidenced | No count at all (R), or the read through `lkServerUp()` | R drops the count |
| Read cost when switching suppliers | Chef taps through ten suppliers | Reads stay inside the budget | Each open queries again, about 10 times today's reads | Read budget | Risk / Not evidenced | Read once per visit, keep it in `M.requestsDay`; raise `tests/read-budget.test.js` once, with the reason | In R |
| Two writers (C only) | A chef ticks on Orders while Review is open | Their tick and `orderedBy` stay | C's batch could overwrite them | Lost attribution | Risk; needs the rules emulator and a second-writer test | No writes from this page | C rejected |
| Use too small | Gloved thumb on Use at 390 px | 44 px target | Looks about 36 px | Missed taps | Preview, not measured | 44 px Use, measured in the built app | To build |
| Hint read as a value | Chef sees grey "2 kg" in the box beside "Use 2 kg" | Clear which is filled | The hint can read as already filled | Under-order | Preview | A filled box looks different from a hint, without colour alone | To build |

### Recommendation

**Build B's structure, as drawn in R: the asked amount and Use on the row, the requests read once when a supplier opens, the unmatched requests named in plain words, one line after Record with no count, and no ticks from the supplier page.** C is rejected by all seven. A is the cheap fallback if the head chef says no to a read on every open: it keeps today's chip and costs no new reads.

**Main downside:** a read every time a supplier opens, even when nothing matches (about one read per open staff request). `tests/read-budget.test.js` must be raised once, with the reason. The requests are still ticked by hand on Orders (6 taps in this fixture), because choice C stands.

| | Today | Recommended (R) |
| --- | --- | --- |
| Taps to see what staff asked for | 1 | 0 |
| Fill the four amounts | type 4 boxes | 3 Use + type Milk |
| Close the five requests after Record | 6 | 6 |
| First item row at 390 px | 522 px on open; 888 px after the chip | 522 px |
| Complete item rows above the Review bar, 390 / 768 / 1280 / 1920 | 0 / 2 / 1 / 3 on open; 0 / 0 / 0 / 1 after the chip | 0 / 1 / 1 / 2 |
| Orders at 390 px: complete request lines | 5 | 5 (Orders unchanged) |
| Reads | 1 query on the chip | 1 query per supplier open |
| Writes to Orders | 0 | 0 |

Before release, in the built app: the failed-read click test, a 44 px Use, contrast, real fonts at 390, 768 and 1920, a walk through every role that can open suppliers, and the read budget.

### The question for the head chef

1. **Read on open.** Show what staff asked for on each item's row as soon as a supplier opens? It costs a read on every supplier open, even when nothing matches. Or keep the Staff requests chip, as today (design A)?
2. **Ticks stay on Orders.** The council says keep your 9 November rule: a request is ticked only on the Order list, by a person, when it is really ordered. Do you agree, or do you want ticks from the supplier page (design C)?
3. **Requests that are not on this supplier** (Eggs, Cream, Gloves): named below the list (R), or named at Review order?

### Not evidenced

- Real fonts, contrast, dark mode and keyboard focus: the stand-in blocks web fonts.
- The failed read as working code. Only R's line is drawn.
- Real match rates: how many requests match an item on a real order.
- How often chefs open suppliers in a day, so the real read cost.
- A 44 px Use, and the filled box against the hint.
- Two writers, and the double order after roll-over.
- Whether the supplier page counts as a service page for rule 2. The frame treated it as one.
- Whether a section screen is ever used to order.
- That linking Eggs on the spot ("Same as...") would help: it is in [chef-first.md](../chef-first.md), for its own council check.

## How the council ran

- **Tools.** This session had no Agent tool, so each reviewer was a separate Claude Code cloud session on the `opus` model. Each was started on this branch with a self-contained prompt, its role's brief from `reviewers.md` and the paths of the files to read. None was told the answer the lead hoped for. Their answers were read back from the session transcripts and copied as given.
- **Agents: 13 in all.** Round 1: 5 (cook, head chef, skeptic, new starter, keeper). Round 2: 1 frame (UI and UX designer) and 7 scorers.
- **Previews:** the real Supplier order page in the click-test stand-in, changed in the browser by [preview/designs.cjs](preview/designs.cjs), run from a temporary test file that is not committed. Baseline screenshots of today are in [shots/](shots/). Numbers are in [preview/measurements.json](preview/measurements.json) and [shots/measurements.json](shots/measurements.json).
- **Source commit:** `2b10f6e`. No file the book loads was changed.

## Chosen

3 December 2026: the owner agreed to every recommendation.

1. **Read on open:** yes. The asked amount and Use show on each item's row as soon as a supplier opens. The Staff requests chip goes.
2. **Ticks stay on Orders:** yes. The 9 November rule stands. Nothing on the supplier page ticks a request.
3. **Requests that are not on this supplier:** named below the list, as in R.

Built as R in its own pull request, with the failed-read click test, a 44 px Use, a filled box that looks different from a hint, Use hidden once the item has a newer order, and the read budget raised with the reason.

