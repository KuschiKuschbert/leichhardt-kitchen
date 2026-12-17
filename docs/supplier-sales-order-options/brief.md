# Order a whole supplier from sales: council study

Asked by the owner on 17 December 2026: "yes run the council on whole-supplier ordering". The current page is in [supplier sales](../supplier-sales.md#sales-planning) (Order for the next delivery). This study changes nothing in the book. The head chef chooses before anything is built.

## The problem

When the weekly POS sales report is in, a supplier item linked to dishes shows **Order from sales** in its row on Supplier order. It works out how much to order so the item lasts until the delivery after this one: the sales need for those days, less the row's On hand count, less anything else coming. Today that is one item at a time:

1. Type the On hand count in the row.
2. Tap **Order from sales**. A plan opens under the row, 497 px tall on a 390 px phone.
3. Answer "Anything else coming before Mon 21 Dec?" with **Nothing coming** (or Type it).
4. Tap **Use 6.5 kg in draft**.
5. Scroll past the open plan to the next item.

That is 1 count and 3 taps for each item: 10 counts and 30 taps for 10 linked items, 15 and 45 for 15. The Coming question is asked again for every item, though the answer is usually the same for the whole supplier.

Who has it: the head chef and the chefs allowed to order, at every supplier order, several times a week. How many items are linked per supplier on the live book is not known to the council (private data).

## Measured today

**Implemented app**, commit 9df4c285, the click-test stand-in, head chef role, Chromium, deviceScaleFactor 1, the book's own fonts. Made-up Northside with 10 items, each linked to one dish at 200 g a plate, one dated sales week. Northside delivers tomorrow (cut-off 15:00, clock 14:00) and three days later.

| Width | Item rows on screen | First row starts | Row pitch |
| --- | --- | --- | --- |
| 390 x 844 | 2 (the second cut off) | 522 px | 290 px |
| 768 x 1024 | 3 | 634 px | 151 px |
| 1920 x 1080 | 3, and a fourth cut off | 543 px | 155 px |

Walked for two items: count, Order from sales, Nothing coming, Use, and the To order box said 6.5 kg and 7.3 kg. The plan stayed open after Use (497 px).

Pictures of today: [order page 390](previews/now-390.png), [768](previews/now-768.png), [1920](previews/now-1920.png); [plan open](previews/now-plan-open-390.png); [the answer](previews/now-answer-390.png).

Already on the page and close to this: the row's par top-up ("Top up 3 kg · Use"), a closed **Suggestions** fold (par top-ups for every counted item, each with Apply), and the filter chips All, Below par, Asked for, In this order.

## Round 1: should we build it?

**Verdict: Build smaller (5 of 5).** The cook, the head chef, the skeptic, the new starter and the keeper of the book all said Build smaller.

What every reviewer cut or set as a condition:

- **No fourth suggestion.** The row's par top-up, the Suggestions fold and the item's plan are there already. For a linked row the sales answer replaces the par top-up, so the row keeps one suggestion, as the contract says.
- **Use all fills only empty To order boxes.** It works each answer out again at the tap, names each item it filled and each it skipped, and its Undo puts back only what it changed.
- **States in words, not colour:** "In draft 6.5 kg", "Kept your 4 kg", "Needs your count", and "8 of 10 in draft, not sent yet". Use all must not look Sent or Saved.
- **The count is typed once**, in the row's own On hand box.
- **Coming asked once for the supplier changes an approved rule.** Today it is asked once per item plan, and "already placed: what is still coming" is per item. That is the head chef's call. An item with an order already placed, or a transfer coming, is still asked on its own.

Disagreement:

- The cook and the new starter: a short count list (name, unit, box) earns its place. The first On hand box is not on a 390 px phone's opening screen, and you count walking the cool room.
- The head chef, the skeptic and the keeper: no new list. Keep it in the rows, with the answer in place of the par top-up and one Use all next to Review order.
- The skeptic: the need is not shown. With 3 linked items the saving is 6 taps.
- The cook: "not mid-service" is not shown. A supplier with an evening cut-off puts this in service, and the live cut-off times are private.

Cost (keeper, checked in the source): no new reads (the planning weeks are one query of up to eight, read once), no writes, no rules change, lazy files only. The planner holds one item at a time, so a bulk version must loop the same answer, never a second sum.

### Break-it findings from round 1

All are **Risk / Not evidenced** (source review only).

| Scenario | Risk | Smallest check |
| --- | --- | --- |
| Use all, the chef changes two boxes for the pack, then Undo | the hand edits are wiped and the kitchen under-orders | a click test: an empty item, a typed item and a par-applied item, then Use all, edit, Undo |
| Counting from 14:55, Use all at 15:02 | the days held from opening point at the wrong delivery | a fake-clock click test across 15:00 and across 04:00 |
| One Coming answer with an order already placed, or a transfer coming | a doubled order | a fixture with a placed order: that item is still asked |
| No signal in the cool room, or the lock, while counting | a failed read looks like "Enough" or 0; counts are only in the page's memory | a failing-read click test, and one through the lock and held work |

## Round 2: designs

### The design frame (UI and UX designer, before anything was drawn)

- **Must stay visible on a 390 px phone:** the cut-off band, the supplier, the first linked row's name and its On hand box, and the bar with the draft state and Review order. Today no On hand box is on the opening screen.
- **Loudness budget:** the due cut-off is already the loud thing, and missing it costs the delivery. Nothing in this feature earns more. Use all is an ordinary action, the row states are quiet words, and "not sent yet" is neutral. Nothing green may suggest Saved.
- **Devices:**
  - Phone: counting while walking, and Use.
  - Tablet: the answer beside To order.
  - Section screen: ordering there is not evidenced.
  - Laptop: the working beside the answer.
  - Use all stays in the same place on every device.
- **Placements:** counts inline, in a compact view, or on their own page; the answer inline in place of the par top-up; Coming once above the list, or per item; Use all in the bar or at the top; Change behind the answer. A sheet over the list was rejected, and a summary sheet would need the head chef's OK.
- **Fiftieth use:** Coming is answered "Nothing coming" every time; "Needs your count" sits on items never stocked; a crowded bar; the long phone scroll.

### A: in the rows (changes the least)

The page stays as it is. A linked row with On hand typed shows "From sales 6.5 kg · Use" and How? in place of the par top-up. One line above the list asks Coming once. The bar adds "Use 7 from sales" and "1 of 10 in draft, not sent yet". After Use all, a slip names what was filled and skipped, with Undo, and each row says its state.

Walk for 10 items: 10 counts + 2 taps (or 1 Use per row). 2 rows on a 390 px screen.

Pictures: [390](previews/A-rows-390.png), [768](previews/A-rows-768.png), [1920](previews/A-rows-1920.png), [after Use all](previews/A-done-390.png).

### B: a Count for sales view of the same list (rethinks the flow)

A first chip, "Count for sales 10", in the filter row turns the list into compact lines: the name, the row's own On hand box, and the live answer. At the top: the days, Coming with Change, and "Use 7 in draft", with "Fills empty To order boxes only. Nothing is sent." Tapping an amount opens today's plan.

Walk: 3 taps + 10 counts. 6 lines at 390 px, 8 at 768, 9 at 1920.

Pictures: [390](previews/B-count-390.png), [768](previews/B-count-768.png), [1920](previews/B-count-1920.png).

### C: its own page, Count then Check (adds a step)

One **Order from sales** button beside Sales links opens a page for the whole supplier. Step 1 Count is the names and boxes. Step 2 Check asks Coming once and lists each item with a tick, the answer and its working ("Order 6.5 kg, need 8 kg, have 1.5 kg"). **Put 7 in draft** returns to the order with Undo.

Walk: 4 taps + 10 counts. 8 Check lines at 390 px, 10 at 768 and 1920.

Pictures: [the entry](previews/C-entry-390.png), [Count](previews/C-count-390.png), [Check 390](previews/C-check-390.png), [768](previews/C-check-768.png), [1920](previews/C-check-1920.png).

### Side by side

**Preview** measurements: the real page at commit 9df4c285 with each design's parts put in by script. The same 10-item week is used for each, with 9 items counted, one with enough, and one already typed by hand. Taps come from each design's walk, not from clicking a built page. No design scrolls sideways at any width. Contrast was not measured.

| 10 linked items, 390 px | Today | A | B | C |
| --- | --- | --- | --- | --- |
| Taps besides the 10 counts | 30 | 2 (or 10 with Use per row) | 3 | 4 |
| Count lines on screen | 2 rows | 2 rows | 6 | 6 Count, 8 Check |
| Navigation levels | 0 | 0 | 0 (a chip) | 1 (a page) |
| Where Use all sits | none | the bar | top of the view | its own page's bar |
| Controls under 44 px on screen | | 6 | 5 | 10 |
| Build (pull requests) | | 1 to 2 | 2 | 2 to 3 |
| New reads or rules | | none | none | none |

| How they differ | A | B | C |
| --- | --- | --- | --- |
| Layout | the full rows | compact lines, same page | a separate page |
| Task order | count anywhere, act per row or all | count and see the answer together | count all, then check all |
| Detail | the plan on How? | the plan on the amount | working on every line |

## Round 2 results

Scores out of 10 from seven fresh reviewers. They saw every design, the frame and the same evidence. This is role-based analysis, not research with staff.

| Reviewer | A | B | C | Recommends |
| --- | --- | --- | --- | --- |
| Head chef | 7.5 | 6.5 | 4.5 | A in two steps |
| Cook | 5 | 8 | 6 | B's lines + A's bar Use and slip + C's working |
| UI and UX designer | 6 | 7.5 | 5.5 | B with Use in the bar and C's working |
| New starter | 4 | 6 | 7 | a blend built on B |
| Keeper of the book | 7 | 7.5 | 5 | B + A's bar Use all + C's working |
| Skeptic | 7 | 6 | 4 | A in two steps, Use all later |
| Kitchen screen designer | 7 | 6 | 4 | A + C's working line |
| **Total** | **43.5** | **47.5** | **36** | |

### Where they agree

- **Reject C's page and ticks** (7 of 7). A page and a second review step; browser-blue 24 px ticks off the book's colours; the ticks duplicate the "fills empty boxes only" rule; its filled orange entry button outshouts ORDER NOW.
- **Take C's working line** in place of How? or the 497 px plan (6 of 7): "need 8 kg, have 1.5 kg" under each answer.
- **Use all in the bar, outline, not filled orange** (cook, UI and UX, keeper, screen designer), so it sits where the thumb ends and stays one quiet action.
- **A's row words and slip with Undo** (head chef, cook, new starter, screen designer).
- **Ask Coming, never pre-answer it** (new starter, skeptic, screen designer). Every design showed "nothing else, you said" or Nothing coming pressed before anyone answered. Today a plan refuses to answer until Coming is answered.

### Where they split

Where the counting happens. Four say counting in the full 290 px rows is the cost: 2 rows on screen, about 2,900 px of scroll for 10 items, and the risk of typing a count into To order. Three say a second look of the same list breaks "one name, one meaning", that a filter chip should not change the layout, and that the view should wait until counting is shown to be the slow part.

### Mix of all three

| From | Part | Take or reject | Why | Principle |
| --- | --- | --- | --- | --- |
| A | the answer in the row, in place of the par top-up | take | one suggestion a row; works without any new view | Things 3 |
| A | the row words and the slip with Undo | take | every tap says what it did, by name | Duolingo |
| A | Use all in the bar beside Review order | take | the same place on every device, where the thumb ends | Linear |
| A | dashed orange "From sales · Use" pills | reject | seven loud pills the frame says nothing here earns | |
| B | compact lines over the same On hand boxes | take, as step 2 | 6 lines on screen against 2; one count, one draft | Airbnb |
| B | the view as a filter chip | reject | chips filter; a chip that changes the layout is a second meaning | Linear |
| B | Use all at the top of the view | reject | out of reach after the last count | |
| C | the working line under each answer | take | see the sum without a tap | Flighty, Airbnb |
| C | the name Order from sales on one entry | take | today's button's name, one name | Linear |
| C | the separate page, the ticks, the filled entry button | reject | a page, a second review, off-palette ticks, too loud | |

A blend of all three, as drawn, was rejected by three reviewers: three places for Use all and three ways to review. The combined design takes one Use all (the bar) and one review (the live line), so it keeps only one of each.

### The combined design

Drawn by the lead from the round 2 answers, then corrected after the focused follow-up below found three faults in the first pictures: amounts and Use all showing before Coming was answered, Use all drawn in step 1, and the Coming question sitting above the list on every order.

**Step 1, in the full rows (A + C's working line).**
- **The answer.** A linked row with On hand typed shows an outline button **From sales 6.5 kg · Use**. It sits where today's Order from sales button sits, beside On hand, and takes the par top-up's place. Under it is the working: "Need 8 kg, have 1.5 kg. Sales plan".
- **Sales plan.** Every linked row keeps this quiet link, counted or not: "Sales need 8 kg. Count it for the order. Sales plan". It opens today's plan, so the days, the need and **Tomorrow's prep** stay one tap from the row, as they are today.
- **Coming.** It is asked once for the supplier, always in the first linked row of the list, so it never moves when rows are counted out of order: "Anything else coming before Mon 21 Dec? Asked once for Northside." with **Nothing coming** and **For some items**, and nothing pressed. Until it is answered, the other rows say "Sales need 8.8 kg. Answer Coming in the first row." Afterwards the first row says "Coming: nothing else for Northside. Change".
- **What does not change.** Nothing is added above the list. The opening screen and the bar are as today.
- **Walk for 10 items:** 10 counts, 1 Coming and 1 Use a row: 11 taps (30 today).

**Step 2, later, on the same page (B's lines + A's bar, slip and Undo).**
- **The view.** An outline **Order from sales** button shows a compact view of the same On hand boxes: the name, the box and the answer. The answer is bold ("Order 6.5 kg") with the quiet working under it. "Enough on hand" and "Not counted" are quiet.
- **Coming.** It is the same one question. Before it is answered, the lines show only the working and "answer Coming first", and there is no Use.
- **Changing an answer.** The whole answer is a 44 px target that opens today's plan.
- **Leaving the view.** A foot line names the items with no sales links, and **All items** goes back to the full rows.
- **The bar.** It holds "1 of 10 in draft, not sent yet", an outline **Use 7 from sales** and Review order.
- **After Use.** A slip names what was filled and skipped, says "Nothing is sent", and has a 44 px **Undo**. The lines say "In draft 6.5 kg".
- **Walk:** 1 + 10 counts + 1 + 1, so 3 taps.

Pictures:
- Step 1: [Coming asked in the first row](previews/M-rows-ask-390.png), [answered 390](previews/M-rows-390.png), [768](previews/M-rows-768.png), [1920](previews/M-rows-1920.png).
- Step 2: [the view 390](previews/M-view-390.png), [768](previews/M-view-768.png), [1920](previews/M-view-1920.png), [Coming not yet answered](previews/M-ask-390.png), [after Use](previews/M-done-390.png).

Both measured the same way, scrolled to the first item row ([today 390](previews/now-rows-390.png), [768](previews/now-rows-768.png), [1920](previews/now-rows-1920.png); today's rows have no counts typed):

| Preview, same fixture | Today | Combined design | Bar | Controls under 44 px |
| --- | --- | --- | --- | --- |
| Step 1 rows, 390 | 2 rows | 2 rows | 68 px (as today) | 2 (the Sales plan links) |
| Step 1 rows, 768 | 6 rows | 4 rows | 68 px | 5 |
| Step 1 rows, 1920 | 6 rows | 4 rows | 68 px | 5 |

Step 1 costs rows on the tablet and the laptop: 4 against 6, because each linked row gains its working line. Why it is worth it: each row's answer replaces a 497 px plan and 2 taps. Repair to try when it is built: from 768 px put the working beside the Use button, on its one line.

| Step 2, Preview | Lines on screen | Bar | Controls under 44 px |
| --- | --- | --- | --- |
| Step 2 view, 390 | 6 lines | 124 px | 0 |
| Step 2 view, 768 and 1920 | 10 lines | 68 px | 0 |
| Step 2 after Use, 390 | 8 lines | 162 px (slip and bar) | 0 |

**What it replaces:**
- Today's per-row **Order from sales** button. Its plan, with the days, the need, Coming and **Tomorrow's prep**, stays behind **Sales plan** on every linked row.
- The par top-up on linked rows. Unlinked rows keep it.
- "Use 6.5 kg in draft" in the plan stays. "From sales 6.5 kg · Use" is the same action on the row.
- Step 2 would add "Use 7 from sales" and the compact view, also named Order from sales.
- When built, the notes (`docs/supplier-sales.md`, Order for the next delivery), the tests (`tests/supplier-planning.test.js`, `tests/supplier-portion.test.js`) and the proofs that tap the per-row button change in the same pull request.

**What it records:** nothing new. It fills the existing supplier draft on this device. A chef sees it in the To order boxes, "N of 10 in draft, not sent yet" and Review order. The one Coming answer lives in the page's memory for this supplier and this delivery, like the counts.

**Chef first:**
- **Fix where you see it.** A wrong answer is changed from its own row: Sales plan opens the days and the need. A wrong link is one tap away in Sales links on the same page.
- **Plain words.** From sales, On hand, Sales need, Coming, Use, Sales plan, not sent yet. Nothing technical.

**Found by the lead's own review, not the council:**
- Replacing the per-row button would have hidden Tomorrow's prep. The Sales plan link keeps it.
- A Coming question in "the first counted row" would move when rows are counted out of order. It is now fixed to the first linked row.
- Step 1 costs rows at 768 and 1920 px (above).

### Focused follow-up on the combined design

It went to the two reviewers who preferred A, the skeptic and the kitchen screen designer, on the first combined pictures.

- **Skeptic, 6 of 10.** Ship step 1 only.
  - The Coming question belongs in the first linked row, not over the list on every order (service rule 3).
  - The picture of Coming not yet answered showed live amounts and Use all.
  - Step 2 should wait for the live number of linked items per supplier, then two weeks of real orders with step 1. Build it if most suppliers have 8 or more linked items, or chefs say counting is the slow part.
  - Risk / Not evidenced: the Use number changing as counts are typed, a double tap, and the idle lock.
- **Kitchen screen designer, 7 of 10.** Build step 1 only, without a full-width entry button.
  - In step 2 the same amount does two things: in a row it fills, in the view it opens the plan.
  - The 124 to 162 px bar at 390 px costs lines.
  - The 13 px working line cannot be read from the bench.
  - The Use number shifting under the thumb is a risk.
  - Step 2 waits for the live linked counts.

**Disposition:**
- **Fixed in the pictures:** Coming asked in the first linked row; no amounts or Use before it is answered; no Use all and no entry button in step 1.
- **Still open, for step 2 only:** the tap that fills in a row but opens the plan in the view, the bar height, and the shifting Use number. These are why step 2 waits.

### Contract fit (step 1, Preview)

| Check | Result |
| --- | --- |
| Surface | **Works.** Steel Orders page, no new surface. |
| State | **Works in words.** No green, the outline Use is an ordinary action, "not sent yet" in the bar as today. |
| One suggestion a row | **Works.** The sales answer replaces the par top-up on linked rows. |
| Service continuity | **Works at 390 px:** the opening screen, the bar and 2 rows are as today. **Needs work at 768 and 1920 px:** 4 rows against 6 (repair above). |
| Stable controls | **Works.** Coming stays in the first linked row; Use sits where today's button sits. |
| Taps | **Needs work.** The Sales plan and Change links are under 44 px, as today's links on this page are. |
| Contrast, reduced motion, focus, failed read, lock, cut-off | **Not evidenced.** |

### Reference fit

| Principle | Step 1 | Step 2 |
| --- | --- | --- |
| Things 3: frequent action visible, details tucked away | **Works.** Use on the row, the plan behind Sales plan. | **Works.** |
| Airbnb: the job together | **Works.** Count, answer and working in one row. | **Works.** 6 lines at 390 px. |
| Linear: one place, one name | **Works.** One Use per row, Order from sales keeps its name. | **Needs work.** The same amount fills in a row but opens the plan in the view. |
| Todoist: defaults visible, never guessed | **Works.** Coming is asked, never pre-answered. | **Works.** |
| Duolingo: each tap answers truthfully | **Works.** The row says In draft, the bar says not sent yet. | **Not evidenced.** The slip and Undo are not built. |
| Flighty: now and next from real data | **Works.** The days come from the cut-offs, as today. | **Works.** |

### Break-it findings

| Scenario | Disposition |
| --- | --- |
| Coming answered without anyone asking (a transfer coming, second cut-off of the week) | **Fixed in the design:** asked, nothing pressed, at every new cut-off. Test: a new cut-off shows it unanswered. |
| An order already placed for this delivery | Asked on that row, as today. Test: a fixture with a placed order. |
| Counting across the 15:00 cut-off or 04:00 | **Risk / Not evidenced.** Use works the delivery out again at the tap and says so if it moved. Test: a fake-clock click test. |
| A failed weeks read in the cool room | **Risk / Not evidenced.** No answer and no Use. Never "Enough" or 0. Test: a failing read, then retry. |
| Counts lost to the lock or an update | **Risk / Not evidenced.** The counts are the order's own boxes, held by today's unsent-work guard. Test: through the lock with held work. |
| Undo after a hand edit, a double tap (step 2) | **Risk / Not evidenced.** Undo puts back only boxes still holding its amount, and a double tap fills once. Test: with step 2. |

### Recommendation

**Recommend step 1 of the combined design now: A's answer in the row, with C's working line, and Coming asked once in the first linked row.** Step 2 (B's compact view with Use all and Undo) waits for evidence.

- **Why it wins.** It takes 10 items from 30 taps to 11. It removes the 497 px plan from the everyday path, while keeping it and Tomorrow's prep one tap away. It adds nothing above the list, no new view and no new button. It keeps one suggestion a row. Every reviewer took its parts, and both A-leaning reviewers recommend it after the follow-up.
- **Why not B now.** B scored highest (47.5 against A's 43.5). Its gain is counting while walking: 6 lines on screen against 2. That gain depends on how many items each supplier has linked, which nobody has measured, and it brings the open step 2 faults above.
- **Main downside.** On a phone, counting still means scrolling the full 290 px rows. On the tablet and laptop, 4 rows show against 6 until the working line moves beside Use.

**Proposed departure for the head chef:** asking Coming once for the supplier, in place of once per item.

**Mix considered:** A + B + C. Taken: A's row answer, words and bar; B's lines (step 2); C's working line and name. Rejected: C's page and ticks, B's chip and top button, A's orange pills. The combined pictures are the lead's synthesis, corrected after the focused follow-up.

## For the head chef to choose

1. **Step 1 now, step 2 later (recommended).** The sales answer in each linked row, Coming asked once.
2. **Steps 1 and 2 together.** The compact Order from sales view with Use all and Undo as well. Worth it if most suppliers have 8 or more linked items.
3. **Leave it as it is.**

One fact decides between 1 and 2: **about how many items are linked for the biggest supplier?** The skeptic's line was 8 or more.

Also: **is Coming once for the whole supplier right?** It changes the rule from asking once per item. An item with an order already placed is still asked on its own.

## Chosen

**Step 1, 17 December 2026 (owner: "I take your recommendations").** The sales answer in each linked row, with Coming asked once for the supplier and delivery in the first linked row: the departure from once per item is accepted. Step 2 waits for the live number of linked items per supplier, and is built if most suppliers have 8 or more. Recorded in [head chef decisions](../head-chef-decisions.md).

**Built, 17 December 2026 (Implemented app, click-test stand-in, Bo, Northside with two linked items, 1.5 kg and 6 pieces counted, Nothing coming).**
- Taps for two linked items: 2 counts, 1 Coming, 2 Use = 5 (today 2 counts and 3 taps an item = 8). For 10 items it is the 11 against 30 above.
- Rows fully on screen, scrolled to the first row: 390 px 2, 768 px 4, 1920 px 5 (preview 2, 4, 4; today 2, 6, 6). The 768 px repair (the working beside Use) does not fit there: the answer column beside On hand is too narrow, so the working wraps under Use. It stays **Needs work** at 768 px.
- Built as drawn, with three changes: the Coming box reads in On hand's unit (kg for the bag, not g), so a chef types what they would count; a kitchen with weekly totals only, a failed read or no cut-off keeps the par top-up, because the row cannot answer; the weeks are read when a linked item is first counted, one query of up to eight, and never again for the next counts.
- Break-it checks in `tests/supplier-sales-rows.test.js`: no reads before a linked count; nothing to Use before Coming is answered; Keep and Replace; after the 15:00 cut-off Use fills nothing and Coming is asked again; a failed read shows no answer and no Use; an order already placed asks each row what is still coming and never takes a blank as nothing. Checked in the same file: on a shared screen the idle lock drops the planner, so after Bo's screen locks and Sam lets the held count go and signs in, Sam is asked Coming again and sees no amount to Use. After a failed read, more counting reads nothing more; only Try again reads (without this, typing three counts tried 12 reads).
