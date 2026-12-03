# Holiday orders: options

Requested 3 December 2026 by the owner, after Simon George's Christmas and New Year email: "wouldn't it be nice to have a holiday delivery schedule and order cut-offs for the holiday seasons that comes up shortly before public holidays and asks the user of the app for those? So the supplier order reminders will be updated for short period of time!"

**Status: chosen 3 December 2026 (the recommended mix, below). Steps 1, 2a and 2b built.** [Proposal](proposal.md), [evidence packet](evidence-packet.md). Source commit `400899c`. Role-based analysis, not research with staff. Nothing in the app has changed.

## Round 1: should we build it?

Five fresh reviewers, 3 December 2026, from the proposal and the evidence packet.

**Verdict: Build smaller (4 of 5).** The head chef, the skeptic, the keeper and the cook said Build smaller; the new starter said Build.

What all five agreed:

- **Dated orders per supplier that end by themselves** are the real value: "order by Mon 21 Dec for Tue 22 Dec", then the usual reminders come back with nothing to undo.
- **Older copies of the book break "early, never late".** An older copy keeps reminding on the usual weekdays, so it can be late for a holiday-only order day. Every reviewer marked Contract fit as Needs work until this is answered.
- **Entered from Change cut-offs on Orders** (head chef only, as today). Chef first passes on paper.

Cut from the proposal:

- **The automatic public holiday question and the Queensland holiday list** (head chef, skeptic; the keeper would ship it later). The supplier's email is the real trigger, three weeks ahead. The list needs a yearly check, misses Rockhampton's show day, and would ask before Australia Day, Anzac Day, Labour Day and the King's Birthday, where the answer is nearly always "Nothing changes". After a few times people tap past it. **This cuts what the owner asked for, so it is the owner's call** (below).
- If a question stays: **only on Chef to-do and the Order cut-offs page**, never on a section screen or the bar during service (cook), stored in `config/main`, not on the device (keeper), and the list in a lazy file loaded only for the head chef, never in the saved shell (keeper).

Added:

- **Say "Holiday" in words** on every changed line, not only in colour: "Holiday: order by Mon 21 Dec 14:00 for Tue 22 Dec. Back to normal Mon 4 Jan." A usual day that is off says so: "Simon George: no order today (holiday). Next: Mon 28 Dec." (new starter).
- **One word for the delivery**: the book already says "for Tue 22 Dec", not "arrives" (new starter).
- **A time the supplier did not give shows as unconfirmed** until the head chef saves it (new starter, writing rule: To come). The usual time is the starting value.
- **Holiday changes are their own top-level field in `config/main`**, kept by its own line in `saveConfig` beside `orderDay` (keeper, skeptic). Inside each supplier's record it would be wiped by any older copy's cut-off or People save.
- **Ship the dated orders before Christmas**, by about 10 Dec, so the 04:00 refresh brings every phone up to date before Mon 21 Dec (keeper, head chef).

Disagreement, one line each:

- **Period edges.** Keeper: the period follows delivery dates, or a usual Friday order for Wed 6 Jan that closes Fri 1 Jan is silently dropped. Skeptic: say the edges in words by order date ("Last holiday order Wed 30 Dec. Usual reminders from Sun 3 Jan"). Both point at the same risk; round 2 must show the edges in words and test both.
- **Head chef reviewer:** too close to Christmas to change the shared maths safely; use the stopgap this year (below) with a Chef to-do line to change back, and build for Easter. The keeper thinks it is safe if it ships by about 10 Dec.
- **New starter:** Build as proposed; a wrong bar costs a new starter most because they trust it.

Checks on the code (keeper, source review at `400899c`, nothing run):

- `saveConfig` drops a field it does not list on its `set` path and keeps it on its `update` path (taken when `nightCloseEnabled` is stored). Which path the live book takes is Not evidenced.
- `cutSave` and `saveConfig` both write the whole `cutoffs` array, so a per-supplier field is wiped by an older copy.
- The admin update rule on `config/main` restricts no other keys: no rules change. To confirm with a `client-shapes` emulator row and the Lock probe.
- No new reads or listeners. The push job reads `config/main` already.

## Break-it findings (round 1)

| Scenario | Expected | Hypothesis | Impact | Evidence | Smallest repair or check |
| --- | --- | --- | --- | --- | --- |
| An older copy of the book during the holiday | Reminds early, never late | Reminds on usual weekdays only, misses Mon 21 and Mon 28 | A missed order before a closed weekend | Risk / Not evidenced | Ship by about 10 Dec; decide the contract; old-copy node test |
| Edges of the period (21 Dec to 3 Jan) | Usual orders either side still remind; closed days do not | A period keyed on order dates drops a usual order for a delivery after the period, or keeps one for a closed day | A missed or wrong reminder at the edge | Risk / Not evidenced | Key on delivery dates; say the last holiday order and first usual reminder in words; node tests at both edges and New Year |
| An older copy's People or cut-off save | The holiday changes stay | A per-supplier field is wiped; a top-level field is wiped on the `set` path | Holiday reminders vanish silently | Source review (keeper, skeptic) | Top-level field, kept by its own line; emulator row |
| The seed Simon George line against the email | | Reminds Wed 23 and Wed 30 (right), misses Mon 21 and Mon 28, reminds Sun 20, Sun 27 and Sun 3 Jan (closed) | Shows the gap is a few dated orders and "back to normal" | Checked in a node run on the seed fixture (skeptic), not the live saved line | None |

## The stopgap for this Christmas (works today, no change to the book)

If the new feature is not live by about 10 Dec: on Order cut-offs, set Simon George to deliver Tuesday and Thursday, ordered the day before (Mon and Wed), on about 20 Dec. Change it back on 3 Jan. A Chef to-do line on 3 Jan reminds you to change it back. This session cannot see the saved Simon George line, so check it before changing it.

## Question for the owner

You asked for the book to ask about holidays shortly before public holidays. Four of five reviewers would cut that question and keep only the dated orders, entered when a supplier's email arrives. Keep the question (only on Chef to-do for the head chef, about 2 weeks before Christmas and Easter at least), or cut it? Round 2 draws three designs either way.

## The owner's answer (3 December 2026)

"Hm I reckon 2-3 weeks before a public holiday or holidays in general we should have a pop up coming for headchef to remind them there's might be changes coming. And then give him to opportunity put in different order days for those and when the holiday is done back to normal. He can also say no notices from supplier yet, or something."

So round 2 keeps:

- **A pop-up for the head chef**, 2 to 3 weeks before a public holiday or a holiday period. This is the owner's OK for one pop-up (service rule 2), for the head chef only. Where and when it may open (not over a list during service, not on a section screen at 19:30, per the cook) is for the designs.
- **From it, different order days per supplier**, and back to normal by themselves when the holiday is done.
- **A "No notice from suppliers yet" answer**, which asks again later, beside Add changes and Nothing changes.
- Everything round 1 added (Holiday in words, one word for the delivery, the time unconfirmed until saved, a top-level field, ship by about 10 Dec, the period's edges in words).

## Round 2: the design frame

One fresh UI and UX designer, 3 December 2026, before anything was drawn. Role-based analysis.

- **Must stay visible:** the existing cut-off bar and the work list under it. In a holiday the bar keeps its one line and only its words change ("Simon George by 14:00 for Tue 22 Dec · Holiday"). A usual day that is off is not on the bar; the tick list has one quiet line ("Simon George: no order today (holiday). Next: Mon 28 Dec"). No new band, no pop-up and no "back to normal" text on a cook's opening screen.
- **Loudness budget:** only the existing due cut-off, now able to carry a holiday date. "Holiday" is a word, not a new colour. Upcoming holiday information stays neutral, not amber. The pop-up is never loud in service because it never opens there.
- **Devices:** phone, the design width (the pop-up is a bottom sheet); kitchen tablet, shared, so no pop-up; section screen, the bar reads from the bench (supplier, Holiday, time, date) and can show the next holiday order beside today's, no pop-up; laptop, Order cut-offs can show usual lines and holiday dates side by side, the pop-up may open.
- **Pop-up placements:** (i) a modal on the head chef's Home, first open of the day, on a personal device with a live head-chef session, outside service hours ([hours to come]): seen, but it interrupts; (ii) a Chef to-do line that opens the same sheet when tapped: calm but missable; (iii) a modal on Order cut-offs only. Never over the Order list, a section screen or the front of house screen.
- **Entry placements:** (i) inline "Holiday changes" under each supplier on Order cut-offs: one page, long on a phone; (ii) its own page for one holiday, all suppliers: come back as each email arrives, one more place; (iii) a sheet from Change cut-offs on Orders: quick, but a sheet on a service page needs the head chef's OK.
- **Shows:** bar, words only; tick list, today inline plus a fold "Holiday orders until Mon 4 Jan"; Home's Coming up, one line for the next holiday order. **Back to normal:** words on the last holiday line, or one Chef to-do line that day, no pop-up.
- **Fiftieth use:** "No notice yet" asking every day; "Holiday" repeated on every tick line for three weeks; the pop-up before Anzac or Labour Day, where the answer is nearly always Nothing changes.
- Not evidenced: service hours for the pop-up window, 768 and 1920 baselines, whether one answer clears the question on every device.

## The shared core (every design)

1. **A holiday change per supplier**, a new top-level field in `config/main` (written by the head chef's Google account, as cut-offs are): the usual orders whose **delivery** falls in a span are off, and dated orders `{ order-by date, time, for date }` take their place. After the span the usual lines come back by themselves. Every screen says the edges in words: "Usual orders Sun 20 and Sun 27 Dec off. Back to normal: Sun 3 Jan for Mon 4 Jan."
2. **The time** starts as the supplier's usual time and shows dashed, "the usual time: check", until the head chef saves it (the email gives none).
3. **What everyone sees** ([Order list](previews/core-orders-390.png), [a usual day off](previews/core-off-390.png), [section screen bar](previews/core-screen-1920.png)): the bar's one line ends "· Holiday"; the tick row says "Holiday order: by 14:00 for Tue 22 Dec"; a fold "Holiday orders until Mon 4 Jan" lists what is left; a usual day that is off is one quiet line. The 15:00 heads-up, pushes, Home's Coming up and the Dashboard's week use the same dated orders. The tick stays 1 tap; the shared ticks are already by date.
4. **The question** opens from 21 days before the first public holiday of a period (Queensland list, a lazy file loaded only for the head chef, checked each year) until answered. Three answers: add changes; "No notice yet. Ask me again in 3 days"; "Nothing changes this time". The answer is saved in `config/main`, so one answer clears it on every device. Never on a shared screen, the Order list or during service.
5. No new reads or listeners; no rules change (to confirm on the emulator). Older copies: ship by about 10 Dec.

## The three designs

Preview: `index.html` in this folder, drawn with the book's colours and fonts, not the app. Simon George's dates are from its email; everything else is made up.

| | A. The usual page, a holiday box | B. One holiday checklist | C. Tap the email's dates |
| --- | --- | --- | --- |
| Idea | Changes the least. Pop-up on the head chef's Home. Add changes opens Order cut-offs; each supplier gets a Holiday changes box under its usual lines: "Usual deliveries off" From and To, then a line per order (Order by, Time, For). | Rethinks the flow. The question is a pinned Chef to-do line, opening as a pop-up once on the first visit to Chef to-do. A page for the holiday lists every supplier: Waiting for a notice, Same as usual, Changed (its order lines in place). "2 of 4 suppliers checked". On a computer, a 3-week grid. | Removes the most. Pop-up on Home as A. Add changes opens one sheet: pick the supplier, tap the order days on a 3-week calendar (usual days dashed, holidays shaded). Each tapped day orders for the next delivery at the usual time; the span is worked out. One sentence says the result before Save. Change cut-offs on Orders opens the same sheet. |
| Good | Least to learn: the page the head chef already uses; every value visible and editable; works for any pattern | Tracks each supplier until its notice comes, so none is forgotten; the grid shows the whole holiday at a glance; asks again only while a supplier waits | Fewest taps: the email's ticks map straight onto taps; nothing typed; the sentence catches a wrong day before Save |
| Not so good | Most taps and typing; a long page on a phone; From and To are one more idea to get right | A new route and the most to build; two levels; a supplier left "Waiting" keeps a to-do line open for weeks | A sheet on Orders needs the head chef's OK; "the next delivery" is a rule the chef must trust (a delivery 2 days later needs a change on the day); new calendar control |
| Screenshots | [pop-up 390](previews/a-pop-390.png), [entry 390](previews/a-entry-390.png), [entry 1280](previews/a-entry-1280.png) | [pop-up 390](previews/b-pop-390.png), [page 390](previews/b-page-390.png), [grid 1280](previews/b-page-1280.png) | [sheet 390](previews/c-sheet-390.png), [modal 1280](previews/c-sheet-1280.png) |

How they differ structurally:

| | A | B | C |
| --- | --- | --- | --- |
| Where the question opens | Home, modal | Chef to-do, once, then a line | Home, modal |
| Where entry happens | Inline on Order cut-offs (admin page) | Its own page per holiday | A sheet (also from Orders) |
| How a date is entered | Date fields | Date fields, per supplier status | Tap days on a calendar |
| The span | Typed From and To | Worked out, said in words | Worked out, said in words |
| Tracks each supplier's notice | No | Yes | No |

Measured on the previews (Preview, not the implemented app; a date field counts 2 taps, typing is not counted). Main task: the head chef enters Simon George's four holiday orders from the pop-up up to and including Save.

| | Today | A | B | C |
| --- | --- | --- | --- | --- |
| Enter Simon George's holiday | Change the weekly lines, then change them back (about 8 taps each way, nothing reminds) | 15 | 15, plus 1 per other supplier marked | 7 |
| Answer "no notice yet" | | 1 | 1 | 1 |
| Tick a supplier's order (cook) | 1 | 1 | 1 | 1 |
| Lines on the 390 Order list during a holiday | | +1 (the fold) | +1 | +1 |
| Entry height at 390 | | 931 px (one supplier open) | 828 px (four suppliers) | 930 px (sheet) |
| Navigation levels | | 1 | 2 | 1 (sheet) |
| Build size | | 2 pull requests | 3 | 2 |
| Relearning | | Least | Most | Some |
| New reads, rules | | None; no rules change (to confirm) | the same | the same |
| Needs the head chef's OK | | Pop-up (given) | Pop-up (given) | Pop-up (given) and a sheet on Orders |
| Risk | | Lowest | Highest (new page and grid) | Low (new calendar control) |

Not evidenced in any design: 768 px, real contrast, keyboard focus, Not sent and failed Save states, the service-hours window. The section screen bar is drawn once, for the core.

## Round 2: scores

Seven fresh reviewers, 3 December 2026, each shown all three designs, the frame, the core and the measurements. Role-based analysis, not research with staff. All measurements are Preview. **C ranked first by 4 of 7** (head chef, new starter, kitchen screen designer, UI and UX designer); A first for the keeper and the skeptic; B first for the cook. Points (3 for first, 1 for third): **C 17, A 15, B 10.**

| Reviewer | Ranking | What they would take into the best one |
| --- | --- | --- |
| Cook mid-service | B, A, C | B's place for the question (away from any screen a cook uses), A's inline entry, C's sentence; reject C's sheet on Orders (it greys the list on a section screen at 19:30) |
| Head chef | C, A, B | C's calendar (taps match the email), B's status word per supplier, A's "change one day" for a time or a 2-day delivery; reject B's page and grid |
| Skeptic | A, C, B | A's data and editable For date, C's calendar only as a fill, B's Waiting per supplier; reject the typed From and To and B's page |
| New starter | C, B, A | C with B's words ("Later, it stays on Chef to-do", "Waiting for a notice"), A's single-order edit; month names on the calendar; one meaning for dashed |
| Keeper of the book | A, C, B | A's inline box and native date fields, C's sentence; defer B's tracking; reject B's route and C's worked-out span |
| Kitchen screen designer | C, A, B | C's calendar and sentence, placed inline on Order cut-offs, A's rows for single changes; fix C's cells (borders 3:1, labels 12 px, 44 px time); reject B's green grid |
| UI and UX designer | C, A, B | C with A's order lines as a fold, the question on Home on personal devices only; reject B's grid colours and the tappable-looking date chips |

Blending all three as drawn was rejected by six of seven (three entry paths, two levels, B's page doubles the build). Every reviewer proposed the same kind of mix: **C's calendar and sentence, A's editable lines in A's place, B's status words.**

## Break-it findings (round 2)

| Scenario | Expected | Observed or hypothesis | Impact | Evidence | Repair in the mix |
| --- | --- | --- | --- | --- | --- |
| C, a long-lead supplier (Coast Seafood, Wed delivery ordered Fri 16:00): the head chef taps Thu 24 meaning "for Wed 30" | For Wed 30 | "For Fri 25 Dec" under C's next-day rule; the worked-out span also switches off the usual Fri 25 order for Wed 30, so Wed 30 has no order | A missed order | Checked in a node model of the preview's rule (skeptic, scratchpad), not the app | For defaults to the supplier's next usual delivery weekday and is always editable on its own line; node test |
| "No notice yet", then the head chef forgets | Asked again before the first changed order day | Asked "until answered" with no end; one answer could close the question for every supplier | A missed order before a closed weekend | Risk / Not evidenced | Status per supplier; the re-ask names its date; a last ask before the first public holiday's week while any supplier is Waiting |
| Edges: Sun 20 for Mon 21, Sun 27 for Mon 28, Sun 3 for Mon 4 | Each usual order is on or off on purpose | A typed span or a derived span silently turns one on or off | A wrong reminder at the edge | Risk / Not evidenced | The sentence names every usual order switched off or kept; a usual day can be tapped off; node test of every reminder 19 Dec to 5 Jan, sums by date |
| An older copy's People save | Holiday changes stay | `saveConfig` writes `set` unless `nightCloseEnabled` is stored, wiping a top-level field | Holiday reminders vanish silently | Source review (keeper); live path Not evidenced | Emulator rows for both paths; a rule guard like the night close pause is an option (stricter: publish after the code) |
| The question on a shared or locked screen | Only the head chef's own device | A Home modal could open on a shared screen if the session check fails | A pop-up over service | Risk / Not evidenced | A roles test that it never opens for a cook, a sous chef, a shared screen or over the PIN screen |
| B's grid colours | Usual orders not shown as done | Green (`--done-ink`) used for "a usual order that stays", even for a supplier still Waiting | Reads as confirmed | Seen in `b-page-1280.png` | B's grid rejected |

## Contract fit and references

| Check | A | B | C | Mix |
| --- | --- | --- | --- | --- |
| Surface and state colours | Works | Needs work (green for usual, colour-only legend) | Needs work (cell borders 1.38:1, closed-day numbers 4.34:1) | Borders and labels fixed in the preview (to confirm) |
| Words without colour | Works | Needs work ("hol") | Works | Works |
| Where it goes | Works (admin page) | Needs work (new route, two levels) | Needs work (a sheet over Orders) | Works (admin page, reached from Orders) |
| Chef first, fix where you see it | Partly (admin room, reached from Orders) | Fails (one more place) | Works | Works through Change cut-offs on Orders |
| States (Saving, Not sent, failed Save) | Not evidenced | Not evidenced | Not evidenced | Not evidenced: reuse `cutSave`'s save feedback |
| 768 px, keyboard focus, real contrast | Not evidenced | Not evidenced | Not evidenced | Not evidenced |

References: Todoist (visible, editable defaults: A's lines, the usual time marked "check"), Flighty and Headspace (real dates in plain words: C's sentence), Duolingo (a true answer before Save), Things 3 (occasional detail tucked away: the question on Home only, the fold on Orders). Rejected: Linear's warning against a second navigation system (B's route).

## Compare a mix

| From | Part | Take or reject | Why | Principle |
| --- | --- | --- | --- | --- |
| A | The place: inline on Order cut-offs, reached from Change cut-offs on Orders | Take | No new route or sheet over Orders; the page the head chef knows | Linear (one place) |
| A | Editable order lines: Order by, Time, For, native date fields | Take | Nothing guessed; a For date or a time the supplier gave can be changed | Todoist |
| A | Typed From and To | Reject | The easiest place to type the wrong kind of date; the sentence says the edges instead | |
| B | Waiting for a notice, Same as usual, Changed per supplier | Take, as words saved with the holiday | Answers "no notice yet" per supplier, so one supplier's notice does not close the question for the rest | Things 3, Headspace |
| B | Its own page, the Chef to-do line and the 3-week grid | Reject | A second editor and route, two levels, green for usual orders; 3 pull requests | |
| C | The calendar | Take as a quick fill only (the lines are what is saved) | The email's ticks map onto taps | Todoist |
| C | The sentence before Save | Take | Names every holiday order, every usual order off or kept, and when it is back to normal | Flighty, Duolingo |
| C | The sheet on Orders, and the worked-out "next day" rule | Reject | A sheet over the list on a section screen; the rule was wrong for a long-lead supplier | |

All three as drawn were rejected (three entry paths, two levels). The mix uses one place, one editor and one sentence.

## The combined preview and its follow-up

[Question on Home](previews/m-pop-390.png), [entry at 390](previews/m-entry-390.png), [entry at 1280](previews/m-entry-1280.png), [Order list during the holiday](previews/m-orders-390.png). Preview, not the app.

Measured (Preview): with the calendar (step 2), the head chef enters Simon George's holiday from the question to Save in **8 taps** (Add supplier changes 1, Changed 1, four days 4, Save 1, with the For dates right by default and nothing typed; 1 more to pick the supplier if it is not the first waiting one), against A's 15 and C's 7. **In step 1, before Christmas, there is no calendar and no question:** entry is the order lines from Change cut-offs, about 15 taps, as A. Marking another supplier Same as usual: 1 tap. The cook's tick: 1 tap, unchanged. The 390 Order list: the bar stays one line ("Holiday" moves into its label row); one line more, the fold, during the holiday only. Simon George's block at 390: about 1,100 px with the calendar open (the screen designer); other suppliers stay one line each.

Focused follow-up by the reviewers who raised the risks (skeptic, keeper, kitchen screen designer), 3 December 2026. **All three endorse the mix once their conditions are met.** The conditions below are the lead's synthesis of their answers; the reviewers have not seen the wording of the For default fix, only asked for it.

- **The For date default** (keeper and skeptic, checked in a node model): "the next usual delivery weekday" was wrong for the email (Mon 21 gave Thu 24, not Tue 22). The default is now the order day plus the supplier's shortest usual lead (the next day for Simon George), always shown on its own line, editable, and named in the sentence. Save never refuses a For date on a public holiday (Christmas Eve is a listed part-day holiday, and some suppliers deliver on listed days); from step 2 such a date is marked "public holiday: check this date" and can be kept on purpose.
- **One order per delivery:** Save refuses two holiday orders for the same delivery, as `clash()` already refuses two times on one day. This is the only hard refusal.
- **A last ask** (skeptic): while any supplier is Waiting, the question asks again on the date it names, and a last time 7 days before the first public holiday. "Nothing changes this holiday" shows only while no supplier is Changed; after that each supplier is set on its own.
- **The For default, checked** in a node model of the lead's rule (`lead-rule.cjs` in this folder, run on 3 Dec 2026 against `js/cutoffs.js`, not the app). Simon George, the email's four taps: Mon 21 for Tue 22, Wed 23 for Thu 24, Mon 28 for Tue 29, Wed 30 for Thu 31, as the email says; usual orders off Wed 23 and Wed 30 (now holiday orders) and Sun 27 for Mon 28; kept Sun 20 for Mon 21 and Sun 3 Jan for Mon 4 Jan; no two orders for one delivery. Coast Seafood (Mon by Sun 14:00, Wed by Fri 16:00), a tap on Thu 24: the default is Fri 25 Dec, a public holiday, and the usual Fri 25 order for Wed 30 stays on; once the head chef changes For to Wed 30, that usual order goes off. So for a long-lead supplier the default is wrong and the chef must change it: the sentence and, from step 2, the holiday mark make it visible. Checked in node model.
- **One wording for the end:** "Back to normal from Sun 3 Jan" (the order day) everywhere.
- **The calendar draws from the lines** and holds no state of its own; its taps, the 1 Jan row and 44 px cells at 390 get their own tests (keeper). Cells measured about 43 to 44 px wide at 390 in the preview: to measure in the app.
- **One Save** writes the cut-offs and the holiday changes in one merge write; the old-copy write path gets emulator rows for both paths (keeper).
- Contrast after the fixes, from the hex values (screen designer): cell borders 7.13:1 (was 1.38:1), holiday cell text 6.21:1 (was 4.34:1), dashed ink borders and white on ink 16.87:1, the bar's Holiday label 5.05:1. No green in the mix. Dashed now means only "usual".

## Recommendation

**Recommend the mix: C's calendar and sentence, in A's place with A's editable lines, and B's words per supplier**, with the question as a pop-up on the head chef's Home.

1. **The question** opens once a day on Home for whoever can save cut-offs (the same check as Change cut-offs on Orders, `adminTabs()`, not the head chef role alone), on their own device only (never a shared screen, the kitchen tablet, Orders or the PIN screen), outside service ([hours to come]), from 21 days before the first public holiday of a period. It names each supplier's state ("Changed: Simon George. Waiting for a notice: PFD, Coast Seafood, Dry Goods Co"). Answers: Add supplier changes; No notice yet, ask me again [date]; Nothing changes this holiday.
2. **Entry** is a Holiday box under each supplier on Order cut-offs, reached from the question and from Change cut-offs on Orders. Waiting for a notice, Same as usual or Changed. Changed shows the calendar (tap a day to order on it, tap a usual day to switch it off), the order lines (Order by, Time, For, each editable) and one sentence that names everything before Save.
3. **What everyone sees:** the bar's label reads "Order cut-off · Holiday" and its line keeps its usual words; the tick row says "Holiday order by 14:00 for Tue 22 Dec"; a fold "Holiday orders. Back to normal from Sun 3 Jan"; a usual day that is off is one quiet line, "Simon George: no order today (holiday). Next: Mon 28 Dec by 14:00 for Tue 29 Dec". Pushes, the 15:00 heads-up, Home's Coming up and the Dashboard use the same dated orders. Then the usual days come back by themselves.

Why it beats A, B and C alone: it keeps A's safety (nothing guessed, the page the head chef knows, no sheet over service), C's speed (8 taps against A's 15) and C's plain sentence, and answers "no notice yet" per supplier without B's extra page. It needs no new read and no rules change (to confirm on the emulator).

Main downside: a new calendar control to build and test, and Simon George's box is long on a phone. Also, a time the email does not give is still the head chef's to check.

**Build in two steps** (keeper, skeptic, head chef reviewer): step 1 by about 10 Dec, so every phone has it before the first holiday order on Mon 21 Dec: the stored holiday changes, the date-aware maths in `js/cutoffs.js` for all six callers and the push job, what everyone sees, and the Holiday box with its lines, statuses and sentence (no calendar yet). Step 2: the calendar fill and the Home question with the lazy Queensland list. This Christmas's Simon George notice is already here, so step 1 covers it, at about 15 taps. The question itself comes in step 2, so it will probably not appear before this Christmas: its 2 to 3 week window opens about now. It is ready for Australia Day and Easter. If step 1 is not live by 10 Dec, use the stopgap above.

Still to settle before building: the hours the question may open ([to come]); whether the head chef wants a rule guard so an older copy cannot wipe the holiday changes (stricter rules, published after the code). Not evidenced and to check in the app: 768 px, keyboard focus, Saving, Not sent and a failed Save, and that the question never opens on a shared screen.

## Chosen (3 December 2026)

The owner: "Yeah let's go with the recommendations." So the mix, in two steps.

**Step 1, built (this pull request):**
- Stored: `config/main.cutHols`, apart from `cutoffs`, so an older copy's Save cut-offs never drops it. Per supplier: `orders` (order by date, time, delivery date), `off` and `on` (usual orders switched off or kept, by order-by date). A People save keeps it (`saveConfig`).
- The maths: `js/cutoffs.js` `cleanHols`, `onDay` and `offDay`. While a supplier has holiday orders, its usual orders that deliver between the first and last holiday delivery are off; after the last one the usual days come back by themselves. Every caller (the bar, Orders, Chef to-do, Home, the Dashboard week, supplier occurrences) and the push job use the same dated maths.
- What everyone sees: "Order cut-off · Holiday" on the bar; "Holiday order by 14:00 for Tue 22 Dec" on the tick rows; "Simon George holiday order closes" on Home; "holiday order by" in the pushes; on Orders and Chef to-do, "Simon George: no order today (holiday). Next: ..." on a switched-off day and, from 21 days before, "Holiday orders, Simon George: Mon 21, Wed 23, Mon 28 and Wed 30 Dec. Back to normal from Sun 3 Jan."
- The Holiday box on Order cut-offs: per supplier, Add a holiday order day (today or the day after the last line, the usual time, the usual days later, all editable), the usual orders around the holiday with Keep it or Switch off, and the sentence. Save refuses a half filled line, a new line for a day gone by, two orders for one delivery, two times on one order day (one order and one tick a day, as Save cut-offs) and more than 20 lines, and says which. Holiday orders more than 14 days apart are two holidays (Christmas and Australia Day), so the weeks between keep their usual orders.

**Changed from the preview while building:**
- The Holiday box has its own Save holiday orders button (one merged write of `cutHols`), like Order days, instead of sharing Save cut-offs: saving one never sends or drops the other's unsaved changes.
- The Orders line is a quiet line, not a fold inside the cut-off fold.
- Waiting for a notice, Same as usual and Changed move to step 2 with the question: they belong to a holiday period, which comes from the Queensland list. In step 1 a supplier with holiday lines has changed, one without keeps its usual orders.

**Step 2a, built (3 Dec 2026):** the question on Home and the three states, before the calendar, so the question reaches the head chef inside this Christmas's window.
- The Queensland list: `js/qld-holidays.js`, lazy, worked out by rule and pinned to the government's list for 2026 to 2028 (qld.gov.au, read 3 Dec 2026). Holidays within 6 days of each other are one period ("Christmas and New Year", "Easter"). Christmas Eve is a part day: it marks a delivery, never starts or names a period. Show holidays are left out ([the Rockhampton show holiday: to come]).
- The question: as recommended, on the head chef's own device, Home only, 14:00 to 16:00, once a day, 1 to 21 days before the period while any supplier is Waiting. Answers: Add supplier changes (Order cut-offs at the Holiday orders box), No notice yet (asks again in 7 days, a last time 7 days before the first holiday), No changes for the waiting suppliers (Same as usual). The preview's words, with the state lines.
- The states in the Holiday box: Waiting for a notice, Same as usual and Changed per supplier, under the period's name and days. Changed is worked out: a supplier with holiday orders for the period. Tapping Changed adds a first line a week before the first holiday; Same as usual or Waiting on a changed supplier asks once, then takes its holiday orders for the period off (Undo unsaved changes brings them back). Saved with Save holiday orders as `cutHols._ask`.
- A delivery on a public holiday is marked "Public holiday (Christmas Day): check this date.", and Christmas Eve "from 18:00", never refused.

**Step 2b, built (3 Dec 2026):** the calendar fill, as in the preview (`previews/m-entry-390.png`). Changed opens a month of days to tap from the Monday a week before the holiday to the Sunday after it; Changed no longer guesses a first line. Marks: holiday order (charcoal), usual (dashed), off (dashed and struck), public holiday (grey). One change from the preview: a tap on a usual day makes it a holiday order first, then off, then usual again, so tapping each day a notice lists is always right, whatever the order (the preview switched it off at once, which turned Wed 23 off in Simon George's notice). The hint says "Tap a usual day twice to switch it off." The head chef sent it live to try it on the phone (3 Dec 2026); the tap order is to be confirmed after use. A tapped day takes that weekday's usual time and days later, else the supplier's usual ones; the lines below stay the place to change a time or a For date. Save refuses Changed with no day yet. Simon George's notice: four taps, and Sun 27 is off by itself.

Decided 3 Dec 2026: the question opens only between 14:00 and 16:00, and the rules guard is in: once `cutHols` is stored, no `config/main` write may drop it, so an older copy's full settings save is refused until it updates (stricter, published after the code that keeps it).

