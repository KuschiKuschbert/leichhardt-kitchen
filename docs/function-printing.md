# Function printing

Approved by the head chef on 25 Oct 2026: Layout 2, the timed run sheet. This supersedes the older no-print decision for functions.

## User contract

- Everyone with the kitchen PIN can use **Print function** on the kitchen function sheet, including its popup, and **Print run sheet** in Service View.
- Function managers also have **Print function** in Create Functions, the edit form and the confirmation review. Existing permissions to create and edit are unchanged.
- The form prints its current input, including a time still being typed. It does not save or confirm. New and changed forms say **Draft / not saved**. An incomplete draft shows TBC and the outstanding fields.
- A saved function prints every round, including rounds already sent. The day run sheet includes confirmed functions dated today and overnight functions with a round today, ordered by first food time. Each function starts a new sheet. Every round for each selected function is included. Drafts and cancelled functions are excluded from this day copy.
- An individual cancelled copy is labelled **Cancelled / do not send**. Overnight rounds show their date and next-day label.
- The print layout is A4 portrait with the book's Barlow and Barlow Condensed fonts and system fallbacks. It includes event name, date, event start, guests, area, food service times, booked quantities, each round's quantities and note, sent marks, totals, service and dietary notes, kitchen comment and its saved author, version, last change and Queensland print time.
- A long booking or note continues onto more pages. Never truncate it or reduce all the words to fit one page.
- Booking contacts, app navigation and interactive controls are excluded. Paper ticks do not change the book.
- A cached kitchen copy carries its last-read time and a warning to check the latest changes. Printing does not turn a failed read into an empty schedule.
- The native dialog supports a printer or the browser's Save as PDF option. A missing or failed print API gives a visible message and permits retry. Closing the dialog restores the current screen and unfinished form.

## Implementation boundaries

`js/functions.js` builds a print-only snapshot under `#fn-print`, calls the native print API and cleans it up on `afterprint` or a return to the window. The snapshot stays separate from live screen updates. The function editor flushes pending local input and hands only the kitchen document shape to that printer. It does not pass `fncontact`.

The shared print code is already in the shell through `js/functions.js`. No new runtime dependency, service, Firestore read, listener, write, collection, field or persistent cache is added. `FE_API` and the editor's `API` are both 6 after the cancellation-access change. Print CSS uses a named A4 page so it does not change other browser print views.

Since 19 Nov 2026 the print job itself is the shared `LK_PRINT` in `js/controls.js` (one job at a time, also used by Print cards, `docs/print-cards-options/brief.md`). `#fn-print`, `body.fn-printing` and the named A4 pages are unchanged.

## Verification

`tests/function-print.test.js` exercises staff printing, the full service day, overnight dates, offline warnings, current unsaved input, contact exclusion, escaped text, incomplete drafts, retry, empty schedules and large bookings. It renders real Chromium PDFs to check A4 dimensions, page count and complete long notes. The existing Functions journeys, screen widths, permissions and read-budget checks must also pass.

## Rollback

Revert the feature pull request on a fresh branch and redeploy Pages. No saved data or database rules need rolling back. The old editor and app API versions must be restored together.

## Platter prep tiles (31 Oct 2026)

**Print prep sheet** sits under Today and each upcoming date on Functions (`#/fn`), and beside Print run sheet in Service View (`#/fn/now`). Each button prints its labelled day. Empty days have a disabled button.

The print tiles follow the page design: Barlow and Barlow Condensed type, orange quantity accents, rounded white cards, warm neutral borders and a pale drawing panel. Ingredient quantities are bold and aligned for quick scanning.

The A4 landscape copy shows the book's platter references as tiles in three columns. Each tile contains only the platter name, drawing, ingredients, quantities per platter and total platters to prep for the selected day. All Functions platters stay visible, including zero-booked references, plus any booked recipe no longer in the catalogue. There is no page title, introduction, function overview, ingredient explanation or recipe description. The selected date is in a small footer. The normal six-platter menu fits one landscape page with readable ingredient text. Long ingredient lists continue without clipping.

Totals include every confirmed function booked on the selected day, including completed functions and already-sent rounds. A function counts on its booking date with all its platters, its after-midnight round too, the same as the prep list and the To make for the day line (head chef, 6 Dec 2026; before, an overnight round counted on the next day and the two numbers differed). Drafts and cancellations are excluded. Ingredients use current recipe quantities without multiplying or guessing amounts. Square-bracket amounts stay unconfirmed. Missing recipes or drawings say so. Existing portrait run sheets remain available for function names, round times and service and dietary notes.

The tiles share the native print lifecycle, offline/source warning, retry and access gate. Printing uses only already-loaded function, recipe and drawing data. SVG is cleaned again at print time. No reads, writes, rules, caches, contacts or new dependencies are added. `tests/function-prep-print.test.js` verifies real A4 PDFs, daily and overnight totals, upcoming-day buttons, current and missing recipes, drawings, safe text, long ingredient lists, screen widths, empty days and the read/write budget.

Example with synthetic bookings:

![Daily platter prep tiles](images/function-prep-sheet.png)

## The day page first (6 Dec 2026)

The owner asked that Print prep sheet open with a page like the run sheets, and keep the platter tiles. It now prints, in one job, an A4 portrait day page (`.fn-paper-prep`, page `fn-run-sheet`) and then the tiles above on their own A4 landscape pages (`.fn-prep-paper`, page `fn-prep-sheet`). No new button.

- The day page heads like a run sheet: Leichhardt Hotel, the day, Functions prep sheet, how many functions. Under it: Functions, Guests (added up; "not known yet" where a booking has none) and Platters to make.
- **The functions**: each function booked that day is a tile (`.fn-paper-fn`, two across), in time order: first food time, name, area and guests, how many platters, and its platters.
- **To make / N platters**: the platters added up across the day, the same numbers as the tiles' "to prep".
- No ingredient list on paper: the owner tried the day's ingredients there and chose functions and platters only. The ingredients stay on the screen, behind the day's fold.
- The same functions as the prep list and To make for the day (`prepDayList()`, booking day). An old copy's warning is on the day page. No reads or writes.

`tests/function-prep-print.test.js` checks the portrait day page then landscape tile pages, the heading, the function tiles in order without drafts, cancellations or another day, the time, area, guests and platters, the added-up platters and guests, no ingredient list, and the overnight function on its booking day.

## Anything a chef prints (6 Dec 2026)

A list a chef may want on paper gets a print layout in this family: the shared `LK_PRINT` job, `#fn-print`, a named A4 page, the book's type, and the run sheet or prep tile look. Never rely on the browser printing the screen: the top bar, folds and buttons come out and the layout breaks. Prefer a page on a print the book already has over a new button. The printed numbers come from the same function as the screen's. A print may mix portrait and landscape pages: set the named page on each article, not on `#fn-print`.

## Working rules (moved from CLAUDE.md, 3 Nov 2026)

Layout 2 is approved. The kitchen sheet and Service View print for people already authorised to open those views; the form and review print only for people who may already open them. Printing never saves, confirms, ticks a round or reads contacts. It takes a snapshot from loaded records, marks unsaved and offline copies, and isolates `#fn-print` with print CSS. Keep large bookings readable across pages. `tests/function-print.test.js` checks the print journeys and A4 PDFs.
