# Booked covers on every phone: the council

2 January 2027. [Proposal](proposal.md). Source `a6fa7d3`. Role-based analysis, not research with staff. Every number in the pictures is made up.

## Round 1: should we build it?

**Verdict: Build smaller (5 of 5).**

| Reviewer | Verdict | Main point |
| --- | --- | --- |
| Cook mid-service | Build smaller | Useful before service, not during it. Eight days with three figures each is 24 numbers: show the next service, fold the rest. |
| Head chef | Build smaller | The totals carry most of the value and matched on all 11 days. Hours were asked for, so stage them, do not drop them. |
| Skeptic | Build smaller | Home is full at 390 px. One quiet line, the other days folded, hours once the dates are proven. A daily ping leans on one person. |
| New starter | Build smaller | "Covers" and "guests" are two words for people. 18:00 reads as an exact time. Blank must never read as nobody coming. |
| Keeper of the book | Build smaller | Reads are fine (500 to 1,250 billed a day with rule lookups, of 50,000) and no rules change. The mail reader and the day boundary are the risk. |

**Agreed:** one short answer first; the week and the hours behind one tap; always "booked", with walk-ins not counted; quiet paper, never amber for a busy day; the time of the numbers on the card; hours only when their day is proven.

**Disagreement:** the cook wants the busiest hour in the first line; the skeptic and the keeper would leave hours out until a week of real emails agrees. The keeper would leave tomorrow's hours out for now; the head chef asked for hours.

### Break-it findings

| Scenario | Status | Repair |
| --- | --- | --- |
| Before 10:00 the hours file called "today" holds yesterday, and both days have the same totals, so the sums pass | Risk / Not evidenced | The day worked out from the report's time and the sums must both agree, or the hours stay out. Real 08:00 and 10:00 files before release |
| A missing service read as 0 | Risk / Not evidenced | 0 only when the report's range is proven to cover the day; otherwise "Not in yet" |
| Emails stop, or a section screen stays on Home past midnight | Risk / Not evidenced | Every figure keeps its date; age comes from the report's own time on Home's clock repaint; old numbers say so in words; the owner is told after 3 missed sends |
| A booking lands between the three emails, so the sums differ | Risk / Not evidenced | Pair only reports of the same send; one plain line when the hours are missing; count mismatches for a week |
| Function guests counted twice, or missed | Open, for the head chef | Say on the card whether functions are in the number |
| A venue with no report emails | Risk | No card until that venue's first good report |

## Round 2: the design frame (UI and UX designer, before drawing)

- **Must stay visible at 390 px:** Your day (ends at 372 px), the function card's Got it when there is one, and the next service by name with the time of the numbers. Only 49 px shows between the function card and the tab bar: a card below it is unseen, one above it pushes Got it down.
- **Loudness:** nothing here earns loud. Busy is never amber, and old numbers get plain words beside the figure. Now and next keeps the attention.
- **Devices:** phone, one answer and the rest behind a tap. Tablet, lunch and dinner side by side. Section screen and laptop, the hours can stay open in the empty right column. Nothing on hover only.
- **Placements:** next service as a line under the date, a row in Your day or its own paper card; hours inline, in a fold or in a sheet (a sheet needs the head chef's OK); the week in a fold, in Coming up or on its own page; the age beside the figure or at the card's foot, never only inside a fold.
- **States:** booked, "No bookings" (confirmed), "Not in yet", old. Missing hours get one line and the totals stay.
- **Fiftieth use:** lunch still leading after lunch; the same fold opened every shift; "Booked at 14:10" read as a booking time ("Numbers from 14:10" instead); 18:00 read as exact; function guests counted twice.

## The three designs

Drawn into the real Home in the click-test stand-in (`study.cjs`), so the header, tab bar and other cards are the book's own. All measurements are **Preview**: source `a6fa7d3`, Ann (a cook), 14:00, a function tomorrow, fallback fonts, made-up numbers. Pictures in `previews/`: `a-`, `a-page-`, `b-`, `b-open-`, `c-`, `-old-`, `-nohours-`, at 390 x 844, 768 x 1024 and 1920 x 1080.

- **A, one line and a page (changes the least).** One line under the date, "Booked today: lunch 28, dinner 64", with the time of the numbers. A tap opens its own page (no new tab): today and tomorrow by hour, then the next 7 days.
- **B, a card with folds (one place, a bit at a time).** A paper card under Your day with today's lunch and dinner large. Two folds: By hour, Next 7 days. On tablet and wider it sits under On with you.
- **C, the open board (no taps).** A card under On with you with today's hours and the next 7 days all showing. Nothing folded.

| | A | B | C | Today |
| --- | --- | --- | --- | --- |
| Taps to today's lunch and dinner at 390 | 0 | 0 | 0, after scrolling (starts at 1000 px) | not in the book |
| Taps to today's hours | 1, leaves Home | 1, stays | 0, after scrolling | not in the book |
| Taps to the next 7 days | 1 and a scroll | 1, stays | 0, after scrolling | not in the book |
| Height added to Home at 390 | 69 px | 199 px closed, 829 px both open | 732 px | 0 |
| Function card's Got it ends at (tab bar starts at 776) | 742, still showing | 870, pushed below | 672, unchanged | 672 |
| Now and next starts at 390 | 1070 | 1199 | 1732 | 1000 |
| Now and next starts at 1920 | 918 | 849, unchanged | 1135, off the first screen | 849 |
| Tomorrow's hours | yes, on the page | no | no | |
| Navigation levels | 1 new page | none | none | |
| New reads or rules | 1 read, no rules | the same | the same | |
| Build | line, page, route | card | card | |

How they differ: A splits the answer and the detail over two screens; B keeps one card and opens it in place; C gives everything up and moves down the page. Order on the page, steps and what shows first differ in each pair.

States: old numbers ("Old numbers, from 06:10. Check with a chef."), hours missing ("Hours not in yet. The totals are right."), a confirmed empty day ("No bookings yet"). Not drawn: lunch over, no signal, the day before the first report, Extra large text, dark mode, a wide screen with no function card.

## Round 2 scores (seven reviewers, out of 10)

| Reviewer | A | B | C | Recommends |
| --- | --- | --- | --- | --- |
| Cook mid-service | 8 | 6 | 4 | A's line and page, C's open hours on a section screen |
| Head chef | 8 | 6 | 4 | A; the wide-screen hours later, if chefs keep opening the page |
| Skeptic | 7 | 6 | 3 | A's line opening in place, C's open hours on a section screen |
| New starter | 8 | 7 | 4 | A, with the wide-screen hours if the second layout is accepted |
| Keeper of the book | 8 | 6 | 3 | A; the wide-screen hours are not first |
| Kitchen screen designer | 8 | 6 | 4 | A with the wide-screen hours card |
| UI and UX designer | 7.5 | 6.5 | 3 | A below 1100 px, a card with open hours on wide screens |

A first for seven of seven. B pushes the function card's Got it under the tab bar. C starts at 1000 px on a phone and pushes Now and next to 1732 px.

**Disagreement.** The skeptic would open the line in place instead of on a page; that pushed Your day down by 674 px when open (first draft of the mix, measured), so the page stays. The keeper and the head chef would build the wide-screen card second, to save testing two layouts at once.

## Mix considered (A + B + C)

| From | Part | Take or reject | Why (principle) |
| --- | --- | --- | --- |
| A | One line under the date, and its page | Take | The answer first, detail tucked away (Things 3); Got it stays on screen |
| A | The full-width line on a section screen | Reject | Stretched, and pushes Now and next down beside an empty column |
| B | Large lunch and dinner figures | Take, wide screens | What matters now, read from the bench (Flighty) |
| B | Two folds on a phone | Reject | Opened every shift, and 199 px of Home |
| C | Today's hours open, side by side | Take, wide screens | Facts together with no tap (Airbnb) |
| C | The open week on Home | Reject | Displaces Now and next; it goes on the page |

## Recommendation: the mix, M

**A's line and page on a phone and a tablet. From 1100 px wide, one card under On with you with B's large figures and C's open hours, and a link to the same page.** Never both at once. Pictures: `previews/m-*.png`.

Why it beats A alone: most service work is read on the section screens, where the hours then need no tap and fit the empty column. Main downside: on a phone the hours cost one tap and leave Home, and there are two layouts to test.

Review status: a lead synthesis of what the cook, screen designer and UI and UX designer each described, and close to the skeptic's and new starter's. The combined picture itself has not been scored.

| Measured in Preview | Today | M |
| --- | --- | --- |
| Got it ends at, 390 px (tab bar 776) | 672 | 742 |
| Now and next starts, 390 px | 1000 | 1070 |
| Now and next starts, 1920 px, with a function card | 849 | 849 |
| Now and next starts, 1920 px, no function card | not measured | 833 |
| Taps to today's hours | not in the book | 1 on a phone, 0 on a section screen |

Lines on Prep, Orders and Recipes: unchanged. Repairs drawn in: the day total on the line; dinner leads once lunch is over; lunch and dinner stay when the hours are missing, with "Hours not in yet." only; walk-ins said once; each day once; "None" for no bookings; old numbers say where to look.

### Break-it findings (round 2)

| Scenario | Status | Disposition |
| --- | --- | --- |
| Hours missing: C and A's page lost the lunch and dinner split and said "The totals are right" | Reproduced in the pictures | Fixed in M |
| A's page had no Back on a phone | Checked in the picture (the study left it out) | The book's own Back, in the build |
| Before 10:00 the wrong day's hours pass the sums | Risk / Not evidenced | Day and sums must both agree; real 08:00 and 10:00 files before release |
| The line arrives late and moves Got it under a thumb | Risk / Not evidenced | Draw the dated saved copy first, or hold the space; a slow-read test |
| Function guests counted twice, or missed | Answered by the head chef, 2 Jan 2027: the covers include functions | The page says "Functions included" |

### Contract fit

Works: quiet paper, no amber, states in words, no pop-up, no new tab, no work page touched. Needs the head chef's OK: the new page. Not evidenced until the build: contrast, Extra large text, no signal, midnight, dark mode, bench reading distance, the book's own fonts.

Chef first: nothing to correct in the book, because the numbers are SevenRooms' own; old numbers name where to look. What it records: today and the next 7 days, overwritten, all on screen.

## Chosen

**The mix**, 2 January 2027 (head chef: "build the mix"), with one addition he asked for: the next 7 days shown briefly as well. It is a strip at the foot of the wide card, in place of the "Tomorrow and the week" link; on a phone the week stays on the page, one tap away, so Home stays short.

Quick check of the strip (Implemented app, 1920 x 1080 and 1280 x 900): the card ends at 808 and Now and next still starts at 849, so no line moves. On a 390 px phone Got it still ends above the tab bar and Now and next starts at 1070, as in the preview. Built in `js/booked.js` ([booked covers](../booked-covers.md)). Lunch counts as over from 15:00. A missed send is not yet told to the owner; the screen says Old numbers.
