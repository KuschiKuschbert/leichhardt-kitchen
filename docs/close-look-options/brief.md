# Chef looked: last night's close, by section (2 December 2026)

The head chef, approving Pack down in one tap (#977): "let's build that, and obviously we need to track that behaviour, who ticks what when, and then have an evaluation / double check label for the admin and head chef in the admin panel somewhere nice."

## Round 1 (service council, 2 December 2026)

Five reviewers (new starter, cook, head chef, skeptic, keeper of the book) read the evidence packet: what each tick already saves, the nightly job, Records and the Inbox.

| Reviewer | The record | The double check | Where |
| --- | --- | --- | --- |
| New starter | Build | Build. Call it "Chef looked", because "check" already means a job's checks and the Pass check | Records; a problem reaches the cook next shift |
| Cook | Build smaller: no speed flag, since one tap makes a fast honest close look like cheating | Build, on the section, never a person | Records |
| Head chef | Build smaller: exceptions only, no list of every done job | One mark a night | Records day view; an Inbox line only when there is something to look at |
| Skeptic | Build smaller: no pattern flag that names a person (a shared screen left signed in names the wrong cook) | One mark per section per night, admin only, with its time | Records only |
| Keeper of the book | Build smaller: the action log already holds it all; only the nightly summary is missing, at about 30 to 150 reads a night | Build, minimal: one small record | Records; an Inbox line as a link |

Agreed: no speed or after-shift flag, the 03:00 nightly job does the reading (no reads on the phones), Records' day view, admin only, names on screen only (never in print or CSV, as Records already does). Disagreed: one mark a night or one per section, and whether cooks hear of a problem.

The head chef chose:
- **A problem found:** it sends a kitchen mail to the head chef, sous chefs and admin, and becomes a short line on the chef to-do list.
- **Flags:** facts only, no after-shift flag.
- **Granularity:** per section.
- **Design:** one design with a clickable preview, no round 2.

Asked for the least setup trouble, the recommendation and the head chef's choice (2 December 2026):
- **Exception first:** a quiet section (every job done, no Someone else, nothing undone) sits in one group with one All good for them all; a section with something unusual comes first, with its own All good or To fix.
- **To fix does both at once:** one save writes the look, sends the kitchen mail (Safety, Today) and adds the to-do line, for example "Fix: Turn off and clean fryers (Hot larder, Fri 27 Nov close)". No second button in the mail.
- **Nothing to set up:** recipients are the roles the book already has.
- **The Inbox** shows only while a section with something unusual has no look, and opens the night in Records. A quiet night puts nothing there.

Dropped from the first mock-up: "Changed since Chef looked". A night cannot change after it ends (a completion is written only on its own day), so the look never goes stale.

Preview: the private artifact "Chef looked" (version 2), on the real Records page at 1280 and 390 px.

## How it is built

1. **The nightly facts** (`scripts/records-core.mjs` `closeDay()`, `scripts/analysis.mjs`). For the night the 03:00 run has just finished, each Pack down station is kept on that day's Records row as `fs.pk`:
   - **Counts:** jobs due and done.
   - **What went wrong:** jobs not done, not possible (with the note) and awaiting Pass check.
   - **Who and when:** who was credited, and the first to last tick in the server's time.
   - **Someone else:** jobs credited to someone other than the person signed in.
   - **Undone and done again:** each such job, with its times.
   - **q:** a quiet station.

   A station is found by the job's template (`pd-hot-`, `pd-grill-`, `pd-pans-`, `pd-fry-`), never by name. A night is worked out once and carried for 14 nights. An older night says "not kept", never "nothing unusual". The cost is one read per action that night, read on the server.
2. **The look** (one record per station per night, admin only, rules first), the Records block, the Inbox line and To fix.
