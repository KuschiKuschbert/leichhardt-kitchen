# Proposal: Cleaning's name and look, a third time (15 Dec 2026)

No code. For the service council, round 1.

## Why now

The owner asked for a fresh council on Cleaning's tab name and page design (15 Dec 2026, open item 5). Two councils ran before: 26 November (design M, the name stays Cleaning, built in #914 and #915) and 1 December (Cleaning by day: your station's Pack down first, every other section one line you can open, built in #956). Since then the page gained Night close's lists (`closeLists()`), Dishy (5 Dec), Change this job (2 Dec), felt taps (1 Dec) and the chef's top-to-bottom order (8 Dec). Nobody has looked at the page as a whole since. The question is whether the name and the look still fit, now that it has been used for two weeks.

## Who uses it, and how often

- **Every cook, every night** at close: their section's Pack down (9 to 11 jobs, about 31 taps for a Grill close with its checks). On a personal phone it is one tap per job; on a shared section screen the tick goes to the cook signed in there ("Ticks go to Ann. Someone else").
- **Cooks during the day**: Shared kitchen jobs recorded after each service, prep or use (24 jobs on a Wednesday).
- **Head chef and sous chefs**: Today, Week and Repeat jobs, a few times a week.
- **The section screens** (five, 1920 x 1080, touch): the page is open there through close.

## What the page is today (Preview of the implemented app, [baseline](baseline/), [numbers](baseline/baseline.json))

| | Phone 390 | Tablet 768 | Section screen, Grill cook | Section screen, Pans cook | Chef, phone 390 |
| --- | --- | --- | --- | --- | --- |
| First tick box from the top | 362 px | 427 px | 482 px | 554 px | no rows on the first screen |
| Complete job rows on the first screen | 3 | 8 | 20 | 18 | 0 |
| Page length | 4.3 screens | 2.9 screens | 2 screens | 2 screens | 1.5 screens |
| Handwritten or orange text on the first screen | 6 | 11 | 23 | 22 | 7 |
| Taps to tick a job | 1 | 1 | 1 (ticks go to the signed-in cook) | 1, after Go to Pans pack down | |
| Taps to see a mate's section | 1 (open its line) | 1 | 1 | 1 | |

What the reviewer reads before the first job on a phone (11 pieces): "Cleaning / Wednesday 2 December / Grill: 0 of 9 / Checked 14:00 / Refresh / Grill / Your section today / Pack down / 0 of 9 / Food away first, then top to bottom. Floors are last."

Things the lead noticed (the reviewers judge them; they may disagree):

1. **The count is said twice.** "Grill: 0 of 9" in the header and "Pack down 0 of 9" two lines under it; "Grill" also twice (header count and the handwritten section name).
2. **On a section screen with a cook from another section,** the header still says "Grill: 0 of 9" while the band says "You: Pans, pack down 0 of 11". Two sections' counts, one in the header.
3. **Shared kitchen is 24 open rows** between the cook's own section and Rest of the kitchen: on a phone it is most of the page (about 1,700 of 3,642 px). Rest of the kitchen (one line per section) comes after it.
4. **Every job title is in the handwritten face**, most on two lines on a phone; the small line under it repeats the job's checks, or carries role words from the book's data ("CDPS", "CELLAR staff", "Senior chefs x 3", "Night KP") and "0/0 recorded; record each..." on per-service jobs.
5. **"Floors after shelving 0 of 0"** heads one job that is not done (a per-service job counts what is recorded, not what is due).
6. **The chef's Today view** is the older look the two councils left alone: an orange handwritten "0/50 done so far", a notice about repeat jobs needing a first date, search and a filter, then sections as "28 jobs / Open jobs".
7. **Night close** (started from Home) shows the same Pack down lists step by step. Cleaning and Night close are two pages for one close.
8. **The name.** All ten names tried fit the phone tab bar on one line at 360 and 390 px and at Extra large text (Cleaning, Clean down, Clean, Pack down, Close, Clean & close, Clean up, Night clean, Jobs, Checklist). The tab and page say Cleaning; about 50 lines the team reads say cleaning (the admin switch, the Inbox, Records, Settings). 1 April maps the tab by its label (`js/fools.js`). The address `#/cleaning` stays whatever the name.

## The change proposed

(a) **The name:** keep Cleaning, or rename the tab, the page title and every word the team sees in one pull request.

(b) **The look:** a tidier page for each person who opens it, inside the chosen contracts (Your section first, Cleaning by day, design M, the chef's order):
- the cook's page on a phone and the tablet: the work closer to the top, one count, fewer repeated words;
- the section screen: one section's count in the header, readable from the bench;
- the chef's Today view brought in line with the cook's page.

Whether the chef view, Shared kitchen's place, the small row lines, the handwritten job titles or a merge with Night close are in scope is for the reviewers.

## Cost

- **Files:** `js/cleaning.js` (lazy) and `css/app.css` (saved shell: every phone gets an update; an old saved stylesheet can meet the new page). A rename also touches `js/app.js` (tab, title), `js/fools.js`, the admin switch, the Inbox, Records and Settings words, the tutorials and about 27 test files that name the page.
- **Reads, listeners, rules:** none expected. The role words on rows are the book's data (the chefs change them in Repeat jobs).
- **Tests:** `tests/cleaning-*.test.js`, `tests/night-close-*.test.js`, saved-copy with the old stylesheet.
- **Risk:** the page is used at every close; a layout change moves rows under a cook's thumb (the S1 rule: nothing moves on a tick).

## Still the head chef's to answer (carried from open item 5, the designs do not depend on them)

The 12 lines with no day; the drip tray and OZ tank (every night and twice a week on his list, every 2 days and Sunday in the book); whether a missed weekly job stays due; which Pack down a Fryers cook does.

## Chef first, and what it records and replaces

- **Fix where you see it:** a chef already changes a job from its details (Change this job, 2 Dec). The role words on rows ("CDPS") are changed in Repeat jobs, not where a cook sees them.
- **Plain words:** "0/0 recorded; record each", "CDPS", "Repeat jobs need a first date", "Open jobs" are the words to test.
- **Records:** nothing new is saved. The counts are read from the day's records the page already has.
- **Replaces:** a rename replaces the word Cleaning on screen, in the notes and in tests; whatever look is chosen replaces the current headers and counts named above.
