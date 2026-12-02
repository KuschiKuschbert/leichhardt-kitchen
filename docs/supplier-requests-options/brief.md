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

<!-- ROUND 2 -->
