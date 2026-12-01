# Your season in the book: brief

Started 1 December 2026, source `3124dca`. The proposal and idea list: [proposal.md](proposal.md). Role-based analysis, not research with staff.

## Round 1 verdict: Build smaller (4 of 5)

| Reviewer | Verdict | Keep | Cut |
| --- | --- | --- | --- |
| Cook mid-service | Build | 1, 2, 4, 5, 6, 10, 11, 16 to 19 | 3, 7, 8, 9, 12, 13, 14, 15 |
| Head chef | Build smaller | 16 to 19 now; 1, 4, 5, 6, 10, 11 next year | 2, 3, 7, 8, 9, 12 to 15 |
| Skeptic | Build smaller | 16 to 19, 2 or 3 reliable personal counts | 6, 8, 12, 13, 14, 15 |
| New starter | Build smaller | 16 to 19; 2, 10, 11 when there are enough records; 4, 5, 7 without a number | 1, 6, 8, 9, 12, 13, 14, 15 |
| Keeper | Build smaller | 16 to 18 now; personal panels once a field has a full season | (by data) |

**What to cut, where they agree:** 8 minutes signed, 12 first day, 13 rostered with most, 14 pings, 15 usual drink (4 or 5 of 5). Cooling checks (6) cut by 3 of 5: it reads as an audit.

**What all five keep:** the kitchen's season (16 to 18) and the head chef's typed line for each person (19).

**Disagreement**
- The cook would build personal counts now. The other four want few or none until the fields have a full season.
- The new starter would drop raw counts (1) and keep "things you helped with" without a number.

## Leading break-it findings (all Risk / Not evidenced)

1. **Wrong credit on a shared screen.** Ticks from before `preparedById` credit the signed-in chef. Repair: count only `preparedById` ticks and personal-device `doneById` ticks; print "counted since [date]" on each stat. Check: a script fixture without `preparedById`.
2. **A thin recap.** A new starter sees a row of small numbers, which reads as "you did nothing". Repair: hide any panel under a threshold; fill with the kitchen's panels and the head chef's line.
3. **Shown to the wrong person.** A Home card on a shared screen opens someone else's recap, or is read by whoever walks past. Repair: personal devices only (shared screens reach it from the chef hat or Settings), and a rules emulator row that a person reads only their own `recap/{id}`.

Also: the backup file holds only 45 days, so the season must be read from Firestore (about 6,000 to 12,000 reads once; proposal corrected). Label each recap "to [date]" so a January view is not taken as live. `receivedById` always equals the writer (`firestore.rules`), so deliveries mean "checked in by you".

## Contract fit (round 1)

Needs work. Off the service pages, lazy and one read per phone: fits. Not settled: a full-screen panel sequence is a pop-up and needs the head chef's OK; Home placement on shared screens clashes with the "<name>'s day" handover rule (`docs/home-staff-first.md`); the 390 px opening screen with the card is not measured.

## Next

The head chef picks the ideas, then round 2 draws three designs.

## The head chef's pick (1 December 2026)

"I like your recommendations, we want to keep it positive with good numbers and motivations."

- **Panels:** the kitchen's season (16), the dish the kitchen made most (17), the biggest function (18), the head chef's line for each person (19), your most-made prep item (2), recipes you made for the first time (10), new sections you worked (11). Reliable attribution only, "counted since [date]", thin panels hidden.
- **When:** "some kind of acknowledgement message for everyone once they've signed in between the last week of December and the end of the first week of January". Read as 25 December to 7 January, Queensland time (to confirm). One live showing, with the choice to skip.
- **Kept:** "for 4 months in their account no matter if shared screen or personal device". Read as to 7 May 2027 (four months after the window closes; to confirm).
- **Look:** "motions, animations and transitions with particle effect and all that, like Spotify".

This settles the round 1 questions on the swipe-through (the head chef's OK for one live showing after sign-in, skippable) and on shared screens (allowed, behind the person's own PIN).

**Clash to design for:** the New Year show (`docs/seasonal-celebrations.md`) plays at the first Home view on 31 December and 1 January, the same moment as the recap's live showing.
