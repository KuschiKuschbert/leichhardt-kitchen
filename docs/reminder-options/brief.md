# Prep date reminders

Decision pending. Open [the design comparison](index.html#council) to try ten chart scenarios, add a sample Prep line, compare four placements on the same shift and record a design decision. All work uses synthetic batches. The single HTML file contains the Kitchen Book mark, local fonts, their licences and the full simulator.

## Where the reminder belongs

All five first-round service council roles favoured a smaller release with stable batch identity and a persistent section check. In round two the cook, head chef, skeptic, new starter, keeper, screen designer and interaction designer each scored Expiry check 4/5, inline on Prep 3/5 and a shift bell 2/5. These rankings cover A, B and C. The cook and interaction designer later exercised the combined D and preferred it for a busy list. These are role-based reviews. A kitchen service trial remains outstanding.

| Placement | Opening the batch | What stays visible | Trade-off |
| --- | --- | --- | --- |
| [A · On the Prep list](index.html#design-A) | Open the dated row before normal Prep | Due checks and quiet upcoming checks | Many due batches can crowd Prep |
| [B · Expiry check](index.html#design-B) | Open the batch in the fold underneath Prep | Closed summary names the first batch and its status | Cooks can miss the fold on a busy section |
| [C · Shift bell](index.html#design-C) | Open the ping or the section list | Dismissal leaves the physical check open | Extra signal and section delivery logic |
| [D · Prep cue + expiry check](index.html#design-D) | The cue or shift ping opens the same expiry list | An outstanding check appears above Prep, with the dated batch named | The cue costs one Prep row on a busy screen |

Each design opens the same fresh Pans cover shift on Thursday 3 December 2026. Pumpkin soup batch A was due Wednesday and batch B is due Thursday. D’s shift reminder covers fixed shelf-life or use-by batches that were already overdue when the next cook took over. Dismissing or opening that reminder leaves the batches available until someone records a physical outcome. Quality and ambiguous-label checks stay on the section list.

For the original three, B was the council’s choice. For a trial on a busy list, the two follow-up reviewers preferred D. In the eight-job, 390 × 844 phone example, B showed seven Prep rows and its expiry fold was below the visible area. D showed six Prep rows plus the overdue tub. Going from D’s cue to a recorded physical outcome took three taps. B’s initially open list took two. These measurements concern the synthetic preview. Bench readability and service use still need staff testing.


## App contracts and verification

The check date for a fixed number of days is the actual prep or opening date plus the number of chart days minus one, capped by any earlier package use-by. A late tick cannot establish the true start date. Check BB and WIBIT prompt quality checks. A prohibited storage combination or an ambiguous match needs attention without an invented shelf life.

The design used the Prep and team code, the matcher, the Pings and push contracts, label rotation and the current visual system. Today's tick attribution and the latest-day matcher report alone cannot carry batches across shifts. Live integration would need a persistent batch identifier, confirmed dates and storage, scoped section delivery and acknowledgement, idempotent offline recovery, and rules tests. Brisbane midnight and the 04:00 PIN boundary are independent.

The static preview was exercised at 390, 768, 1280 and 1920 px against real Kitchen Book screen references. The scenarios cover different batches of the same food, a late tick, earlier use-by, date shifting across a leap day, one-day food, best-before, visual checks, prohibited storage, shift changes, offline outcomes and restoring a tick after disposal. Saving a design decision records it in the reviewer's browser. Copy or download shares that decision separately.
