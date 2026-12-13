# Admin charts and the admin and Settings rooms

Requested 3 December 2026 by the owner and head chef: "I want to optimise the charts and graphs in my admin panel. There is this one bar graph that doesn't really make sense to me [Insights, Lines each day]. I love the heatmaps. Can we also audit the admin page as well as the settings page to see if we can group certain things better in rooms with all the latest additions?"

Files here: [proposal.md](proposal.md), [packet.md](packet.md) (the evidence packet every reviewer read), [charts.html](charts.html) (chart options, made-up numbers), `previews/` (screenshots of today's admin panel and Settings in the click-test stand-in, and `charts-1280.png`, `charts-390.png`). Source commit 024d0dd4. Role-based analysis, not research with staff.

**Chosen 3 December 2026: "I go with your recommendations".** Rooms: the recommended mix (section 8). Chart: B, take the bar graph away. Each is built in its own pull request.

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

## 6. Scores (out of 10, seven reviewers, Preview only)

| Reviewer | A | B | C | Picks |
| --- | --- | --- | --- | --- |
| Head chef | 8 | 6 | 5 | A, Shift pings into setup |
| Cook mid-service | 8 | 6 | 4 | A with B's Home tabs |
| Skeptic | 6 | 5.5 | 3.5 | A with B's two moves (minutes and reminders beside people) |
| New starter | 7 | 8 | 5 | B, "Prep and recipes" renamed |
| Keeper | 8 | 6 | 4 | A, Prep minimums handled in both panels at once |
| Kitchen screen designer | 7 | 6 | 4 | A, Prep minimums beside Prep report |
| UI and UX designer | 7 | 8 | 5 | B, Shift pings in Home, Was chips |
| **Total** | **51** | **45.5** | **31** | A first for 5 of 7 |

All seven: the designs differ structurally; C's front page goes (one more click, repeats the rail, the panel reopens on the last page anyway, "Every week" and "Now and then" do not say what is inside); a blend of all three loses (sorting by subject and by how often in one panel gives two rules). Every reviewer flagged "Messages" as a wrong name (Match item names and Spelling fixes are not messages).

Names the reviewers changed: Kitchen numbers (could be phone numbers), Who does what (sounds like roles), What the book learned (vague), Timed reminders (staff say Shift pings), idioms a second-language reader trips on ("Change it once, it holds", "read back", "lines that keep rolling"). Kept as good: Food safety records with "Show these to an inspector", Order deadlines, Spelling fixes, Match item names.

## 7. Mix considered

| From | Part | Take or reject | Why |
| --- | --- | --- | --- |
| A | Rooms by kind of page (Reports, Team, Kitchen setup), More fold for rare reports | Take | Least relearning, closest to the chef panel (Linear: one frame) |
| A | Messages room, pinned Inbox and Kitchen numbers | Reject | Wrong name; a pinned page in no room lights Reports (`adminGroupOf` fallback) and loses the mail count |
| A | "Was:" chip under a renamed page | Take, for a few weeks | Helps the fiftieth use while people relearn |
| B | Home room (Inbox, numbers, mail) | Take, with Shift pings | Matches the chef panel's Today; fixes the fallback |
| B | Prep minimums beside prep things | Take, as the Prep room kept | Keeps the 8 Nov Prep room and the chef panel's Prep |
| B | Reports beside their settings (Stock and suppliers) | Reject | Mixes daily reports with one-off setup (Things 3); a daily room opening on a 2,400 read report |
| C | Front page of tiles; rooms by how often | Reject | One more click; how often is a guess |
| C | Two columns at 1920 | Later | Inbox and How we're going side by side on Home at 1920; not drawn |

## 8. Recommendation

**Recommend the mix: A's rooms, B's Home, the Prep room kept and grown** ([rooms.html](rooms.html), "Recommended mix"; `previews/rooms-M-*.png`). Lead synthesis of reviewed parts, not re-scored.

| Room (explanation line) | Pages |
| --- | --- |
| Home (What needs you now, and how the kitchen is going.) | Inbox, How we're going (was Dashboard), Kitchen mail, Shift pings |
| Reports (What happened in the kitchen, by day and week.) | Prep report (was Insights), Food safety records (was Records), Wastage report, Transfers, Prep by person (was Team); More: Follow an item (was Where items came from), Prep list suggestions (was Learning) |
| Team (Who works here, who is on, and team meetings.) | Staff and roles (was People), Today's team, Meeting minutes |
| Prep (What each section prepares, the guides, and the words staff type.) | Prep minimums, Guides, Match item names (was Name links and Saved name links), Spelling fixes (was Proofreader) |
| Kitchen setup (Set once, stays set: times, sections, suppliers, the PIN.) | Kitchen settings (was Overview, without the 7 repeat rows), Order deadlines (was Order cut-offs), Suppliers and pars, Kitchen PIN and backup |

Every page also gets one line under its title (the map in rooms.html). Nothing is taken out; Follow an item and Prep list suggestions fold under More and could go later with the head chef's OK.

Clicks from opening (Preview): Kitchen mail 1 (now 2), shift times 2 (2), food safety records 2 (2), reset a PIN 3 (3), prep minimums 1 (1), Wastage report 2 (2). No task gets worse. Rail: 5 rooms (now 2 pins and 5 rooms). Reads: rooms open on Inbox, Prep report (as today), Staff and roles, Prep minimums and Kitchen settings, so no new cost.

Why it beats A: no wrong "Messages" room, no pinned pages outside a room, Prep minimums stays one click. Why it beats B: reports stay apart from setup and it stays close to the chef panel. Main downside: every page has a new place or name, so the head chef relearns for a week or two, and tutorial videos 19 to 21 need re-recording.

**Break-it, to check before release** (Risk, not reproduced):
1. Remembered pages: a saved `lk.prep.atab` of `reference-records` must open Match item names in Prep, not fall back to Reports. Repair: map old ids; test every page id sits in exactly one room.
2. Labels drifting: Settings' "Changed in Admin, ..." (`ST_WHERE`) and Find's upload rows are typed by hand. Repair: build them from `A_GROUPS`.
3. The chef panel: rename Manage staff, Order history names and its Prep room the same way in `C_NAMES` in the same pull request, so one name means one page.
4. Phone: room tabs wrap at 390 in the Preview; the app scrolls tabs in one row, check in the Implemented app. The count badge moves to a darker orange (#B5401A) for AA contrast.

Contract fit: Works for no new reads, ids kept, one name per thing, loud only for the Inbox's top item. Not evidenced: the Implemented app at 1280, 1920 and 390, rail line contrast in the real font, the 44 px tab height.

Build, after the head chef's OK: one pull request for rooms, names and lines in both panels and Settings (about 42 test files, `/code-review medium` first), then the chart choice in its own pull request.

## 9. Built

Rooms and names: pull request 1005. The chart: 1004. Then the head chef agreed to all recommendations and took One item off Reports ("take one out has my permission", 3 Dec 2026, One item chosen over Suggestions). First built in pull request 1011, which fell too far behind; rebuilt from main on 13 Dec 2026 at the owner's request. It stays as Item evidence inside Match item names, so Reports has six tabs and the More fold was not needed. A renamed page says its old name until the end of 2026. Still later: two columns at 1920; tutorial videos 19 to 21 wait (head chef: not yet), and the Reports tutorial still names One item until it is recorded again.
