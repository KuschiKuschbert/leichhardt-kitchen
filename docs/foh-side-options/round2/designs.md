# Front of house pilot: the three designs (council round 2, 13 Dec 2026)

**Preview**, not the implemented app: each design is laid over the book's own frame (top bar, tab bar and styles) on the click-test stand-in at `3c89ad8b`, with the synthetic busy day in [round2-packet.md](../round2-packet.md). Made by [study.cjs](study.cjs) from [designs/](designs/); pictures in [previews/](previews/), numbers in [previews/study.json](previews/study.json). The handwritten font (Caveat) does not load on the stand-in, so row words show in a serif fallback: rows on the real book are a little shorter. The jobs are made-up examples. Times in [square brackets] are not known yet (the venue manager has not been asked).

Pictures per design: `staff-390`, `staff-768` (the shared tablet, open, under the generic login), `staff-close-768`, `vm-390` and `vm-1280` (the venue manager's opening screen), `todo-390` (the Manager to-do), `edit-390` (changing or adding a job), `setup-390` and `setup-1280` (the lists before they are the venue's own).

## A: the Cleaning page in front of house words (changes the least)

- **Tablet:** one page per section ("Bar"). Two chips, **Open · 8 left** and **Close · 18 left**, chosen by hand. "Ticks go to FOH team." Every job of that list in order; done jobs are struck through in place with who and when. Other sections one line each with their counts (beside the list from 1000 px, under it on a phone). A job's method in a fold under its row.
- **Manager (phone):** the same page, with "Ticks go to Jo", **Change** on every row, a dashed **Example** tag on each job nobody has confirmed, and **Add a job to Bar open** at the end. Changing a job opens a small form inside its row (`edit-390`).
- **Manager to-do:** its own page and tab (the Chef to-do in FOH words): add line, Open, Mine and Done chips, overdue in red words.
- **Setting up:** a Lists page with a chip per section and Change sections; open and close side by side on a laptop; Example on every job until saved.

## B: the guide by the clock (rethinks the flow)

- **Tablet:** no Open or Close to choose. Until the doors open it is **Opening the bar · doors at [10:00]**; from the close time it is **Closing the bar**, by itself. The list is split into steps by area of the bar (Glasses and ice, Bar floor, Till, Fridges and taps), one step on screen with **Next**, like the kitchen's Night close. A finished step shows a tick and its name. "Show the close guide" link for an early close. Other sections' progress beside or under it.
- **Manager (phone):** opens on **Today**, a board of every section's progress (done of total, a bar), the open and close times, and a **Manager to-do** card (1 late, 2 due today, 9 open) that opens its own page.
- **Changing jobs:** on a **Lists** tab of their own, a guide per section and per open or close, steps with their jobs, Change on each, Add a job, Add a step, Open and close times. Not on the tablet's list.
- **Examples:** kept or changed once, on one page per list ("14 example jobs, not yet yours": Keep all 14, Change them first).

## C: one running list (removes the most friction)

- **Tablet:** one page, **Bar today**, in time order: **Open, before the doors at [10:00] · 8 left** with only the jobs left; **Close · from [21:00]** folded until then (by itself after the close time: `staff-close-768`); **Done today · 6** folded at the bottom. Ticked jobs leave the list into Done. Bar and All sections chips. Other sections' counts beside it.
- **Manager (phone):** the same page for all sections (each job says its section), with the **Manager to-do** as a fold at the top (1 late, 2 due today, 9 open; open in `todo-390`). One **Add a job** line stuck to the bottom; typing shows its defaults as chips to change (Bar, Close, Every day, or Manager to-do instead), as Todoist does (`edit-390`).
- **Setting up:** the first run asks for **a list you already have** first (a photo of the paper list, a Word or Excel file, every job checked before it is saved), then examples, then empty.

## How they differ

| | A | B | C |
| --- | --- | --- | --- |
| What the tablet shows | The whole open or close list, done jobs in place | One step of the guide at a time | Only the jobs left, in time order |
| Open or close | Chips, by hand | By the clock, a step guide | By the clock, close folded until its time |
| Done jobs | Struck through in place | Inside their step | Leave into a Done fold |
| Manager's opening screen | The same list with Change on each row | A board of all sections | The running list for all sections, the to-do on top |
| Manager to-do | Own page and tab | Own page, a card on the board | A fold on the managers' page |
| Adding and changing jobs | On the row, inline | A Lists page of its own | One quick add line with defaults |
| Examples | Example tag on each job | One Keep all page per list | Upload your own list first |

## Measured (Preview)

Job rows visible without scrolling, above the tab bar (the first-row position is from the top of the screen):

| View | A | B | C |
| --- | --- | --- | --- |
| Tablet, open, 390 | 8 rows (6 done, 2 left) | 4 (the step: 1 done, 3 left) | 7 (all left) |
| Tablet, open, 768 | 12 (6 done, 6 left) | 4 (1 done, 3 left) | 8 (all 8 left, none hidden) |
| Tablet, close, 768 | 13 of 18 | 4 (one step) | 11 of 18 |
| Manager, 390 | 7 (with Change and Example) | 0 rows: the board, 4 sections | 5 (first at 390 px) |
| Manager to-do, 390 | 6 of 9 (first at 362 px) | 6 of 9 (own page) | 8 inline under the fold (first at 239 px) |
| Sideways scroll | none | none | none |

Taps, counted from the designs:

| Task | A | B | C |
| --- | --- | --- | --- |
| Staff tick a job in the open list | 1 (+1 when the chip shows the wrong list) | 1 in the step on screen, +1 per step to reach another (Next or a step tab) | 1 |
| Staff start the close | 1 (Close chip) | 0 (by the clock) | 0 (by the clock) |
| Manager adds a job to Bar close | 3 and typing (Close chip, Add a job, Save) | 4 or 5 and typing (Lists tab, Close guide, Add a job, pick the step, Save) | 2 to 4 and typing (Add a job, Add; +2 to change a default) |
| Manager sees what is due on the to-do | 1 (tab) | 0 for the count (board), 1 for the list | 0 for the count, 1 to open |
| Manager confirms the 14 examples for one list | 14 (Keep on each, or Save per job) | 1 (Keep all 14) | not needed when uploading; examples as A or B |

Taps for the generic login's PIN and the 04:00 lock are the same in all three and not counted.
