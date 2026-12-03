# Supplier requests: round 1 reviews, as given

3 December 2026. Five fresh reviewers, each a separate Claude Code session on the `opus` model, started at the same time with the same [packet](round-1-packet.md) and their own brief from `.claude/skills/service-council/reviewers.md`. None was given the lead's view. This session had no Agent tool, so each reviewer ran as its own cloud session reading only the packet and the screenshots (see the brief, How the council ran). Their answers are copied as given, headings and all.

## The cook mid-service

**Verdict: Build smaller.** Put the asked amount on the supplier row. Leave out the bulk tick.

**Reasons (I'm the cook at 19:30):**
1. **My job doesn't change.** Adding and reading a line on Orders stays one tap from the tab. Only chefs open the supplier page. What does reach me is the tick on my request, and a wrong "Ordered" is the worst result. I stop chasing it and the milk isn't there on Saturday.
2. **The fixture already shows wrong ticks.** Milk bun was asked as 2 packs and recorded as 1. Milk 6 L was asked for twice, and nobody knows if that means 6 L or 12 L. Milk was asked in litres but is ordered in 2 L bottles. One "Mark 5 ordered" button would mark every one of those done.
3. **The phone is already full** (Implemented app, 390 px). The Staff asked for box leaves 0 item rows on the opening screen. An extra line on every matched row makes that worse, and nobody has measured it after the change.

**The one change:** after Record, tick a request only when the amount ordered covers what was asked, one row at a time and named on screen. Part orders, doubled requests and unit mismatches stay on Orders by name. Replace the strip with "Asked 6 L, Ann · Use" on the row itself.

**Contract fit: Needs work.** C7 goes against owner's choice C: "Item completion still means actually ordered" and "The request and supplier completion records stay independent". That is a proposed change to an approved rule, so it's the head chef's call, not something to slip in.

## The head chef

**Verdict: Build smaller.** Build C8 (the asked amount on the row). Don't build C7's bulk tick.

**Reasons**

1. **The problem is small and not measured.** Ticking on Orders costs about 6 taps per supplier order, and only a chef does it. How many requests match on a real order is not evidenced. How often chefs forget to tick is not evidenced either. If we skip C7, a forgotten tick rolls over and someone ticks it later. Nothing breaks.
2. **The bulk tick would mark requests ordered that weren't.** The fixture shows the traps:
   - Milk bun: 2 packs asked, 1 pack ordered.
   - Milk: 6 L asked twice, but it comes in 2 L bottles.

   If the bulk tick marks those ordered, Ann thinks her request is coming. The earlier council said "no bulk tick" too.
3. **C8 does the useful part cheaply.** Use is one tap and fills nothing by itself, so "A hint is never a value" holds. But at 390 px the page already opens with 0 complete rows, and the strip is 344 px tall. If the row carries the asked amount, the strip has to shrink or the page gets more crowded.

**The one change:** after Record order placed, show one quiet line: "5 staff requests still open · Orders". No ticks. Then cut the strip down to unmatched requests only, so each fact is said once.

**Chef first:** this fails Fix where you see it. Eggs stays unmatched, and the only fix is a new name in Manage catalogue. Add a "Same as..." link on the unmatched line. Replace "matched" with plain words.

**Contract fit: Needs work.** C7 would change the owner's choice C: an Orders tick means the item was actually ordered, and requests and supplier orders stay separate. That is the head chef's call, not a detail. C8's opening screen at 390 px after the change: Not evidenced.

## The skeptic

**Verdict: Build smaller.** Build C8 only. Don't build the C7 bulk tick.

**Reasons**
1. **The bulk tick goes against the owner's choice C (9 Nov).** That choice says "Item completion still means actually ordered" and the two records "stay independent". So C7 is a change to an approved rule, not just a new design, and it needs the owner's decision. In the earlier council, 4 of 5 reviewers said no bulk tick.
2. **The need is Not evidenced.** We have no data on forgotten ticks or how many requests match a real order. Orders already ticks with a slip and Undo, and roll-over brings back anything left unticked. Today it costs 6 taps, once per supplier order, by a chef.
3. **The strip already costs the phone everything.** At 390 px it leaves 0 complete item rows on screen (Implemented app). Reading on every open spends reads for nothing on visits with no matches.

**One change:** replace the strip with one line on the matched row: "Asked 6 L, Ann". Offer Use only when the asked unit is the order unit.

**Contract fit: Needs work.** C8 fits "a hint is never a value". C7 breaks choice C.

**Break-it**
- **Unit mismatch.** Head chef taps Use on Milk. "6" goes in a box counted in 2 L bottles, so 12 L gets ordered. This is a hypothesis from the fixture. Fix: no Use when the units differ.
- **Part order.** Milk bun asked 2, 1 recorded. A bulk tick marks it ordered and the cook expects 2. Risk / Not evidenced.
- **Stale list.** The list isn't read again after Record. Lines ticked meanwhile on Orders get ticked again and their name and time overwritten. Risk / Not evidenced. Smallest check: two writers on the test stand-in.

I couldn't verify the real fonts, contrast or any after-change layout.

## The new starter

**Verdict: Build smaller.** Build C8, the asked amount on each row with Use. Leave out C7's bulk tick for now.

**Reasons**
1. **The status words don't agree after Record.** In the 1280 screenshot, after Record, the side card says "An order is marked as placed" on an orange card. The strip underneath still says "Nothing is ticked off here", and Orders says "0 of 10 ordered". A new starter reading the screen can't tell what is ordered. A bulk button added here gives one more state to misread.
2. **A wrong tick goes unnoticed.** Milk 6 L appears twice, Milk bun was part ordered, and the units differ (L against 2 L bottles). "Mark 5 matched requests ordered" can't show any of that. A cook then sees their request ticked and believes it is coming, and nothing on screen says otherwise (Headspace and Duolingo: a true answer, one name for each thing).
3. **The words are not plain.** "matches TEST FULL CREAM MILK 2L", "Delivery: 2026-12-04" and the small orange "Staff asked for this" don't read clearly for someone with English as a second language.

**One change:** after Record, list each matched request with its own Tick (no bulk tick), and mark part orders and duplicates in words: "Asked 6 L, ordered 4 L".

**Contract fit: Needs work.** The "placed" state shows on an orange attention card. Nothing has been built yet, so the Saved, failed and Undo states after the change are Not evidenced. All measurements are of the current app, before any change.

## The keeper of the book

**Verdict: Build smaller.** Build C8 now. Leave out C7's bulk tick.

**Reasons**
1. **Reads.** C8 moves one existing query, about one read per open request, from a chip tap to every supplier open. That is small, but `tests/read-budget.test.js` has to be raised in the same pull request with the reason. There is no new listener, which is good.
2. **The bulk tick works from a stale list.** C7 ticks from a list that is never read again after Record, and it writes through a new `B()` path. It would also go against owner's choice C, "Item completion still means actually ordered". That is a change to an approved rule, so it is the head chef's call, not a fix.
3. **The strip pushes the rows off the screen.** If requests load on open and the strip and Asked for filter come with them, the measured strip (344 px at 390, 209 px wider) leaves 0 complete item rows at every width except 1920. Things 3 applies: keep the frequent action (Use) on the row and tuck the occasional detail (the strip) away.

**The one change:** put "Asked 6 L · Use" on the row, fold the strip, and swap C7 for a quiet "5 matched requests still open · Orders" link. Ticking then stays in one place.

**Contract fit:** C8 fits (a hint stays a hint, and Use is a tap). C7 needs the head chef's decision. Contrast, failure states and the real layout are Not evidenced.

**Break-it (Risk / Not evidenced)**
- **Stale bulk tick.** Another chef ticks or edits a line on Orders before Record. Undo then clears their tick, or overwrites `orderedBy`. Check: a two-writer click test.
- **Some writes fail.** No signal, or an `fn-` line's transaction is refused, leaves 3 of 5 ticked while the slip claims 5.
- **Empty cache looks like no requests.** An offline or before-roll-over read at open shows "no requests". It must go through `lkServerUp()`. Check: a client test with the read failed.
