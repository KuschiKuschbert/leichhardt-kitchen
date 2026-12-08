# KBSnap's other windows by finger, 8 December 2026: service council

The owner, after choosing the tray mix: "Let's look at the other windows and pages that could come up, eg last 7 days view." This is advice for KBSnap 2.5, alongside [Settings by finger](../kbsnap-touch-settings-options/brief.md) and [the tray icon by finger](../kbsnap-tray-touch-options/brief.md). Nothing is built until the owner chooses.

This is role-based analysis, not research with staff. Every picture here is a **Preview**: an HTML schematic at 100 % with the demo numbers, not the implemented app. Sizes at 150 % are worked out, not shot: KBSnap's demo pictures are taken at 100 % only.

## The windows a finger can meet (2.4)

| Window | Today | How often |
| --- | --- | --- |
| The last 7 days (`Pictures.cs`) | 900 x 680, resizable, opens centred over the dockets, on Today. Rows 32 px. The pictures sit below without their day. No Close, only Windows' X beside Maximise. Esc does nothing. About 1350 x 1065 at 150 %: taller than the screen | Most days, from the Today card |
| Ask dialogs (`KsDialog`) | 440 wide. Buttons 120 x 40, 10 px apart. The safe one left, the main one orange on the right | Each time someone closes the day, sends now, closes KBSnap or leaves Settings unsaved |
| Check everything (`KsChecklist`) | About 836 x 725 with its picture. About 1254 x 1088 at 150 %: Close under the taskbar | Setup, and after a problem |
| Set up step by step (`KsSetup`) | 640 x 600. Back 110 x 40, Next 150 x 40. Finish later and Change are underlined words. The time arrows are 22 x 17 px | Once a venue, then rarely |
| Please wait, Other email, Tell the KBSnap maker | Buttons 100 x 40. The two with text boxes open centred, where the touch keyboard can cover Save | Rarely |
| Messages that open by themselves (Already running; the late answer after Send an idea) | A KsDialog nobody asked for | Rarely |
| The browser sign-in, Notepad, What's new | Windows' or the browser's own | Rarely |

Only Settings fits itself to the screen (`FitScreen()`). The last 7 days, Check everything and setup can run under the taskbar at 150 %.

![Today's window](previews/today.png)

## Round 1: Build smaller (5 of 5)

The cook, head chef, Skeptic, new starter and Keeper all agreed:
- Only The last 7 days needs designs.
- Every other window takes small fixes that reuse 2.5's pieces: the 48 px button bar with 24 px between buttons, the time picker and the 10-minute self-close.
- Add a check that every window fits the screen at 150 %.

## The small fixes (no designs, one commit a window)

- **Ask dialogs:** the question is the heading; buttons 48 px high, 24 px apart.
- **Fix:** the X on "Save the changes before closing?" keeps the window open. Today it means Don't save, so a finger reaching for the corner loses the changes.
- **Check everything:** fits the screen at 150 %, Close always in the bar, and it says first that it emails everyone.
- **Set up step by step:** the 2.5 time picker on steps 5 and 6; Back and Next 48 px; Finish later and Change as 44 px buttons; the hint on step 6 not red.
- **Please wait, Other email, Tell the KBSnap maker:** 48 px buttons in a bar. The two with text boxes open near the top, so the touch keyboard cannot cover Save.
- **Messages that open by themselves:** the same bar, and they close after 10 minutes.
- **Leave alone:** the browser sign-in, Notepad and What's new.
- **A CI check:** every window's outer size (with its title bar) at 150 % fits 1920 x 1008, the screen above the taskbar. Plus demo pictures at 150 %.

## Round 2: The last 7 days, three designs

![A](previews/design-A.png)
![B](previews/design-B.png)
![C](previews/design-C.png)

In every design: it opens on Last night; a 48 px Close in a bar; Esc closes; no Maximise; it closes itself after 10 minutes; it fits at 150 %; each picture names its day and time.

- **A, the same window finger sized (960 x 628; 1440 x 942 at 150 %).** The full table, 44 px rows. The pictures no longer fit below, so two buttons in the bar open them big, with Back.
- **B, wide and low, the week beside the day (1000 x 620; 1500 x 930 at 150 %).** Left: the days with items and the email. Right: the chosen day's sentence and both pictures. The 7-day totals in the bar.
- **C, a list of days, tap one to see it (560 x 628; 840 x 942 at 150 %).** One 56 px row a day in a sentence. A day opens its own view with Back to the week.

### Taps (from the Today card's See the last 7 days)

| Job | Today | A | B | C | Mix |
| --- | --- | --- | --- | --- | --- |
| Did last night's email go? | open, tap Yesterday | open | open | open | open |
| See last night's pictures | open, tap Yesterday, scroll | open, 1 | open | open, 1 | open |
| See Sunday's pictures | open, 1 | open, 2 | open, 1 | open, 1 | open, 1 |
| Kitchen times across the week | open | open | chosen day only | 1 a day | open |
| Why a day was late or not sent | not shown | not shown | not shown | not shown | open, 1 |
| Close | Windows' X, about 46 x 30 | 1 (48 px) | 1 | 1 | 1 |

### Scores (1 to 10)

| Scorer | A | B | C | Pick |
| --- | --- | --- | --- | --- |
| Cook | 5 | 6 | 8 | C |
| Head chef | 6 | 8 | 6 | B |
| UI and UX designer | 6 | 8 | 7 | B |
| New starter | 5 | 8 | 7 | B |
| Kitchen screen designer | 6 | 5 | 8 | C |
| Skeptic | 4 | 7 | 5 | B |
| Keeper | 6 | 8 | 5 | B |
| **Average** | **5.4** | **7.1** | **6.6** | B 5, C 2 |

**Where they disagree.** The cook and the screen designer pick C because it is narrow and covers the fewest dockets. The other five pick B because last night's email and pictures show with no tap, and it is the smallest build: `Pictures.cs` already has both pictures and a row tap that shows the day (Keeper, Skeptic).

### Try to break it

| Scenario | Evidence | What the mix does |
| --- | --- | --- |
| B's "bigger" pictures are about 329 px wide; today's are about 355 (Keeper, Skeptic) | Shown in the preview | Pictures 500 px wide (412 on a day with a reason line). The Keeper asked for 540: two pictures one above the other fit 500 at 600 px inside, not 540 |
| Thu says "not sent" and nothing else; the chef still rings someone (cook, head chef, UI and UX, new starter) | Shown in the preview | One plain reason line on the right |
| "late" is red, but that email went: a week of late nights reads as failures (UI and UX) | Shown in the preview | "sent late" in plain text; red only for not sent |
| At 150 % the window is 1500 wide or more and hides most dockets; left open at 17:55 it stays up to 10 minutes (Skeptic, screen designer) | Risk / Not evidenced | Opens bottom right by the card; Close and the 10-minute close. At 150 % it still covers most dockets: see below |
| 942 px inside at 150 % is about 996 with the title bar, of 1008; Close can slip under the taskbar (Keeper) | Risk / Not evidenced | 600 px inside at 100 %; the CI check measures the outer size |
| The numbers inside the pictures are about 9 to 11 px at 100 % (screen designer) | Not evidenced | Pictures bigger; the big picture view; the real check is a 150 % demo picture |
| Esc and the 10-minute close must work in both views of a two-view design (Keeper) | Risk | The mix has one extra view only if the owner keeps the big picture |

**What "late" means.** In KBSnap a late email is the missed-day email: a day whose email did not go on the day is sent at the next chance, and the covers file marks it "Late" with the date and time it went (`MainForm.cs`, the missed-day send). That can follow KBSnap being off, the screen restarting or a send that kept failing; KBSnap does not keep which. So the mix says only what is kept: "Sent late. It went the next morning, Mon 7 at 09:00." A day with no pictures says "No pictures were kept for this day." Where the covers file holds a note for the day (for example "No pictures: KBSnap was not running."), the line shows that note. Nothing new is saved. The first designs said "sent 21:47, late", which is not what late means in KBSnap.

### Design references (Preview)

| Principle | A | B | C | Mix |
| --- | --- | --- | --- | --- |
| Airbnb: the job's status and next step together | Needs work: pictures behind buttons | Works | Needs work: a second view | Works |
| Flighty: what matters now first, real times | Works | Works | Works | Works: Last night first, the real send time |
| Headspace: plain words, one name a thing | Needs work: dense table | Works | Works | Works: reasons in words |
| Linear: one frame, Close in one place | Works | Works | Works | Works |

## Recommendation: the mix

![The mix](previews/design-mix.png)

**1040 x 630 with the title bar (600 inside); 1560 x 945 at 150 %.**

- **From B:** the week beside the day; opens on Last night; the 7-day totals in the bar; one 48 px Close.
- **From A:** one Kitchen column, lunch and dinner minutes ("20 · 14"), so the head chef can run a finger down the week (head chef, Keeper).
- **From C:** two-line day names ("Last night / Mon 7 Dec") and plain email words ("✓ 21:02", "sent late", "closed", "not sent").
- **The week list is 452 px** with 52 px rows (Skeptic: narrower). Items are bigger and darker (screen designer).
- **The chosen day:** one line ("Last night, Mon 7 Dec · email sent 21:02 · 631 items"), then both pictures 500 px wide, each with what KBSnap read ("read 214 items, kitchen 20 min").
- **A reason line** on a late or not sent day, in plain words, saying only what KBSnap keeps.
- **Pictures 500 px, not the Keeper's 540.** Two pictures one above the other fit 500 px wide in 600 px inside; 540 would need a taller window or one picture at a time. On a day with a reason line they are 412 px. Today's are about 355.
- **Tap a picture to see it big** in the same window, with one Back to the week (head chef). KBSnap keeps the whole picture it took of the ODM, so the big view shows more than the 500 px one; its exact size: Not evidenced (the preview stretches a small crop, so it looks soft). This is the one part the Skeptic and Keeper would leave out: it is a second view, so Esc and the 10-minute close must work in both. It can be left out without changing the rest.
- **Opens at the bottom right**, by the Today card, not centred (cook, screen designer).
- Esc closes; no Maximise; it closes itself after 10 minutes.

**Where it opens.**

![Where it opens](previews/footprint.png)

At 100 % it leaves the left 880 px of dockets clear. At 150 % it is 1560 wide and covers most of the screen wherever it opens: only C was narrow enough to avoid that, and C costs a tap for every day's pictures. The mix keeps B's width for the pictures and relies on Close and the 10-minute close. Where the dockets sit on each section screen: Not evidenced.

**Build cost (Keeper).** `KsWeekTable` with fewer columns and 52 px rows; the two `Shot`s moved beside it; `Week.Summary()` in the bar; the reason line from the covers file; the 2.5 Close bar and timer. The big picture view is the only new state.

## Question boxes: which button is safe?

On **Close KBSnap?** and **Mark today as closed?** a wrong tap costs tonight's email, or sends a false "closed" one.

- **Six of seven:** make the safe choice the orange button on the right, with Enter on it ("Keep it running", "Not closed, keep it on"). The hand goes to orange and to the right without reading.
- **The Skeptic:** keep the safe choice left and plain, as in every other question box, and name the cost on the main button ("Close KBSnap: no email tonight", "Mark closed: sends a closed email"). Flipping orange on two of five boxes teaches the team that orange does not always mean "do it".
- **Both agree:** 48 px buttons 24 px apart, and the main button says its cost in words.

**Recommendation: keep orange for the main action, and put the safe choice under Enter.** The 2.4 council's chosen look uses orange for the main action everywhere ([the 2.4 brief](../kbsnap-council-options/brief.md), K-13). Making the safe choice orange on two boxes would be a departure from that chosen design, so a majority score does not settle it. The mix:
- the safe choice stays on the left and plain, and Enter and Esc press it (the Keeper's worry: a careless Enter);
- the orange main button says its cost: "Close KBSnap: no email tonight", "Mark closed: sends a closed email" (the Skeptic);
- 48 px buttons, 24 px apart.
If the owner prefers the six of seven, it is a named exception for these two boxes only.

## For the owner to choose

1. The last 7 days: the mix, or A, B or C. With or without tap a picture to see it big.
2. The two risky question boxes: the recommendation (safe choice left and plain with Enter on it, the orange button names its cost), or the safe choice orange on the right for these two boxes only (six of seven).
3. Opening at the bottom right by the card, or centred as now.
4. The small fixes, as listed.

## Chosen (owner, 8 Dec 2026)

"go with the mix and your recommendations, then build 2.5". Built in KBSnap 2.5 with Settings and the tray icon by finger:
- The last 7 days: the mix, with tap a picture to see it big, opening at the bottom right by the card.
- The two risky question boxes: the safe choice stays left and plain with Enter and Esc on it; the orange button names its cost.
- The small fixes as listed.

## Built (Implemented app, 8 Dec 2026)

KBSnap 2.5, kbsnap pull request #21, merged 9 Dec 2026 and published (it goes live after the 2-hour hold, about 03:27 Queensland time, with 2.4 inside it). Measured on the Windows build's demo pictures at 100 %; 150 % is an estimate (inside × 1.5 plus the title bar, against 1920 x 1008).

| Window | Preview | Implemented app |
| --- | --- | --- |
| The last 7 days | 1040 x 630 with the title bar | 1044 x 639 (1028 x 600 inside); fits at 150 % |
| Check everything with its picture | about 1254 x 1088 at 150 % | 900 x 630 inside; 1004 at 150 %, fits |
| Setup, every step | 640 x 600 | 656 x 665 (640 x 626 inside); 998 at 150 %, fits |
| Today's card | not measured | 380 x 412 to 464 |

Differences:
- The pictures in The last 7 days are 500 px, as the mix said, not the Keeper's 540.
- The rows of the setup's plan are 40 px targets with a Change button, not 44: that page has no more room without dropping the day line.
- The Windows build now writes each window's size and its 150 % estimate (`screen-settings-size.txt`) and fails on a fault while drawing them.
