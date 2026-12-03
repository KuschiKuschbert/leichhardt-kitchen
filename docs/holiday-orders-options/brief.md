# Holiday orders: options

Requested 3 December 2026 by the owner, after Simon George's Christmas and New Year email: "wouldn't it be nice to have a holiday delivery schedule and order cut-offs for the holiday seasons that comes up shortly before public holidays and asks the user of the app for those? So the supplier order reminders will be updated for short period of time!"

**Status: round 1 done, 3 December 2026; the owner kept the question (see The owner's answer); round 2 in progress.** [Proposal](proposal.md), [evidence packet](evidence-packet.md). Source commit `400899c`. Role-based analysis, not research with staff. Nothing in the app has changed.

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
