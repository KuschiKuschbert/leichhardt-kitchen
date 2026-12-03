# Supplier requests: round 2, as given

3 December 2026. One fresh UI and UX designer wrote the frame before anything was drawn. Seven fresh scorers then read the same packet, the frame and designs A, B and C with their previews. Each was a separate Claude Code session on the `opus` model reading only the files named in its prompt (see the brief, How the council ran). Answers are copied as given.

## The design frame (UI and UX designer)

## Design frame, round 2: the asked amount on the supplier row

**1. Must stay visible (390 px, no tap, busiest day)**
- The due cut-off band. It is there today and it earns its place.
- The supplier and the search.
- At least one complete item row above the Review bar. Today there are none (first row at 522 px). After the strip there are still none (888 px). That is the bar every design has to clear.
- On each matched row, the asked amount in plain words, inside the row's own height where it can be.
- A failed or offline read says so. It never shows as "no requests".

**2. Loudness budget**
Nothing in this feature earns loud. Missing an asked amount costs a short order, but the request rolls over the next day, so nothing is lost for good. The cut-off band stays the loudest thing on the screen.
- The asked line is quiet ink, with orange only on Use.
- The read-failed state is the one piece that must never be too quiet. A silent empty list lets a chef order without the requests.

**3. Devices**
- **Phone:** the row line only. The request detail goes on the row or into a fold, never a strip above the rows.
- **Tablet:** the same. Use the extra room to show 2 or more complete rows, not a wider strip.
- **Section screen:** not evidenced as somewhere a chef places supplier orders. If it is used, the asked amount and Use read from the bench as row text.
- **Laptop:** who asked and when can sit beside the amount on the row. Nothing new opens.

**4. Placements**
- **Asked amount and Use**
  - Inline on the row: says it once and reads at a glance, but adds height per row (not measured).
  - In the row's Details: no height cost, but costs a tap and hides the main fact.
- **The strip**
  - Unmatched requests only, inline: each fact once, though still about 1 to 4 lines on top.
  - A fold with a count, "3 not linked · Show": the slimmest, but Eggs is easy to miss.
  - Removed, with unmatched requests left on Orders: the cleanest page, but nothing here says Eggs exists.
- **After Record**
  - Nothing: the quietest, and the chef relies on Orders.
  - One line, "5 staff requests still open · Orders": adds one line and needs to say when the list was read.
  - A sheet listing each request: a new pop-up, which needs the head chef's OK. Not recommended.
- **Unit mismatch (6 L asked, 2 L bottles)**
  - Hide Use and show the words only.
  - A Use that shows the units, "6 L → 3 bottles?": not evidenced as safe.

**5. Fiftieth use**
- The same Milk request seen on every open until someone ticks it on Orders. It shows on the row.
- Two Milk lines (6 L twice) giving two asked amounts on one row.
- A "still open" line after Record that is never 0 because ticking lives elsewhere.

**Not evidenced:** row heights after the change, real fonts, contrast, how often requests match on a real order, and whether the supplier page counts as a service page for rule 2. I treated it as one.

# The seven scorers

## The cook mid-service

**Are they structurally different?** Yes. Each one reads the requests at a different time (on the chip, on open, at Review), puts the unmatched requests in a different place, and does something different after Record (nothing, a line, or a tick). C is the only one that writes to my Orders lines, so it's a different kind of design, not a different look.

**What I see as the cook.** I add requests on Orders, and none of the three changes that. Orders at 390 px still shows 5 complete lines, so adding a line is still 1 tap from the tab. What matters to me is whether my request gets ordered and whether the tick on Orders stays true.

**Ranking (scores out of 10, 10 best)**

1. **B, 7/10.** Strength: no chip and nothing above the rows. The first row starts at 522 px, the same as today. Weakness: there's still 0 complete rows at 390 px. Also, the "still open (read 14:02)" line sits above a peach card saying "An order is marked as placed", so it's two states in one glance.
2. **A, 6/10.** Strength: "Not on this list: Eggs..." is named in plain words, where a chef can't miss it. Weakness: the chip tap stays, and the first row drops to 576 px.
3. **C, 4/10.** Strength: it says a part order honestly ("Ordering 1 pack, less than asked"). Weakness: it writes my ticks from another page, which departs from choice C. It saves 0 taps in this fixture (6 either way), and the Review list runs past the fold at 390 px.

**Take or reject**

- **Take A's named unmatched line.** Plain words, fix it where you see it. B's fold "4 not on this list · Show" hides Eggs.
- **Take B's read on open with no chip.** One tap fewer for the main job. It costs reads, so raise the read budget with the reason.
- **Take C's part-order wording, reject its tick.** "Item completion still means actually ordered." A wrong Ordered is worse than 5 taps.

**Blend.** B's rows with A's unmatched line in place of the fold beats B alone. It costs about one line (roughly 40 px) above the rows, so word it short. Adding C's tick back in would undo round 1's cut.

**Not evidenced (needed before release):**
- the failed read shown as "Could not read", never as "none"
- Use with the 2 L unit rule
- the Use chip looks under 44 px tall
- a second chef ticking while the page is open
- real fonts

**Contract fit:** A and B fit. C is a proposed change to choice C, which is the head chef's call, not a defect.

**Recommendation:** Build B with A's unmatched line. Main downside: a read on every supplier open, even when nothing matches.

## The head chef

**Head chef review: staff requests on the supplier order**

**Do they differ structurally?** Yes. A and B differ in when the requests are read (on the chip, or when the supplier opens) and where unmatched requests go (a named line, or a fold). C is a different workflow: it ticks Orders lines from Review, which departs from my 9 Nov choice C. That makes C a rule change, not a design detail.

**The real problem.** A chef ordering forgets what staff asked for. That happens a few times a week, chefs only. If we don't build it, requests roll over and nothing is lost. Tick-closing stays 6 taps in every design, so the value is only the amount on the row plus Use. Build it small.

**Ranking (scores out of 10, 10 best)**

1. **B, 7/10.** It shows requests with no tap and nothing above the rows. Weakness: the fold "4 staff requests are not on this list · Show" hides Eggs. It also adds a read on every open, which needs the read budget raised.
2. **A, 6/10.** It is cheapest: no new reads. Its plain line "Not on this list: Cream 2 L…" is the best unmatched wording. Weakness: the chef still has to remember to tap the chip, and on a phone it pushes the first row down to 576 px.
3. **C, 3/10.** It writes to Orders lines and breaks choice C, and it saves no taps in the fixture. It also contradicts itself: there is a tick box next to "Tick it on the Order list when you record".

**Take or reject**
- **Take A's named line** for unmatched requests: say it once, in plain words.
- **Take B's read on open:** the main fact shouldn't sit behind a tap. Reject B's second read after Record, because it costs reads for a count that can still be stale.
- **Reject C's ticks.** A hint is never a value.

**Blend:** B with A's line beats either one alone. Adding C only brings back the write conflict.

**Chef first: fails.** Eggs still needs an alias typed in Manage catalogue, and no design fixes that. The capitals "TEST FULL CREAM MILK 2L", "Delivery: 2026-12-04" and "An order is marked as placed" next to "Nothing was sent" are still there.

**Contract fit:** A and B fit. C needs my OK to change choice C.

**Not evidenced, to check in the complete app:**
- How the page looks when the read fails or there is no signal.
- Use on the Milk row with its unit difference.
- Real fonts.
- Matched rows grow about 60 px at 768, losing one row above the Review bar.
- Real match rates.

**Recommendation:** build B, using A's named unmatched line instead of the fold, and without the after-Record read. **Main downside:** a read on every supplier open, whether or not anything matches.

## The skeptic

**Skeptic review: supplier requests, round 2**

**Are the designs really different?** Yes. A, B and C differ in when the requests are read (on the chip, on open, on open), in whether anything is written to Orders (no, no, yes) and in where the unmatched requests go. That is more than a change of look.

**Should it be built at all?** Mostly no. Today the strip already lists every asked amount. What this adds is three Use taps instead of typing three numbers, once per supplier order, by a chef. In this fixture every design still takes 6 taps to close the requests. The cost is real: at 390 px a matched row grows from 260 to 277 px, and at 768 px from 150 to about 211 px, so complete rows drop from 2 to 1. Something can be taken away instead: delete the strip, put the amount on the row, and add nothing else.

**Ranked, scores out of 10 (10 is best):**
1. **A, 6/10.** Strength: no new reads and no writes, so it fits the documented "read on a tap" contract. Weakness: the "Not on this list" line pushes the first row from 522 to 576 px. Take its row line (principle: say it once). Reject the line above the rows; fold it instead (nothing over the list).
2. **B, 5/10.** Strength: 0 taps to see the requests. Weakness: it reads on every supplier open, even when nothing matches, and the read budget has to be raised. Take the "still open (read 14:02)" line, because it shows its evidence. Reject the read on open for now: that is a change to the contract, not a fix.
3. **C, 3/10.** Strength: you compare asked against ordered before Record. Weakness: it departs from choice C ("Item completion still means actually ordered") and saves no taps here. Its tick box is also worded "Tick it on the Order list", which contradicts itself. Reject the ticks. Keep only the words for a part order ("less than asked").

**Would a blend beat A?** No. B's read plus C's ticks gives you both the extra reads and the contract departure. A plus B's line needs the read after Record, which is B's cost again. The only cheap mix is A with the unmatched line folded.

**Try to break it**
1. **Double order from roll-over (all three).**
   - Role and state: chef taps Use on Milk bun 2 and records, but nobody ticks the request on Orders. Next day it rolls over.
   - Expected: no second order of the same packs.
   - Hypothesis: the row offers Use again and the chef orders twice.
   - Impact: over-order.
   - Evidence: Risk / Not evidenced. "Latest 2 kg · 3 Dec" sits nearby, which may help.
   - Repair: hide Use when the item's last order is newer than the request.
2. **Failed read on open (B and C).**
   - Role and state: chef opens a supplier with no signal.
   - Expected: "Could not read staff requests · Try again".
   - Hypothesis: the row lines are simply missing, which looks the same as "no requests".
   - Impact: the order goes out short.
   - Evidence: Risk / Not evidenced.
   - Repair: a click test with the read failed.
3. **Stale count after Record (B).**
   - Role and state: chef records while offline after another chef has ticked on Orders.
   - Expected: the "still open" line reads only from a fresh server answer.
   - Hypothesis: the line shows 5 from the saved copy.
   - Impact: wrong count.
   - Evidence: Risk / Not evidenced.
   - Repair: put the read through `lkServerUp()`.

**Contract fit:** A fits. B is a proposed contract change that needs the read budget raised. C is a departure that is the head chef's call. Before release, all three need checks in the real app: real fonts, a role walk, and the failed-read test.

**Recommendation:** A, with the unmatched line folded and Use gated on the last order. Main downside: one chip tap remains, and nothing closes the requests on Orders.

## The new starter

**New starter review: staff requests on the supplier order**

**Are they structurally different?** Yes. They differ in when the requests are read, where unmatched requests go and whether Orders gets written. A and B are close in what you see. C is a different workflow because it writes ticks.

**Ranking (scores out of 10, 10 best):**

1. **B, 7/10.** Strength: the requests are just there, no chip to find, and "read 14:02" tells me when the list was read. Weakness: the after-Record screen speaks three ways. The grey box says "still open", the green chip says "✓ Ordered for Fri 4 Dec" and the orange card says "An order is marked as placed". To me the green tick reads as "all done". The fold below the list is easy to miss.
2. **A, 6/10.** Strength: "Not on this list: Eggs ... They stay on the Order list" is the plainest sentence in the study. Weakness: I have to know the "Asked for" chip exists, or I never see the requests.
3. **C, 4/10.** Strength: the 1280 message "Ticked on the Order list: Test stock request, Lemons. Undo" says what happened, by name. Weakness: on the 390 Review, the box sits beside "Tick it on the Order list when you record". Do I tick it here or there? I could get it wrong and not notice.

**Take or reject, one part each:**
- **From A, take** the unmatched sentence and put it in B's fold title. Principle: plain words, one name per thing.
- **From B, take** the read time. Principle: a cached answer is not "nothing there".
- **From C, reject** the tick boxes. They are a departure from choice C ("item completion means actually ordered") and the head chef has to decide that. Take only its "Still open there: Milk bun (1 of 2 packs)" wording.

**Blend all three?** B plus A's wording plus C's "still open" words would beat B alone, at no extra reads or taps. Adding C's ticks would bring back the confusion and the rule departure.

**Not evidenced:**
- No preview shows a failed read.
- "Use 2 kg" fills a box that already shows a grey "2 kg" hint, and nothing shows the filled state is different.
- Before release, every state needs a click test without colour: pending, filled, saved and failed.

**Contract fit:** A and B fit. C needs the head chef's OK.

**Recommendation:** B, with A's unmatched sentence and C's "still open" wording, and the green chip renamed so it doesn't read as done. **Main downside:** a query every time a supplier opens, even when nothing matches.

## The keeper

I've read the packet, the brief and the previews. Here is my review as the keeper.

**Do they differ in structure?** Yes. The three designs differ in when the requests are read (A on the chip, B and C when the page opens), where the unmatched requests go (a line, a fold, the Review screen) and whether this page writes to Orders (only C does). The row line is the same in all three.

**Ranking** (out of 10, where 10 is best)
1. **B, 8.** Strength: no tap to see requests, no strip, no writes, and the first row stays at 522 px. Weakness: a read every time the page opens, plus a second read after Record that does not have to happen. The fold also makes it easy to miss Eggs.
2. **A, 6.** Strength: reads cost the same as today and nothing new can break. Weakness: the first row drops to 576 px and the chip tap is still needed, so the fact staff asked for something is hidden until the tap.
3. **C, 4.** Strength: it compares asked and ordered honestly before Record. Weakness: it needs a new write bridge, `fn-` transactions, Undo for several writes at once, a rules walk for every role, and a change to choice C. In this fixture it saves 0 taps.

**Take or reject**
- **A:** take its line that names the unmatched requests. Principle: a fold never hides something that stops a mistake.
- **B:** take reading on open, but only if it reuses `M.requestsDay` for the whole visit. Drop the second read after Record, because "still open" can come from the list already held. Principle: no reads in a loop. Also replace "read 14:02" with plain words.
- **C:** reject the writes. Principle: one place for one job; "item completion still means actually ordered". The Review screen copy ("Tick it on the Order list when you record") is also muddled.

**Blend:** B with A's unmatched line beats B alone, and it costs one line of height. Adding C's ticks would bring back every write risk that round 1 cut, for no tap saved, so that would be worse.

**Break-it**
- **Read failed or cached in the cool room:** the rows show no "Asked" and the chef under-orders. Fix: go through `lkServerUp()` and show "Couldn't check staff requests · Try again". This needs a click test with the read failed. It is Not evidenced in any preview.
- **Switching suppliers:** if every supplier tap queries again, one ordering session reads about 10 times as much. This needs a `tests/read-budget.test.js` check, raised once with the reason.
- **C, two writers:** a chef ticks on Orders while Review is open. C's batch could overwrite their `orderedBy`. Only the rules emulator plus a second-writer test would show it. A mock cannot.

**Contract fit:** B works, with reads Needs work. A works. C Needs work: it departs from choice C, which is the head chef's call. Before release: remeasure the real app at 390, 768 and 1920, check contrast, and run the failed-read state.

**Recommendation:** B, without the read after Record, plus A's unmatched line. Main downside: about one read per open request every time the page opens, even when nothing matches.

## The kitchen screen designer

**Kitchen screen designer review: supplier requests, designs A, B and C**

**Structural difference.** The three designs really are different: each reads the requests at a different time, puts the unmatched ones somewhere else, and does something different after Record. They share one row piece, so the row itself looks the same in all three. The real choice is about reading and writing, not about the look.

**Ranking (score out of 10, 10 best)**

1. **B: 7/10.** Strength: nothing above the rows. The first row stays at 522 px, and there is no chip tap before you see what staff asked for. Weakness: at 390 px no complete row shows above the Review bar, in every design and today. The fold for the 4 unmatched requests sits below the list, where nobody will see Eggs.
2. **A: 5/10.** Strength: it reads only on the chip, so reads stay as today. Weakness: the unmatched line pushes the first row to 576 px, and you still need a tap to see requests.
3. **C: 4/10.** Strength: you compare asked and ordered at the moment you decide. Weakness: it writes to Orders, which departs from choice C. Its own words "Tick it on the Order list" sit next to a tick box. It saves no taps in this fixture (6 = 6).

**Take or reject**

- **A, reject** the unmatched strip above the rows. Principle: quiet paper, the cut-off band stays the loudest thing.
- **B, take** the "still open (read 14:02)" line. Principle: honest feedback that says when it was read.
- **C, take** the plain part-order words ("Ordering 1 pack, less than asked"). **Reject** the tick boxes. Principle: "item completion means actually ordered".

**Blend.** B's row and after-Record line plus C's part-order words, shown only as words at Review, makes one coherent flow. Adding C's ticks would put two places for one job, which the rule forbids. A's strip would compete with B's fold for the same unmatched requests. The blend I'd build is B plus C's words, no ticks.

**Contract fit**

- **Words, not colour alone: Works.**
- **Row heights and tap counts: Needs work.**
  - The matched row is 277 px at 390, up from 260.
  - The "Use 2 kg" button looks about 36 px tall, under 44.
  - The grey "2 kg" hint repeats beside Use, so the hint can read as a value.
- **Not evidenced:** contrast of the dashed orange Use, dark mode, keyboard focus, real fonts, the failed-read state and 1920 touch use.

**Before release:** a click test with the read failed, contrast measured, a 44 px Use, and a check for a stale count.

**Recommendation:** B with C's part-order words. Main downside: it reads on every supplier open, so the read budget goes up when nothing matches.

## The UI and UX designer

Here's my UI and UX review of the three supplier request designs. It is role-based analysis of the Preview screenshots, not research with staff.

**Do they differ in structure?** Yes. They read the requests at different times, put unmatched requests in different places, and A and B never write to Orders while C does. The row itself looks the same in all three: the "Asked" line sits under the row grid, away from the To order box. At 1920 the orange Use button sits on the left and the box on the right, so the eye has to cross the row. A matched row grows from 151 to 193 px.

**Ranking** (score out of 10, 10 best):

1. **B, 7.** Strength: nothing to tap and nothing above the rows. The after-Record line sits in the existing recorded banner and says when it was read (Flighty: real status). Weakness: the fold sits below the list, so Eggs is easy to miss. It also reads on every open.
2. **A, 6.** Strength: the unmatched line names every request in plain words (Headspace). Weakness: it still needs the chip tap, and the line pushes the first row down to 576 px.
3. **C, 4.** Strength: it names unmatched requests at Review, where the decision is made. Weakness: the ticks depart from the owner's choice C for Orders. That is a proposed change for the head chef, not an accident. The copy reads "Tick it on the Order list" next to a tick box, which contradicts itself. Part orders are flagged in bold orange-red while the box is off, which is loud for nothing to act on.

**What to take or reject**
- **A:** take the named list of unmatched items. Reject keeping the chip.
- **B:** take reading on open and the dated line. Reject the fold below the list.
- **C:** take "Not on this list" at Review. Reject the ticks: say it once, on Orders.

**Blend all three?** No. A's read on the chip and B's read on open can't both apply, and C's ticks break choice C. A B base with C's Review naming does beat B alone, and it costs no room in the list.

**Contract fit:** Needs work. The frame asks for at least one complete row at 390, and all three show none. Contrast, the failed-read state, undo and live timing are Not evidenced. Before release, check in the implemented app at 390, 768 and 1920 with touch, with the read failing.

**Recommendation:** B, with unmatched requests named at Review and Asked/Use moved under the To order column. Main downside: it spends reads on every supplier open, even when nothing matches, so `tests/read-budget.test.js` has to be raised with the reason.

