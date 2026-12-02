# Admin charts and the admin and Settings rooms

Requested 3 December 2026 by the owner and head chef: "I want to optimise the charts and graphs in my admin panel. There is this one bar graph that doesn't really make sense to me [Insights, Lines each day]. I love the heatmaps. Can we also audit the admin page as well as the settings page to see if we can group certain things better in rooms with all the latest additions?"

Files here: [proposal.md](proposal.md), [packet.md](packet.md) (the evidence packet every reviewer read), [charts.html](charts.html) (chart options, made-up numbers), `previews/` (screenshots of today's admin panel and Settings in the click-test stand-in, and `charts-1280.png`, `charts-390.png`). Source commit 024d0dd4. Role-based analysis, not research with staff.

**Status: waiting for the head chef's choice. Nothing in the app has changed.**

## 1. The chart (quick check by the lead)

**Why "Lines each day" does not make sense** (checked in `aggregate()`, js/prep.js): Written counts the new lines on a day's list. Ticked counts every line ticked on that list, including lines rolled in from earlier days. The two bars count different things, so Ticked can be higher than Written and the gap means nothing. It is also 60 thin bars on a 13, 25, 38 scale, and "Every day at a glance" just above already shows each day's done, written and rolled as the heatmap the head chef likes.

| Option | What it is | Taps | Reads |
| --- | --- | --- | --- |
| A. One bar a day | "Did we get through the list?": the day's list, ticked off part and left over part. Weekday letters under each bar. | Same | None new |
| **B. Take it away (recommended)** | The calendar heatmap is the day chart. The bar graph goes; the daily numbers table moves under the heatmap; "Busiest day" and "Quietest day" said in words. | Same | None new |
| C. One line over time | Share of each day's list done, with the week's average and a 90% line. | Same | None new |

**Recommend B.** It keeps the heatmap he likes, removes the confusing chart instead of adding a better one, and shortens the longest admin page. A is the choice if he wants a bar to compare days by size. Main downside of B: a heatmap's day sizes are read by shade, not height.

Also found, each a small separate choice:
- **Time of day** (two lines, Insights 03) says the same as the **When the work happens** heatmap beside it. Candidate to go.
- **Three heat scales**: Insights (white to #EB6834), the Dashboard (#FCEBDF to #8E3613), Learning (see-through orange). One shared scale would make "darker is busier" mean the same on every page.
- Every other chart is listed in [charts.html](charts.html) with a keep note.

Contract fit: keeps the heat scale and orange/blue chart colours (`docs/colour-coding.md` exceptions); no new reads; Insights reads its 60 days whatever is drawn. Not evidenced: the real kitchen's 30 days (the stand-in has one day).

## 2. The rooms: round 1

**Verdict: Build smaller (5 of 5).** Nobody voted to move whole rooms. The four rooms (4 Nov), the Prep room (8 Nov), the plain names (2 Dec) and Settings A (3 Nov) stay. The 2 Dec spreadsheet imports already sit where each list lives, by the owner's choice, so they are not a grouping problem.

| Reviewer | Verdict | Main point |
| --- | --- | --- |
| Cook mid-service | Build smaller | Nothing here reaches a cook. Where admin and chef panels disagree, move admin to match the chef panel (Shift pings in Today), never the other way. |
| Head chef | Build smaller | The real complaint is the graph. Fix the graph and the names; leave the rooms where they are. Moving 23 pages costs relearning. |
| Skeptic | Build smaller | Find already reaches every page. Fix only the clashes. Tutorial videos 19 to 21 talk through "five rooms ... Prep room". |
| New starter | Build smaller | One thing, one name: "Team" twice; name links under three names (Name links, Saved name links, Confirmed item links); three PINs. Settings' Venue group shows one row, so you cannot see what is there unless you know the word to search. |
| Keeper | Build smaller | One data-only pull request, ids kept. Build Settings' "Changed in Admin, ..." words and Find's room labels from `A_GROUPS` so they cannot drift. No room may open on a 60-day report (about 2,400 reads a tap). |

Disagreement: the head chef reviewer finds Settings' single "Open venue settings" row fine on a phone; the new starter wants the venue rows visible. The new starter also said Inbox is not in Today's tabs: the lead checked, it is (Inbox, Dashboard, Name links, Proofreader, Kitchen mail), so finding 5 stands.

**What the smaller change would be** (the lead's reading of the five answers):
1. One name per thing: rename Reports' **Team** page (it is a report of who did what); put **Name links** and **Saved name links** in one room, and call the Overview row by the same name.
2. Venue's Overview stops repeating its own tabs (7 rows that only open a tab).
3. The admin panel matches the chef panel where they differ: Shift pings under Today, Minutes under Team.
4. Your call: Inbox and Dashboard once (pinned or as Today's tabs, not both); Settings' Venue group shows its rows with values, not only after a search.
5. In the code: Settings and Find take room names from `A_GROUPS`; one test that every page is in exactly one room and no room opens on a report.

Break-it (Risk, not reproduced): a hard-coded "Changed in Admin, Venue, Overview" pointing at a room that moved; a page left out of every room lights Reports (`adminGroupOf` fallback); tutorial videos describing old places.

**Next:** round 2 (three drawn designs and seven scorers) only if the head chef wants more than the list above. The list uses the existing rooms, tabs and rows, so it can go as a quick check.

## 3. The head chef's answer to round 1 (3 Dec 2026)

"We can reorganise the whole admin panel, I just need it more organised. We can take things out, move into other rooms, rename it. It has to make sense but not too technical. Ideally with a brief explanation." So round 2 runs on a full reorganisation. Every page: [inventory.md](inventory.md).

## 4. Design frame (UI and UX designer, before drawing)

- **Must stay visible:** what needs him now (the Inbox with counts), the room list with one plain line each, Find.
- **Loud:** only the Inbox's top item when it has a consequence (team not set, cut-off due, a request waiting). Everything else quiet paper.
- **Devices:** 1920: the extra room (about 1,000 px unused today) can hold room tiles or two columns. 1280: rail plus one column, tabs never wrap. 390: rooms, then pages; Inbox first; no third level.
- **Structures:** by how often (daily, weekly, setup), by subject (people, prep, stock, safety), or a front page of tiles.
- **Explanations:** one quiet line under each room name and each page title; tooltips fail on touch.
- **Names that trip a new head chef:** Team twice; Name links, Saved name links, Confirmed item links; Things to check; Proofreader; Learning; Where items came from; Overview; three PINs. Test: someone new can say what is behind a name before opening it.
- **Fiftieth use:** hunting for a page that moved (and tutorial videos 19 to 21); explanation lines nobody reads any more; a front page that is one more click before daily work.

## 5. Three designs

Preview: [rooms.html](rooms.html) (switch A, B, C; schematic, made-up data, no app shell). Screenshots `previews/rooms-*-1920.png`, `-1280.png`, `-390.png`, the page map `previews/rooms-map.png`. Every design uses the same new page names and one-line explanations (the map in rooms.html); they differ in rooms, order, home and what folds.

| | A. Four tidy rooms | B. By subject | C. By how often |
| --- | --- | --- | --- |
| Central idea | Today's shape, tidied. Inbox and Kitchen numbers pinned only; Messages, Reports, Team, Kitchen setup | Rooms by what they are about: Home, People, Prep and recipes, Stock and suppliers, Setup and safety. A report sits beside its settings | Rooms by how often: Every day, Every week, Set up, Now and then, behind a front page of tiles with the Inbox |
| Home on opening | Inbox | Home room, Inbox tab | Front page: Inbox plus a tile per room |
| Rail items | 6 (now 7) | 5 | 5 |
| Rare pages | Fold "More" under Reports | Fold under Prep and Stock | Their own room, Now and then |
| Prep minimums room | Kitchen setup (Prep room goes) | Prep and recipes | Set up |
| Shift pings | Messages (as Timed reminders) | People | Set up |

Clicks from opening the admin panel (Preview, counted in rooms.html; the real pages may add a click):

| Task | Now | A | B | C |
| --- | --- | --- | --- | --- |
| Read Kitchen mail | 2 | 1 | 1 | 2 |
| Change roster shift times | 2 | 2 | 2 | 2 |
| Open food safety records | 2 | 2 | 2 | 2 |
| Reset a PIN | 3 | 3 | 3 | 4 |
| Open prep minimums | 1 | 2 | 2 | 2 |
| Open the Wastage report | 2 | 2 | 2 | 2 |

Every design: no new reads (no room opens on a 60-day report: rooms open on Inbox, Kitchen mail, Staff, Prep minimums, Suppliers, Kitchen settings, Spelling fixes or Kitchen numbers); page ids kept; Find and Settings take room names from one list; the 7 repeat rows on Kitchen settings go; Name links and Saved name links become one page (Match item names). Build: one pull request for rooms and names, one for the explanation lines, tutorial videos 19 to 21 re-recorded after. Risk: relearning, about 34 test files touch rooms.

What could be taken out (head chef's OK needed, not in any design yet): What the book learned (no evidence it is used); Follow an item (rarely).
