# Break lengths the book reads

31 December 2026, Queensland. Head chef request: accept the 75 and 105 minute breaks the roster uses, after an independent council on which other lengths to add.

**Status: step 1 (read, show and keep) built. live 31 December 2026, 22:37. Step 2 (fill them from the roster file; 75, 95 and 105 in the menu for one person's break) built, and released only once the head chef's and sous chefs' devices have step 1.**

## Why

Today's team knew nine lengths: 30, 45, 60, 90, then every half hour to 240. A roster file break of any other length was named on the card and left out. Counted in the roster engine's stored layouts (96 shifts, 80 with a break; layouts to choose from, not worked weeks): 95 minutes 11 times, 105 four times, 75 three times, 70 once. The old list keeps 61 of the 80 breaks, 75 and 105 added keep 68, every five minutes keeps all 80. How often each is worked: **not evidenced**.

## Council

Four independent reviewers, two model families, one evidence packet. Role-based analysis, not research with staff.

| Reviewer | Verdict | Read from the file | A chef picks from |
| --- | --- | --- | --- |
| Cook mid-service | Build, 4 of 5 | Every 5 minutes, 30 to 240 | 75 and 105 added in every menu, plus the break's own length |
| Head chef | Build smaller, 4 of 5 | 70, 75, 95, 105 | 75, 95 and 105 added for a person; planning menus unchanged |
| Skeptic | Build smaller, 3 of 5 | 75, 95, 105 | 75, 95 and 105 added for a person; planning menus unchanged |
| Keeper of the book | Build smaller, 4 of 5 | Every 5 minutes, 30 to 240 | Unchanged, plus the break's own length |

**Agreed by all four:** 75 and 105 alone are not enough, because of 95. An unknown length is named, never rounded. Two hours and over reads in hours and minutes. Reading ships before anything can save a new length.

**Disagreement:** a fixed list or every five minutes, and whether 75, 95 and 105 join the person's length menu. The head chef role called accepting what the file says the strongest case against its own fixed list. The Skeptic notes a wide range would also take a 185 minute break, over the roster's own limit; the book already takes 210 and 240.

**Chosen for step 1:** read every five minutes from 30 to 240. Menus stay as they are and gain only the length that break already has. Adding 75, 95 and 105 to the person's menu is the head chef's choice, with step 2.

**Step 2:** the roster file fills any length `tmLenOk()` takes. The length menu for one person's break has 75, 95 and 105 with the usual lengths. The Spread them menus stay as they were.

## Break-it findings

| Scenario | Evidence | What is done |
| --- | --- | --- |
| A chef's device on the old copy opens a day with a new length and saves: the break is gone for everyone. The rules do not stop it | Checked in source | Two steps. Step 1 writes no new length by itself |
| The picker shows 30 for a saved 95, because 95 is not in its list | Checked in source; covered by `tests/break-lengths.test.js` | The list gains that break's own length |
| Off today then Put back loses the break | Checked in source; covered by the same test | `tmOffClean()` uses the same check |
| Spread them replaces a saved 95 with the chosen length | Reproduced in the code review | Kept. It always replaces that service's breaks of the same kind, whatever their length, and only when a chef presses it |
| Off today then Put back keeps one of two breaks that start at the same minute | Reproduced in the code review | Not changed. It happens with the old lengths too, and is not a real roster |

After step 2, never go back to a copy from before step 1.

## The contract

`tmLenOk()` in `js/prep.js` says what a saved break may last. Every reader uses it: `teamClean()`, `tmOffClean()`, `tmAwayData()`. So does the roster file (`tmRsAdd()`), since step 2. `TM_LENS` is what Spread them offers; `TM_PICK` is what one person's break offers.

## Quick check

No new button, tab, tap or line. Contract fit: the same controls and colours, words changed only at two hours and over (2.5 h is now 2 h 30 on a person's line, so it still fits one line at 390 px, and 2 h 30 min or 2 hours 30 minutes elsewhere). Checked in the click-test stand-in at 390 and 1280 px: no sideways scroll. Design references: not relevant, no layout change.
