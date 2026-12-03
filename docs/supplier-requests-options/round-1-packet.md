# Supplier requests: round 1 proposal and evidence packet

The service council's packet for the supplier requests study (3 December 2026). Every reviewer got this same file. Sections F to J are pasted from `.claude/skills/service-council/SKILL.md` and the docs it names, so a reviewer needs nothing else.

## The proposal (round 1)

**Source commit:** `2b10f6e` on `main` (KuschiKuschbert/leichhardt-kitchen), 3 December 2026.

**Background.** The owner asked for automations of work kitchen users do by hand. The smart book audit (register C, rows C7 and C8) found two hand steps around staff requests and the supplier order. The owner asked for a full council before anything is built.

**The problem in the kitchen.** Staff (cooks) add requests to the shared Order list ("Milk 6 L", "Eggs 2 trays"). A chef (head chef or sous chef) places supplier orders on the Supplier order page (`#/suppliers/<id>`): types an amount per catalogue item, taps Review order, sends the order their usual way (Share or Copy text; the book sends nothing), then taps Record order placed. Today:
- **C7.** Recording a supplier order never ticks the staff requests that were matched to catalogue items. The page says "Nothing is ticked off here." The chef then goes to Orders and ticks each matched request one by one. A request left unticked rolls over to tomorrow's Order list by itself, every day, until someone ticks it.
- **C8.** On the supplier page, the staff requests are only read when the chef taps the Staff requests chip, each visit. The amount staff asked for is listed in a strip above the rows but never offered on the item's own row; the row only says "Staff asked for this" in small orange words.

**Who has it, how often.** The head chef and sous chefs (only they open supplier tools and only they can tick Orders lines). Once per supplier order; the book's cut-off reminders cover several suppliers a week. How many staff requests match per order on a real day: **Not evidenced** (no live data in this review).

**The change, as the audit wrote it.**
1. **C7, one tick after Record.** After Record order placed, the page offers one button: "Mark 5 matched requests ordered", with Undo. It ticks those Orders lines (the same `ordered: true, orderedBy, orderedAt` the Orders tick writes).
2. **C8, the asked amount on the row.** Requests are read when the supplier opens (no chip tap), and each matched row shows "Asked 6 L, Ann · Use". Use puts the asked amount in that row's To order box (nothing fills by itself).

**Cost.**
- Reads: C8 moves the existing one query (today's unticked Order lines, about 1 read per open request, minimum 1) from a chip tap to every supplier open. Kept in memory for the day per page visit. C7 adds no read if it uses the same list, but the list is not re-read after Record (see code).
- Writes: C7 writes one update per matched request through `W()` in `js/prep.js`, via a new bridge method `B()` the lazy supplier file can call. Lines for a function booking (`fn-` ids) tick inside a transaction today, and would need the same.
- Files: `js/suppliers.js` (lazy), `js/prep.js` (bridge), CSS, `docs/supplier-workspace.md`, tests (`tests/supplier-rows.test.js` and a new one). Rules: Not evidenced whether a change is needed; the Orders tick already lets a sous chef write `ordered`.
- Risk named by the audit: part orders (ordered less than asked), alias matches (a request matched to the wrong item), two places for one job.

## Evidence packet

## A. The audit rows and the earlier council (prior evidence, not a verdict on this proposal)

From `docs/smart-book-options/audit.md`, register C:

| Id | Flow | Now | Smarter | Taps saved | Risk |
| --- | --- | --- | --- | --- | --- |
| C7 | Supplier order and requests | Record never ticks matched staff requests (`js/suppliers.js:394`, :472); chef ticks each on Orders | One "Mark n matched requests ordered" with Undo | n-1 + a page | Part orders, alias matches |
| C8 | Supplier order and requests | Staff requests chip tapped each visit; the asked amount is never offered | Show "Asked 2 boxes · Use" on the row | 1 + typing per item | 1 query per open |

The smart book round 1 (a wider council on 18 proposals, early December 2026) voted on I7 "Staff requests on the supplier row, ticked after Record" (cook, head chef, skeptic, new starter, keeper): Not my concern ("Never mark my request ordered on a guess"), Build smaller ("Show matched requests on the supplier row. Chefs still tick by hand"), Build smaller (no bulk tick), Your call ("A false 'ordered' tells me my request is coming"), Build smaller ("Match from today's live order list. No bulk tick"). Its plan: "I7 (staff requests on the supplier row, no bulk tick, its own study)". Its skeptic's scenario was a bulk tick catching "Milk bun" for "Milk". **Correction from the code (below):** matching is exact on the whole name or a confirmed alias, so "Milk" never matches "Milk bun"; the real wrong-match risk is a wrong alias typed in Manage catalogue, or one alias meaning two things to staff.

## B. The code as it is (excerpts)

**Matching** (`js/supplier-core.js`):
```js
function normaliseName(v) { return String(v == null ? '' : v).trim().toLowerCase().replace(/\s+/g, ' '); }
function matchRequests(items, requests) {
  // index every non-archived item by its name and each alias (normalised)
  (requests || []).filter(function (r) { return !r.deleted && !r.ordered; }).forEach(function (r) {
    var ids = index[normaliseName(r.text || r.name)] || [];
    if (ids.length !== 1) { unmatched.push(copy(r)); return; }   // no match, or two items share the name: unmatched
    ... matches[itemId].requests.push(r) ...
```
So "Eggs" with no alias is unmatched; a name shared by two items is unmatched; only an exact name or alias matches.

**The read** (`js/prep.js`, the bridge `B().requests()`): one query of today's Order lines where `ordered == false`, "On opening Supplier order only ... not a per-item read". It runs today on the Staff requests chip tap (`loadRequests()` in `js/suppliers.js`), and is kept for the day (`M.requestsDay`). It is not read again after Record.

**The strip** (`requestsHTML()`, `js/suppliers.js`): "Staff asked for" lists each matched request: words, amount, who and when, "matches <item>". It ends "Nothing is ticked off here. Others stay on the Order list." With matches, the Asked for filter switches on and shows only matched rows.

**The row** (`rowHTML()`): the item name, pack, "Staff asked for this" (small orange words inside the Details summary), Par, Last bought, To order box (empty, last order's amount as a grey hint; nothing is ordered until typed, + tapped or a Use taken), On hand box, and a "Top up 7 kg · Use" chip only when a count is under par. Contract: "A hint is never a value."

**Record** (`record()`): writes the supplier order history (and, if linked, marks that cut-off done in the same transaction). Then says "Order recorded for Fri 4 Dec. Nothing was sent to the supplier." It never touches Orders lines.

**The Orders tick** (`js/prep.js`): only the head chef on their device or a sous chef (`canBrowse()`) can tick. `setOrdered()` writes `{ ordered: true, orderedBy: <name>, orderedAt: now() }` through `W()`; a line made for a function booking (`fn-` id) ticks inside a transaction that checks the booking. Each tick shows a slip "Ordered Milk" with Undo; Undo un-ticks it ("Milk is back on the order list."). Recording a supplier order needs `supplierRead()`: the head chef, or a sous chef with a live PIN session on the staff list. Every write goes through `W()` in `js/prep.js`; a tick from the lazy supplier file would need a new bridge method.

**Roll-over** (`ordRoll()`): "anything not ordered on the last written day rolls onto today's order list by itself, every day until someone ticks it as ordered."

## C. Current contracts (excerpts)

`docs/supplier-workspace.md`:
- "Suggestions show their evidence and require Apply. Repeat previous quantities, show comparable order-day history, flag staff requests through explicit aliases/matches ... No inferred consumption, invented confidence or automatic orders."
- Order rows (3 Nov 2026): "What staff asked for. A tap on Show what staff asked for runs the existing `B().requests()` once (one query of today's unfilled staff order lines). Matched requests list the text, amount, who asked and when, and the matched item. Unmatched requests stay on the Order list. Nothing is ticked off."
- Phone layout: "Staff requests is a chip at the end of the filter row (the same one query on a tap). Once the requests are in it becomes Asked for: with matches the filter switches on and the strip shows above the matched rows."
- "Orders is a flat request list and does not load the supplier catalogue."
- Head chef decision: "a supplier's order is ticked as done only on the order list" (the cut-off done tick). Recording on the supplier page still marks that cut-off done in the same transaction.
- Shared request list, owner's choice C, 9 Nov 2026 (`docs/order-list-options/brief.md`): "The request list does not allocate items to suppliers or prepare an order. Supplier Order placed / Undo changes only its existing cut-off confirmation. **Item completion still means actually ordered.** ... No supplier catalogue or supplier modules load merely to display Orders." "The request and supplier completion records stay independent." The actual workflow: "staff request, chef prepares a separate supplier order, chef orders through the external system."

Action feedback (`docs/action-feedback.md`, The rule), in short: answer in the tap's own frame; confirm in words with the name ("Ordered Milk"); a list tick uses the docket slip with Undo; Record/Save buttons show Saved only once the write resolved; a failure stays red and keeps the work; Undo says "Undone: ..."; colour never alone.

Colour (`docs/colour-coding.md`): orange is action/attention and brand (not every orange word is overdue); green `--done-ink` is complete/saved (a new unsent line must not look completed); red is failure; waiting/not sent is neutral or orange plus words. Orders is a work book (steel surface).

Chef first (`docs/chef-first.md`, owner 2 Dec 2026): fix it where you see it; plain words, nothing technical; upload rather than type; sensible defaults; every quick change named, attributed and undoable; the service rules still win.

## D. Measurements and screenshots (Implemented app)

Implemented app at commit `2b10f6e`, the click-test stand-in for Firebase (`tests/fake/`), signed in as Bo (head chef), synthetic fixture: supplier "Northside Test Foods", 10 catalogue items, 8 open Order lines today. Matched to this supplier: 5 requests on 4 items (Milk 6 L twice, from Ann at 10:40 and 13:00; "Test stock request" 2 kg; Milk bun 2 packs; Lemons 1 box). Unmatched: Cream 2 L, Gloves L 1 box, Eggs 2 trays (no alias), Cling wrap. Fonts: the web fonts are blocked in the stand-in, so fallback fonts; pixel heights are approximate to the real fonts. Screenshots are in `docs/supplier-requests-options/shots/`; described here in words.

| What | 390 x 844 (touch) | 768 x 1024 (touch) | 1280 x 900 | 1920 x 1080 (touch) |
| --- | --- | --- | --- | --- |
| Supplier page on open: complete item rows above the Review bar | 0 (first row starts 522 px; bar at 708 px) | 2 | 1 | 3 |
| After the Staff requests chip: complete rows | 0 (first row 888 px; the strip is 344 px tall, from 500 px) | 0 (strip 209 px) | 0 (strip 209 px) | 1 (strip 209 px) |
| Orders: complete request lines on the opening screen | 5 of 10 (first at 408 px; the cut-off fold and "0 of 10 ordered" above; Add request bar and tab bar below) | 10 of 10 | Not measured | 10 of 10 |

Screens in words:
- **Supplier page, 1920 x 1080, Asked for on:** charcoal top bar; an "Order cut-off · Northside Test Foods ORDER NOW by 15:00 in 1 h" band; suppliers on the left with the cut-off card and last order; the search; filter chips All 10, Below par 0, Asked for 4 (pressed), In this order 0; then a pale orange "Staff asked for" box listing the 5 requests with "Nothing is ticked off here. Others stay on the Order list."; then the table: TEST STOCK 1KG BAG (Par 10 kg, Last bought 2 kg, To order box with "2 kg" grey hint, − and +, "Staff asked for this" in small orange words under the pack), then TEST FULL CREAM MILK 2L (Par 6, No order yet, hint "e.g. 2", order unit bottles). The Review order bar sits at the bottom.
- **Supplier page, 390 px, Asked for on:** the cut-off band, the title, Refresh and Import sales, Supplier order / Manage catalogue, the supplier picker and search, a one-line info "Order by 15:00 today · last order Tue 1 Dec · More", Order history, the filter chips scrolling sideways, then the Staff asked for box filling the rest of the screen (3.5 of 5 requests visible); no item row is visible; the Review bar and tab bar at the bottom.
- **After Record, 1280 px:** a grey line "Order recorded for Fri 4 Dec. Nothing was sent to the supplier." at the top; the supplier shows "Ordered for Fri 4 Dec"; the cut-off card says "An order is marked as placed". The Staff asked for box still lists all 5 requests as open ("Nothing is ticked off here."). The Order list shows "0 of 10 ordered".
- **Orders, 390 px:** the day picker, Delivery received, the Order list notebook header "0 of 10 ordered", "1 cut-off due · Northside Test Foods · by 15:00 · View", then lines with a tick box each: Milk 6 L (Ann 10:40), Milk bun 2 packs, Lemons 1 box, Cream 2 L, Gloves L (cut). Add request bar and tab bar at the bottom.

**Taps today (measured in the stand-in, 390 px):** to see what staff asked for on a supplier: 1 tap (the chip) plus 1 query. To put an asked amount in a box: type it (or + taps where the unit is confirmed). After Record, to tick the matched requests: 1 tap to Orders (tab bar) plus 1 tick per request: 1 + 5 = 6 taps for this fixture, with a scroll at 390 px because the matched lines are not all on the opening screen (only 4 of the 5 were reachable by name in our script without disambiguating the two Milk lines). Each tick gave the slip "Ordered <name>" with Undo.

**Taps after (the proposal's estimate, Not evidenced):** C7: 1 tap ("Mark 5 matched requests ordered") on the supplier page, no trip to Orders. C8: 0 taps to see requests (read on open); 1 tap per item to use the asked amount instead of typing. Lines on a 390 px phone after: Not evidenced (depends on the design; an "Asked 6 L, Ann · Use" line adds height to each matched row).

**Real cases this fixture shows:** two open requests for one item (Milk 6 L twice: the same need twice, or 12 L?); a part order (Milk bun: 2 packs asked, 1 pack typed in our Record); a unit difference (Milk asked as "6 L", the item's order unit is a 2 L bottle); an unmatched request (Eggs: no alias) that must stay on Orders.

**Not evidenced:** how many requests match per real order; how often chefs forget to tick (no data on roll-over of already-ordered requests); live fonts; contrast; any design after the change.

## E. The service rules
(1) the main job of each work page (add a line, tick a line, find a recipe) is one tap from its tab; (2) no new tab, top bar or tab bar button, or pop-up on a service page without the head chef's OK; (3) nothing appears over a list during service unless it stops a mistake; (4) a change that adds taps or takes away visible lines must say why it is worth it: count the taps for the main task and the lines on a 390 px phone, before and after.

## F. Current design contracts (from the service council skill)



### Colour and state checks

| Check | Evidence the council needs |
| --- | --- |
| Surface purpose | Work books, including Orders, use steel; people use sage; current live boards use charcoal; reading and writing stay quiet paper. Check the actual cover, header, edge and interior, not just a palette. |
| State meaning | Local state cues take priority over surface decoration. Attention/pending, confirmed success and failure follow the operational contract. Keep brand/action orange, charcoal Prep Urgent and explicit inclusion/assignment meanings. A sage people surface or green draft assignment is not Saved; neutral upcoming information is not automatically amber. |
| Words and exceptions | Status remains understandable through words, icons, ticks or pressed state without colour. Preserve affected category legends, charts, heat scales, allergen certainty, New/Moved tags, art, celebrations and print. Colour does not establish access or food safety. |
| Real contrast | Measure the rendered foreground and background, including ancestor opacity and light/dark variants: normal text 4.5:1, large text 3:1, meaningful control/state boundaries 3:1 where applicable. Check visible keyboard focus; do not infer a whole-app accessibility pass from token values or screenshots. |
| Relevant states | Show the affected ordinary, selected, disabled, saving/Not sent, Saved, empty and failure states. Distinguish confirmed empty data from a failed read. Exercise acknowledgement, retry and work recovery where affected; list states that do not apply. |
| Service continuity | Measure visible rows, tap targets and main-task tap counts before and after at the relevant widths: 390 px, 768 px and 1920 x 1080 with touch for service pages (a phone, the kitchen tablet, a section screen; confirmed 26 Nov 2026, [device coverage] (`docs/device-coverage.md`)), 1920 x 1080 for Functions (the front of house screen), 1280 px and 1920 x 1080 for admin pages and anything else used on a laptop; say why a width is skipped. Justify lost rows or added taps under the service rules. Keep controls stable through state changes; useful motion respects reduced motion and cannot imply completion or move a live target. |

Round 1 identifies contract risks and the evidence the designs will need. Round 2 records **Contract fit** alongside the reference comparison: **Works**, **Needs work**, **Not evidenced**, or **Not relevant** with a reason, source and evidence for each applicable check. The quick check needs only a short contract-fit note and the relevant evidence. Untested states and contrast remain Not evidenced. Identify the check needed before calling the implementation ready; do not add a review round for missing measurements.

Label measurements as **Preview** or **Implemented app**, with the source commit, role, viewport, fixture and font conditions. A schematic that omits the app header, reminders or full form fields cannot establish delivered density or task cost. Before marking a layout change ready, remeasure the complete implemented app at the relevant widths with its actual shell, full forms, representative data and states. Record any difference from the chosen preview, including extra scrolling, fewer visible lines/groups or added taps. Also walk the flow in the implemented app at those widths with a busy-day fixture and answer the Where it goes questions: a layout can measure well and still be too loud, too crowded or in the wrong place, and this is the one point that sees the real app. Material departures from the approved design return to the head chef under the existing design-choice rules; do not rerun the whole council for routine verification.

Separate a deliberate proposal to change an approved rule from an accidental violation. Name the exact proposed departure and leave it for the head chef's choice. A high preference score or similarity to another app never makes a contract violation acceptable. Recommend a repair or smaller compliant option where possible; keep unresolved failures and missing evidence visible in the recommendation and handoff.

## G. Design references

Use these in both rounds and small-change quick checks (head chef, 9 November 2026). They turn the [seven-app research] (`docs/whole-app-redesign-options/brief.md`) into questions about the kitchen task. Give this section to every reviewer. Select the principles that apply; briefly explain when none do. There is no reward for copying more apps.

| Reference | What the council checks | What to avoid |
| --- | --- | --- |
| Linear | Are the page frame, action placement and names consistent, with the work more prominent than navigation? | Tiny dense controls, keyboard-only paths or a second navigation system |
| Things 3 | Are today's work and upcoming work distinct? Are occasional details tucked away while frequent actions stay visible? | Drag-only actions or hiding the chosen one-tap Urgent, Recipe and On it controls |
| Airbnb | Can the person see a job's time, place, requirements, status and next action together, without hunting through screens? | Decorative cards, photos or duplicated information that displaces useful lines |
| Todoist | Is adding quick, with known defaults visible and editable, usual items easy to find, and extra fields shown when needed? | Guessing a section, unit or quantity from ambiguous text, or hiding required inputs |
| Flighty | Is what matters now and next clear, with real times, deadlines and status from data the person may already read? | New listeners or polling just for the look, distracting movement or stale status presented as live |
| Duolingo | Does each tap answer immediately and truthfully? Does progress show real completed work, with a clear next step and recovery? | Points, streaks or decorative rewards without a kitchen job; showing Saved before acknowledgement |
| Headspace | Are labels calm, short and understandable to a new starter, with one name for each thing and words on actions? | Vague reassurance, unexplained icons or onboarding interruptions during service |

The UI and UX designer also uses these apps for the look (head chef, 1 December 2026): rich, calm and simple, with depth used sparingly, never flat and never loud. Depth and effects stay inside the approved tokens and patterns below. The service rules, current feature contracts and the head chef's later choices take priority over the research and its early recommendations. Keep the book's approved colours, notebook style, handwritten line words and functionality. Use existing [design patterns] (`docs/design-patterns.md`), [action feedback] (`docs/action-feedback.md`) and [loading and motion] (`docs/loading-motion.md`). Approved celebrations, Saved/New stamps and useful motion remain; motion must respect reduced motion and never delay an action or shift a live list. Keep current access, draft recovery and read-budget rules.

For each relevant principle, record the concrete benefit, evidence and trade-off in the feature brief. Round 2 uses a small comparison table: principle, then one column per design marked **Works**, **Needs work** or **Not evidenced**, with a short reason. Explain rejected ideas or **Not relevant** together where helpful. Cite measured taps/visible lines, screenshots or exercised states; a still image cannot prove speed, save feedback or recovery. The quick check needs only a short reference-fit note, not another review round. Rank kitchen value and the evidence above resemblance to an app.

## H. Try to break it

The existing **Skeptic** is the adversarial reviewer in both rounds. Keep the challenge to whether the feature is worth building, then try to disprove its claims of being clear, quick and reliable. The **Keeper** checks the technical failure, recovery and verification implications. No new reviewer or full review round is added. Criticism must name a plausible failure and its consequences; do not invent faults, reject everything automatically or prescribe more prompts without evidence.

Consider the applicable families below and prioritise the most consequential realistic cases. Report up to three leading scenarios per review, with more detail in the existing brief only when needed. A quick check does this within its self-review; fixes keep their existing exemption and regression-test rules.

| Failure family | Challenge |
| --- | --- |
| Confusion and accidental action | Can a rushed person choose the wrong day, item or unit, miss the next action, or confuse Back/Cancel with saving or deleting? Try long labels and unfamiliar roles. |
| Repetition and delayed answers | What happens after double taps, repeated Save, retry or Undo while an answer is delayed? Can work be duplicated, removed twice or overwritten by a late response? |
| Failed reads and writes | With no signal, a held write or refusal, does the page preserve work and show the right pending/failure state? Can an empty cache look like confirmed empty data or a pending write look Saved? |
| Interruption and handover | What happens on Back, closing a sheet, navigation, reload/update or daily lock while work is unsent? Does same-person recovery retain the right draft, and does handover prevent the next person inheriting it or its authority? |
| Time boundaries | For time-based features, check just before, at and after the relevant Queensland midnight, deadline and recurrence boundaries, separately from the 04:00 device unlock. Do accepted work and saved anchors survive rollover, and are required records ready before actions become usable? Use the feature's current contract; do not assume every feature changes day together. |
| Access and conflicting state | Can a wrong role read or write, a stale session retain authority, or two writers silently lose each other's work? Check current role/device, draft-versus-saved and version contracts; hidden controls alone do not prove enforcement. |
| Misleading presentation | Could colour, motion, disabled controls or hidden feedback imply success, availability or food safety that is not established? Can the task and recovery still be understood without colour or a mouse? |

Round 1 records risks and the evidence needed to test them. Round 2 exercises supported interactions in isolated previews or existing test fixtures where possible, including new failure paths in a proposed mix. Use synthetic data; this review does not authorise disruptive production tests, real staff identities, operational writes or notifications. If a preview cannot exercise a case, say so and name the smallest later check. A source review or mock is not proof of live behaviour or server enforcement.

Record **Break-it findings** in the existing brief: scenario and role/state, expected result, observed result or hypothesis, impact, evidence location and environment, smallest repair or verification needed, and disposition. Label evidence **Reproduced**, **Checked in [named fixture]**, **Risk / Not evidenced**, or **Not applicable** with a reason. Checked means only the stated case and environment passed. Keep security reproduction and authority-bypass details in the existing private evidence record; the public brief contains only a non-sensitive outcome, fix and verification summary.

The lead reconciles findings before recommending: say what was fixed and checked, what still needs verification before readiness, and what is deferred with a reason. A preference score or majority vote does not resolve a demonstrated failure. Keep unresolved access, data-loss or service-blocking failures prominent; change the recommendation or name the required repair. A hypothetical concern remains a risk, not a claimed defect. If no actionable issue was found, state the reviewed scope and limits instead of claiming the design cannot break.

## I. Where it goes, and how loud (the council's questions)

Head chef, 26 November 2026 (`docs/head-chef-decisions.md`). Changes were being reworked after a bit of use: too loud, too crowded, or in the wrong place (a line where a sheet was needed, a sheet where a line would do). The council now has a UI and UX designer for this, and every change people will see answers these questions. The rule is [Where it goes, and how loud it is] (`docs/design-patterns.md`); the real cases it comes from are in [design misses] (`docs/design-misses.md`). A quick check answers them itself; round 2 gets them from the design frame and the UX designer.

| Question | What the council checks |
| --- | --- |
| Placement | For each new piece: inline, fold, sheet or modal, or its own page? Why that one, and not the one above or below it? A sheet or pop-up on a service page is a request for the head chef's OK (service rule 2): say so in the recommendation. |
| Loudness | What is the loudest thing on the screen, and what does missing it cost: a mistake, a deadline, or nothing? Loud has to earn its place by that cost. Too quiet is a miss as much as too loud. |
| Crowding | Is any fact shown twice? Does an empty or rarely used piece take room on the everyday path? What does the opening screen of a 390 px phone show on the busiest day (a long list, a band, a due cut-off)? |
| Devices | A phone (390 px, personal), the kitchen tablet (768 px), the five section screens (21 to 24 inch, touch, one in every section, everyone's main work screen all shift, read from the bench; 1920 x 1080 at 100 %, touch and a mouse, read 26 Nov 2026), the front of house screen for Functions (1920 x 1080), and for admin the head chef's computer (1920 x 1080, mouse) and a laptop (1280 px), as in [device coverage] (`docs/device-coverage.md`): is it the same flow, with the room used to show more, not to move a main job? Can the section screen be read from where the cook stands? Which widths were measured, as Preview or Implemented app? |
| Fiftieth use | The first use is not the test. After a week of service, what gets in the way: an extra tap, a prompt, a band that never clears, a loud thing that is usually nothing? |

Judge from the evidence. This is role-based analysis, not research with staff: say so, and do not claim a feel the council did not see in the implemented app.

### The rule (docs/design-patterns.md, Where it goes, and how loud it is)

**Head chef, 26 November 2026.** Several changes were reworked after a bit of use: too loud, too crowded, or in the wrong place ([the cases] (`docs/design-misses.md`)). This adds no class and no colour. It says which existing piece to reach for, and the service council answers it for every change people will see (`.claude/skills/service-council/SKILL.md`, Where it goes).

- **Inline is the start.** The main job of a work page is on the page, one tap from its tab (service rule 1). A new piece goes inline first and moves only for a reason below.
- **A fold** (`.tm-fold`, `.o-cut-fold`): detail a cook wants sometimes, not at every glance. The closed line still says what is inside and anything that needs action. Never fold what stops a mistake. A card that already holds the whole thing has no second copy behind a fold (On today, 10 Nov 2026).
- **A bottom sheet, a centred modal from 768 px** (`.nt-wrap`, `ModalFrame()`, `.ux-picker`): a side task with its own choices, or a form, that the cook finishes or cancels and then lands on the same list; or a long list of choices. On a service page a new sheet or pop-up needs the head chef's OK (service rule 2) and does not open over a list unless it stops a mistake (rule 3). A council recommendation for one is that request.
- **Its own page** (a route in CLAUDE.md, Routes): a task with more state than one screen holds, that a person leaves and comes back to, that needs Back and a link, or that is admin work.
- **Loud is for a consequence.** The loudest thing on a screen is what costs a mistake or a missed deadline if it is missed (the amber Too few band, a due cut-off). Everything else is quiet paper and words, while approved celebrations, the mascot, Saved and New stamps, brand orange and the colour contracts keep their own rules. Red stays for a failed Save. Too quiet is a miss as well: the Too few warning was made louder on 16 Nov 2026. Colour meanings stay in [colour-coding.md] (`docs/colour-coding.md`) and [surface-colours.md] (`docs/surface-colours.md`).
- **Say it once.** A fact appears once on a card. A board with nothing on it hides (the empty current-break board). A choice most days never need is off the everyday path (a hidden shift).
- **Check the opening screen on the busiest day** at 390 px: a long list, the functions strip, a due cut-off. If the work is pushed down to one line, slim the band, not the work (Prep, 19 Nov 2026).


### Design misses (docs/design-misses.md), each a change the head chef had to rework; the case and the question it leads to

- 5 Nov 2026, I'm on it button: Option A: on every phone below 480 px the actions sit below the words. Question: With the new control added, how wide are the words at 390 px, and at Extra large text?
- 9 Nov 2026, mobile Operandio clock: The ring keeps one small footprint through start, running and completion. Question: Does a change of state keep the control's footprint on a phone?
- 9 Nov 2026, Today's team planner: C, Person worksheet, keeping the weekly planner, one Save and the break board. Question: Has the planner been judged with a whole real day on it, not a short one?
- 9 Nov 2026, desktop Home: Matching columns and spacing, quiet-day prep and upcoming items compact below current work. Question: Was the page looked at at 1280 px as well as on the phone?
- 9 Nov 2026, the empty break board: Hide a checked, empty current plan; keep loading, error and unknown states. Question: What does it show when there is nothing, and is it hidden only when confirmed empty?
- 9 Nov 2026, a close × for non-touch screens: A small × on non-touch screens, reusing the panel's own Cancel action. Question: Can a person with a mouse or keyboard close it, not only a thumb?
- 10 Nov 2026, On today on Home: C, a section board: each name once, each shift's hours once, no second copy behind a fold. Question: Is any fact shown twice, including behind a fold?
- 13 Nov 2026, the update band: No band when an update is found by itself. Taps for it go from 1 to 0. Question: Does a notice sit over the page during service, and does the cook have to act on it?
- 15 Nov 2026, a shift like Smoker: B repaired: the shift stays set up but is hidden until someone is on it, then offered as "+ Smoker". Question: Is a choice most days never need sitting on the everyday path?
- 15 and 16 Nov 2026, the Too few warning: An amber band in the Save dock with the fact first and Accept for the day. Red stays for a failed Save. Question: Does how loud it is match what missing it costs? Too quiet is a miss as much as too loud.
- 15 Nov 2026, swipe to close: A full-width grip strip, and a pull on the body closes when it is already at the top. Question: Does the gesture work where a thumb actually lands?
- 16 Nov 2026, transfer cards: The grid is held to the notebook and long words and amounts wrap. Question: Do long amounts and titles fit at 390 px and at enlarged text?
- 16 Nov 2026, the phone's Home button on the kitchen tablet: The installed app focuses the open book instead of reloading it. Question: Does a control on the shared tablet behave as it does on the phone?
- 16 Nov 2026, On break now on short phones: The board sits first on every phone below 720 px, above the notebook title. 320 px phones stay short, as noted in the PR. Question: Does the bar cover the content on the shortest phone, not only on the head chef's?
- 19 Nov 2026, Prep's opening screen: The slim functions strip, and Prep keeps your place. Question: What does the opening screen show on the busiest day?
- 19 Nov 2026, Guide previews: Previews play on hover with a mouse; a phone or tablet gets still images. Question: Does an idea that suits a mouse (hover, motion) still make sense on touch?
- 19 Nov 2026, the People page: One row a person (118 px), Change opens them in place. Taps go from 3 to 4. Question: With a full roster, how many people are on the first screen at each width?
- 22 and 23 Nov 2026, the opening-screen batch: Per pull request: the review beside the daily total, one row of Prep tools, shorter gaps, routine Functions folded on Orders, Booking contact as one Add or Edit row, priorities first. One cost is stated: three Wastage entries fully visible, down from four (788). Question: Where is the main job on the opening screen at each width, in pixels or complete rows? Is anything routine or optional ahead of it?

## J. Chef first

Owner, 2 December 2026 ([chef first] (`docs/chef-first.md`)). The head chefs are not technical and are about to use the book for the first time. Every round and every quick check answers these two first, before Where it goes. They are part of the existing rounds, not an extra round or another agent. Give them to every reviewer.

| Question | What the council checks |
| --- | --- |
| Fix where you see it | If a chef spots this is wrong or out of date on a service page, can they fix it from there, in their role, without the admin panel? If the design sends them elsewhere, say why. A quiet Change on the line, opening the page's existing editor, comes before a new sheet (service rule 2 still holds). |
| Plain words | Would a head chef who has never used the book understand every word without asking? Is anything technical showing (IDs, field names, error codes, sync, cache, permission)? Could they upload what they already have instead of typing it? Does it work with sensible defaults before anything is set? |

A design that fails either one says so in the recommendation. A new place found that fails Fix where you see it goes in the list in `docs/chef-first.md`.

