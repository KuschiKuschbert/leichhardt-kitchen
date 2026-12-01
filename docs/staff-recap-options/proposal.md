# Your season in the book: proposal and idea list

Round 1 packet, 1 December 2026, source `3124dca`. No code. Role-based analysis, not research with staff. Synthetic names only.

## The ask

The head chef: "Do you know those end of the year recaps that Spotify and YouTube and Instagram are doing? Can we do that for each of the staff members? Let's brainstorm some ideas and then design some."

## The problem in the kitchen

Most of a cook's work in the book is invisible once the day rolls over: ticked prep lines, cleaning jobs, deliveries checked in, cooling checks, minutes signed. Nobody sees it add up. A once-a-year look back is a thank you the head chef can give every person, before the Christmas and New Year rush, and a way to see what each cook learnt (sections worked, new recipes made). It is not a service tool. It is used once or twice a year, off the line.

Who: every staff member (reads their own), the head chef (sees everyone's, may use it in a staff chat or a Christmas party). How often: once a year, opened a few times in December and January.

What people do today: nothing in the book. The head chef has Reports and the admin Dashboard (totals for the kitchen, not per person).

## What the book already records per person (the only honest sources)

| Record | Person fields | Since |
| --- | --- | --- |
| Prep lines (`days/{day}/items`) | `doneById` (recorder), `preparedById` (who did it, shared screens), `onById` (On it) | ticks: book start; `preparedById` and `onById`: early Nov 2026 |
| Orders (`orders/{day}/lines`) | requester and ordered-by | book start |
| Deliveries (`deliveries`) | `receivedById` | Nov 2026 |
| Transfers | logger, return confirmer | book start |
| Cleaning checks | worker (`workerId`), recorder, Pass checker | 9 Nov 2026 |
| Night close (`nightClose/{day}/sections`) | who ticked | Nov 2026 |
| Cooling (`cooling/recorded`) | confirmation actors | 10 Nov 2026 |
| Minutes signs (`minutes/{id}/signs`) | signer per version | book start |
| Shift pings, kitchen mail, drinks run | sender, recipient | various |
| Today's team (roster plan) | section, shift, coworkers | Nov 2026. A plan, not attendance |
| Recipe views (`views/{id}`) | last viewer only, per recipe | not per person: cannot give "recipes you opened most" |

The book has been in daily use since about October 2026. A 2026 recap covers roughly October to December, and each stat has its own start date. So the honest framing is **"Your first season in the book"**, not "your 2026".

## Rules any recap must keep (from current contracts)

- **No waste stats per person.** The person who logs wastage did not cause it (`docs/staff-personalisation-options/brief.md`, Wastage row: "no personal waste scores or praise").
- **The roster is the plan, not attendance.** No "hours worked" or "shifts you did".
- **Shared section work is not one person's.** A tick recorded on a shared screen before `preparedById` existed credits the signed-in person, not the cook. Each stat starts when its field became reliable.
- **No ranking or comparing staff.** No leaderboards, no "top cook", no percentiles against the team.
- **No decorative rewards without a kitchen job** (Duolingo row, design references).
- **Reads.** A nightly or one-off server job builds one document per person; the phone reads one document. The phone never scans days.
- **Access.** A new collection, locked in `firestore.rules`: a person reads only their own; the head chef reads all.
- **Never on a service page, never during the daily unlock.** A full-screen story sequence is a pop-up and needs the head chef's OK.
- **Sharing an image outside the book** is its own head chef decision (staff names leave the book).

## Idea list (brainstorm)

Each idea names its source. Struck ideas break a rule above.

**Your work, counted (warm, factual)**
1. Prep lines you made this season, and the busiest day you had (`preparedById`, else `doneById` from the start of attribution).
2. Your most-made prep item ("You made the chimichurri 41 times").
3. Your section map: which sections you prepped for, as a share of your lines.
4. Deliveries you checked in, and the supplier you met most (`receivedById`).
5. Cleaning jobs you did, and the one you did most (`workerId`).
6. Cooling checks you confirmed (food safety, named as care, not a score).
7. Night closes you finished, by station.
8. Minutes you signed.
9. Transfers you logged and returned.

**Your growth**
10. Recipes you made for the first time this season (first prep tick of a recipe by you).
11. New sections you worked (first prep tick in a section).
12. Your first day in the book, and how far you have come since.

**Your people**
13. The cook you were rostered with most (roster plan, worded as "often on with", not attendance). Needs care: plan, not truth.
14. Pings you sent and got ("You said thanks 23 times" only if the ping has a type; otherwise counts only).
15. Your usual drink on the drinks run.

**Kitchen moments (shared, not personal)**
16. The kitchen's season: total prep lines, deliveries, functions served, busiest day. One for the whole team.
17. The dish the kitchen made most.
18. The biggest function of the season.

**A word from the head chef**
19. One line the head chef writes for each person (typed, optional, never generated).

**Ruled out**
- ~~Wastage you logged~~ (the logger is not the cause).
- ~~Hours or shifts worked~~ (roster is a plan).
- ~~Top cook, your rank, more than 80% of the team~~ (no comparing staff).
- ~~Recipes you opened most~~ (views are per recipe, not per person).
- ~~Streaks and badges~~ (decorative rewards).

## The change (for round 1 to judge)

A once-a-year "Your season" recap per staff member:
- **Build:** a one-off server script (run by hand in December, like the `scripts/*-index.mjs` jobs) reads the season once from Firestore and writes one `recap/{staffId}` document plus one `recap/kitchen` document. No phone-side scanning.
- **Show:** a card on Home (off the service pages) during December and January that opens the recap: about six short panels in the notebook style (cream paper, handwritten line words, the mascot), swipe or tap through. The head chef can preview everyone's from the admin panel and add one line per person.
- **Share:** off by default; a later head chef decision.

**Cheaper alternative (for Build smaller):** the kitchen's season only (ideas 16 to 18), one document, one card for everyone, no per-person data, no new private collection.

## Cost

- Reads: about 6,000 to 12,000 Firestore reads once, by the script. The nightly backup file holds only 45 days, so it cannot supply October to December (corrected after round 1, keeper). Each phone: 1 read when opened, `dayCache()` kept.
- Writes: one doc per staff member (about 25) plus one, once.
- Rules: a new `recap/{id}` match (own doc, head chef all), emulator checks, published before the client.
- Files: one lazy page script and css (not in the saved shell), the script, tests for roles and the read budget.
- Risk: low for service (off the service pages, lazy). Main risk is a wrong number about a person (attribution start dates) and the tone (feeling watched, not thanked).
- Time: about two pull requests after a design is chosen. Must ship by mid December to be useful this year.

## Design references to test

- **Duolingo:** progress shows real completed work. Avoid points and streaks.
- **Headspace:** calm, short words a new starter understands; one name for each thing.
- **Flighty:** real numbers from data already kept; no stale data shown as live.
- Linear, Things 3, Airbnb, Todoist: not relevant (not a work task, no list, no add flow).

## Screens

Today's Home at 390, 768 and 1920 x 1080 is where the card would sit. No screenshot taken for round 1: the card does not exist, and Home is unchanged on the service pages. Round 2 previews take them.
