# Cover stats in the Kitchen Book: council round 1

**Asked, 2 December 2026:** can KitchenSnap report the numbers it reads from the ODM's Current Shift Stats box back to the book? E is the kitchen (meals done, average minutes to prepare), D is front of house (average minutes to get food to the table, the manager's number). Lunch is the 15:45 picture and dinner the 21:15 picture; they are separate shifts. Covers is always 0.

This is role-based analysis from a written proposal, an evidence packet of the current contracts and Preview screenshots of the admin Inbox (test stand-in, example data). It is not research with staff.

## Verdict: Build smaller (5 of 5)

| Reviewer | Verdict | Main point |
| --- | --- | --- |
| Cook mid-service | Build smaller | Nothing changes on a service page. Keep it that way in writing: a live "kitchen 16 min" at 19:30 is a pressure stick that lumps braises with fries. Day totals only, never by person or section. |
| Head chef | Build smaller | Real but small: one person, once a day, and the email already carries the picture. Test cheaply first: numbers as words in the email. Front of house stays in the email (the manager has no role in the book). A misread number needs a fix where it is seen. |
| Skeptic | Build smaller | The email does most of it. Stage it: numbers in the email beside the picture for two to four weeks, then the book. Break-it: a misread (14 read as 74); a whole-day versus dinner-only count; a late send after midnight; a PC paired at the wrong venue. |
| New starter | Build smaller | E, D, covers and "current shift" mean nothing to a new head chef. Say "Meals" and "Kitchen time". "Not read" and "no report" in words, not a dash or a grey number. |
| Keeper of the book | Build smaller once the write path is proven, Your call until then | App Check is enforced for Firestore (22 Oct 2026): a Windows app cannot get a token without a project-wide debug pass, which would be a master key on the PC. Cheap if folded into the nightly record (no phone reads). |

**Disagreement:** the keeper would not build any book part before a safe write path exists; the others agreed on staging.

## Leading break-it findings

| Scenario | Disposition |
| --- | --- |
| A number misread (14 as 74, a column swapped) | KitchenSnap 1.2: a time over 240 min is not read; meals that differ between E and D are flagged; every number sits under its picture in the email. Checked in synthetic parser fixtures; the Windows reader itself is not evidenced. |
| The PC writing to the book | Not built. App Check rules it out; a later step would read the report email server side. |
| Whole day versus dinner only | Answered by the owner: separate shifts, so the day is lunch plus dinner. |
| A late send after midnight | KitchenSnap 1.2 sends a late report for a day with no email, under that day's date. Schedule checks pass; not evidenced on Windows. |

## Recommendation and what was chosen

Stage 1 (chosen by the owner, 2 December 2026, and built in KBSnap 1.2 (then called KitchenSnap), [note](../kbsnap.md)): the numbers go into the email as words beside the picture, with a data line a program can read later. Nothing changes in the book.

## The owner's direction for stage 2 (2 December 2026)

Asked who should see the numbers, the owner chose B: everyone, as a motivator, with the mascot cheering, and in Your season. Not per chef: the numbers are the whole kitchen's, so no name sits next to them. Round 2 draws three designs from this:

- **Home, the next morning, for the whole team:** one line, team words only, for example "Yesterday the kitchen sent out 312 meals. Busiest Tuesday yet." Volume and records are celebrated. A slow night is never shown to the team and nothing is ranked; kitchen time stays with the head chef (the cook's warning in round 1: a live time on the pass becomes a pressure stick).
- **The mascot cheers on a record:** the busiest day so far, the best for that weekday, a milestone (for example the 10,000th meal of the season), with his existing plays (`docs/kitchen-mascot.md`). Once a kitchen day, never during service, never over a list.
- **Your season:** the meals go into the kitchen's season panel and "our biggest night" ([Your season](../staff-recap-options/brief.md)). A personal "meals sent out on your shifts" panel would put the kitchen's number next to one person, so round 2 asks the council and the owner before it is drawn.
- **The head chef keeps the detail:** the Inbox line with kitchen and front of house times, the weekday trend and prep hints (option A), as before.
- **Before any of it:** 14 days in a row where KBSnap's numbers match the pictures (the nightly check in [Kitchen covers log](../kbsnap.md) says when), and a way for the numbers to reach the book without the kitchen PC writing to it (App Check), which round 2's keeper settles.

Stage 2 (not built, needs the owner's OK after the numbers have matched the pictures for a few weeks): the nightly job reads the report email and keeps the kitchen numbers in the nightly record, an Inbox line and a Dashboard trend, with a Change to fix a misread; front of house stays in the email; nothing on service pages. Round 2 (three designs) runs then.
