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

From the folded row it took three taps to record an outcome. Back to prep then collapsed the list and focused the first unfinished checkbox in one tap. In the phone preview the first batch’s disposition button was 137 px below its row, compared with 1,157 px in the earlier D heavy-list test. These are preview measurements. Bench readability and live service use still need kitchen staff testing. The review keeps an earlier D decision identified as a decision on the prior layout.

## App contracts and verification

### Repeat prep and daily Wastage

The [repeat prep and discard example](index.html#stock-and-waste) opens Thursday’s Pans shift with two dated tubs of pumpkin soup. In **Add a line**, typing “Pumpkin soup” offers the due and overdue tubs from that section, oldest deadline first. Each choice shows the batch label, storage, batch date and due date. Only two choices appear before the disclosure. A top-up takes the usual Add action. Ticking **Used up** beside a specific tub and adding the line closes its check without a Wastage entry. Cancelling abandons the draft. Matching an acceptance-chart category establishes the rule for a food. Closing a tub requires its own identity and an explicit outcome.

Choosing **Discarded** on a batch opens the existing Wastage units and reasons alongside its name, section, batch label and discard date. The cook enters the measured quantity. An expired fixed-life or use-by batch suggests the expiry reason. **Log part · keep check open** adds that amount to the day’s sheet and preserves the original due date. **Log wastage · close batch** records the amount discarded in that action and removes the tub from active checks. A partial and a final discard appear as separate amounts. The receipt opens the sheet for the day of disposal, even if the batch was made earlier.

Live integration would need a persistent batch ID on each discard and a stable ID for each disposal action, so retries and double taps cannot duplicate Wastage. The batch outcome and Wastage entry should save together after checking the cook’s Prep and Wastage permissions. Offline entries in the preview show as waiting and enter the saved totals on reconnect. A live implementation also needs to reconcile queued entries against the original Brisbane kitchen day, including when an offline device reconnects the next day.

### Date rules

The check date for a fixed number of days is the actual prep or opening date plus the number of chart days minus one, capped by any earlier package use-by. A late tick cannot establish the true start date. Check BB and WIBIT prompt quality checks. A prohibited storage combination or an ambiguous match needs attention without an invented shelf life.

The design used the Prep and team code, the matcher, the Pings and push contracts, label rotation and the current visual system. Today's tick attribution and the latest-day matcher report alone cannot carry batches across shifts. Live integration would need a persistent batch identifier, confirmed dates and storage, scoped section delivery and acknowledgement, idempotent offline recovery, and rules tests. Brisbane midnight and the 04:00 PIN boundary are independent.

The static preview was exercised at 390, 768, 1280 and 1920 px against real Kitchen Book screen references. The scenarios cover different batches of the same food, a late tick, earlier use-by, date shifting across a leap day, one-day food, best-before, visual checks, prohibited storage, shift changes, offline outcomes and restoring a tick after disposal. Saving a design decision records it in the reviewer's browser. Copy or download shares that decision separately.
