# Fixing a flaky click test

Written 24 November 2026, after the four most retried files were fixed (#844 swipe-dismiss, #845 mascot, #846 section-box, #848 update-confirmation). Each one failed only on a busy GitHub runner, never on a quiet machine, and each cause was a race in the test, not a bug in the book.

## Which file, which check

1. The weekly issue "Click tests that needed a second try" (#523, label `flaky-report`, written by `scripts/flaky-report.mjs` every Monday) lists the files. Fix a "Yes" file, the most retried first, one file per pull request.
2. Find the check that fails: `scripts/flaky/annotations.sh <part of the file name>` lists every annotation for it in the last 300 Click tests runs (`live-tests.yml` as the second argument for the live runs). Then read that job's failing step, not the whole log.
3. Read the test around that check, and the code it measures.

## Make it fail here first

A quiet container passes every time. What made the four fail here:

- **The runner's font.** GitHub's runner falls back to DejaVu Sans, this container to Inter, and text widths change layouts. Run with `FONTCONFIG_FILE=scripts/flaky/fonts-ci.conf`.
- **Load.** Run several copies at once: `PORT=8961 node scripts/flaky/side-by-side.cjs <file,file> 4 3` (4 at once, 3 rounds), with `CHROME` set as for `npm test`. Put an old copy of the test next to the new one (a `tests/zz-old-*.test.js` made from `main`, never committed), so both see the same load.
- **Full Chrome** as well as the headless shell, where both are installed.
- **A slow runner on purpose,** when load alone is not enough: CDP `Animation.setPlaybackRate` for an animation, `Emulation.setCPUThrottlingRate` for a reload, or a real pause before the step.
- **Your own port.** Other sessions may hold 8777. Start your own server or use `PORT`.

Write down the numbers: old failed N of M, new 0 of M, the same method. That goes in the pull request ("Prove the fix fails first", `CLAUDE.md`).

## What the four had in common

Each waited a fixed time for something that took longer on a busy runner. The lessons are in `docs/easy-to-break.md`, Test helpers:

- Touches sent with no times let a fling depend on the runner (swipe-dismiss).
- The page clock `L.open` installs also runs in real time, so a check raced the end of an animation (mascot).
- A control still easing back from hover was measured mid-move (section-box).
- A fixed pause after a reload read the new page before it had loaded (update-confirmation).

The fix is to wait for the thing itself (`L.waitFor`), or to run the test clock past its end. Never loosen, skip or remove a check.

## A check that read an old element

`tests/team-quiet.test.js` (24 Nov 2026) failed on the first try and the retry on one runner. A locator's `evaluateAll` or `evaluate` finds the element in one call and reads it in a second. Entering Today's team from the admin panel, the week's plans and then the team summary come in just after the Save appears, and each one redraws the page. A redraw between the two calls handed the check the old roster, out of the page. Out of the page, `innerText` is the whole `textContent`, hidden picker options included ("Same as Lunch: Grill" holds Sam), and nothing has a style or a size. It failed here with `Emulation.setCPUThrottlingRate` at 6 on that entry, under load. Read text, style or size in one `p.evaluate` that queries the page itself. A locator's `count()`, `innerText()` and `getAttribute()` are one call already.

## A wait for a class the book never draws

`tests/cleaning-toggle.test.js` (24 Nov 2026) failed "admin release and rollback" in 17 of the last 300 Click tests runs and 3 Live click tests runs (19 to 24 Nov), always on the setup link after the switch-off. Its `loaded()` waited for `.cln-loading` to go and `.cln-body` to be there. The book has no `.cln-loading`, and `.cln-body` holds the "Loading cleaning..." line, so the wait passed while the list was still being read. A chef's General group was not drawn yet, so nothing opened it, and the wait for its two rows timed out. The same wait made `tests/cleaning-schedule.test.js` flaky (#865). Wait for what the person sees: the page is up and no longer says "Loading cleaning...". The old test failed 6 of 6 here with the stand-in's cleaning answers held 400 ms, and 1 of 24 under load alone; the fixed one 0 of 6 and 0 of 24. `tests/cleaning.test.js`, `tests/cleaning-chef-layout.test.js` and `tests/sweep-words.test.js` still wait for `.cln-loading`: fix each in its own pull request if it shows in the report.

## A jump the clock undid

`tests/cooling-motion.test.js` (24 Nov 2026) needed a second try 12 times in the last 300 Click tests runs and 2 times on the live site, and failed on the live site once, every time at "only the explicit green-clock tap starts a further four hours". The 4-hour start was stamped 3.9 s after the 2-hour mark, not an hour after it: the test had moved the clock on an hour, and the clock had gone back. Playwright 1.48 (`tests/package.json`) runs the page clock in real time with ticks of its own. A tick that began before `p.clock.fastForward` or `p.clock.pauseAt` can end after it and set the clock back to its own older time. Newer Playwright pauses those ticks for a jump. On a plain page with a 16 ms timer, `fastForward` by an hour went back 12 to 19 times in 60 and `pauseAt` 3 times in 60. The test's `jump()` now pauses the clock, waits for such a tick to end (`L.settle(p, 100)`), reads the clock back, jumps again if it went back, and only then lets it run (0 of 180). Any check that needs a jump to hold while the clock runs can lose it the same way: read the clock back after the jump.

The same file had two more races, seen here only under more load than a runner has. The 1280 px pill eases its width over 340 ms, and a fixed settle measured it halfway: `phase()` now waits until the clock's own transitions have ended. The overnight check read that 340 ms expansion one call after starting it: it now starts and reads it in one `p.evaluate`. Under load (4 copies of the old test and 4 of the new at once, 6 rounds, headless shell and full Chromium), the old test failed 7 of 24, the 4-hour check among them, and the new 0 of 24.

Since 25 Nov 2026 the tests run on `playwright-core` 1.65.1 (`tests/package.json`), whose clock pauses its own ticks during a jump. On a plain page with four 16 ms timers, an hour's `fastForward` went back 18 times in 60 on 1.48.2 and none in 60 on 1.65.1. `jump()` in `tests/cooling-motion.test.js` and `still()` with `until()` in `tests/loading-wait.test.js` stay: they also keep a check from reading the page while its clock moves.

## A class left after its animation

2 December 2026: "recipe: Back stays still" (`tests/felt-taps-2.test.js`) failed about one run in four, locally and on the live click tests. The recipe page kept `.lk-fade-in` after its fade had played, so for the moment between Back and the list's draw the old page still carried it. The book was at fault: `pageFadePaint()` in `js/app.js` now takes the class off on `animationend`, and the test checks the class is gone once the fade has played (it fails every time on the old code).

## When the book is at fault

`csv-text.test.js` (24 Nov 2026) timed out waiting for a download on Team or Transfers, 13 times in 200 runs. A late read (the last 30 days of orders, or loans still out) redrew the admin page after the test opened Export, and the redraw built the Export menu closed again. A person would see the same. The fix went in the book (the menu keeps its open state in `S.aExport`), with a check that forces a redraw after Export and fails on the old code. Under load (4 copies of the old test and 4 of the new at once, 8 rounds), the old test failed 5 of 32 on the old book and 0 of 32 on the fixed one. A fold that redraws closed is a book bug: keep its open state in `S`, as the other folds do.

## A tap that did the work itself

`recipe-print.test.js` (24 Nov 2026). Its four live failures and 13 retries were all on 19 November, all "only Chicken Adobo is ticked", fixed in #769; none in 93 live runs and 226 Click tests runs since. Run against the live site here, under other sessions' load, it still failed 2 of 7, on another check: `page.click: Timeout 10000ms exceeded` on Print, the call log stopped at "performing click action". The live files matched `main` (fetched and compared), so the site was not at fault. A click returns only once the page has handled it, and Print laid out up to six cards inside the tap: 2.5 to 3.8 s for five big cards on a quiet machine, before the page could say "Laying out the pages...". A person would see the same freeze. The fix went in the book: the first card waits for the next frame and the cards are laid out one at a time, so a tap waits for one card at most. The test taps Print in the page and checks that nothing was laid out in the tap; that check fails on the old code. With the runner's font under load, the old book failed 2 of 24 and the fixed one 0 of 24; with `Emulation.setCPUThrottlingRate` at 2 as well, 2 of 5 and 0 of 5. At 4 on a machine with a load of 25, one card can still take over 10 s (2 of 10). Work in a tap's handler counts against the click's 10 s: start a long job after the tap's frame and yield often.

## A budget that counted the book's own redraw

`seasonal.test.js` (24 Nov 2026) failed "au-christmas-day: Home at rest takes N ms of main thread a second on a slowed phone (under 60)" 20 times in Click tests from 9 November and 4 times on the live site, at 61 to 125 ms. Diwali and Melbourne Cup, measured next in the same runs, took 6 to 42 ms and never failed in those 800 runs. Christmas is measured first, just after a visit to Recipes and back to Home, and its 2 seconds held work the other two never did. On the runner's timeline the 20 second function tick fell inside them: Home's first paint since it opened. That paint drew all seven Home boxes again with the same words, because `homeSlot()` drew them without the words `homePaint()` compares (`el.lkH`): 238 elements styled again and the board laid out, then `js/controls.js` and the seasonal bridge answered the new nodes. Every phone did the same each time Home opened. The window also held the collection of the garbage Recipes left (10 to 17 ms). The book now starts each box from the words it was drawn with (`homeBoxH()`, and `huDrawn` for the Function this week card); `tests/home-board.test.js` checks that the first paint keeps every box (the old code drew all 7 again). The test collects the garbage before it measures. 4 copies of the old test at once failed 2 of 12, both on Christmas. Then 3 copies of the old test on the old book beside 3 of the new on the fixed book, 8 rounds, with other sessions' tests on the same 4 processors: Christmas went over 60 in 7 of 24 old runs and 0 of 24 new (median 43 to 27 ms, level with Melbourne Cup's 28). At that load Diwali and Melbourne Cup went over now and then in both (4 and 5 of 48), as they never did on GitHub's runner. When one window of a budget fails and the windows after it pass, trace what runs in it before blaming the runner: `Tracing.start` with `devtools.timeline` and `v8.gc`, one page at a time, as tracing covers the whole browser.

## A jump that waits for Back

`tests/admin-inbox.test.js` (24 Nov 2026) needed a second try 15 times in the last 300 Click tests runs (19 to 23 Nov), always at "it scrolls to that part", at 390, 768 or 1280 px, with the heading still below the fold. It was the test, not the clock: a Find jump to a part of the page waits for the sheet's own Back to land (up to 600 ms, then two frames), and the check read the page after a fixed 900 ms. On a slow runner the jump had not happened yet. The check now waits for the heading to be in view, then reads it. With the jump delayed 1 s on purpose (4 runs each, the runner's font), the old test failed 4 of 4 with the CI message and the new 0 of 4. No fixed pause to wait for a jump: wait for the heading.

## A band measured while it slid

`tests/signal-band.test.js` (24 Nov 2026) needed a second try 5 times in 7 days (22 Nov: 1280 px "a swipe up puts it away too" and "a tap on its words puts the band away"). The No signal, Not sent yet and update bands slide for 0.22 s of real time, and a fixed pause then a look caught one half way (top 43 for 96, or the slide not yet begun). It is not the 1.48 clock: it still failed on Playwright 1.65.1. `band()`, `unsentOn()` and `dayBtns()` now call `rest()`, which waits two frames (a class changed just now starts its slide at the next frame) and then for no band animation to be running. A ticked line also lingers 3.5 s on the page clock, which runs in real time, so under heavy load it has moved to Done today before the Not sent mark is read: the mark is then read wherever it is.

## A row read while it still said Not sent

`tests/supplier-orders.test.js` (24 Nov 2026) needed a second try twice (17 and 18 Nov, Click tests), both at "tick: the row says who ordered and when (Not sent)". The tick box turns at once, but its row says "Not sent" until the write is confirmed, then "Ordered by Sam, 14:00". The test waited for the box, read the store, then the words, so a slow answer left the old words. The Google account check had the same gap. Both now wait for "Ordered by". With the stand-in's answers held 300 ms, the old test failed 2 checks in 3 of 3 runs and the new 0 of 3. The 19 Nov failure was a pull request whose People page and test disagreed (#770), not this race.

## One read for a row the book redraws

`tests/prep-on-it.test.js` (25 Nov 2026) needed a second try 3 times in 3 days (22 to 24 Nov), always at "someone else's stamp: readable row, Bo on it, Bo ✓ on the button". It was a test race, not a flicker. `p.$eval('#nbr-on2', ...)` finds the row in one call and reads it in a second. A redraw between them (the stand-in's echo of the tick just before) put an identical row in its place, and the check read the old one: out of the page (`isConnected` false) it keeps its class but `getComputedStyle().opacity` is "". A MutationObserver on the page showed `is-on-other` and "Bo on it" on the row after every draw, so no phone sees the stamp vanish. The check now reads the whole row in one `p.evaluate`. The old file failed it in 4 of 8 runs under load here (CPU throttled to 20); the fixed file 0 of 37 completed runs in the same conditions. A locator's `count()` or `getAttribute()` is already one call; `p.$eval` is two.

## A flaky test that was a real flash (2 Dec 2026)

`tests/cleaning-sections.test.js` failed "station: a tick records the cook signed in, with no Who did this, and nothing reorders" twice in one run of #981 and passed on the re-run. Under load (`side-by-side.cjs`, 4 at once, the runner's font) it failed 2 of 12 runs: right after the tick the list read as empty. It was the book, not the test. The kitchen settings arrived (`lk-cfg`) while the tick was still sending; `js/app.js` remounts Cleaning on that event, and `load()` in `js/cleaning.js` saw a write in flight and booked a full read for after it (`readAgain`) before asking whether there was anything to read. When the save landed the whole list became "Loading cleaning..." for a moment and was read again (2 reads), though nothing had changed. `load()` now returns first when the range is already loaded or loading, so only a real read waits for the save. A new check sends the settings event while a tick is held: on the old code the list blanked once and read again (2 reads); now it stays and reads nothing. Under load: 0 of 16 runs failed.


## A rules run that crossed 04:00 (14 Dec 2026)

The Rules job on #1096 failed 20 checks in `tests/rules/proofreader.test.mjs`, the first at 04:00:00 Queensland time, and passed on the re-run. It was the test, not the rules. A daily session ends at the next 04:00 (`nextFour()`), and `reset()` seeded every role's session from `at`, the time the file started. Once the run crossed 04:00, each reset seeded a session that had already ended, and every write after it was refused. `tests/rules/errlog.test.mjs` seeds the same way. Both now take each reset's sessions from `sessionTime()` in `tests/rules/device-auth-fixtures.mjs`: the clock at the reset, after waiting for 04:00 to pass when it is less than a minute away. The data keeps `at`. With the file's clock set 10 s before 04:00, the old proofreader file failed 47 of 215 checks and the old error log file printed 48 FAIL lines; both new files passed in full (215 and 163).

The other rules files seed their sessions once, from the time they start, so 04:00 inside one file's run fails it the same way. Every file that seeds a session imports `device-auth-fixtures.mjs` before it reads the clock, and that file now waits there for 04:00 to pass when it is less than three minutes away. The longest file, `client-shapes.test.mjs`, took 53 s on the emulator here. A file that starts 4 s before 04:00 waits 5 s; one 4 minutes before does not wait. A rules file that seeds a session more than once uses `sessionTime()`, never a time kept from its start, and a file that runs longer than three minutes needs a bigger wait.


## Seven files from the week to 14 Dec (14 Dec 2026)

The report of 14 Dec marked nine files "Yes". `admin-learning-clarity` was left to its own draft (#1072). Each of the other seven was made to fail here first, with the runner's font and `side-by-side.cjs`, then fixed on its own branch and checked by a second reviewer.

- **`admin-find-keyboard`** (#1125). The book. The kitchen settings can arrive a moment late and draw the admin panel again. That draw kept the keyboard only on a control with a key or a button, so a heading Find had jumped to, or the On this page button (drawn by `adminJumps()` after the focus step), lost focus to the page. `draw()` now finds either again after the draw, never over a sheet. Old test on the old book: 10 of 24 runs failed; 0 of 24 on the new book. The new redraw checks fail on the old book every time.
- **`allergen-check`** (#1124). The book. A chef who tapped Save and went to the card before the server answered (a slow signal) left the form, and the answer was dropped: the card kept the older allergens until the next recipe read, up to 30 minutes. `save()` in `js/manage.js` now puts the saved copy on the device when the answer comes, if the device is still on the same kitchen. Load alone did not show it; holding the server's answer on purpose did, and the fixed book passed 0 of 12 twice. The draft the form kept when it was left, which still held the version before the save, is fixed in this pull request: once the save lands, a draft of just what was saved goes, and a change made after Save stays kept on the saved copy.
- **`prep-standards-recovery`** (#1126). The test. Since the error log (#1071), opening `#/admin` logs an app event that is sent about 5 s later. On a slow runner the PIN copy was still running then, so the record landed in the old kitchen and its "unchanged" snapshot differed. The test now sends the log (`LK_ERR.flush()`) and waits until nothing is waiting before the snapshot; the check is unchanged.
- **`cooling-confirmation`** (#1128). The test. The sibling tab learns that the first tab showed a ping only through the storage event, and the test pressed Escape before it came. It now waits for that event. With the event held 1.5 s on purpose, the old test failed 4 of 4 and the new 0 of 4; under load, 3 of 24 against 0 of 24.
- **`function-order-reminder`** (#1129). The test. Each page `L.open` makes starts its own clock at the test's 14:00, so the editor phone, opened later, stamped its stock revision behind the Orders phone's receipt. The editor now opens with the Orders page's clock (the `clock` option). The old copy failed 18 of 54, 17 at the clock checks; the new file 1 of 39, at a different, rarer check before the editor opens.
- **`cleaning-results`**: already fixed. A date bug, not timing: from the 9th to the 22nd of a month its trimmed day fell on the previous Records page. #1061 fixed it on 9 Dec; the old copy failed 12 of 12 on 14 Dec, main 0 of 12.
- **`safe-text`**: no change. One live run in 100 failed when GitHub Pages answered 503 for a guide picture. Filtering the error would loosen the check and routing the pictures away would hide a broken picture, so neither was done. Live click tests now wait for the published site before any test runs (this pull request, `scripts/live-ready.mjs`, [site publishing](site-publishing.md#what-follows-it)).


## A published recipe read after a fixed wait

`tests/private-access.test.js` (15 Dec 2026) failed "fresh signed-out visitor sees a newly published recipe without knowing the kitchen PIN" on the first try and the retry in one Click tests run of #1139, and once more on the re-run before its retry passed. A signed-out phone reads a published recipe in a chain: the Firebase stand-in loads, then the saved drawings (IndexedDB), the public index, the recipe, and the page draws again on `lk-rx`. The test read the page after a fixed 2 seconds. Four at a time with the runner's font it passed 16 of 16 here, old and new; with the drawings step slowed by 2.5 seconds in an init script, the old check failed and the new one passed. The check now waits for the card itself (`L.waitFor`, up to 10 seconds) before it reads the page.

## Two clock readings for one time

`tests/rules/rules.test.mjs` (16 Dec 2026) failed "clear: the chef's Undo of the cancel still works after a clear, and keeps the mark" in the Rules job of #1171 and #1173, one after the other, and passed here and on the runs before. The fixture stamped `canAt: Date.now() - 5000, upd: Date.now() - 5000`: two readings. The rules let a cancel's Undo through only when `upd == canAt`, as the book writes them from one time. When the millisecond ticked between the two readings, the Undo rule said no, the rules tried every other way in and hit Google's 1000 expression limit ("maximum of 1000 expressions"). With the two forced 1 ms apart it failed every time with the CI message. The fixture and the `cancel()` helper now read the clock once. One time stamped in two fields is one reading.

## A PIN box found first and checked after

`tests/chef-hat-dialog.test.js` (16 Dec 2026) passed only on retry six times on code with the 14 Dec fixes, the last on 16 Dec at 01:28, each time at "signed out: Sign in transfers focus to the kitchen PIN". The check was `p.locator('#p-pin').evaluate(...)`, which is two steps: find the box, then ask about it. The PIN screen can draw again in between, and draw() gives the new box the focus at once. So the check asked about the old box, which had gone. Watched frame by frame here, the box is drawn a second time about 200 ms after it first shows, in every run, and each copy has the focus from the moment it is in the page: the focus is never late. It is not a fault in the book. The one failure caught with notes showed the focus on the new `p-pin`, and `document.hasFocus()` never said no. The check is now one step in the page: is the focused element the PIN box? With the box swapped for a copy that takes the focus, as a redraw does, the old check failed with the CI message and the new one passed. Under load here the old check failed 4 of 156 runs and the new one none of 40.
