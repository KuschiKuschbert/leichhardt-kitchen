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

Stage 2 (not built, needs the owner's OK after the numbers have matched the pictures for a few weeks): the nightly job reads the report email and keeps the kitchen numbers in the nightly record, an Inbox line and a Dashboard trend, with a Change to fix a misread; front of house stays in the email; nothing on service pages. Round 2 (three designs) runs then.
