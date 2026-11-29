# Night close

The head chef selected the Guided section close to explore the timed transition. Production approval is pending. Original comparison source checkout 39a4b98d. This study uses fictional work from a Sunday dinner service.

## Revised preview: timed end of dinner service

[Try the timed transition](transition.html). The player starts on a shared screen waiting on the signed-in Kitchen Book Home. **Play transition** takes the example clock from 20:59 to 21:00 Queensland time. **Admin setting** opens the proposed editor. Change its time, save it and play again. Switch the preview device to **Shared screen · active Prep** or **Personal phone · active Prep** to try a late docket or partially typed line.

The proposed owner setting is one venue-wide recurring dinner time. Manual start remains available. Changing the time applies after Save. The 21:00 default is a sample for this preview. This replaces the learned-time trigger proposed in the original comparison below.

| During dinner close | What the cook sees |
| --- | --- |
| The saved time arrives on an unlocked shared kitchen station | The station’s section notebook takes the foreground. All five steps are available in any order. An in-progress entry keeps focus until the cook saves, closes it or chooses **Keep draft & start pack down**. |
| A late docket needs a book | **Open a book** leads to Prep, Cleaning, Wastage or Orders for this section. Save or tap **Return to pack down** to get back to the same step. A clean book returns after two idle minutes. An open draft waits. |
| The cook is working in the guide | Ordinary interaction keeps the existing shared session active. The cook can tap their name to lock or hand over the tablet. Existing worker recording and any required Pass check still apply. |
| The tablet sits untouched for ten minutes | A private lock screen replaces the kitchen. The same cook’s verified PIN resumes the close with their own draft. A different authorised cook sees shared saved progress and their own work. The preview uses fictional PIN verification. |
| The kitchen day changes at 04:00 Queensland time | A fresh PIN opens the new day. The demo ends there. Late corrections in production need the original date, the original book and the current cook’s permission. |
| All five steps are checked | The station releases to Home. A blocked job, an outstanding required check or an unreviewed list keeps the section open. An accepted late entry invalidates the affected review. |
| Personal phone | One quiet invitation. Staff can keep serving, start the close or return to their previous page. |
| Manual start | The schedule is off. Starting the close on a shared kitchen station uses the same foreground behaviour. |

**Council decision for this revision.** Pin the section workflow to the station. Keep the authorised recorder attached to their own PIN session. An unattended named session would let a second person act with the first cook’s rights. A timer, an animation or a visible checklist cannot establish who is using the station. The normal shared idle period and the 04:00 boundary still apply. The Keeper reviewed these against the current [device/session contract](../device-sessions.md). A future PIN-free shared close would need separate, narrowly scoped, revocable authority and a decision on how to attribute each recorded action.

**Visual sources.** The standalone includes the root tokens directly from the real application stylesheet. The Home kraft wall, the charcoal header and navigation (#2B2A27), orange action ink (#C2451A), steel work cover, warm notebook paper (#FBF8F1), Barlow and Caveat, the KB mark, six tab icons and existing mascot are drawn from the Kitchen Book. The only toolbar outside the book is the labelled demo player. Current source compared with origin/main 597d4297. The fixture omits unrelated Home cards and non-closing work. [Current application stylesheet](../../css/app.css)

**Preview evidence.** Chrome exercised all four temporary books, the same-step return, focused late-docket entry, lock and private draft recovery, 04:00 sign-in, blocked checks and all-five completion. The phone, tablet, laptop and station widths were 390, 768, 1280 and 1920 px. The personal-device scenario still supports Still serving. **Try a time jump** simulates the hands-off intervals. [Shared-screen close](previews/station-close-1280.png) · [Phone width](previews/station-close-390.png) · [Temporary Prep visit](previews/station-book-1280.png) · [Locked screen](previews/station-lock-1280.png) · [Station checks](check-station-close.cjs) · [Venue setting and personal-device checks](check-transition.cjs)

**Integration remains a decision.** This is a local-clock simulation with fictional records. Production needs the existing Queensland server clock, confirmed venue config, real owner-admin authorisation, a named dinner-service key, identity-bound drafts, wake/unlock handling and the existing rights for dated work. In the demo, an end time before 04:00 is attached to the preceding dinner. Verify previous-day writes, Prep rollover, background/wake, sign-in, role removal and multiple stations against the real books. Shared writes in the study are acknowledged synchronously. A refused or outstanding production save must retain the original cook’s work for an authorised retry. Confirm the current recorder and permission again before posting. Only configured, eligible kitchen stations would use compulsory close.

## Proposal and council evidence

A cook finishing dinner currently visits Cleaning, Wastage, Prep and Orders separately. The existing Closing soon reminder on Prep and Orders links to Wastage. Nothing joins the four books into a nightly route. The head chef wants every kitchen device to notice the close, let people contribute in any order, and leave or rejoin while service carries on. The frequency is nightly. Missed jobs and repeat entry are plausible costs. Their frequency has not been measured.

Test an invitation plus a five-step route using the regular operational records. Compare different ways of entering and navigating it. Identify the cost of shared progress, attribution, temporary drafts, date changes and showing an invitation during late service. Current architecture permits no new polling. Production would require client, role, read-budget, concurrency and recovery checks. A shared review marker may need a small, scoped data contract.

### Shared evidence packet

- Service rules and placement. Work list Add or Tick remains one tap from its tab. Keep active lists and sheets steady. No new tab, global bar button or automatic overlay. A missed notice and an interrupted order are different costs. Use inline before fold, a sheet for a short choice, a page for sustained work. In Design misses, the persistent 48 px update band and two reminders leaving one visible Prep line at 390 px were reworked.
- Surface and action contracts. Steel work covers, paper writing areas, charcoal live board. Orange for the main action, labelled amber for pending, green only for confirmed success, red for refused work. Show words and keyboard focus. Use 44 px targets, measure contrast and rows. After the tap and Loading motion require feedback beside the job and an explicit retry. Avoid movement under a hand.
- Existing comparison material. The implemented Cleaning fixture with the book fonts shows 6 full jobs at 390, 9 at 768, 15 at 1280 and 21 at 1920. Its normal tick takes one tap for a personal worker on a simple job. Shared screens ask who did it. See the [phone](../cleaning-look-options/built/cook-390.png), [tablet](../cleaning-look-options/built/cook-768.png) and [desktop](../cleaning-look-options/built/cook-1280.png). These are earlier implemented measurements. Closing soon already knows the usual close and has a device dismissal on Prep and Orders. Design a discoverable fallback when the time signal is missing or dinner runs late.
- Access and dates. Cleaning is feature gated. Cleaning checks, required steps, blocked jobs, Pass verification and the worker picker remain authoritative. A shared screen's section navigates Cleaning only. Prep and waste entries keep their own section. Separate the closing service date, tomorrow's Prep list, supplier order cycles and the 04:00 device lock. Staff use the recognised night list on Prep. Direct planning is restricted. Orders is a request, never a supplier submission. Ordinary staff log Wastage. The chef's daily review remains separate.
- Device and evidence scope. Personal phone 390 x 844, kitchen tablet 768 x 1024, laptop 1280 x 900, five shared touch section screens 1920 x 1008. Staff work across sections. Check short text, bench legibility, no sideways scroll, exit, interruption, retry, catching up on another screen and returning after a completed check. The front of house functions display has a different role.
- References. Linear for consistent placement, Things 3 for now and tomorrow, Airbnb for section and job context, Todoist for fast explicit entry, Flighty for honest time and progress, Duolingo for acknowledged progress, Headspace for plain language. No guessing quantities or timings.
- Try to break it. Look for a late docket when a close is offered, false completion from a visited or empty screen, a duplicate after retry, a different worker resuming private words, a stale device claiming shared work complete, and midnight or lock changing a destination. Distinguish a synthetic check from a live guarantee.

References include [Cleaning](../cleaning-schedule.md), [Cleaning design](../cleaning-look-options/brief.md), [Prep ahead](../prep-ahead-options/brief.md), [Orders](../order-list-options/brief.md), [Wastage overnight](../wastage-overnight-options/brief.md), [devices](../device-sessions.md), [design misses](../design-misses.md), [design patterns](../design-patterns.md), [surfaces](../surface-colours.md), [operational colours](../colour-coding.md), [action feedback](../action-feedback.md) and [motion](../loading-motion.md).

## Decision before building

**Recommend M, Guided section close.** Start with a named question or job, show the working section and give every book a direct way in and out. A cook can log waste while another packs down. One saved line is a contribution. The section shows as checked only after its jobs are done and the three writing steps have been explicitly reviewed. The extra cost is keeping those review marks trustworthy when a different cook or the regular book changes the work.

[Open the comparison](index.html) or [download the single-file preview](night-close.html). In Demo, change between the shared Grill screen and a personal phone on Pans. Each design has its own fictional shift. Changing device within one design keeps confirmed entries together and takes the cook back to their own drafts. The gallery, unlike the kitchen screens, is only for choosing a design.

### When the kitchen notices

Use the existing closing-time signal as an invitation. On an eligible kitchen device the proposed close appears on Home and at the next safe entry to a work book. An already-open form keeps its place. Its existing header can change from Dinner service to Night close available. A cook can choose Still serving. That device then keeps a quiet entry on Home for the rest of the service. Start is always deliberate. The shared screen starts with its station and a personal phone with the cook's section. Sections can be changed explicitly. The existing lock still takes precedence. A functions-only screen has its existing access.

In the preview, Demo → Service stage stands in for the clock. Both sample devices see the same dinner phase. The venue's actual close window, the sections included, release state and staff rights come from the kitchen in an implementation. If the book has no reliable close time, keep manual entry on Home. No fixed time or push notification is proposed.

### Where each step writes

| Step | Destination | What can finish it |
| --- | --- | --- |
| Pack down | Today's ordered Cleaning occurrences for this section | Every required job confirmed. Shared ticks name the worker. |
| Cleaning | Today's due section cleaning occurrences | Existing checks, blocked reasons and assigned Pass verification apply. Shared-kitchen jobs still need an explicit owner in a real rollout. |
| Wastage | Wastage for the named service date, with item, quantity, unit and reason | Review the section's entries or explicitly confirm there was nothing to add. The separate chef daily review has its existing owner. |
| Tomorrow’s prep | Prep's recognised night list for the labelled next date | Check the section's prep after additions. The fixture already has a night list. Production must resolve the date or offer the normal authorised Prep path before accepting a line. |
| Order requests | Open requests in the regular order list, for the next ordering cycle | Check the section's requests. The supplier order, cutoff and submission remain the ordering chef's jobs. |

Review marks for the three writing steps are proposed per service date, section and book. Adding an item after review reopens that check. Leaving, visiting a book or pressing Next never finishes a step. The handover names the section. Deciding whether every signed-in contributor can mark their own section reviewed, as shown here, belongs to the head chef.

## Council

The council was role-based analysis. No staff trial was conducted. Three fresh reviewers voted Build smaller (cook, Skeptic and Keeper). Two voted Build (head chef reviewer and new starter). All wanted to keep the work in its existing books. The Skeptic asked whether the additional journey was worth it without measured misses. The head chef reviewer wanted a useful next job after interruption. The new starter distinguished a saved line from finishing a section. The Keeper limited new shared marks to explicit reviews that the books cannot otherwise express.

The interaction designer's frame kept the active job and section visible, reserved emphasis for the next action, and kept failure beside the entry. A phone needs its place back, a tablet can show the other steps, and a station screen must show the current job from the bench. After fifty closes, forced order and repeated invitations would be the most costly parts.

### Four starting points and the mix

The same sample Sunday, section and roles run through every option. Tap counts below start on eligible Home, include Start, and end with one simple Grill job credited to a named worker on the shared screen. Text entry is outside this counting task. Full opening rows count items wholly visible at 390 x 844. A job row and a navigation row are different units.

| Design | Structure and main trade-off | Taps | Phone opening | Navigation | Build estimate and exposure |
| --- | --- | ---: | --- | --- | --- |
| A · Closing ticket | One question at a time. Next is clear to a first-week cook. Choose a step is behind a fold. | 3 | 3 actual jobs | Home → ticket. One fold to jump. | 2–3 PRs. Low relearning, one guided surface. |
| B · Section board | Pick a section and job from parallel lanes. Good for dividing work, another selection on every entry. | 4 | 7 status rows, including all 5 Grill steps | Home → board → job | 3–4 PRs. Highest cross-section read exposure and more choices on a phone. |
| C · Book trail | Travel through the regular books with a thin route. Destinations are familiar. Cleaning has its own Pack down and Cleaning jobs choices. | 3 | 3 actual jobs and 4 book tabs | Home → book, then the next book | 2–3 PRs. Lowest retraining, route continuity needed in four books. |
| D · Stock walk | Start with an ingredient. Carry its name into one or more explicitly chosen books and save each entry separately. It costs space when packing down. | 4 | Ingredient field, 3 destination buttons and 2 section-step rows | Home → ingredient or section job → entry | 3–4 PRs. New entry habit and private item draft. |
| M · Guided section close | One working page and five direct step targets. The phone shortens labels. Tablet and larger screens show written status alongside each step. | 3 | 3 actual jobs and 5 direct step targets | Home → working step. One tap to jump or open its book. | 3 PRs estimated. Moderate implementation cost for draft return and review freshness. |

Production estimates include entry, canonical book integration and shared review/recovery verification. All options require the same narrowly scoped review semantics if team-wide status is wanted. The prototype makes zero live Firestore reads. Actual cold-open read counts, publication order and rules need measurement after a choice. Extra permissions, queries or new listeners have not been authorised.

**Implemented comparison.** At source 39a4b98d the existing full Cleaning app showed six complete jobs above its phone navigation, with the kitchen fonts and test stand-in. Its existing simple tick is one step on personal and includes worker selection on shared. The guide deliberately samples three Grill pack-down jobs. The counts measure the actual demo rather than its capacity with a full night's list. Remeasure the complete app with a busy service before shipping. [Current app phone](previews/current-cleaning-390.png) · [Preview measurements](previews/measurements.json)

### Independent round-two scores

Five means strongest for the reviewer's role. Within a tied score, the ranking preserves that reviewer's preference. M was assessed on its own functioning preview. Reviewers could inspect the four-width screenshots and exercise the same controls. The Cook and Keeper roles in this round were fresh reviewers independent of the preview builders.

| Reviewer | Original order | A | B | C | D | M |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Cook | A, C, B, D | 4 | 3 | 4 | 2 | 5 |
| Head chef reviewer | C, A, B, D | 4 | 3 | 4 | 2 | 5 |
| Skeptic | C, A, B, D | 4 | 3 | 4 | 2 | 4 |
| New starter | A, C, B, D | 5 | 3 | 4 | 2 | 5 |
| Keeper | C, A, B, D | 4 | 3 | 5 | 2 | 5 |
| Kitchen screen designer | A, C, B, D | 4 | 3 | 4 | 2 | 4 |
| UX and interaction designer | C, A, B, D | 4 | 3 | 4 | 2 | 4 |

Four preferred C among the originals. Three favoured A. All seven preferred the combined direction, with the Skeptic and Keeper making shared review accuracy a condition. Several reviewers said that brief labels conceal individual status on a phone. The final phone shows the overall checked count, names Monday in the Prep shortcut, and shows the selected job's full status in its work area. A real bench trial is still needed.

### Contributions and reference fit

| Source | Combined decision | Benefit and cost |
| --- | --- | --- |
| A | Keep one active job and a named Next. Leave the large question and hidden jumper with A. | Headspace helps with a first close. Five direct steps fit alongside the mobile job. |
| B | Keep the working section and named ownership. Leave the full board in B. | Airbnb puts place beside the job. Opening M needs one fewer tap than opening a board job. A wider view of all stations costs more data. |
| C | Keep Open book, Back to service and Resume. | Linear preserves book names and destinations. A cook can keep a different place in the book and guide. |
| D | Keep a specific destination and an independent save per entry. Leave ingredient carry-over with D. | Todoist reduces retyping on a stock walk. Bringing its extra input into M would compete with cleaning. |

| Principle | A | B | C | D | M |
| --- | --- | --- | --- | --- | --- |
| Linear, familiar frame | Works, one ticket | Works, repeated lanes | Works, named books | Needs work, extra entry point | Works, stable index and writing area |
| Things 3, time context | Works, dated writer | Works inside opened job | Works, dated cover | Works per destination | Works, dated Prep and service day |
| Airbnb, work and section together | Works, section picker | Works, section above each job | Works, book and section | Works, working section shown | Works, notebook scoped to section |
| Todoist, quick entry | Works, direct form | Needs work, open a destination first | Works, book entry | Works, carry typed name | Works, direct book step |
| Flighty, now and next | Needs work, other states behind fold | Works, statuses on rows | Needs work, progress below work | Needs work, jobs secondary | Works, count and direct routes. Phone shortens status detail. |
| Duolingo, truthful progress | Works in checked fixture | Works in checked fixture | Works in checked fixture | Works in checked fixture | Works in checked fixture |
| Headspace, plain words | Works, one question | Needs work, many choices | Needs work, two Cleaning levels | Needs work, optional ingredient can look compulsory | Works, named current and next step |

### Contract fit and verification

- **Works in preview.** Warm writing paper, steel book covers, charcoal board, named Done, Reviewed, Not sent and refusal feedback. The designer measured task text at 13.46:1, secondary text at 6.44:1 and M's dark cover text at 10.28:1. Opening controls measured at least 44 px in both directions at 390 px. Keyboard step changes focus the working heading. Reduced-motion styling removes animation. Dark theme, every state contrast and glare remain unverified.
- **Checked in Chrome.** All five designs at 390, 768, 1280 and 1920 px opened, attributed a shared tick, returned to service, advanced a step, opened the owning book and resumed. All 20 paths fit horizontally. Desktop and section-screen previews show 15 status rows in B. M shows all five step targets at every tested width. [Phone](previews/M-390.png) · [Tablet](previews/M-768.png) · [Laptop](previews/M-1280.png) · [Section screen](previews/M-1920.png)
- **Checked in the standalone file.** Still serving survives reload. Reaching the closing phase leaves text and list positions in place. A failed write retains the form until explicit retry. One retry adds one row. Required checks block incomplete work. Waste, dated Prep and order requests appear in their usual demo books. Review, reopening after a late item, the section handover, cross-tab updates and ingredient carry-over were exercised. Browser Back and Forward retrace the guide.
- **Reproduced and repaired.** With a focused empty Orders form, a second tab could add an unseen item before the first tapped Mark reviewed. The action now compares against the snapshot on screen, displays the changed entry and requires another deliberate tap. A second finding returned a cook to Pans Prep after leaving a Grill draft. The canonical book now restores its section and the guide remembers its own. Changing devices while typing could send a late field-change event into the new cook's draft. Draft input is owner-scoped. The regression check repeats all three cases. [Handover checks](check-handover.cjs)
- **Reproduced and repaired.** The Home keyboard ring had 2.18:1 contrast on charcoal. The invitation now uses a light ring. Browser checks confirmed the new computed colour and keyboard movement from the selected work heading. Complete production accessibility and screen-reader verification are outstanding.
- **Not evidenced in production.** The fixtures simulate acknowledgement, worker selection and two devices on one browser origin. The actual private session, permissions, shared attribution, overlapping writes, timeouts and stale offline reads require client and rules-emulator checks. Use versioned reviews against authoritative work and stable IDs for retries. The full Cleaning checklist, shared jobs, tracked-batch disposal, tomorrow's list without a recognised cut, a second day across midnight, supplier deadlines and the 04:00 lock belong to their current books. No guessed list, date or whole-kitchen completion.
- **Readiness.** After the head chef chooses, trial an invitation in a late service, including one phone left on a single page, one busy shared screen, and a cook helping another section. Record whether the team notices once, how many leave and resume, and whether the opener finds the prep and requests. Recheck full-list density, production read costs, role enforcement and the locked screen separately.

The head chef selected M for the timed preview. The production decision is open.
