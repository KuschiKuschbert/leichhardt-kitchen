# Done today and Quick add on Prep

## Chosen layout

**29 November 2026. The head chef chose B’s controls and changed the order.** Expiry check comes first in the wide Prep notebook. The header uses amber with a labelled dark-orange count when a check needs attention and steel when the section only has upcoming stock. The existing inline check stays with the section on phones, tablets and the wall board. Quick add shows three ranked Add rows and search behind More suggestions. Done today comes last with one latest receipt, eligible Undo and access to all earlier entries.

![Chosen wide notebook detail](shots/Chosen-handy.webp)

**Implemented app, synthetic shift.** On the 1280 px laptop, the top of Expiry check is at y317 both normally and with Closing soon, compared with y823 for B in the warning fixture. At 1920 it also stays at y317. The ordinary phone, tablet, laptop and section-screen views retain 6, 10, 8 and 11 whole unfinished Pans jobs. Adding a usual suggestion takes two taps from narrow Prep or one from the wide notebook. The progress count opens all 12 receipts in one tap. Each four-width walkthrough exercised the section fold, a search for the last of 26 suggestions, its receipt and Undo. [Phone](shots/Chosen-390-prep.webp) · [Tablet](shots/Chosen-768-prep.webp) · [Laptop](shots/Chosen-1280-prep.webp) · [Section screen](shots/Chosen-1920-prep.webp) · [Closing soon on laptop](shots/Chosen-1280-closing-prep.webp)

**Outstanding writes.** The latest receipt can sit below the visible laptop pane while Closing soon is showing. On Prep the existing signal notice names a waiting completion. With three newer jobs ticked in the 1280 px fixture, the outstanding row sat below the pane, while its name was fully visible in the signal notice. One tap on progress revealed the row. The notice cleared its name on acknowledgement. The refusal and retry control stayed visible on the live job. [Measured pending and retry](shots/Chosen-pending.json)

The council recommendation below records its review of the original three and the combined alternative. The chef’s subsequent order and highlight are implemented in draft PR #926. The original proposals and scores remain available for comparison. The implementation review also checked the closed count on a partial, offline or pending stock list and keyboard focus when another cook takes the last suggestion. [Originals](index.html) · [Earlier alternative](index.html#M)

## What the kitchen asked for

Keep completed work lightly visible on Prep, free space for the coming section expiry checks and make frequent additions easier. On main the history heading and its 280 px scrolling list took 322 px before Quick add. The laptop showed no due check on opening the synthetic busy shift. The team’s actual frequency of using history, undoing a tick or searching for a rare item is unknown.

The shared packet covered the approved Prep notebook, its one-tap history jump, the existing Add a line sheet, touch targets, truthful save states and the section expiry placement. A cook can see the amount and destination before accepting a suggestion. The displayed order uses the existing due, weekday and regular suggestions, with duplicates and items already on the list removed. The normal Add form remains available for changing defaults. No option adds a route, overlay, permission, stored field or data read. [Prep book](../prep-book.md) · [Expiry decision](../reminder-options/brief.md) · [Service rules](../../CLAUDE.md) · [Placement](../design-patterns.md) · [Past design misses](../design-misses.md) · [Feedback](../action-feedback.md) · [Surface colours](../surface-colours.md) · [Operational meanings](../colour-coding.md) · [Motion](../loading-motion.md)

## Round 1 and design frame

**Build smaller, 5 of 5.** The working cook asked for a visible last tick, Undo and vertical suggestions. The head chef wanted evidence before making search permanent. The skeptic required recovery to stay visible during an interruption. The new starter wanted Add and the actual section written out. The keeper wanted to reuse the existing data, ranking, recovery and permission checks. They agreed on preserving full history one tap from progress. They differed on how much space finding an occasional suggestion deserves.

The independent interaction designer framed the options before the alternatives were drawn. Keep the real work, tick, Urgent, On it and Recipe in their present positions. A failed write or a real deadline earns attention. Keep everyday history inline, fold older receipts, or move the support history lower while retaining the progress jump. Suggestions could stay in a bounded list, expand from a shortlist, or page by touch. The phone and tablet should use the existing Add sheet. The wide notebook should keep amount and section readable and give the expiry check room. Repeated use must preserve the cook’s place when another cook changes a job. None of these placements requires a new pop-up.

Five necessity reviewers, a separate design-frame author and seven fresh scoring reviewers worked independently. The prescribed Claude Opus model was unavailable. All roles used Codex GPT-6.2 Astra at high reasoning effort, in batches limited by reviewer capacity. These are role-based judgements using synthetic kitchen work. They do not establish actual staff preferences.

## Three original designs

| Design | Done today | Quick add | Trade-off on shift |
| --- | --- | --- | --- |
| **A · Recent ticks and search** | A shallow scrolling list exposes about two recent ticks. | Desktop search sits above long lists. Phone and tablet retain the horizontal chips. | Helpful for comparing recent jobs and directly searching on desktop. A queued tick can disappear inside the list as other cooks finish jobs. |
| **B · Latest tick and shortlist** | One latest receipt plus any older pending ticks. Show earlier opens older entries. | Three explicit Add rows. More suggestions opens the complete ranked list and find field on every device. | A known rare item takes an extra tap on desktop. The expiry count needs a short scroll on a laptop when Closing soon appears. |
| **C · Browse by touch** | History follows the section expiry check on wide screens. Show all opens the history. | Three offers per page with Previous, Next and position. | The whole expiry count fits on the busy laptop. A cook who knows the last item still taps Next eight times. |

| A · Recent ticks and search | B · Latest tick and shortlist | C · Browse by touch |
| --- | --- | --- |
| ![A, two latest ticks and a searchable quick list](shots/A-handy.webp) | ![B, latest tick with Undo, three Add rows and More suggestions](shots/B-handy.webp) | ![C, a three-item pager followed by expiry and history](shots/C-handy.webp) |

A and B differ in both how history opens and how suggestions are found on narrow screens. B and C differ in card order and search versus paging. A and C differ in card order, history depth and how Quick add works on every screen. Choosing C would change the usual history placement and omit search on lists over 12. Both departures would need the chef’s choice.

## Measurements

**Preview on the actual notebook shell.** Baseline was main at `39a4b98d`. A was the draft at `f62d188d`. B, C and the mix decorated that same local app in the click-test kitchen. A synthetic Pans cook had 14 seeded unfinished Pans jobs, 12 completions, 26 ranked suggestions and one due batch. The warning scenario also displayed Closing soon. The fixtures loaded the book’s Barlow, Barlow Condensed and Caveat fonts, used default text size, reduced motion, touch at 390/768/1920 and mouse at 1280. A separate large-text check and a chef-role cold-list check supplement those captures.

| Same task or cost | A | B | C | Alternative mix |
| --- | --- | --- | --- | --- |
| Add usual first suggestion from Prep, 390/768 · 1280/1920 | 2 · 1 taps | 2 · 1 | 2 · 1 | 2 · 1 |
| Find and add suggestion 26 on desktop | Focus search, type, Add | More, type, Add | 8 Next, Add | More, type, Add |
| Find and add suggestion 26 on phone/tablet | Open Add a line, scroll the chips, tap the item. Swipe count unmeasured | Open Add a line, More, type, Add | Open Add a line, 8 Next, Add | Open Add a line, More, type, Add |
| Reach all 12 completions from progress | 1 tap | 1 | 1 | 1 |
| Whole unfinished Pans jobs visible at 390/768/1280/1920 | 6/10/8/11 | 6/10/8/11 | 6/10/8/11 | 6/10/8/11 |
| 1280 px history block height | 125 px | 94 px | 91 px | 94 px |
| Ordinary laptop, top of expiry summary | 702 px | 664 px | 556 px | 550 px |
| Laptop with Closing soon, top of expiry summary | 861 px, below pane | 823 px, partly visible | 725 px, fully visible | 720 px, fully visible |
| Latest eligible Undo fully in opening laptop view, ordinary / Closing soon | Yes / yes | Yes / yes | Yes / no | Yes / no |
| Navigation and delivery estimate | Same page or current Add sheet. Already in draft | Same page/sheet. One draft PR | Same page/sheet. One draft PR | Same page/sheet. One draft PR |
| Relearning and implementation risk | Low. Nested scrolling and restored position | Low. Two named disclosures and search focus | Higher. Learn paging and new card order | Moderate. Learn shortlist and new card order |

The same-script baseline also showed 6/10/8/11 jobs. Its full expiry summary began at y903 on the ordinary laptop. At 1920 × 1080, all four options showed the entire expiry summary even with Closing soon. At 390 and 768 it stayed inline with the section jobs. Narrow screens use progress to reach the history below the jobs. The earlier draft’s five-row phone figure used a different capture/counting setup. Comparisons in this table use only the same-script baseline. [Fixture](shift.cjs) · [Capture and task assertions](capture.cjs) · [Screen measurements and images](shots/)

## Round 2 scores

A score of 5 is best for daily kitchen use. Every scorer ranked B first among the three originals.

| Independent reviewer | A | B | C | Order | Preference after considering A + B + C, before seeing the combined preview |
| --- | ---: | ---: | ---: | --- | --- |
| Cook mid-service | 2 | 4 | 3 | B C A | Mix. Labelled additions, search behind More, due check ahead of history. |
| Head chef | 2 | 4 | 3 | B C A | Mix. Fit the full check on the warning-heavy laptop. |
| Skeptic | 3 | 4 | 2 | B A C | B. Keep the receipt near the cook and avoid paging. |
| New starter | 3 | 5 | 2 | B A C | B. Show earlier and Add make the actions clear. |
| Keeper | 3 | 5 | 2 | B A C | B. Preserve named pending work alongside the latest tick. |
| Kitchen screen designer | 3 | 4 | 2 | B A C | Mix. Keep the deadline visible and preserve named Add rows. |
| UX and interaction designer | 3 | 4 | 2 | B A C | B. Keep the receipt and its correction together. |
| **Total out of 35** | **19** | **30** | **16** | **B A C** | **Four for B, three for the mix at this stage.** |

## The combined alternative

| Source | Take or reject | Principle, kitchen consequence and evidence |
| --- | --- | --- |
| A | Take the ranked, bounded list searched by item or section when expanded. Reject the always-visible field and horizontal chips. | Todoist. A known far item stays findable. The extra More tap buys everyday room. |
| B | Take the single latest receipt, named pending rows, direct history jump and three explicit Add rows. | Things 3 and Headspace. A usual item costs one desktop tap, with legible amount and destination. |
| C | Try Quick add → Expiry check → Done today on wide screens. Reject the pager. | Flighty. The full due count fits with Closing soon. The cost is moving the last Undo lower. |

The combined preview ran all three contributions together. Its own walkthrough added the distant suggestion once to Pans and undid it at all four widths. Its own 1280 px warning capture puts the latest row at y834, near the bottom of a pane ending around y852. The alternative received no numerical score. [Open the combined walkthrough](index.html#M) · [Ordinary laptop](shots/M-1280-prep.webp) · [Same laptop with Closing soon](shots/M-1280-closing-prep.webp)

**Focused follow-up.** The cook retained the mix preference after seeing it. The skeptic switched to the mix for handover visibility, subject to checking pending/failure feedback in the new position. The keeper then held a retry, let three other completions arrive and tested both layouts. B showed the entire named outstanding row. In the mix it was completely out of view, although the global warning and one-tap history recovery worked. The keeper supported the mix only if the named job remained visible while unsent. **B is the recommendation as drawn.** The combined alternative would need another change to meet that condition. The chef can see the useful deadline trade-off separately.

## Reference and contract fit

| Reference and tested purpose | A | B | C | Combined alternative |
| --- | --- | --- | --- | --- |
| Linear · one work surface and stable actions | Works. Original notebook | Works. Same sheet, no new route | Needs work. Pager occupies prominent space | Works. Same sheet and named actions |
| Things 3 · daily tasks first | Needs work. History competes with due work | Works. One receipt, earlier details on request | Works. Due check ahead of history | Works for the deadline. Lower Undo takes movement in the warning fixture |
| Airbnb · job, amount and destination stay together | Works in rows. Narrow chip can require scrolling | Works. Same named Add row on all widths | Works. Same offer stays together | Works. Same item context as B |
| Todoist · usual and occasional additions | Needs work on narrow. Desktop search is direct | Works. Three frequent offers and searchable remainder | Needs work. Eight Next taps to the far item | Works. Common tap cost preserved |
| Flighty · real due status in view | Needs work on warning-heavy laptop | Needs work in this one state. Count partly clipped | Works. Whole due check fits | Works. Whole due check fits |
| Duolingo · honest feedback and correction | Needs work. Three newer ticks can obscure queued job | Works in exercised sequences. Named pending and retry | Needs work. Closed history keeps pending, lower placement can hide receipt | Needs work. Named pending clipped in reproduced shift |
| Headspace · plain action words | Needs work. Some add targets use a plus | Works. Add, Show earlier and More suggestions | Needs work. Next is clear, adding relies on a plus | Works for Add and history labels |

**Where it goes.** The active list stays primary. Occasional history is a fold, while its latest receipt has a visible Undo when eligible. Suggestions stay inline on the wide notebook and inside the existing narrow-screen Add sheet. The expiry check keeps its section, state words and stronger due cue. The warning and real write feedback earn the strongest attention. The everyday cost in B is opening More for the fourth item. The measurement covers the 1920 section screen at 100%. Physical reading distance and wet-hand use are not evidenced.

| Contract | Result and limits |
| --- | --- |
| Surface purpose, state words, colour | Works for the displayed steel work-book, quiet paper, named actions, due wording and Not sent/Not saved. Section and status remain legible in words. No new brand, safety or permission meaning. |
| Text, reach and focus | Works in sampled visible history and suggestion text at 390/1280, minimum 5.26:1. First suggestion was at least 44 px high at all four widths. Extra-large text fit the measured offer bounds at 390/1280. Desktop first Add focus was visibly outlined, at least 3.33:1 for A, B and the mix, 15.9:1 for C. Other control boundaries, chip fades, all focus rings, themes and assistive technology were not exhaustively tested. |
| Ranked suggestions, known amount and destination | Works in fixture. The first offer shows the usual amount and Pans. The last offer has no inferred amount. It wrote to Pans exactly once and receipt Undo removed it in each walkthrough. No new permission or source is needed. |
| Known, unknown, pending, acknowledgement and refusal | Works in checked cases. Confirmed zero is distinguishable from No signal with no count. Unknown data suppresses Quick add, and reconnection recovers history. Refused ticks stay on the live job for retry. A held retry shows Not sent, then clears on acknowledgement. Visibility differences during concurrent completions are below. |
| Find and keyboard | B search and filtered result retained focus through unrelated edits on phone/laptop. Adding the filtered result returned focus to search with an empty-results message. C retained page position and moved focus to the next item in the same slot. A uses the original draft search on wide screens. |
| Access, motion and time boundaries | The same original add/tick/Undo handlers run. The fixture checked an eligible staff Undo and a chef opening known and unknown data. Permission enforcement, staff handover, the expiry of the staff Undo window, midnight rollover, normal-motion transitions and all device configurations were not retested by these previews. The capture used reduced motion. |

## Break-it findings and choice

| Scenario | Observation | Disposition |
| --- | --- | --- |
| Closing soon, held retry and three newer completions at 1280 | **Reproduced.** The mix had zero visible pixels of the named pending row (y878–923, pane ended at y851). B showed it at y577–622. Both retained the global pending band at y132–180. Progress revealed the full history in one tap, and acknowledgement cleared Not sent. With A, newer ticks can move the named row out of its *inner* scrolling list. | Prefer B. Keep named outstanding rows outside the history fold. The mix needs a visible named recovery cue in this state. [Original busy-shift verification](https://github.com/KuschiKuschbert/leichhardt-kitchen/blob/b26481cb096fd810bd06318b51c30caaf70aa158/docs/prep-handy-options/pending.cjs) · [Measured bounds](shots/pending-closing.json) |
| Rejected tick and a cook retries | **Checked in the synthetic kitchen.** Both B and the mix kept the refusal on the open job and the retry control visible. In the Closing soon fixture the text was at y441–457 and its 44 px control at y389–433. Retrying once worked. | Preserve current failure handling. A delayed server rejection, a physical device and actual staff use remain untested here. |
| Live redraw while finding an occasional job | **Reproduced and corrected in the previews.** B used to drop search focus, C could lose the focused position. Both were exercised again with keyboard input at 390 and 1280. | Use the book’s native render and focus-preservation paths if B is chosen. Recheck a live update while More is open, close/reopen, undo eligibility, new staff session and page position on the built version. |

The original draft’s local broad expiry suite also had a phone top-up dialog Escape timeout on unchanged main. It is separate from this design decision. The existing A tip passed the hosted browser shards. Real-device reach and reading distance still need a bench check before a chosen design is called ready.

**Chosen after the council:** B’s controls, with Expiry check first and Done today last. See the [implemented layout](#chosen-layout).
