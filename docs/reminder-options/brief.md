# Prep date reminders

The head chef chose D, **Expiry check on Prep**, for implementation on 29 November 2026. Open [the design comparison](index.html#council) to try the ten chart scenarios, compare four placements and record a design decision. The [busy prep shift](index.html#busy-prep) opens the revised D with 14 prep jobs and 12 batch checks. All work uses synthetic batches. The single HTML file contains the Kitchen Book mark, local fonts, their licences and the full simulator.

## Where the reminder belongs

All five first-round service council roles favoured a smaller release with stable batch identity and a persistent section check. In round two the cook, head chef, skeptic, new starter, keeper, screen designer and interaction designer each scored Expiry check 4/5, inline on Prep 3/5 and a shift bell 2/5. These rankings cover A, B and C. The cook and interaction designer later exercised the combined D and preferred it for a busy list. These are role-based reviews. A kitchen service trial remains outstanding.

| Placement | Opening the batch | What stays visible | Trade-off |
| --- | --- | --- | --- |
| [A · On the Prep list](index.html#design-A) | Open the dated row before normal Prep | Due checks and quiet upcoming checks | Many due batches can crowd Prep |
| [B · Expiry check](index.html#design-B) | Open the batch in the fold underneath Prep | Closed summary names the first batch and its status | Cooks can miss the fold on a busy section |
| [C · Shift bell](index.html#design-C) | Open the ping or the section list | Dismissal leaves the physical check open | Extra signal and section delivery logic |
| [D · Expiry check on Prep](index.html#design-D) | Expand the row inside the section and select the physical batch | A closed 44 px row shows a count and urgency, followed by ordinary Prep jobs | The batch name takes one tap to reveal |

Each design opens the same fresh Pans cover shift on Thursday 3 December 2026. Pumpkin soup batch A was due Wednesday and batch B is due Thursday. D’s shift reminder covers fixed shelf-life or use-by batches that were already overdue when the next cook took over. Dismissing or opening that reminder leaves the batches available until someone records a physical outcome. Quality and ambiguous-label checks stay on the section list.

For the original three, B was the council’s choice. The cook and interaction designer tested D again after the head chef requested an inline expansion and shorter details. The heavy Pans fixture has 14 prep jobs, 4 overdue batches and 8 checks due today. The phone (390 × 844) showed 6 complete jobs below the closed control, and the 1920 × 1080 section screen showed 13. Opening the list shows the first 3 checks and a disclosure counting the other 9, including 1 overdue. A selected batch shows its preparation or opening date, applicable deadline, instruction and outcome controls in place. Chart and label details have their own disclosure.

On the 390 × 844 phone preview, the open soup check now takes 136 px including the batch heading, down from 232 px. Both routine Prep jobs fit above the fixed Add button with the check open. The heading shows the tub’s identity and dates and toggles the check. **Details** opens the chart and label information. The three stock and Prep buttons stay on one line with 44 px touch targets, including at the 320 px phone width. Bench readability and live service use still need kitchen staff testing.

## App contracts and verification

### Prep more and daily Wastage

The [discard and prep more example](index.html#top-up-and-waste) opens Thursday’s Pans shift on the older of two tubs of pumpkin soup. **Prep more** on the batch, or on its discard confirmation, starts a job for a fresh, separately labelled tub. It finds today’s unfinished line for the same food and section. If one exists, the cook goes straight to it. Otherwise one tap adds a line, with **Undo** on the confirmation. Planning a job preserves the old tub’s deadline. When the fresh tub is ready, the cook ticks the job, selects its storage and uses **Made today** or enters the actual prep date. The chart counts that day as day one. An earlier package use-by still applies.

Choosing **Discarded** opens Kitchen Book’s Wastage units and reasons alongside the batch and the disposal day. The cook enters the measured amount left in the tub. An expired fixed-life or use-by batch suggests the expiry reason. **Log wastage** closes that batch and records the amount once. The receipt opens the sheet for the day of disposal, even if the tub was made earlier. If the tub was used up in service, **Already used up** closes it without a Wastage entry. The ordinary Add sheet also offers due tubs when the cook types the same food and can confirm which tub was finished.

In the [next-day recheck example](index.html#next-day-recheck), Pans requests more pumpkin soup on Tuesday 1 December from Batch B. The Prep confirmation clears after nine seconds when it offers **Undo**, or after three and a half seconds for a plain confirmation. Focusing **Undo** pauses the timer. The job stays on the list. Advance the preview to Wednesday 2 December and open **Expiry check** to see that tub’s stock check. Its chart deadline is Thursday 3 December. Repeating **Prep more** on Tuesday schedules one check per physical tub. A different tub can share the prep job and still have its own check. An unanswered check carries forward. Recording a best-before or visual quality assessment keeps the stock follow-up available while the tub is present. **Still here** records that the section found the tub and keeps its original date and instructions. **Used up** or **Discarded** clears its follow-up. Planning replacement stock from a discard confirmation only creates or finds the prep job.

### Implemented app

On today’s Prep list, open the section and expand **Expiry check**. The first three checks appear in urgency order. Each row identifies a particular tub. Another disclosure opens the rest. A shift reminder appears within the section for relevant outstanding stock. The section screen can be left open across Brisbane midnight.

A recognised food tick writes the native Prep completion and a linked batch together. Staff can continue with one tap and fill in the physical label from the fold. An unrecognised food can be tracked through **More → Tick and label batch**. A replacement job asks for the label when ticked. The shared screen still records who prepared it. The hourly job can supply a section-specific category hint. Renaming a line or moving it to a different section invalidates that hint.

**Prep more** reuses one compatible unfinished job. Tomorrow’s check belongs to the original tub. Repeated taps for that tub on the same day share one follow-up. Replacements after disposal start a separate job. **Discarded** requires an amount, unit and reason. Closing the batch and creating its Wastage line are one accepted write, dated to the disposal. **Already used up** closes a tub without a Wastage line. Ordinary Add offers matching due tubs to select explicitly.

If midnight or the PIN lock interrupts a label or a measured discard, the original recorder can resume it on that device. A discard carried over midnight asks which day the food was thrown away. An unfinished replacement label follows the matching rolled Prep job and keeps the entered prep date. Cancelling the shared screen’s worker picker abandons the tick.

| Busy Pans section, after the shift confirmation clears | Full prep jobs visible before | With expiry fold closed |
| --- | ---: | ---: |
| 390 × 844 phone | 6 | 6 |
| 768 × 1024 tablet | 12 | 11 |
| 1280 × 900 laptop | 9 | 8 |
| 1920 × 1080 section screen | 12 | 11 |

With the shift confirmation still on screen the phone held five complete jobs before and after. The tablet held ten before and after. [Implemented phone screen](expiry-check-phone.png)

The synthetic service fixture contains 14 unfinished jobs and 12 section batches. Ten are overdue, one is due today and one is upcoming. Browser hit-testing excluded rows obscured by the fixed Add control. The test used the actual notebook and the browser suite’s font environment. Ordinary Add and Tick kept their one-tap entry points. These figures describe the implemented app in the test environment. The earlier figures above describe the design preview.

### Desktop Prep sidebar

The following records the original sidebar decision. The [chosen Prep layout](../prep-handy-options/brief.md#chosen-layout) moves the highlighted expiry card to the top.

Verdict: Build. The head chef chose two cards in Handy. From the existing 900 px two-page breakpoint, the Quick add heading stays visible while its suggestions scroll. The next card names the section and shows its expiry count. The previous position of Quick add preserves the Done today jump. A section with stock can show its card even when there are no suggestions. A confirmed empty section gives the space back. Phones, narrower tablets and the wall board keep the inline check.

The Service Council quick check used the existing notebook surfaces, section count and orange **Prep more** action. Keeping ordinary work in the main list fits the Things 3 principle of revealing detail on demand. The cost on desktop is looking across to Handy for the stock count. Expanding the check and choosing a tub still takes two taps. Quick add still takes one.

In the real notebook with synthetic stock, 26 suggestions occupied 1,344 px before the change. On the 1280 × 900 laptop they now scroll within 162 px. Fully visible unfinished jobs increased from eight to nine at 1280 px and from twelve to thirteen at 1920 px. At 390 px the list showed six both ways. Resizing with a tub selected kept the same check, keyboard focus and section subscription. [Desktop screenshot with Quick add and two due tubs](expiry-check-desktop.png)

### Done today and Quick add

These measurements describe the first draft, design A. After the [full council](../prep-handy-options/brief.md), the head chef chose B with highlighted Expiry check first and Done today last.

The head chef asked for less space for completed jobs ahead of the first expiry checks. The Service Council quick check favoured keeping the latest ticks visible. Scroll inside Done today for an earlier job or its Undo. The progress count takes the cook directly to the latest tick. Quick add shows what a tap will write, including the usual amount and destination section. When the desktop card has more than 12 suggestions, its heading includes Find item or section.

In the implemented notebook with 12 finished jobs and 26 suggestions, Done today occupied 322 px from its heading to the start of Quick add at both desktop widths on base `39a4b98d`. The same span now takes 135 px. On the laptop, the section’s entire Expiry check fits inside Handy. If Closing soon also appears, the cook needs a short scroll on the laptop. The section screen fits the check in both cases. Earlier completed jobs take more scrolling inside the shorter list. [Laptop screenshot with a due check](compact-prep-handy.png)

| Screen | Fully visible unfinished jobs, before and after | Taps to add a suggested job, before and after |
| --- | --- | --- |
| 390 × 844 phone | 5 | 2, including Add a line |
| 768 × 1024 tablet | 10 | 2, including Add a line |
| 1280 × 900 laptop | 8 | 1 |
| 1920 × 1080 touch section screen | 11 | 1 |

These measurements used the browser test kitchen, a Pans section shift, default text size and a due batch. The short history uses the book’s normal paper and muted ink. The due batch keeps the stronger section cue. Things 3 informed the size of the history, and Todoist informed showing the add defaults before a tap. Browser checks covered scrolling to older ticks during a live update, Undo, returning focus from the progress count, the displayed Quick add destination and the section check. This was a role-based review with synthetic data.

### Storage and release

The venue flag enables this chart at Leichhardt. Each kitchen stores its batches under its private `expiryBatches` collection. A batch ID includes its Prep day, source line ID and tick time. Undo and later re-ticks keep completed stock outcomes and measured wastage attached to their original tub. Label details, stock checks and Wastage use revision checks to reject stale actions. A queued disposal retains its original day and stays pending until acknowledged. Planning against another cook’s live jobs needs a connection.

Today’s chosen section watches up to 100 open batches plus one lookahead. Additional pages load on demand. The existing Prep list supplies job and section data. On All, the head chef and sous chefs read every section's open batches each time they come to it, back from a section included, and on Check again, 101 tub reads at most for each look, with no listener ([every section](../expiry-seen-options/brief.md#chosen-and-built-step-1)). Homes, other venues and unrelated work pages can open without this stock query. Section checks appear inside Kitchen Book. [Private access and daily sessions](../device-sessions.md) · [Backup, recovery and kitchen PIN moves](../backup-recovery.md)

Publish the compatible additive rules and verify the venue’s query indexes and live Lock probe before releasing the client. Updating the client distributes the complete dated-batch shell. A client rollback leaves existing stock and Wastage entries intact. Restore clients and rules together through the normal release process.

### Date rules

The check date for a fixed number of days is the actual prep or opening date plus the number of chart days minus one, capped by any earlier package use-by. A late tick cannot establish the true start date. Check BB and WIBIT prompt quality checks. A prohibited storage combination or an ambiguous match needs attention without an invented shelf life.

The design used the Prep and team code, the matcher, the Pings and push contracts, label rotation and the current visual system. Today's tick attribution and the latest-day matcher report alone cannot carry batches across shifts. Brisbane midnight and the 04:00 PIN boundary are independent.

The static preview was exercised at 390, 768, 1280 and 1920 px against real Kitchen Book screen references. The scenarios cover different batches of the same food, a late tick, earlier use-by, date shifting across a leap day, one-day food, best-before, visual checks, prohibited storage, shift changes, offline outcomes and restoring a tick after disposal. Saving a design decision records it in the reviewer's browser. Copy or download shares that decision separately.
