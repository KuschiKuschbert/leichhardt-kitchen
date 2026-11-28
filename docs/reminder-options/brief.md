# Prep date reminders

Decision pending. Open [the design comparison](index.html#council) to try the ten chart scenarios, compare four placements and record a design decision. The [busy prep shift](index.html#busy-prep) opens the revised D with 14 prep jobs and 12 batch checks. All work uses synthetic batches. The single HTML file contains the Kitchen Book mark, local fonts, their licences and the full simulator.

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

Live integration would need a persistent batch ID on each discard and a stable ID for each disposal action, so retries and double taps cannot duplicate Wastage. The batch outcome and Wastage entry should save together after checking the cook’s Prep and Wastage permissions. Offline entries in the preview show as waiting and enter the saved totals on reconnect. A live implementation also needs to reconcile queued entries against the original Brisbane kitchen day, including when an offline device reconnects the next day.

A live section reminder would store the source batch ID and next Brisbane calendar date with the prep operation, deduplicate the batch/day pair, and check the batch’s latest outcome before showing or sending it. Acknowledging the follow-up should update only the stock check.

### Date rules

The check date for a fixed number of days is the actual prep or opening date plus the number of chart days minus one, capped by any earlier package use-by. A late tick cannot establish the true start date. Check BB and WIBIT prompt quality checks. A prohibited storage combination or an ambiguous match needs attention without an invented shelf life.

The design used the Prep and team code, the matcher, the Pings and push contracts, label rotation and the current visual system. Today's tick attribution and the latest-day matcher report alone cannot carry batches across shifts. Live integration would need a persistent batch identifier, confirmed dates and storage, scoped section delivery and acknowledgement, idempotent offline recovery, and rules tests. Brisbane midnight and the 04:00 PIN boundary are independent.

The static preview was exercised at 390, 768, 1280 and 1920 px against real Kitchen Book screen references. The scenarios cover different batches of the same food, a late tick, earlier use-by, date shifting across a leap day, one-day food, best-before, visual checks, prohibited storage, shift changes, offline outcomes and restoring a tick after disposal. Saving a design decision records it in the reviewer's browser. Copy or download shares that decision separately.
