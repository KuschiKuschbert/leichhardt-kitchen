# Session map: which note to read for each feature, and every file

Dated entries come first. At the start of a month, move the month before last into `docs/session-map-<yyyy-mm>.md`, word for word, as `docs/head-chef-decisions.md` does. The two sections at the end, Which note to read before you change it and Every file, stay here.

## Booked covers are read from the report emails every two hours, 2 January 2027

`docs/booked-covers.md`: lunch and dinner covers for today and the next 7 days, and today's and tomorrow's by the hour, into `summary/bookings`. On Home (a line, or a card with a 7 day strip on a section screen) and on `#/covers`.

Files: `js/booked.js` (shell), `css/app.css` (`.bk-*`, `.hm-side`), the slots in `js/app.js` and `homeSlot()` in `js/prep.js`, `tests/booked-covers.test.js`, `tests/proofs/booked-covers.proof.js`; `scripts/bookings-core.mjs` (reads the reports), `scripts/bookings-read.mjs` (the mailbox and the record), `scripts/bookings-check.mjs`, the Bookings job in `cutoff-push.yml`, `bookings` in `venues/leichhardt.json` and `scripts/venues.cjs`, rows in `tests/venues.test.js`.

## Booked covers on every phone: council study, 2 January 2027

[Brief](bookings-home-options/brief.md), [proposal](bookings-home-options/proposal.md): today and the next 7 days' booked covers on Home, lunch and dinner, with today's and tomorrow's by the hour, read from SevenRooms' own report emails. Three designs and a mix; the mix was chosen and built.

Files: `docs/bookings-home-options/today.cjs` and `study.cjs` (draw the pictures on the click-test stand-in).

## Bookings on your computer in Settings, 1 January 2027

`docs/bookings-addon.md`: a browser extension that floats SevenRooms' covers for today and the next 7 days, downloaded from Settings by everyone. `js/app.js` (`bookingsHTML()`, `ADDON_V`), `css/app.css` (`.st-steps`). No reads, rules or stored data change.

Files: `scripts/bookings-addon/` (the source), `scripts/bookings-addon-zip.mjs` (packs it), `downloads/bookings-numbers.zip`, `tests/bookings-addon.test.js`, rows in `tests/settings.test.js`, `tests/proofs/bookings-download.proof.js`.

## The expiry check in every section, 1 January 2027

[Study and drawings](expiry-seen-options/brief.md). Step 1 is chosen and built: one Expiry check row on Prep, All, for the head chef and sous chefs (Chosen and built: step 1). The quick tap and Undo of step 2 are built too (next paragraph). The kitchen's own names are drawings only. Step 1 changes no rules, index or stored data.

`js/prep-expiry-store.js` (`every()`, `device()`), `js/prep-expiry-ui.js` (`arrive()`, `look()`, `every()`, `openTub()`, `backToAll()`), `js/prep.js` (`pxEvery()`, `LK_PREP_EXPIRY_IO.openQuery()`, `listHTML()`, `sideHTML()`), `css/prep-expiry.css` (`.px-every`).

Files: `tests/prep-expiry-every.test.js` and its made-up kitchen `tests/expiry-kitchen.js`, the reads in `tests/read-budget.test.js`, the list for each role in `tests/rules/client-shapes.test.mjs` and `tests/rules/expiry-check.test.mjs`, `tests/proofs/expiry-every-section.proof.js`.

**Plain words (head chef, 1 January 2027).** Every word in the expiry check is everyday kitchen English: `js/prep-expiry-ui.js`, the messages in `js/prep-expiry-store.js`, the state names and reasons in `js/food-expiry.js`, and the tub messages in `js/prep.js`. Use tub, label, too old, Ask the chef, Thrown out. No rules, data or layout change. `tests/proofs/expiry-plain-words.proof.js`.

**A tub's details in one tap, and Undo (head chef, 2 January 2027).** [What is built](expiry-seen-options/brief.md#chosen-and-built-the-quick-tap-and-undo). `js/food-expiry.js` (`usualSpots`, `usualSpot()`), `js/prep-expiry-ui.js` (`usual()`, `saveUsual()`, `undoLabel()`, `holdPlace()`), `js/prep-expiry-store.js` (`labelBefore`, `LABEL_UNDO_MS`, `undoLabel()`), `js/prep.js` (`serverStamp()`), `css/prep-expiry.css` (`.px-usual`), `firestore.rules` (`labelKept()`, `undoLabel()` in `expiryBatches`). The rules are looser: publish them before the app. Files: `tests/prep-expiry-usual.test.js`, `tests/proofs/expiry-quick-details.proof.js`, and the allowed and refused saves in `tests/rules/expiry-check.test.mjs`, `client-shapes.test.mjs` and `prep-tick-budget.test.mjs`, and `tests/rules/undo-once.test.mjs` (the real SDK sends Undo once).

## Privacy page of the Humanforce extension, 1 January 2027

The head chef wants to press one button and install the Humanforce extension in Chrome or Edge. Only the Chrome Web Store allows that, and it asks for a public privacy policy. It is one plain page, `privacy/roster-extension.html`, styled by `kbsnap/kbsnap.css`. It has no script, is not in the saved shell, and the book does not link to it. The extension itself is in the private `venue-roster` repository, in `extension/`: a change to what it reads, keeps or sends changes this page too. The button in the owner's settings follows once the store has given the link.

Files: `privacy/roster-extension.html`, `docs/session-map.md`, `tests/site-publish.test.js` (everything under `privacy/` is served).

## A fresh PIN clears what an earlier unlock left behind, 31 December 2026

`docs/device-sessions.md`, A fresh PIN starts clean: `js/prep.js` (`sessWrite()`; `sessTry()`, `shiftOpen()`). No rules change, no new reads. `controlWrite()` in `tests/fake/firebase-firestore.js` takes a device's own grant delete next to another write, and `__fake.late` with `__fake.land()` sends a write late. Tests: `tests/fresh-pin-grant.test.js`, rows in `tests/rules/device-auth.test.mjs`, `tests/rules/client-shapes.test.mjs`, `tests/rules/venues.test.mjs` and `tests/rules/prep-tick-budget.test.mjs` (the full-size kitchen).

## A Prep tick is no longer lost when the rules run out of steps, 31 December 2026

`docs/rules-publication.md`, The 1000 steps: `firestore.rules` (`tickOnly()`, `tickWrite()` in the Prep block; `nearDay()`, `onList()`, `prepCapabilities()`, `preparedPerson()`, `prepAttribution()` cost less and answer the same; `recorderKept()` moved into the order lines' block). Looser for a tick that only ran out of steps; no app change. Tests: `tests/rules/prep-tick-budget.test.mjs`, a row in `tests/rules/client-shapes.test.mjs`.

## Today's team reads every break length to five minutes, 31 December 2026

`docs/break-lengths-options/brief.md`: `js/prep.js` (`tmLenOk()`, `tmLensWith()`, `tmHourMin()`, `tmLenWords()`; `teamClean()`, `tmOffClean()`, `tmAwayData()`). Step 1 of 2: read, show and keep. Step 2: the roster file fills them (`tmRsAdd()`), and 75, 95 and 105 join the menu for one person's break (`TM_PICK`). No new reads, rules or saved fields. Tests: `tests/break-lengths.test.js`, `tests/roster-import-ui.test.js`. Proofs: `tests/proofs/break-lengths.proof.js`, `tests/proofs/break-lengths-fill.proof.js`.

## The head chef names what staff order, 30 December 2026

`docs/order-names.md`: `js/order-names.js` (`#/order-names`, lazy), `js/prep.js` (`ordNamesApi()`, `ordNamed()`, `foldOrd()`), `js/app.js` (`mountOrderNames()`), `js/learn.js` (`orderNames()`), `scripts/nightly-learn.mjs`, `firestore.rules` (`summary/ordnames`, the head chef's PIN; looser, publish first), `css/app.css` (`.on-`). Tests: `tests/order-names.test.js`, `tests/order-names-fixture.js`. Proof: `tests/proofs/order-names.proof.js`.

## Add request shows the usual items as buttons, with no amounts, 30 December 2026

`docs/prep-book.md`, Add request: buttons first, no amounts: `js/prep.js` (`oRegs()`, `oPick()`, `oSlotHTML()`, `oNeedSet()`, `oSheetPatch()`), `css/app.css` (`.o-slot`, `.o-chip`), `js/controls.js`, the Orders guide (`scripts/tutorials/storyboards/orders.mjs`, `js/tutorials.js`). No rules change. Tests: `tests/order-low-out.test.js`, `tests/order-learning.test.js`, a row in `tests/rules/client-shapes.test.mjs`. Proof: `tests/proofs/order-buttons.proof.js`.

## Clean order names and quicker order buttons: council study, 30 December 2026

The owner asked for quick order buttons in clean words from the supplier list. Round 1: Build smaller, 5 of 5, without Browse items. Round 2: A 52, B 43, C 43 of 70. The lead recommends a mix, buttons first, clean names second. Approved by the owner without amounts or units; the entry above is step 1.

Files: `docs/order-quick-names-options/` ([brief](order-quick-names-options/brief.md), packets, reviews, previews and their scripts), `docs/reading-map.md`.

## Two tabs on one function keep the newer words, 30 December 2026

`docs/device-sessions.md`, the same function open in two tabs, and Kept function drafts in `docs/code-contracts.md`: `js/fnedit.js` (`sawDraft()`, `otherDraft()`, `keptWords()`, `keep()`, `forget()`, `openId()`), loaded by `js/app.js` as `?v=20`. Tests: `tests/function-two-tabs.test.js`, `tests/function-two-tabs-fixture.cjs`, the address in `tests/editor-navigation.test.js`. Proof: `tests/proofs/function-two-tabs.proof.js`.

## An old day ticked just before a lock still reaches the other phones, 30 December 2026

`docs/prep-book.md`, Past days from the day digests: `js/prep.js` (`markPast()`, `markPastNow()`, `pastWaitSend()`, `pastForget()`, and `connect()`, which says when the settings came from the server). A past day waiting for its mark is kept on the device (`lk.past.wait`, dates only) until a chef is next in. Tests: `tests/past-mark-kept.test.js`. Proof: `tests/proofs/past-mark-kept.proof.js`.

## The last kitchen's notes stay out of the next one's Error log, 29 December 2026

`docs/error-log.md`, Another kitchen: `js/boot.js` (`leave()`, `left()`, `load()`, `save()`, `flush()`, `setSender()` in `LK_ERR`), `js/prep.js` (`forgetGo()`, `submitKitchenPin()`, `refusedPin()`, `errSend()`). Tests: `tests/kitchen-pin-change.test.js`. Proof: `tests/proofs/two-tabs-old-log.proof.js`.

## The roster file's breaks fill Today's team, 31 December 2026

A roster file in the roster app's columns (from the roster app or the Humanforce roster extension) now fills each shift's break, in place of the usual break. No break in the file means none is filled. A break the book cannot keep is named on the card. The Humanforce report is unchanged. No new reads, rules or saved fields. [Brief](roster-import-options/brief.md#breaks-from-the-file-31-dec-2026).

Files: `js/roster-import.js` (`readApp()`, `plan()`, api 3), `js/prep.js` (`tmRsAdd()`, the card's words, the reader loads as `?v=8`), `docs/roster-import-options/brief.md`. Tests: `tests/roster-import.test.js`, `tests/roster-import-ui.test.js`, `tests/roster-fixture.js`, `tests/proofs/roster-file-breaks.proof.js`.

## Today's team reads the roster app's CSV, 28 December 2026

Choose roster file takes the Humanforce report or the Leichhardt roster app's CSV. Line 1 decides which. Both fill the same people, services and hours, on empty days only, as drafts. A roster app file without dates is refused with what to do. No new reads, rules or saved fields. [Brief](roster-import-options/brief.md#the-roster-apps-own-csv-28-dec-2026).

Files: `js/roster-import.js` (`readApp()`), `js/prep.js` (words, the reader loads as `?v=7`), `docs/roster-import-options/brief.md`. Tests: `tests/roster-import.test.js`, `tests/roster-import-ui.test.js`, `tests/roster-fixture.js`, `tests/proofs/roster-app-csv.proof.js`.

## A blocked Google window never drops unsent work, 27 December 2026

`docs/device-sessions.md`, A blocked Google window never drops unsent work: `js/prep.js` (`signIn()`, `canRecoverGoogle()`). Tests: `tests/device-head-recovery.test.js`; `signInWithRedirect()` in `tests/fake/firebase-auth.js` now leaves the page and comes back, as Google does. Proof: `tests/proofs/google-redirect-keeps-work.proof.js`.

## Another kitchen PIN signs the person out first, 25 December 2026

`docs/device-sessions.md`, Another kitchen PIN on this device: `js/prep.js` (`forgetPin()`, `forgetWaits()`, `forgetGo()`, `pinFollow()`), `js/app.js` (the button in Settings), `js/device.js` (`LK_DEVICE.discard()`). Tests: `tests/kitchen-pin-change.test.js`, `tests/lock-held-escape.test.js`. Pictures: `tests/proofs/kitchen-pin-change.proof.js`.

## Your season is asked for again when the signal was weak, 26 December 2026

One lost read hid Your season until the page loaded again: 2 of 13 had opened theirs after a day. `js/app.js` (`seasonMiss`, `seasonNone`, `seasonHas()`, `seasonFailed()`) asks again, and the chef hat row stays unless the server said there is none. `js/prep.js` (`seasonGet()`) gives up after 8 seconds. The **Season recap** workflow has a check mode (`scripts/season-recap.mjs --check`, about 30 reads, no names): how many recaps are saved, open and opened, and whether the head chef has one. Tests: `tests/season.test.js`, `scripts/season-recap-check.mjs`. Proof: `tests/proofs/season-asks-again.proof.js`.

## Your season shows after a late save, 25 December 2026

A phone that opened Home before the recaps were saved kept "none" until midnight. "None" is no longer kept: `js/app.js` (`seasonRec()`, `seasonSync()`) asks again on the next page load. The story says "deliveries checked in" (`js/season.js`): it counts Delivery received records. Tests: `tests/season.test.js`. Proof: `tests/proofs/season-late-save.proof.js`. Reads: `docs/firestore-usage.md`.

## A locked shared screen stays locked after a reload, 24 December 2026

`docs/device-sessions.md`, What the team sees: `js/prep.js` (`sessLock()`, `sessKeep()`, `resume()`, `startIdle()`, `draftWaits()`, `askFirst()`). Checks: `tests/lock-reload.test.js`, pictures `tests/proofs/lock-reload.proof.js`; `__fake.mute` in `tests/fake/firebase-firestore.js` and `sessBefore` in `tests/lib.js`.

## An open form never stops the lock, 24 December 2026

`docs/device-sessions.md`, The daily boundary and work in progress: `js/prep.js` (`lockHeld()`, `lockReminder()`, `labelsAway()`, `sheetsAway()`, `draftsForUpdate()`, `typedParts()`), `js/prep-expiry-ui.js` (`reset()`, `putAway()`, `retainPanel()`), `js/app.js` (`render()`, closing the editors behind a lock). A hand-over always finishes: `putAway()`, `leave()`, `handOver()` and `formDraftsGo()` in `js/prep.js`, `reset()` in `js/deliveries.js`, `js/cleaning.js` and `js/suppliers.js`, `drop()` in `js/manage.js`. Log words: `docs/error-log.md`. Tests: `tests/lock-editor-error.test.js`, `tests/leave-editor-error.test.js`. A failed Firestore SDK: `letGo()` in `js/prep.js`, `stop()` in `js/functions.js`, `tests/dead-queue-lock.test.js`, with `__fake.dead` in `tests/fake/firebase-firestore.js`; Try again and the PIN box: `openAgain()` and `pinDead()`. Every sheet closed at a lock and a hand-over: `sheetsAway()`, `sheetOff()`, `tests/lock-sheets.test.js` to `-5` (`tests/lock-sheets-fixture.cjs`). Update now behind a lock with held work: `heldText()`, `heldSay()`, `lkHeld()` and `confirmUpdate()` in `js/upkeep.js`, `tests/update-held.test.js`. A form that cannot be read counts as unsaved: `formAsks()` and `draftStays()` in `js/prep.js`, `lkUnsaved()` in `js/upkeep.js`, `busy()` in `js/night-close.js`, `tests/unread-form.test.js`. Pictures: `tests/proofs/lock-broken-form.proof.js`, `tests/proofs/lock-sheets.proof.js`.

## Missing answers to function Cancel and Undo, 24 December 2026

Cancel and Undo check the same booking once if the reply to the save is lost. When the outcome is still unclear, Read again checks it once more. See [Function cancellation](function-cancellation.md).

Files: `js/functions.js`. Checks: `tests/function-cancel-lost-answer.test.js`, `tests/function-cancel-lost-answer-fixture.cjs`. Proof: `tests/proofs/function-cancel-lost-answer.proof.js`.


## Keep mine saves function changes without changing the status, 24 December 2026

The Save question names a change to the status. Keep mine keeps the saved status and the person's typed words. Unlock can show the live status in an open form without moving the draft's starting version. See [Function cancellation](function-cancellation.md) and [Functions](code-contracts.md#functions).

Files: `js/fnedit.js`, `js/app.js`. Checks: `tests/function-stays-cancelled.test.js`, `tests/function-stays-cancelled-fixture.cjs`, `tests/function-draft-status-fixture.cjs`, `tests/editor-navigation.test.js`. Proof: `tests/proofs/function-stays-cancelled.proof.js`.


## Kept function changes after Cancel and Undo, 24 December 2026

Cancel and Undo refresh an untouched form. They keep a typed draft on its starting version if somebody saved another copy first. The usual Save question explains whose last save it was. See [Function cancellation](function-cancellation.md) and [Functions](code-contracts.md#functions).

Files: `js/functions.js`, `js/fnedit.js`, `js/app.js`. Checks: `tests/function-draft-status.test.js`, `tests/function-draft-status-fixture.cjs`. Proof: `tests/proofs/function-draft-status.proof.js`.

## The device's own sign-in comes back by itself, 23 December 2026

`docs/device-sessions.md`, When the device's own sign-in goes: `js/prep.js` (`signedOn()`, `idTurn()`, `idRefused()`, `askTurn()`, `anonBack()`, `anonAgain()`, `idMoved()`, `pinMoved()`, `pinsOut`, `slipOwner()`, `slipTurn()`, `slipsGo()`, `slipsLock()`, `slipHid()`, `sessMoved()`, `settleAnswered()`, `pageFree()`, `tellNo()`, `toldPut()`, `toldDraw()`, `lateNo()`, `workNames()`, `ownWrite()`, `draftMine()`, `draftSlot()`), with the kept words of a function in `js/fnedit.js` (`take()`, `API` 12) and `js/app.js` (`FE_API` 12). Tests: `tests/device-sign-in-back.test.js`, `tests/device-sign-in-typed-pin.test.js`, `tests/device-sign-in-lock.test.js`, `tests/device-sign-in-drafts.test.js`, `tests/settled-before.test.js`, `tests/refused-save-told.test.js`, `tests/device-head-recovery.test.js`, `tests/slip-next-person.test.js`, and `signInBack` in `tests/read-budget.test.js`. Proofs: `tests/proofs/device-sign-in-back.proof.js`, `tests/proofs/settled-before.proof.js` and `tests/proofs/refused-save-says-not-saved.proof.js`. The stand-in (`tests/fake/firebase-firestore.js`) refuses the roster and the PIN check to a device with no sign-in, under any other kitchen PIN, and the PIN check for somebody off the staff list, as the rules do.

## Kept recipe and drawing changes, 23 December 2026

When a chef returns to a kept draft, Save asks in the editor before replacing another saved version. The question names the chef who saved it when their name is known. Contract: [Recipes and Drawings](code-contracts.md#manage-recipes--drawings-jsmanagejs).

Files: `js/manage.js`, `js/draw.js`, `js/app.js`. Checks: `tests/recipe-draft-version.test.js`, `tests/recipe-draft-version-fixture.cjs`, `tests/recipe-draft-drawing-followup.test.js`, `tests/drawing-links.test.js` (a linked plate stays linked, no side view from a refused plate, a rename onto a waiting draft's labels), `tests/recipe-draft-legacy.test.js`, `tests/legacy-recipe-draft-fixture.json`, `tests/recipe-draft-save-choices.test.js`. Proof: `tests/proofs/recipe-draft-version.proof.js`, `tests/proofs/drawing-links.proof.js`.

## Runtime monitoring, 23 December 2026

`docs/error-log.md` covers the quiet diagnostic samples in `js/boot.js`, `js/app.js` and `js/prep.js`. See `tests/runtime-watch.test.js`, `tests/runtime-navigation.test.js`, `tests/loading-wait.test.js`, `tests/error-log-causes.test.js` (the fixed causes), `tests/error-log-words.test.js` (the fixed words), `tests/proofs/runtime-watch.proof.js`, `tests/proofs/log-says-why.proof.js`, `tests/proofs/log-fixed-words.proof.js` and `tests/proofs/log-more-words.proof.js`.

## Functions: dietary needs as counts and each platter's allergens on the pages, 21 December 2026

Step 2 of the mix M the owner chose ("Yeah", [brief](fn-next-options/brief.md)), after the rule (step 1). The booking form has a box per need beside the notes; the board says Dietary needs on every round and trip, counts first with the allergies bold, then the notes whole, and one quiet line when nothing is entered; each function's first round names its allergens ("Allergens: tap <name>." on a phone, beside the round on the front of house screen); the sheet, the `#/fn` card, Home and the run sheet say the same. Files: `js/functions.js` (the counts model, `dietBox()`, `algHTML()`, the board, trips, sheet, card, Home, run sheet), `js/fnedit.js` (the boxes, `API` 11), `js/app.js` (`FE_API` 11), `css/app.css`. Tests: `tests/fn-diet.test.js` (new), `tests/safe-text.test.js`, `tests/functions-board.test.js`, `tests/fn-foh.test.js`, `tests/function-print.test.js`, `tests/staff-capabilities.test.js`; proof `tests/proofs/fn-dietary-needs.proof.js` (new).

## Functions: the rule for dietary needs counts, 21 December 2026

Step 1 of the mix M the owner chose ("Yeah", [brief](fn-next-options/brief.md)): the rule first, so the pages can save the counts once it is published. A booking may carry `diet`, one short text like `"coeliac:2;nut:1;"` (format in `docs/code-contracts.md`, Functions). Text, not a set of numbers: the largest booking's save is a few steps under Google's 1000-step limit and a set's check went over (`docs/open-work.md` item 23). Nothing on screen changes yet. Files: `firestore.rules` (`fnCheck`). Tests: `tests/rules/rules.test.mjs` (the counts, the refusals, the largest saves with every need), `tests/rules/capabilities.test.mjs` (the largest full save with every need), `tests/rules/client-shapes.test.mjs` (a function with its counts, by role).

## Functions and events further: the council, round 1, 21 December 2026

The owner asked to take the events and functions feature "over 9000", with no new chip, tab or page. A study, no change to the book: the proposal (a menu of 12 items), the evidence packet, today's pictures and the round 1 verdict, Build smaller from all five reviewers. Dietary needs as counts (blank means "Not entered") and allergens on the function in the book's four states lead; Book again is already Duplicate, which can lose a half-typed booking. Brief: `docs/fn-next-options/brief.md`.

Round 2 (owner: "yes fix Duplicate and do round 2"): dietary counts and allergens on the function drawn three ways, A beside the notes, B safety first, C behind the name; all seven scorers put A first (A 48, C 37, B 32 of 70), and the recommendation is the mix M: A's board, card, Home and form, C's quiet blank line and allergens behind the name, B's run sheet box.

Files: `docs/fn-next-options/brief.md`, `docs/fn-next-options/proposal.md`, `docs/fn-next-options/packet.md`, `docs/fn-next-options/today.cjs`, `docs/fn-next-options/today/`, `docs/fn-next-options/study.cjs`, `docs/fn-next-options/designs/` (common, a, b, c and the mix m), `docs/fn-next-options/previews/` (all new), `docs/reading-map.md`.

## Functions: Duplicate asks before it replaces a new function not saved yet, 21 December 2026

A fix the council found (round 1 of taking functions further, Try to break it 1), asked for by the owner. A new function typed on this device and not saved yet was replaced without a word when Duplicate was tapped on another function. Now the first tap names it ("Tap again: the new function "Jones wedding" not saved yet goes"), the book's two-tap pattern; an empty New function asks nothing. Files: `js/fnedit.js` (`keptNew()`, the Duplicate button and tap). Tests: `tests/function-form-fixes.test.js` (two fail on the old code), the proof `tests/proofs/duplicate-new-draft.proof.js` (new).

## KBSnap two screens line on the covers card, 21 December 2026

KBSnap 2.12 makes one screen at each venue send the report; the others only keep their ODM logged in. KBSnap's data line now carries `screen=`. The night job notes each day's screens when two or more sent its report. The covers card's top line names them, with the fix on the extra screen. No new read, no rules change. Notes: `docs/kbsnap.md`, Two screens sent the report. Proof: `tests/proofs/covers-two-screens.proof.js`.

## KBSnap auto login and helper screens: service council, 21 December 2026

The owner asked for KBSnap to log the ODM back in by itself, and how to stop several screens at one venue each sending a daily email. Round 1: Build smaller (4 of 5). The owner then said each ODM screen logs in by itself on the same account. Round 2: three designs, seven scorers (C first for 5 of 7), and a recommended mix checked by three of them: C's Welcome when the venue list knows, A's question when it cannot, a weekly email line, an action-first red note and a covers card line for two senders. The owner chooses. Brief: `docs/kbsnap-helper-screens-options/brief.md`.

## Order a whole supplier from sales: step 1 built, 17 December 2026

The owner took the council's recommendation. A linked row counted in On hand shows **From sales 0.5 kg · Use** with its working and a quiet **Sales plan**; Coming is asked once for the supplier and delivery in the first linked row (**Nothing coming**, **For some items** with a Coming box a row, or **Still coming** a row once an order is placed). The par top-up gives way only where the row can answer. Use works the amount out again at the tap through the same sum as the plan. The weeks are read on the first linked count (one query, up to eight). Files: `js/supplier-planning.js` (api 3, `?v=4`), `js/suppliers.js`, `css/app.css`, `docs/supplier-sales.md`, `README.md`, `docs/head-chef-decisions.md`, the brief. Tests: `tests/supplier-sales-rows.test.js` (33 checks, fails on the old book; the idle lock hands over with Coming asked again; a failed read never retries on the next count), `tests/supplier-planning.test.js`, `tests/supplier-sales.test.js`; proof `tests/proofs/supplier-row-answer.proof.js` (10 of 10 pass, 8 fail on the old book).

## Order a whole supplier from sales: council study, 17 December 2026

The owner asked for the council on ordering a whole supplier from sales, not one item at a time. Round 1: Build smaller (5 of 5). Round 2: three designs, seven scorers, a combined design corrected after a focused follow-up. The recommendation is step 1: the sales answer in each linked row in place of the par top-up, with its working, and Coming asked once in the first counted row (30 taps to 11 for 10 items). The compact view with Use all waits for the live number of linked items. Nothing in the book changed; the head chef chooses. Brief and pictures: `docs/supplier-sales-order-options/brief.md`.

## Show nights: the council on taking events further, 17 December 2026

The owner asked to take the events and their acts "over 9000", and to see how before any code. A study, no change to the book: the proposal (a menu of 12 ways, sorted by what the hotel's ticket listing gives for free, what needs an owner decision and what is never kept), the evidence packet, today's pictures, and the council's verdict. Brief: `docs/show-nights-options/brief.md`.

Round 2 drew three designs inside the existing Events at the hotel card and Today's team's week (the owner: no new chip or page), scored A 50, B 36, C 29 of 70, and recommends the mix M: the genre on every show, "Cancelled:" in words, the season in its own closed fold at the card's foot. The owner took it ("I take the recommendation") and it is built: the night job keeps the season (`shows`), the genre and cancelled shows apart from `days`; the card shows them, with Shows ahead at its foot.

Files: `docs/show-nights-options/brief.md`, `docs/show-nights-options/proposal.md`, `docs/show-nights-options/packet.md`, `docs/show-nights-options/today/`, `docs/show-nights-options/designs/` (common, now, a, b, c and m), `docs/show-nights-options/study.cjs`, `docs/show-nights-options/previews/` (all new), `docs/reading-map.md`.

The fix the council found, asked for by the owner: the ticketed shows keep their own read time, and the card says when they could not be read (`docs/events-options/brief.md`, The shows' own read time). Files: `scripts/nightly-events.mjs`, `js/functions.js` (`evLoad()`, `evHTML()`), `docs/firestore-usage.md`, `docs/head-chef-decisions.md`. Tests: `scripts/events-check.mjs`, `tests/fn-events.test.js`, `tests/proofs/shows-read.proof.js` (new), `tests/proofs/events-acts.proof.js` (its fixture shared).

The mix M, built: `scripts/events-core.mjs` (`genreOf()`, `ticketDays()` season list, `hadShows()`, `keepShows()`), `scripts/nightly-events.mjs` (`shows`), `js/functions.js` (`evShows()`, `evOn()`, `evMerge()`, `evRow()`, `evAhead()`), `css/app.css` (`.ev-ahead`, `.ev-xw`, `.ev-yr`), `README.md`, `docs/firestore-usage.md`, `docs/head-chef-decisions.md`. Tests: `scripts/events-check.mjs`, `tests/fn-events.test.js`, `tests/safe-text.test.js`, `tests/proofs/show-season.proof.js` (new).

## The hidden games wear the book's flat look, 17 December 2026

The owner found the secret menu and its games deeper and less flat than the rest of the app. `js/games/games.css` now uses only the book's levels: the one raised paper card (`--lift-raised`), flat buttons, tickets, tiles and boards, no sunburst behind the posters, no glow, bevel, blur or drop shadow, and the same kraft wall as `css/app.css`. Stripes that show a hit zone or a segment stay, because they carry meaning. `tests/depth-levels.test.js` now reads `js/games/games.css`, so a new glow fails there. Files: `js/games/games.css`, `tests/depth-levels.test.js`, `tests/proofs/games-flat.proof.js`, `docs/design-patterns.md`, `docs/session-map.md`. Tests: depth levels, kitchen games, game rounds, design patterns and safe text pass; the proof fails 4 of 4 checks on the old book and passes 4 of 4 on the new.

## The council on every open item, 17 December 2026

The owner asked for a council on everything still open that needs him or the head chef, and took its recommendations: [open items council](open-items-council.md). It dropped the Claude summary, Chef looked for Pass and Prep and the old Drive files from `docs/open-work.md`, put the restore rehearsal with the owner ([backup recovery](backup-recovery.md#rehearse-one-restore)), and moved the show holiday and the "Was" labels to one January phone update. The push timer alarm is its own entry.
## The push timer tells the owner before it stops, 17 December 2026

The owner's council on every open item (17 Dec 2026) found one failure that would happen silently: the GitHub token Google's scheduler uses to start Cut-off pushes ends on 19 Nov 2027, and nothing said so. `scripts/overnight-check.cjs` now reads the newest run the timer started (one GitHub list a look) and opens a `night-watch` issue when it is more than 3 hours old or missing, and from 1 Oct 2027 one to renew the token. Issues only, no Inbox kind, so no phone update. Detail: [overnight checks](overnight-checks.md), [the push timer](firestore-usage.md). Checks: `tests/overnight-check.test.js` section 11.

## A hidden game for a break, 17 December 2026

The owner chose a live kitchen ladder discoverable inside the hidden Easter egg. On personal devices the Home mascot in `js/mascot.js` tells one of ten jokes on taps four to six. Each joke has three matching actions. Each cook has a separate rotation on the phone. Tap seven reveals Play for the three games. The personalised menu shows scores only. The private report in Admin and the chef panel under Team, Staff and roles shows today’s counts by cook and the kitchen total. Its layout is in `css/app.css`. The daily counts and the score boards use separate documents and read permissions. The [practice Home](mini-games-options/shortlist.html#home) has the same timing. The session and write checks are in `js/prep.js` and `firestore.rules`. The [brief](mini-games-options/brief.md) covers the score, access and clock contracts.

The lazy game files are `js/games/menu.js`, `js/games/ladder.js`, `js/games/art.js`, `js/games/games.css`, `js/games/pass-panic.js`, `js/games/burger.js` and `js/games/raid.js`.

Checks are in `tests/game-round.js`, `tests/game-rounds.test.js`, `tests/kitchen-games.test.js`, `tests/proofs/kitchen-games.proof.js`, `tests/fake/firebase-firestore.js`, `tests/safe-text.test.js`, `tests/rules/client-shapes.test.mjs`, `tests/rules/game-boards.test.mjs` and `tests/rules/package.json`.

The owner asked to improve the council's three picks and the scoring. The [playtest](mini-games-options/brief.md) now has daily challenges, medals up to 100,000 and rematches by code. Pass Panic separates solo and pairs. Burger Drop rewards first-pass hits. Fridge Raid has a ladder for each of 18 orders. Daily bests stay on the device. The five-game comparison remains available.

Files in `docs/mini-games-options/` include `brief.md`, `index.html`, `shortlist.html`, `art.js`, `galley-art.js`, `pass-panic.js`, `rush.css`, `burger.js`, `burger.css`, `raid.js`, `raid.css`, `arcade.js`, `arcade.css`, `preview.js`, `preview.css` and the pictures at each width. The preview uses the existing mascot stills and study fonts.

## Tests: the older Undo on Orders read in one call, 17 December 2026

A Live click tests run failed the older Undo's 44 px check twice: the chip, drawn twice as an order saves, was read after a redraw had replaced it (height 0). The test waits for the chip and reads it in one call that queries the page. [Flaky tests](flaky-tests.md#the-older-undo-read-between-two-drawings)

Files: `tests/feedback-continuity.test.js`, `docs/flaky-tests.md`, `docs/session-map.md`.

## Cleaning: the OZ tank on Thursday too, screens at Pass and Prep, 17 December 2026

The owner's yes to both. The grill and OZ tank deep clean (pd-grill-02) is on Sunday and Thursday, the same routine; a kitchen that loaded it on Sunday changes it from the job's details. Pass and Prep are two more sections in the section list, each with its own screens job (Wipe down the Pass screens, Wipe down the Prep screens) every night, matched by name at Load and placed in that station's Night close. Two more task reads on every Cleaning open and Night close check. [Cleaning](cleaning-schedule.md#section-cleaning-25-november-2026)

Files: `js/cleaning-schedule.js`, `tests/cleaning-sections.test.js`, `tests/cleaning-schedule.test.js`, `tests/cleaning-plan.test.js`, `tests/cleaning-plan-jobs.js`, `tests/cleaning-carry.test.js`, `tests/records-core.test.js`, `tests/read-budget.test.js`, `tests/proofs/oz-tank-pass-prep.proof.js`, `docs/cleaning-schedule.md`, `docs/cleaning-sections-options/open-questions-council.md`, `docs/head-chef-decisions.md`, `docs/open-work.md`, `docs/session-map.md`.

## Cleaning: screens every night, the top of the ovens on Wednesday, 17 December 2026

The owner's answers. Pans' and Hot larder's screens are nightly jobs in their Pack down, after the shelves up high; Fryers gets "Step up and clean the top of the ovens" every Wednesday; Hot larder's weekly fridges are its Monday fridges. A kitchen gets the new job with Load section cleaning; screens already loaded on Wednesday are changed by a chef (Change this job). One more task read on every Cleaning open and Night close check. [Cleaning](cleaning-schedule.md#section-cleaning-25-november-2026)

Files: `js/cleaning-schedule.js`, `tests/cleaning-sections.test.js`, `tests/cleaning-schedule.test.js`, `tests/cleaning-plan.test.js`, `tests/cleaning-plan-jobs.js`, `tests/records-core.test.js`, `tests/read-budget.test.js`, `tests/proofs/cleaning-screens-top.proof.js`, `docs/cleaning-schedule.md`, `docs/head-chef-decisions.md`, `docs/session-map.md`.

## Cleaning: missed jobs carry where only chefs use Cleaning, and Unable to complete ends a carry, 17 December 2026

The owner's two answers. The 03:00 run writes the carried list whether or not Cleaning is on for the team, from the carry's own start, and a chef in a chefs-only kitchen sees "Not done since" and ticks it. Unable to complete ends a carry like Done; Records keeps it in its own field (`lu`), so a phone on an older book never calls it done late, and shows "Not possible" with its note on the missed turn and the day. 1 settings read less a night. [Cleaning](cleaning-schedule.md#a-missed-weekly-or-monthly-job-stays-due-16-december-2026)

Files: `scripts/cleaning-carry.mjs`, `scripts/nightly-analysis.mjs`, `scripts/cleaning-carry-check.mjs`, `scripts/records-core.mjs`, `js/prep.js`, `js/cleaning.js`, `tests/cleaning-carry.test.js`, `tests/cleaning-stays-due.test.js`, `tests/records-core.test.js`, `tests/cleaning-results.test.js`, `tests/safe-text.test.js`, `tests/proofs/carry-chefs-unable.proof.js`, `docs/cleaning-schedule.md`, `docs/head-chef-decisions.md`, `docs/firestore-usage.md`, `docs/session-map.md`, `README.md`.

## Records: a missed weekly or monthly job done later says "Done late", 17 December 2026

The 03:00 run reads each counted day's carried list (1 read a night) and keeps the carried jobs done that day with their missed turn. Records shows "Done late Wed 9 Dec" on the missed job's line and "Done late: <job> (missed <day>)" on the day it was done. The turn still counts as Missed once. Names stay behind the fold, Print and Export CSV carry none. [Cleaning](cleaning-schedule.md#a-missed-weekly-or-monthly-job-stays-due-16-december-2026)

Files: `scripts/records-core.mjs`, `scripts/analysis.mjs`, `scripts/analysis-check.mjs`, `js/prep.js`, `tests/records-core.test.js`, `tests/cleaning-results.test.js`, `tests/safe-text.test.js`, `tests/proofs/records-late-clean.proof.js`, `docs/cleaning-schedule.md`, `docs/firestore-usage.md`, `docs/session-map.md`, `README.md`.

## Cleaning: a missed weekly or monthly job shows "Not done since" and can be ticked, 16 December 2026

Opening Cleaning reads today's carried list once (1 record, 4 rule lookups). A carried job joins today's list with "Not done since" on its line and is ticked like any other; Night close never waits for it and the week never shows it. A missing or lost list shows no carried job and is read again on the next open; after 05:00 a chef sees that missed jobs are not known yet. Records showing a late clean against its turn is the next pull request. [Cleaning](cleaning-schedule.md#a-missed-weekly-or-monthly-job-stays-due-16-december-2026)

Files: `js/cleaning.js`, `js/prep.js`, `tests/cleaning-stays-due.test.js`, `tests/cleaning-core.test.js`, `tests/fake/firebase-firestore.js`, `tests/read-budget.test.js`, `docs/cleaning-schedule.md`, `docs/firestore-usage.md`, `docs/session-map.md`, `README.md`.

## Cleaning: the 03:00 run writes each day's carried list, 16 December 2026

After the analysis, the 03:00 run works out which weekly or monthly jobs were missed on their turn and still not done, and writes today's list (`cleaningCarry/<today>`) for the rules of #1189. It starts carrying from its first night, so nothing from before is carried. About 150 reads a night. The page that shows "Not done since" comes next. [Cleaning](cleaning-schedule.md#a-missed-weekly-or-monthly-job-stays-due-16-december-2026).

Files: `scripts/cleaning-carry.mjs`, `scripts/nightly-analysis.mjs`, `scripts/cleaning-carry-check.mjs`, `tests/cleaning-carry.test.js`, `.github/workflows/pr-tests.yml`, `docs/cleaning-schedule.md`, `docs/firestore-usage.md`, `docs/reading-map.md`, `docs/session-map.md`.

## Cleaning: a missed weekly or monthly job may be ticked the days after, rules first, 16 December 2026

The rules let a cook tick a weekly or monthly job on a day that is not its turn when today's carried list names it. Only the 03:00 job will write the list; the page that shows it comes after. Publish the rules first; nothing changes on the phones until the page does. The same rules let a section screen tick a job with the full 12-line checklist and a second check, which was refused for being over Google's expression limit. [Cleaning](cleaning-schedule.md#a-missed-weekly-or-monthly-job-stays-due-16-december-2026).

Files: `firestore.rules`, `tests/rules/cleaning.test.mjs`, `tests/rules/client-shapes.test.mjs`, `docs/cleaning-schedule.md`, `docs/session-map.md`.

## Cleaning: his lines with no day get their days, 16 December 2026

The owner took the open questions council's days for the head chef's 8 lines with no day: Grill dishpit shelves Tuesday, meat doneness sticks Thursday, wall behind the hand washing sink Monday (the OZ tank is on Thursdays too); Pans drawer fridge Monday, screens Wednesday; Hot larder screens Wednesday; Fryers rack shelves under the oven Wednesday; everyone, the outside area and the takeaway containers, one job on Sunday. Nothing on Friday or Saturday. A chef taps **Load section cleaning** again to add them; one a chef already added by hand under the same words and section is not added twice, and the message names it. Older planner tests keep the 21 jobs they were drawn on. The cleaning detail on the board, worst case, is about 176,000 bytes (it trims at 600,000). [Cleaning](cleaning-schedule.md), [the council](cleaning-sections-options/open-questions-council.md).

Files: `js/cleaning-schedule.js`, `js/prep.js`, `js/cleaning.js`, `tests/cleaning-sections.test.js`, `tests/cleaning-schedule.test.js`, `tests/cleaning-plan-jobs.js`, `tests/cleaning-plan.test.js`, `tests/cleaning-add-day.test.js`, `tests/cleaning-suggest.test.js`, `tests/cleaning-weights.test.js`, `tests/records-core.test.js`, `tests/proofs/cleaning-no-day-jobs.proof.js`, `docs/cleaning-schedule.md`, `docs/session-map.md`.

## Cleaning: the open questions council, 16 December 2026

The owner asked for a critical council on the open cleaning questions and took its recommendations: a missed monthly job stays due like a weekly one, the eight lines with no day on Sunday to Thursday, two unclear lines held back, the App Check token time kept until two cold starts are timed. A Fryers cook's Pack down was already answered on 1 December, and the note of 16 December no longer reads as taking the Thursday OZ tank away. Notes only. [The council](cleaning-sections-options/open-questions-council.md).

Files: `docs/cleaning-sections-options/open-questions-council.md`, `docs/head-chef-decisions.md`, `docs/open-work.md`, `docs/cleaning-schedule.md`, `docs/session-map.md`, `docs/reading-map.md`.

## Cleaning: the grill drip tray every night, 16 December 2026

The head chef answered his list against the book: the grill drip tray every night, not every 2 days from 9 November; the OZ tank every Sunday (whether Thursday stands from 1 December is to confirm). The built-in Pack down step says every night in his words. The live book's job was loaded every 2 days and is never rewritten, so a job's editor now has **Repeat on the ticked days instead** under its interval: it takes the interval off, says so, and the job is due on its ticked days from tomorrow with its template, checks and history. No rules change (a plan without an interval was already allowed; a client-shapes row proves the revision). [Cleaning](cleaning-schedule.md), [the decision](head-chef-decisions.md).

Files: `js/cleaning-schedule.js`, `js/cleaning.js`, `tests/cleaning-schedule.test.js`, `tests/rules/client-shapes.test.mjs`, `docs/cleaning-schedule.md`, `docs/head-chef-decisions.md`, `docs/open-work.md`.

## Tests: six more tests tap by selector, not a held element, 16 December 2026

Six tests found an element, kept it, and tapped or read it later. The same pattern made waste-order-entry, chef-hat-dialog and prep-tick-expiry fail on a slow runner. None of these six has failed yet. Each now finds its element by selector when it uses it. With every found element swapped for a copy, five old tests fail with "Element is not attached to the DOM" and all six new ones pass; in cleaning-suggest the Save is gone by that step, so it changed only to match ([flaky tests](flaky-tests.md#six-held-elements-changed-before-they-failed)). Tests only.

Files: `tests/cleaning-suggest.test.js`, `tests/keep.test.js`, `tests/own-work-first.test.js`, `tests/sticky-bars.test.js`, `tests/waste-loans.test.js`, `tests/waste-order-entry.test.js`, `docs/flaky-tests.md`.

## Reports: the CSV export test holds the error log, 16 December 2026

`tests/csv-text.test.js` compared every saved record before and after each export. The admin panel's start, about 40 draws in the stand-in, makes the error log record "Screen redrawn again and again" and send it 5 s later, during a later export on a slow runner. The test now sends it first and holds the log; the check names any changed path. First event sent during an export: old fails, new passes ([flaky tests](flaky-tests.md#the-admin-panels-own-redraw-event-during-an-export)). Tests only.

Files: `tests/csv-text.test.js`, `docs/flaky-tests.md`.

## Prep: the tick expiry test scrolls in one step, 16 December 2026

`tests/prep-tick-expiry.test.js` scrolled the reader's next line with a locator, which finds the line and then scrolls it; a redraw in between left it scrolling the old line. It now scrolls in one step in the page. Line swapped between finding and scrolling: old fails with the CI message, new passes ([flaky tests](flaky-tests.md#a-line-found-first-and-scrolled-after)). Tests only.

Files: `tests/prep-tick-expiry.test.js`, `docs/flaky-tests.md`.

## Prep standards: the error log is held during the PIN copy check, 16 December 2026

`tests/prep-standards-recovery.test.js` still retried after #1126. The error log's "Screen redrawn again and again" event could be logged for the first time during the PIN copy (the stand-in answers at once, so the admin panel's start, the Backup and the copy's progress draws pass the log's line) and sent to the old kitchen between the two pictures. The test now holds the log's sends after the first picture; the check is unchanged. First event sent during the copy: old fails with the CI message, new passes ([flaky tests](flaky-tests.md#the-error-logs-own-event-during-a-pin-copy)). Tests only.

Files: `tests/prep-standards-recovery.test.js`, `docs/flaky-tests.md`.

## April Fools: the copy-goes check waits for the copy to leave, 16 December 2026

The most retried file after the 14 Dec fixes, with chef-hat-dialog. `tests/april-fools.test.js` read the copy's opacity in the frame the reveal card came, when its 260 ms fade had not moved yet. It now waits for the copy to be taken off the page. Fade held back: old fails with the CI message, new passes ([flaky tests](flaky-tests.md#a-fade-read-in-its-first-frame)). Tests only.

Files: `tests/april-fools.test.js`, `docs/flaky-tests.md`.

## Wastage: the suggestion test clicks the chip by name, 16 December 2026

One of the three most retried files after the 14 Dec fixes (seven retries). `tests/waste-order-entry.test.js` held the Rice chip across a redraw (a toast ending, or the waste list's own update); on a slow runner the held button was gone. It now clicks the chip by name when it taps. Forced redraw: old fails with the CI message, new passes ([flaky tests](flaky-tests.md#a-chip-held-across-a-toasts-end)). Tests only.

Files: `tests/waste-order-entry.test.js`, `docs/flaky-tests.md`.

## Chef hat: the Sign in focus check is one step, 16 December 2026

The most retried file after the 14 Dec fixes, with april-fools. `tests/chef-hat-dialog.test.js` found the PIN box, then asked if it had the focus; a redraw in between left it asking about the old box. It now asks in one step. Forced redraw: old fails with the CI message, new passes ([flaky tests](flaky-tests.md#a-pin-box-found-first-and-checked-after)). Tests only.

Files: `tests/chef-hat-dialog.test.js`, `docs/flaky-tests.md`.

## Undo leaves another phone's change alone, 15 December 2026

The second session's review found three Undos that wrote the old value back without looking: Prep's Change amount and Move to section (`lmFixSave()`), Urgent (`toggleUrgent()`), and the put-back on the first line when Add anyway is tapped (`addToTwin()`). Each now finds the line first. If another phone has changed or removed it since, Undo changes nothing and says so through `undoMiss()`, as Wastage's Change amount already did; Add anyway takes back only the fields that still hold its add. Urgent on a past day now also calls `markPast('p', day)`, so other phones read that day again. Note: `docs/action-feedback.md` (rule 6). Checks: `tests/undo-other-phone.test.js` (6 of 11 fail on the old code).

## A locked screen after Stopped working here offers Not me, 15 December 2026

The second session's review found a dead end. A cook's typed line was held by the idle lock on a shared screen, then the head chef marked the cook Stopped working here. Their name and PIN screen went, Who are you? offered no Not me, and every other name was told "Sign in as the person whose work is waiting first". `whoHTML()` in `js/prep.js` now shows whose work is kept and the same Not me as the PIN screen when held work has no name left to show it; the second tap lets it go (`whoChange()`, `dropHeld()`), as the 11 Dec rule says. `tests/lock-held-escape.test.js` gains this case (it fails on the old code) and a cleaning draft case (the reviewer's nit). `tests/device-revoked-work.test.js` now checks the 11 Dec contract for an uncertain save after removal: the second Not me lets it go and hands over, never replayed and never as the next person; it had seen the work still held only because the button was missing. Note: `docs/device-sessions.md`.

## Rules tests: a cancel's Undo fixture reads the clock once, 16 December 2026

The Rules job failed one check on #1171 and #1173 in a row: the chef's Undo of a cancel after a clear. Its fixture stamped `canAt` and `upd` from two clock readings; the rules want them equal, so when the millisecond ticked between them the Undo was refused. Forced 1 ms apart it fails every time; read once it passes ([flaky tests](flaky-tests.md#two-clock-readings-for-one-time)). Tests only: no change to the rules or the book.

Files: `tests/rules/rules.test.mjs` (`cancel()` and the clear fixture), `docs/flaky-tests.md`.

## Use a spreadsheet: a lost answer stays with its own row, 15 December 2026

The second session's review found that `cleaningSave()` in `js/prep.js` kept one uncertain send for the whole page. On Use a spreadsheet, the first new row's answer could be lost after the server took it; the next row then found that job, was marked Saved without being written, and Save again wrote the first row's job a second time. Each send is now kept under its own job (`cleaningAttempts`: a change by the job it changes, a new job by the key the caller passes, the editor's by `editor`). `js/cleaning.js` passes each row's words and days as its key (`?v=15` in `js/app.js`). Checks: `tests/cleaning-sheet.test.js` (two rows, the first answer lost; 2 checks fail on the old code). Note: `docs/cleaning-schedule.md` (Use a spreadsheet).

## Cleaning: a refused save says why in plain words, 15 December 2026

The second session's review found Cleaning showing Firebase's own words on a refused save: a tick another screen had already made said "Missing or insufficient permissions." `why()` in `js/cleaning.js` now gives plain words for every save there (tick, Undo, a clean's checks, the editor, archive, loading a schedule): a refusal says it may have changed on another screen and to tap Refresh. `?v=16` in `js/app.js`. The stand-in's write refusal (`tests/fake/firebase-firestore.js`) now carries Firebase's real message, so a page that shows it fails its test; the 90 test files that use refusals pass. Checks: `tests/cleaning.test.js` (stale tick and Undo; fails on the old code). Note: `docs/cleaning-schedule.md`.

## Functions: an earlier trip's Undo after another cook finished the round, 16 December 2026

The second session's third check (Functions writes) found it, reproduced on the emulator. Ann sends part of a round; Sam's trip sends the rest and ticks the round's own Sent record as Sam. Ann's Undo of her trip 1 also had to take Sam's tick back, which the rules leave to Sam or a chef, so the whole write was refused and Ann read that only the sender can take a trip back. Her shelf now says "Sam's trip finished the round: a chef can undo" in place of Undo, and `tripUndo()` writes nothing in that case. A chef's Undo is as before. No rules change: the rules suite pins the refusal and the chef's way.

Files: `js/functions.js` (`legOf()`, `undoBlockedBy()`, `tripUndo()`, the shelf), `css/app.css` (`.fn-svc-nou`), `tests/fn-trip-undo-other.test.js` (2 of 10 fail on the old code), `tests/rules/rules.test.mjs` (two senders), `tests/proofs/fn-trip-undo-other.proof.js`, `docs/code-contracts.md`, `docs/prep-book.md`.

## Orders: the mascot beside a finished order list, 15 December 2026

The owner chose "Orders only" when asked again about the mascot on Orders and Functions (`docs/head-chef-decisions.md`). A still beside the page's own "Everything on this list has been ordered.", once every line was ordered and every change, a removal too, was sent; never a play, no second count. Notes: `docs/kitchen-mascot.md` (Beside a finished order list), `docs/mascot-voice-options/brief.md`.

Files: `js/prep.js` (`ordFinHTML()`, `ordFinPaint()`), `tests/orders-mascot.test.js`, `tests/proofs/orders-mascot.proof.js`, `docs/open-work.md` (item 8 done).

## Wastage: a staff entry is for today, in the saver's own name, 15 December 2026

The second session's review found that the wastage create rule checked Add and the field shapes only. A staff entry now also needs today or yesterday as its day, `addedById` the saver's own (or both `addedById` and `addedBy` empty), and an `addedAt` from the last two days and no more than a minute ahead. A sous chef's Undo also refuses an old line stamped ahead. The book already sends these, so nothing on screen changes. A phone that saved offline more than a day before it reconnects has that line refused, as for any refused write. Stricter: published after the code (the code needs nothing new). Note: `docs/code-contracts.md` (Wastage).

Files: `firestore.rules` (waste lines create), `tests/rules/rules.test.mjs`, `tests/rules/capabilities.test.mjs` (its wastage write now has the book's own fields).

## Night close: jobs recorded after each service never hold Finish, 15 December 2026

The owner's choice (`docs/head-chef-decisions.md`): a job recorded after each service, prep or use is left out of its Night close step's count, so a Pack down of only such jobs is Done and Finish can show. Its row stays. A refused, unsent, unable to complete or second check record still holds the step. Before, the step said Record each and Finish never showed.

Files: `js/cleaning.js` (`closeStep()`), `js/night-close.js` (`holds()`), `tests/night-close-look.test.js`, `tests/proofs/close-record-each.proof.js`, `docs/cleaning-schedule.md`, `docs/open-work.md`.

## Home: Change sections under Prep by section, 15 December 2026

From `docs/chef-first.md` (Fix where you see it): Home shows the kitchen's sections under Prep by section, and they were changed only in Admin, Overview. The head chef's own device now has "Out of date? **Change sections**" under them, as on Today's team and Prep, opening the admin row that holds them. Nobody else sees it. No read, no rules change.

Files: `js/prep.js` (`homeSecChangeHTML()` and its tap), `tests/chef-first-links.test.js`, `tests/proofs/home-change-sections.proof.js`, `docs/chef-first.md`.

## A cleaning job's role words, changed on a section screen, 15 December 2026

The third Cleaning council listed a job's "who does it" words ("CELLAR staff") as seen on the section screens but changed only from the chef's Today (`docs/chef-first.md`). Checked in the click-test stand-in: a chef signed in on a shared kitchen screen gets **Change this job** on the open job, and it opens the editor at its Responsible role. A cook signed in there gets no link, as on a phone. No change to the book; two checks guard it.

Files: `tests/cleaning-change-job.test.js` (the section screen, chef and cook), `docs/chef-first.md`.

## People says who has set a PIN, 15 December 2026

From `docs/chef-first.md` (Sensible defaults, Staff PINs): a new person may set a PIN for 7 days (`pinOpen`), and People did not say who had set one or when the time ended, so a roster uploaded early ran out unseen. The head chef's People rows now say "No PIN yet" with the day and time it can still be set, or that the time ran out with Reset PIN as the fix; a **No PIN yet** filter lists them; each editor says "PIN set." or when the time ends. One server query of `pinset` when People opens (one read per person with a PIN), again only when People is opened after 5 minutes; a failed read shows one quiet line and no PIN line. Only the head chef's Google may list `pinset`, so a sous chef's Manage staff is unchanged. No rules change.

Files: `js/prep.js` (`pinsLoad()`, `pinState()`, `pinRowHTML()`, `pinEditHTML()`, the People filter, Reset PIN), `tests/people-pins.test.js`, `tests/rules/client-shapes.test.mjs` (the People row), `tests/proofs/people-pins.proof.js`, `docs/prep-book.md`, `docs/chef-first.md`.

## The Pass check is the Second check, 15 December 2026

The owner's word for the second person's check on a cleaning job (`docs/head-chef-decisions.md`). Cleaning, Night close, Records and the Cleaning how-to say "Awaiting second check", **Confirm second check** and "second checker" instead of the Pass check. Words only; the saved fields and the rules are unchanged.

Files: `js/cleaning.js`, `js/night-close.js`, `js/prep.js` (Records' lines), `js/tutorials.js` and `scripts/tutorials/storyboards/cleaning.mjs` (the how-to), `js/cleaning-schedule.js` (one hint), `js/cleaning-core.js`, `css/app.css` and `scripts/records-core.mjs` (comments), the tests that read the words (`tests/cleaning-core.test.js` compares the page with the old word put back, to the same fingerprint as before), `tests/proofs/cleaning-second-check.proof.js`, `docs/cleaning-schedule.md`, `docs/design-patterns.md`, `docs/night-close.md`, `docs/chef-first.md`, `docs/head-chef-decisions.md`, `docs/session-map.md`.

## Sales planning in plain words, 15 December 2026

Chef first, plain words (`docs/chef-first.md`). Tomorrow's prep on a supplier item and Recipe prep said "Weekly average", "Expected demand", "Section standard", "Calculate prep" and "Target 20 pieces, usable 6 pieces"; Sales links said "planning weeks" and "Include current weekly totals". They now say what the team usually sells, the sales need, the prep minimum and **Work out the prep**, with the answer's working in words. Words only; the same steps.

Files: `js/supplier-planning.js`, `js/sales-recipe-prep.js`, `js/supplier-sales-core.js` (the prep answer's working), `js/suppliers.js` (the no-daily-sales line), `tests/supplier-planning.test.js` (3 checks fail on the old words), `tests/sales-recipe-prep.test.js`, `tests/supplier-sales.test.js` and `tests/proofs/sales-links-plain.proof.js` (the weeks line), `tests/proofs/sales-plan-words.proof.js`, `docs/supplier-sales.md`, `docs/chef-first.md`, `docs/session-map.md`.

## Cleaning says section or list, never group, 15 December 2026

Chef first, plain words (`docs/chef-first.md`). A chef's Cleaning said "groups" for its lists and "sections" for the kitchen's sections. It now says section for the kitchen's and list for a cleaning list: the Today search, Repeat jobs' picker and search, the section jobs' Load and the Pack down links. Words only; nothing moves.

Files: `js/cleaning.js`, `tests/cleaning-chef-layout.test.js` and `tests/cleaning-sections.test.js` (the new words; 7 checks fail on the old page), `tests/proofs/cleaning-one-word.proof.js`, `docs/chef-first.md`, `docs/session-map.md`.
## The training helpers and who was In training come out of the night job, 15 December 2026

The last part of the retired Training pages. `js/analysis-core.js` kept eight training helpers nothing in the book called, and one of them fed `learn` (who was In training) into `teamsum/main` every night, read by nothing since 10 Nov 2026. The helpers are gone, and the nightly job no longer reads the whole `training` collection (1 read per record a night) or writes `learn`. Saved `training/*` records, their rules and the backup stay.

Files: `js/analysis-core.js`, `scripts/analysis.mjs`, `scripts/analysis-check.mjs` (`learn` is no longer written; fails on the old job), `tests/analysis-core.test.js` (the helpers are gone; fails on the old core), `docs/admin-intelligence.md`, `docs/open-work.md`, `docs/session-map.md`.

## The retired Training pages' code comes out of the admin module, 15 December 2026

Found by the plain-words change on Match item names (`docs/open-work.md`). The Training and Saved assessments pages were retired on 10 Nov 2026 and a person's page in Team stopped showing assessments the same day, but `js/admin-intelligence.js` still drew them: `training()`, `trainingRecords()`, the training form, its save and next steps, and `personTraining()` and `showPerson()`, which nothing called. They are gone, 132 lines; the name-match rooms and Where items came from are unchanged. Saved `training/*` records, their rules and the backup stay (`docs/cross-training-options/brief.md`).

Files: `js/admin-intelligence.js`, `tests/admin-intelligence.test.js` (the module has no Training code; fails on the old module), `docs/open-work.md` (the core's training helpers still to take out), `docs/session-map.md`.
## Item evidence is Where items came from again, 15 December 2026

The owner said yes to the rename the plain-words change left open (`docs/head-chef-decisions.md`, 15 Dec). The admin page's name in Find, Settings and the button on Match item names is Where items came from, and it says "Was Item evidence." until the end of 2026. Find still finds it by its old names. The id stays `analysis`.

Files: `js/prep.js` (`A_TAB_NAMES`, `A_TAB_WAS`, `A_TAB_WAS_SHOW`), `js/admin-intelligence.js` (the button and the help), `tests/admin-nav.test.js`, `tests/lib.js`, `tests/admin-intelligence.test.js`, `tests/proofs/where-items-came-from.proof.js` (new), `docs/head-chef-decisions.md`, `docs/chef-first.md`, `docs/session-map.md`.

## Match item names and Saved matches, in plain words, 15 December 2026

Plain words, from the chef-first list (`docs/chef-first.md`). The rooms said "Source reference", "Recorded name", "item groups to review", "Change reference", "Revision history" and "The latest analysis run failed". They now say "names to check", "Not matched yet", "Check the match", "Change match", "Earlier versions" and "Last night's numbers did not come in", and the button to Item evidence uses the page's name. The page name Item evidence is the head chef's call, so it stays on the list.

Files: `js/admin-intelligence.js` (the name-match rooms, their form, messages and Earlier versions), `js/admin-dashboard.js` (the Inbox row), `tests/admin-intelligence.test.js`, `tests/proofs/name-links-plain-words.proof.js` (new), `docs/chef-first.md`, `docs/open-work.md` (the retired Training pages' code to take out), `docs/session-map.md`.

## Where items came from, in plain words, 15 December 2026

Plain words, from the chef-first list (`docs/chef-first.md`, 13 Dec 2026). The admin room said "Recorded evidence", "Source evidence", "Available infrastructure", "Coverage" and "Data quality", and showed a record id on each line. It now says "What was written", "Days counted", "What the book has", "Lines counted, by book", "Lines the book could not read cleanly" and "Lines written on 30 Nov 2026", with no record ids. The Name links and Training checks rooms are still on the list.

Files: `js/admin-intelligence.js` (`counted`, `dayWords()`, the item, the day's lines and the folds), `tests/admin-intelligence.test.js`, `tests/proofs/analysis-plain-words.proof.js` (new), `docs/chef-first.md`, `docs/admin-intelligence.md`, `docs/session-map.md`.

## The Diane sauce has its onions and thyme, in pot order, 15 December 2026

The owner said the Diane card lacked 3 diced onions and the thyme, and that its lines and method should follow the pot: onions, then garlic (`docs/head-chef-decisions.md`, 15 Dec). The card adds both lines, puts the ingredients in pot order and adds the cooking cream off the heat after the slurry, like the other steak sauces. The owner asked for the To come and the order to confirm gone: thyme is 0.5 bunch (as on the 12 L mushroom and peppercorn sauces), and the Worcestershire sauce goes in, then the tomato sauce. The card is in `bookCards.taken`, so the phones show the file's card while his saved copy is still the one the fold took; a newer save of his shows first, and the fold's lists handle that.

Files: `js/data.js`, `docs/head-chef-decisions.md`, `docs/session-map.md`, `README.md`. Tests: `tests/recipes.test.js` (the onion and thyme lines, the pot order, the method; the old card fails them), `tests/proofs/diane-sauce.proof.js`.

## Cleaning: one way of saying record each, 15 December 2026

Plain words, from the chef-first list (`docs/chef-first.md`, 13 Dec 2026). Night close's count line for a step with a job recorded after each service said "Record each occurrence"; it says "Record each", as the cook's page and Night close's own step tab do (the older guide's line, and the line read aloud). A chef's Cleaning page said "Jobs done after each service, prep or use count each time one is recorded"; it now says the cook's sentence, "Jobs after each service, prep or use: record each one. The count only knows the ones recorded." Found while testing: a Pack down that holds a job recorded each service says "Record each" on its tab where it should say "2 left", and can never be done (`K.summary()` never marks such a job done), so that section's Finish never shows. Left for the head chef (open work, item 5).

Files: `js/cleaning.js` (`closeStep()`, `CLOSE_COUNTS`, the chef's line), `tests/night-close-look.test.js`, `tests/cleaning-sections.test.js`, `tests/proofs/cleaning-record-words.proof.js` (new), `docs/chef-first.md`, `docs/open-work.md`.

## Cleaning design M: the council's last checks, 15 December 2026

The council's brief left four things to check in the built page ([brief](cleaning-name-look-options/brief.md), Chosen). Dark mode does not apply: the book has one look. Its own colours pass 4.5:1 on each piece's real surface (the header words on the steel 5.51:1, the rest 6.73:1), and a tick moves nothing on the page, at 390 px and on a 1920 x 1080 section screen, at normal and Extra large text. The other two were checked in #1149. No change to the book.

Files: `tests/cleaning-sections.test.js` (design M readable and still), `docs/cleaning-name-look-options/brief.md`, `docs/open-work.md`.

## Cleaning: a heading's count holds still through a tick, 15 December 2026

Found by the third council on Cleaning's name and look ([brief](cleaning-name-look-options/brief.md), break-it K2, reproduced). In the kitchen's Barlow the digits are of different widths, so "0 of 1" is wider than "1 of 1". At Extra large text on a phone a long heading ("Hot larder: section clean") wrapped at "0 of 1" and fitted one line at "1 of 1", and the rows under it moved up 10 px on a tick. Every Cleaning heading count (a cook's group, a section clean, a closed section line, and the chef's "0/9") now uses digits of one width, and the done number keeps room for as many digits as the total, so 9 of 10 to 10 of 10 holds still too (`countBox()` in `js/cleaning.js`). The count takes no more room than its words, so the heading keeps its room. Inline styles, so a phone with the older saved stylesheet gets it too. The words are unchanged. The new checks load the council's local Barlow and fail on the old page.

Files: `js/cleaning.js` (`countBox()`), `tests/cleaning-sections.test.js`, `tests/proofs/cleaning-count-still.proof.js` (new), `docs/cleaning-name-look-options/brief.md`.

## Cleaning design M: counts beside their lists, small lines in full, 15 December 2026

The owner chose design M from the third Cleaning council ([brief](cleaning-name-look-options/brief.md)). A cook whose section leads has no count in the header: Checked and Refresh sit there, and each list counts beside its heading, so a cook from another section at a section screen no longer reads that screen's count over their own. "Your section today · section clean 0 of 2" when a section clean waits under Pack down. Small lines show in full. Rows say "Record each service" and "1 of 1 recorded", aloud too. The chef's Today counts each group line one way. A cook with no section keeps the day's count.

Files: `js/cleaning.js` (`sayState()`, `readLine()` in the header, `staffCount()` for a cook with no section, `metaAttrs()`, the chef's group lines), `tests/cleaning-sections.test.js`, `tests/cleaning-chef-layout.test.js`, `tests/proofs/cleaning-design-m.proof.js` (new), `docs/cleaning-schedule.md`, `docs/design-patterns.md`, `README.md`.

## Cleaning's name and look, a third council, 15 December 2026

The owner asked for a fresh service council on Cleaning's tab name and page design (open item 5), after two earlier councils had chosen both (26 November, 1 December). Round 1: keep the name Cleaning, 5 of 5; Build smaller on the look, 5 of 5 (the header count on a shared screen, "0 of 0", plain small lines, the chef's Today view). "0 of 0" was fixed on its own (#1148). Round 2 and the head chef's choice: [brief](cleaning-name-look-options/brief.md).

Files: `docs/cleaning-name-look-options/` (`brief.md`, `proposal.md`, `round1-packet.md`, `baseline/`, `designs/baseline.cjs`, `designs/days.cjs`), `docs/reading-map.md`.

## Cleaning: a list recorded each service says Record each, 15 December 2026

Found by the third council on Cleaning's name and look ([brief](cleaning-name-look-options/brief.md), break-it B2, all five reviewers). A job recorded after each service, prep or use is never done and its total is what has been recorded, so a cook's heading over a list of only those jobs ("Floors after shelving") said "0 of 0" and read as nothing due while the floor was not done, then "1 of 1" as if the day's floor clean were finished. A cook's heading and a closed section line now say "Record each", then "1 recorded" (`countWords()` in `js/cleaning.js`), as Night close says "Record each occurrence". A list with other jobs keeps "0 of 9". The chef view keeps "0/0 + repeats". The shared core (`js/cleaning-core.js`), Records and `CLEAN_V` are unchanged. The row's own small line ("0/0 recorded; record each service") is left for the council's round 2, as `tests/cleaning-core.test.js` holds every day's row words. The new checks fail on the old page ("0 of 0", then "1 of 1").

Files: `js/cleaning.js` (`countWords()`), `tests/cleaning-sections.test.js`, `tests/proofs/cleaning-record-each.proof.js` (new), `docs/design-patterns.md`, `docs/cleaning-schedule.md`.

## Today's team step three: the unused styles go, 15 December 2026

Open item 14. The owner said go. Steps one and two (the rows on one clock, 16 Nov 2026) left 37 Today's team classes that no code builds: the day grid (`.tm-grid`, `.tm-grid-row`, `.tm-grid-n1` to `.tm-grid-n12`, `.tm-grid-brk`, `.tm-grid-note`, `.tm-grid-wide`), its details panel (`.tm-person-*`, `.tm-bench-shifts`, `.tm-picks`, `.tm-row-fields`, `.tm-row-summary`, `.tm-workbench-head`, `.tm-review-action`), Whole day review (`.tm-dayperson`, `.tm-dayname`, `.tm-dayline`) and the older worksheet (`.tm-viewbar`, `.tm-worksheet-head`, `.tm-membership`, `.tm-name`, `.tm-details`). 100 selectors left the stylesheet; a selector list kept its live parts. The service heads (`.tm-grid-head`, `.tm-grid-sh`, `.tm-grid-who`) stay: the rows on one clock use them. The design notes stay; only the lines on retired pieces went.

Files: `css/app.css` (10.8 KB smaller), `js/prep.js` (two comments), `tests/design-patterns.test.js` (12 names and the item 14 hold list), `tests/proofs/team-unused-styles.proof.js`, `docs/design-patterns.md`, `docs/open-work.md`, `docs/head-chef-decisions.md`.

## Recipe cards with a book drawing wait for the head chef too, 15 December 2026

The first fold with the newer card lists (#1138) left 7 cards with a drawing made in the book off both lists, so they kept showing the head chef's older version with nothing telling him. The owner chose the waiting list for them. The fold now puts a book drawing copy the owner changed after on the waiting list (never taken); the waiting note says the newer card has not got the drawing. Also #1142: the fold tests start from a recipe file with no lists, as #1138's Click tests failed on three of them.

Files: `scripts/fold-recipes.mjs` (the lists block), `js/manage.js` (`newerHTML()`, the drawing line), `docs/recipe-fold.md`, `docs/head-chef-decisions.md`, `docs/session-map.md`. Tests: `tests/fold-recipes.test.js` (1 new check; it fails on the old fold), `tests/newer-card.test.js` (3 new checks), `tests/proofs/newer-card-drawing.proof.js`.

## Cooling checks on a locked kitchen screen, 14 December 2026

Open item 9. The owner said yes to showing the cooling two-hour and four-hour checks on a locked screen with Pings when locked on. Round 1: Build smaller, 3 of 5 ([brief](cooling-locked-options/brief.md)). Round 2: three designs scored by seven reviewers, A first with all seven; the recommendation is A with B's one sentence and Settings line and a lock-screen sound flag, checked by the skeptic and the keeper. The owner chose it ("Build the recommended cooling design") and it is built: the cooling block first in the lock panel, the chimes once per stage, its own could-not-check line, the update hold, the Settings line, and the read for a turned-on screen in the rules ([locked pings](locked-pings.md)).

Files: `js/prep.js` (`lcWatch()`, `lcDue()`, `lcHold()`, `lcHTML()`, `lcRing()`, `coolingChime()`), `js/upkeep.js` (`lkCoolHold()`), `js/app.js` (the Settings line), `css/app.css` (`.lc`), `firestore.rules` (`coolScreen()`), `tests/locked-cooling.test.js` (new), `tests/fake/firebase-firestore.js`, `tests/rules/locked-pings.test.mjs`, `tests/rules/probe-checks.mjs`, `tests/design-patterns.test.js`, `tests/proofs/locked-cooling.proof.js`, `docs/cooling-locked-options/brief.md` and its pictures, `docs/locked-pings.md`, `docs/operandio-cooling.md`, `docs/design-patterns.md`, `docs/firestore-usage.md`, `docs/open-work.md`.

## Records: a missed cleaning job is amber, 14 December 2026

Open item 7 asked which colour Records' own "Missed:" line should be, since the jobs by section below it show a miss as attention. The owner chose amber. The line (`.rec-attn`) has the `.rec-miss` block's orange edge in bold ink, and the Records list's "Cleaning: n missed" (`.rec-attn-n`) is bold `--small-ink` ([decision](head-chef-decisions.md), [design patterns](design-patterns.md)). `tests/cleaning-results.test.js`: 6 of 97 fail on the old book, 0 now. Proof: `tests/proofs/records-missed-amber.proof.js`.

Files: `js/prep.js` (`recClean()`, the day view's cleaning lines), `css/app.css`, `tests/cleaning-results.test.js`, `tests/design-patterns.test.js`, `tests/proofs/records-missed-amber.proof.js`, `docs/design-patterns.md`, `docs/head-chef-decisions.md`, `docs/open-work.md`, `docs/cleaning-tracking-options/brief.md`.

## The phones' PIN guards stay at 4 to 6 digits, 14 December 2026

The owner asked to bring the 18 small PIN guards to exactly 4 now. Scanning `js/` for them found the reason they take 4 to 6: the click tests' stand-in kitchen PIN is `000000`, 6 digits so it can never be the real one, and the guards let it through. Nothing changed in the book; the item moved to Checked and kept as it is in [open work](open-work.md).

Files: `docs/open-work.md`.

## Nightly backup finds last night's file on any page, 14 December 2026

From "Bringing the code in line" in [open work](open-work.md). The backup's "Last night's backup" step asked for one page of 100 saved files, as Fold recipes did before #1098. When last night's file sat past it, every day was read again: more reads, nothing lost. It now asks for every page (`gh api --paginate`) and takes the newest of this venue's files, whichever page it is on ([backup recovery](backup-recovery.md)). `tests/backup-lookup.test.js` runs the step's own script with a stand-in gh: 3 of its 7 checks fail on the old step, 0 now.

Files: `.github/workflows/nightly-backup.yml`, `tests/backup-lookup.test.js`, `docs/backup-recovery.md`, `docs/open-work.md`.

## Steak sizes from the cards, 15 December 2026

The owner chose "Steak sizes from cards". Each steak size's card line is asked and remembered on its own, so the 500 g Rump never takes the 250 g item (a fault on the live page: one answer filled both), and a pre-cut steak of the card's weight links as 1 piece a sale with the pieces in a carton from the catalogue and no trim. Note: `docs/supplier-sales.md` (Steak sizes from the cards). Brief: `docs/sales-links-recipe-options/brief.md`. Files: `js/supplier-sales-core.js` (`cardLines()` `ask` and `sized`, `sameSize()`, `precut()`, `cutSize()`, `cutEach()` exported, `cardMemory()` and `cardFill()` by size, `cardPlan()` question keys and pieces, `?v=13`), `js/supplier-portion.js` (`api: 5`, `?v=6`: the size in the heading, the pre-cut words, pieces asked), `js/suppliers.js` (the one-dish Link fills a pre-cut steak as pieces, the addresses) and `js/prep.js` (the address). Tests: `tests/supplier-sales-core.test.js` (four tests; fail on the old core), `tests/supplier-steak-sizes.test.js` (new; fails on the old page), `tests/supplier-cards-link.test.js` and `tests/supplier-sales-cards.test.js` (the 250 g asks its rump by name), `tests/supplier-module-version.test.js`. Proof: `tests/proofs/sales-links-steak.proof.js`.

## Update old links: sales links filled again from their cards, 15 December 2026

The owner chose "Update old links". Links saved before the card line existed are offered on Link from the recipe cards: one question for all of them, each filled again from its own card, its own amount kept where it counts the card (the same trim on a raised card), every changed amount said with Keep as it is, one Save with Undo. Note: `docs/supplier-sales.md` (Update old links). Brief: `docs/sales-links-recipe-options/brief.md`. Files: `js/supplier-sales-core.js` (`oldLink()`, `cardWeek()` `again`, `keptAmount()`, `cardPlan()` `answers.again`, `planPortionMap()` `keep` and `sameLines()`, `sameLink()` exported, `?v=12`), `js/supplier-portion.js` (`api: 4`, `?v=5`: the question, `againSorted()`, Keep as it is, the Save words, `undo()`), `js/suppliers.js` (the line above the button, the core and page addresses), `js/prep.js` (`?v=12`). Tests: `tests/supplier-sales-core.test.js` (five tests; each rule fails a check when taken out), `tests/supplier-old-links.test.js` (new; fails on the old page), `tests/supplier-module-version.test.js` (`?v=12`). Proof: `tests/proofs/sales-links-old.proof.js`.

## Update for a raised card line on a sales link (writer), 15 December 2026

Step 2 of open item 21, the head chef's choice "Fill again from card". A link filled from the dish's own recipe card saves each part's card line, and Link from the recipe cards does the same for a dish's own card by name when one card line made the item. Change on a linked dish offers Fill again from the recipe card. A raised line whose part has its line offers Update to 198 g beside Change: the same trim on the new amount, one tap, with Undo, head chef only. The trim chip and the ingredient memory read a part against its saved card line, or a line it counts, never while its card changed (165 g of topside no longer shows "83 %" on the bacon line or offers the topside for it). Note: `docs/supplier-sales.md` (The card line on a link). Files: `js/supplier-sales-core.js` (`cardLineIn()`, `lineUpdate()`, `savedLine()`, `trimMemory()` and `cardMemory()` take the Card changed list, `cardShort()` gives each line its `update`, `cardPlan()` rows `cardLine` and `cardQ`, `planPortionMap()` keeps them), `js/suppliers.js` (`saveSalesLink()` saves the line from the card, `salesCardAgain()`, `updateSalesCard()`, the Update words, Undo kind `update`, `salesTrims()`, the core at `?v=11`, the recipe cards page at `?v=4`), `js/supplier-portion.js` (`api: 3`: passes the Card changed list to `cardPlan()`), `js/prep.js` (`?v=11`). Tests: `tests/supplier-sales-core.test.js` (Update, the card plan line, trim and ingredient memory; each gate fails a check when taken out), `tests/supplier-sales-update.test.js` (new; fails on the old page), `tests/supplier-sales-line.test.js`, `tests/supplier-sales-cards.test.js` and `tests/supplier-sales-smarter.test.js` (a link from its card now keeps its line), `tests/supplier-module-version.test.js` (`?v=11`). Proof: `tests/proofs/sales-links-update.proof.js`.

## The card line on a sales link (reader), 15 December 2026

Step 1 of open item 21 (Update to the new card, exact). A saved link part may carry the card line it was linked for (`line`, the name and note key) and the card's amount for it then (`lineQ`). Every phone now reads and keeps them; nothing saves new ones yet, so nothing changes on screen. Change on the same dish and item keeps the line with the card's amount now, when the saved amount still counts it; a copy to another till name, a different item or a line not on the card exactly once drops it. Step 2 saves them from the recipe card and brings back Update. Note: `docs/supplier-sales.md` (The card line on a link). Files: `js/supplier-sales-core.js` (`validateLink()` with `cardText()`, `cardLineFor()`, `?v=10`), `js/suppliers.js` (`saveSalesLink()` keeps the line, `noLine()` for a copy, the core loaded again without `cardLineFor()`), `js/prep.js` (the weekly sales reminder loads the core at `?v=10`). Tests: `tests/supplier-sales-core.test.js` (the card line through a save and a re-import; fails on the old core), `tests/supplier-sales-line.test.js` (new; fails on the old page), `tests/supplier-module-version.test.js` (`?v=10`).

## Card changed in Sales links, 14 December 2026

Condition 10 of the Sales links brief, chosen by the owner after step 4. A linked dish whose recipe card the head chef raised in the book after it was linked, so the link now counts less than a line of the card, shows in To link: who changed the card and when, the line now and before, and "Check this link with Change." No supplier item is named and no amount offered: the owner chose "safe now, Update later" after review found no safe way to tell which item a line is (Open items). Compared only after a fresh look at the recipe changes. Notes: `docs/supplier-sales.md` (Sales links, Card changed), `docs/sales-links-recipe-options/brief.md` (Card changed), `docs/head-chef-decisions.md`, `docs/firestore-usage.md`, `docs/open-work.md`.

Files: `js/supplier-sales-core.js` (`cardShort()`, exported: a raised line is said when a part counted it before (`countsLine()`, the line plus a trim under 50 %, by `asBought()`) and is now short of it (`shortOf()`), and no part counts it now or the parts, each counting one line at most (`linesCounted()`), count fewer of the card's lines because of it; a serve size in the till name is the card's own; `sameCount()` and `sameKind()`; `tillSizes()` with gm and grams; loaded at `?v=9`), `js/suppliers.js` (`freshCards()` with its 20 second limit and its wait answer (also when the page closed before its own look started), `checkCards()`, `cardsWaitOver()` (a wait picked up when the page opens again), `salesSameLines()`, `salesCardChanges()` (with `moved` for anything but the head chef's first change on this file), `salesShort()`, the `card` kind in `salesStanding()`, `salesShortWords()`, the `lk-rx` and `lk-rx-status` listeners). Tests: `tests/supplier-sales-core.test.js` (eleven card checks, with round 10's two lines of one amount and a link of the proteins only), `tests/supplier-card-changed.test.js` (new, with a stand-in read that waits), `tests/supplier-module-version.test.js` (`?v=9`). Proof: `tests/proofs/sales-links-card-changed.proof.js`.

## KBSnap reports read through Gmail's copy, 14 December 2026

The first night on KBSnap 2.10 read 0 of 3 reports: Gmail rebuilds the copy the book's mailbox gets and drops the HTML comment that holds the data line. The reader now also reads the data line as words, and without it the numbers the report shows. Note: `docs/kbsnap.md` (Gmail drops the data line).

Files: `scripts/kbsnap-core.mjs` (`readPage()`, `pageWords()`, `readDataLine()`), `scripts/nightly-kbsnap.mjs`, `docs/kbsnap.md`. Tests: `scripts/kbsnap-check.mjs`.

## Live click tests wait for the published site, 14 December 2026

One live run failed safe-text because GitHub Pages answered 503 for a guide picture just after a publish ([flaky tests](flaky-tests.md), Seven files). The gate job of Live click tests now runs `scripts/live-ready.mjs` once: it waits, up to 4 minutes, until `index.html`, `sw.js`, `js/app.js`, `js/prep.js` and a guide picture answer 200. Only after a publish GitHub follows by itself (`workflow_run`) are those five also matched, byte for byte, with the commit published; a run by hand and a window publish's run only wait for the answers. A newer publish live instead: this older run skips its tests. A commit from before this change has no script: a notice, and the tests run as before. Not ready in time: the gate fails with a clear error and no test runs. The detail: [site publishing](site-publishing.md#what-follows-it).

Files: `scripts/live-ready.mjs`, `.github/workflows/live-tests.yml`, `tests/live-ready.test.js`, `docs/site-publishing.md`, `docs/testing.md`, `docs/flaky-tests.md`, `docs/open-work.md`, `CLAUDE.md`.

## No stale recipe draft once a late save lands, 14 December 2026

Follow-up to #1124. A chef who tapped Save on a slow signal and left the form kept a draft of the form as it was at Save. Once the save landed, that draft stayed: reopening the recipe offered "Changes not saved yet" for changes already saved, and the slip still said they were kept as a draft. `settleLeft()` in `js/manage.js` now clears that draft when it holds just what was saved, keeps a change made after Save (and moves a new recipe's to its name), and turns the kept slip into "Saved <name>. Version <n>." while it still shows. Only a draft of the recipe just saved is touched, and only that recipe's slip: New recipe shares one draft, and a second new recipe started before the first one's answer stays there (found in review). On origin/main 5 of the 12 new checks fail; on this branch all 48 pass. Contract: `docs/code-contracts.md` (Manage Recipes & Drawings).

Files: `js/manage.js`, `tests/allergen-check.test.js`, `tests/proofs/kept-draft-after-save.proof.js`, `docs/code-contracts.md`, `docs/flaky-tests.md`.

## Seven flaky click test files, 14 December 2026

The owner asked to work open item 4. Seven files the weekly report (#523) marked "Yes" were made to fail here first, then fixed one per pull request. Two were the book: Find and On this page lost the keyboard when the admin panel drew again (#1125, `js/prep.js` draw()), and a recipe saved on a slow signal kept the older allergens on its card (#1124, `js/manage.js` save()). Three were the test: prep-standards-recovery (#1126), cooling-confirmation (#1128), function-order-reminder (#1129). cleaning-results was already fixed (#1061); safe-text was GitHub Pages answering 503 once. The story: [flaky tests](flaky-tests.md), Seven files.

Files: `js/prep.js`, `js/manage.js`, `tests/admin-find-keyboard.test.js`, `tests/allergen-check.test.js`, `tests/prep-standards-recovery.test.js`, `tests/cooling-confirmation.test.js`, `tests/function-order-reminder.test.js`, `tests/proofs/admin-find-focus.proof.js`, `tests/proofs/allergen-late-answer.proof.js`, `docs/flaky-tests.md`, `docs/open-work.md`.

## CLAUDE.md slimmer, and every file on a map, 14 December 2026

The owner asked to build open item 21 (from the whole-app check of 13 Dec). `CLAUDE.md` loads in every session and agent; its reading map was 13 KB of its 45 KB. The map moved word for word to `docs/reading-map.md` (three rows gained four missing files: the season recap script and its workflow, the Home roster brief, the weekly sales reminders brief), and `CLAUDE.md` keeps an 11-row table of the notes most changes need (45 KB to about 34 KB). The service council answers two more questions (what it records and where a chef sees it; what it replaces and whether every old name changed). The pull request template gains Backup and the second venue, and Made dead or replaced. `scripts/pre-merge.sh` warns on `venues/`, workflows and `js/firebase-config.js`. A new job in Click tests, Every file is on a map, fails when a file in `js/`, `css/`, `scripts/` or a workflow, a note in `docs/` or a brief is named in none of `CLAUDE.md`, `docs/reading-map.md` and `docs/session-map*.md`; it runs on notes-only pull requests too, since no test may read `docs/`.

Files: `CLAUDE.md`, `docs/reading-map.md` (new), `scripts/notes-map.mjs` (new), `.github/workflows/pr-tests.yml` (the map job), `.claude/skills/service-council/SKILL.md`, `.github/pull_request_template.md`, `scripts/pre-merge.sh`, `docs/readme-history.md`, `docs/keeping-usage-down.md`, `docs/open-work.md` (item 21 done), `docs/head-chef-decisions.md`. Tests: `tests/notes-map.test.js` (new, made-up lists only), `tests/pre-merge.test.js` (the venues warning: 3 new checks, failing on the old script).

## A size rule for study pictures, 14 December 2026

The owner asked to build open item 19. `docs/` is about 536 MB, 480 MB of it pictures added since November (about 300 MB a month, 364 MB in November), carried by every clone and worktree. New pictures under `docs/` are at most 400 KB each and 10 MB a pull request, checked in Scope and parse. Pictures already in git stay (shrinking them would grow every clone). A sparse worktree without them is 72 MB. Note: `docs/site-publishing.md` (Study pictures).

Files: `scripts/picture-size.mjs` (new), `.github/workflows/pr-tests.yml` (the step), `docs/site-publishing.md`, `docs/keeping-usage-down.md`, `docs/open-work.md` (item 19 done), `docs/head-chef-decisions.md`. Tests: `tests/picture-size.test.js` (new).

## Ticketed shows and their acts on the events card, 14 December 2026

The owner lifted the hold on ticketed events to see the artists. The events job now also reads the search the hotel's Ticketed Events page uses and keeps each show's name, act line, day, time and kind, never a price; the card says the act after the name. Note: `docs/events-options/brief.md` (Ticketed shows and their acts). Files: `scripts/events-core.mjs`, `scripts/nightly-events.mjs`, `scripts/venues.cjs`, `venues/leichhardt.json`, `js/functions.js`, `scripts/events-check.mjs`, `tests/fn-events.test.js`, `tests/safe-text.test.js`, `tests/proofs/events-acts.proof.js`, `docs/head-chef-decisions.md`, `README.md`.

## KBSnap's reader keeps a service marked "counts differ", 14 December 2026

The 13 December report ended dinner with ", counts differ" (front of house still behind at 21:09). The reader refused that service as unknown words; it now keeps it. Note: `docs/kbsnap.md` (Counts differ). Files: `scripts/kbsnap-core.mjs`, `scripts/kbsnap-check.mjs`, `docs/kbsnap.md`, `docs/session-map.md`.

## The newer recipe card without the head chef's taps (council), 14 December 2026

Asked by the owner after the fold of 14 Dec left 19 recipe cards showing the head chef's older version until Go back to the book file's copy was tapped on each. Council round 1 Build smaller (5 of 5); round 2 scored A (the fold writes into `js/data.js` which copy the file has taken) first with 6 of 7; a focused follow-up endorsed the mix with changes (4 of 4). The owner chose the mix, built in the same pull request. The fold writes `bookCards` into `js/data.js`: taken (the file held the head chef's copy after he saved it, then the owner changed the card: every phone shows the newer card with no tap) and waiting (the file never held it: his card shows and he chooses, Show the newer card or Keep mine, with the changed lines). One quiet row on the chef Today page shows only while a card waits. New venues start with an empty recipe file, so today it is a Leichhardt problem; it works for any venue whose file is folded.

Files: `scripts/fold-recipes.mjs` (`cardLists()`, `fileHeld()`, the lists block, report lines), `js/overlay.js` (`LISTS`, `listed()`, `shown()`, `LK_RX.taken`, `waiting`, `waitingIds`, `mine`; `change()` gives the newer card for a taken copy), `js/manage.js` (`status()` taken and waiting, `newerHTML()`, `newerLines()`, Keep mine, Use my version again, `#/manage/waiting`, a quick change on a taken card), `js/prep.js` (`chefNewerRow()`), `js/data.js` (field guide), `docs/recipe-newer-card-options/brief.md`, `shoot.cjs` and `previews/`, `docs/recipe-fold.md`, `docs/prep-book.md`, `docs/code-contracts.md`, `docs/easy-to-break.md`, `docs/head-chef-decisions.md`, `README.md`, `CLAUDE.md`. Tests: `tests/newer-card.test.js` (new, 34 checks; the old book fails at the first, and the five added after the code review fail without its fixes), `tests/fold-recipes.test.js` (20 new checks, 5 changed), `tests/manage.test.js` (the Needs a look words), `tests/lib.js` (`dataJs`). Not evidenced: which of the 19 cards of 14 Dec are taken and which wait needs the backup; the first nightly fold is the check.

## Head chef records in the nightly backup, 14 December 2026

The owner asked for the head chef records that only Google's backups had (open item 18): a venue on the free plan has only the encrypted nightly file. `scripts/nightly-backup.mjs` now keeps KBSnap's `kbsnap/days` and `kbsnap/fixes` whole (two named reads, `null` when absent; the night job reads only 8 days of email, so `days` cannot be rebuilt, and nothing rebuilds the fixes; `team` and `cheer` are written again each night and stay out), Chef looked (`closeLooks`, one range query over the 45 day window) and each station's close (`nightClose`, one query a day; a close cannot change after its dinner, so days older than 14 come from last night's file, and a file without them means they are read). About 20 to 250 more reads a night, up to about 400 on a Sunday, estimated from the code. The admin's Backup button does not have them yet (`js/prep.js`, a change on the phones). Nothing on the phones changes.

Files: `scripts/nightly-backup.mjs`, `scripts/backup-recovery-check.mjs` (the restore mapping for `kbsnapDays`, `kbsnapFixes`, `closeLooks` and `nightClose`; a dated section must be a map of days), `scripts/backup-reuse-check.mjs`, `docs/backup-recovery.md`, `docs/firestore-usage.md`, `docs/kbsnap.md`, `docs/open-work.md` (item 18 done), `docs/head-chef-decisions.md`, `docs/session-map.md`. Tests: `scripts/backup-recovery-check.mjs` (the three round-trip on the emulator, outside the window left out, damaged sections refused, older archives still restore; fails on the old exporter at "KBSnap's numbers are kept whole"), `scripts/backup-reuse-check.mjs` (old station closes from last night's file, read again without them; fails on the old exporter), `scripts/delivery-backup-check.mjs` unchanged and passing.

## Settings shows the last real backup time, 14 December 2026

The owner asked to "show the last real backup time in Settings" (open item 17 (c)). The Backup row in Settings, Kitchen setup (search-only), said "Every night at 03:30" while the backup failed for weeks. Now it reads the overnight check's record (`analysis/jobs`), the one the Inbox reads: "Last copy today at 03:30", "Failed." or "Late." first. No record, a refused read or a damaged record keep "Every night at 03:30", never a word that it is fine. One read for the Inbox and Settings (`jobsRead()`); Settings asks at most once a visit, for the owner only, none when a copy under an hour old is held. The row moved to About and help, right after Version, and always shows for the owner without searching (the owner's choice); the kitchen rows stay search-only. While a fresh read runs, a copy over an hour old is not shown. Note: `docs/overnight-checks.md`.

Files: `js/prep.js` (`jobsRead()`, `backupCheck()`, `backupWords()`, the dashboard adapter's get), `js/app.js` (`stBackupRow()`, the lk-jobs paint, Find a setting's names), `docs/overnight-checks.md`, `docs/firestore-usage.md`, `docs/open-work.md` (item 17, done and removed), `docs/head-chef-decisions.md`, `README.md`. Tests: `tests/settings.test.js` (ok, failed, late, no record, damaged, not found, refused, one read a visit, the Inbox's copy, staff), `tests/read-budget.test.js` (settingsJobs), `tests/safe-text.test.js` (the row), `tests/rules/client-shapes.test.mjs` (the read alone); proof `tests/proofs/settings-backup-time.proof.js`.

## The recipe fold keeps the newer change, 14 December 2026

The nightly fold of 14 Dec (draft #1112) would have undone the owner's recipe decisions of 13 Dec: the mushroom and Diane sauces back to 5 L, the 1 L slurry out of the gravy and jus, the rissoles' mash step and the Caesar's dressing link out, the Yorkshire pudding and Feast of the Feather back to older drafts, and five new cards on numbers other cards have (130 to 134). Its Click tests failed. The cause: the fold always took the head chef's copy, and those copies were older than the file's changes, so the same red pull request would have come back every night. The owner asked for the recipes changed on 13 Dec to stay, and for the fold to "be smart about it and keep the latest updates" (`docs/head-chef-decisions.md`, 14 Dec).

Now the fold asks git when `js/data.js` last changed each recipe (`fileHistory()`: plain objects compared without the checks, so a layout change or a checks stamp alone does not count; a fold's own merge, `onlyFold()`, is the book's change; the walk stops at the first commit older than the copy) and folds a head chef's copy only if it was saved after that (`upd`). An older copy stays out and is listed, with the one tap the head chef makes in the book (Go back to the book file's copy). With no history, a copy made from an older file (`base`) stays out. Tried on the real history with last night's 19 copies: saved before the changes of 13 Dec, 16 are kept from the file, the Yorkshire pudding (last changed in the file on 19 Nov) is folded, and the rest were already the same. A recipe taken out of the file after the copy stays out. When nothing is left to fold, an open fold pull request's branch is deleted and a comment gives the night's report, so the next fold opens a new one; one someone else has committed to or amended is left open. An independent review (two reviewers, each finding verified) found the fold's own merge counting as a file change, the checks stamp counting, deletions coming back, the report missing on a nothing-to-fold night and the close order; all fixed with checks.

Files: `scripts/fold-recipes.mjs` (`fileHistory()`, `fileWins()`, the report's two lists), `scripts/recipe-fold-pr.sh` (an out of date fold closed), `.github/workflows/recipe-fold.yml` (the whole history, the pull request job when nothing is left), `docs/recipe-fold.md`, `docs/prep-book.md`, `docs/head-chef-decisions.md`, `README.md`, `docs/session-map.md`. Tests: `tests/fold-recipes.test.js` (24 new checks: a stand-in history and a real git one; they fail on the old fold), `tests/recipe-fold-pr.test.js` (9 new checks; they fail on the old script and workflow), `tests/fold-flag.test.js` (its round trip now has a copy newer than the file).

## Functions and events: the rest, 14 December 2026

The four things left from the smaller look, asked for by the owner. Council round 1 on Cancel (four Build, one Build smaller); the owner chose "take Cancel off the cards, keep Undo on the card". Cancel function is last on the function's own page and on the booking list, not on the `#/fn` cards; Undo cancel shows on the cancelled card for its two minutes. "Starts 13:45" instead of "Event 13:45" (owner: "yes to Starts"). Try again on the hotel's events when they cannot be read (the shared failed-read line, one read per tap). The raw `#3b3a36` and undefined `--ink-soft` become `--ink` and `--muted`. [Brief](events-options/brief.md#smaller-and-flat-the-rest-14-dec-2026).

Files: `js/functions.js` (`cardHTML()`, `evHTML()`, `evFail()`, the `ev-retry` tap, "starts" in the band, strip, page and service lines), `js/fnedit.js` (the booking list's small line), `css/app.css` (the function pieces' colours), `docs/events-options/brief.md`, `docs/function-cancellation.md`, `docs/design-patterns.md`, `docs/prep-book.md`, `docs/head-chef-decisions.md`, `docs/open-work.md`. Tests: `tests/functions-board.test.js`, `tests/fn-events.test.js`, `tests/design-patterns.test.js`, `tests/function-cancel.test.js`, `tests/sweep-buttons.test.js`, `tests/functions.test.js`, `tests/function-form-fixes.test.js`, the proof `tests/proofs/fn-tidy-rest.proof.js`.

## The night watch: the Monday jobs too, 14 December 2026

The owner asked for the same for the weekly Lock probe and Flaky test report. GitHub's timer had started the probe 2 to 6 hours late (due Monday 04:00) and the report 3 to 5 hours late (due 07:13). The night watch now starts both on Monday at their time, with the same rules over a week (from Monday 03:00): done this week, a retry after 20 minutes, at most 3 runs a week, one issue a week. Lock probe runs one at a time now. Note: `docs/night-watch.md`.

Files: `scripts/night-watch.cjs` (`weekStart()`, `windowStart()`, `issueTitle()`, `oneJob`), `.github/workflows/lock-probe.yml` (the `night` step, the probe's `if`, Actions read, one at a time), `.github/workflows/flaky-report.yml` (the Week job), `.github/workflows/cutoff-push.yml` (comments), `docs/night-watch.md`, `docs/firestore-usage.md`, `CLAUDE.md`, `README.md`, `docs/session-map.md`. Tests: `tests/night-watch.test.js` (103 checks, 38 new: the week, both jobs on 14 Dec, retries and the cap, the guard, one issue a week, each work job's name, six runs with no work, a cancelled run is no try, the two workflows).

## Backup and overnight checks in the owner's Inbox, 14 December 2026

The owner asked for a Nightly jobs row in the Inbox and chose the council's mix M ([brief](nightly-jobs-options/brief.md)). The old Nightly run row said "The nightly run finished." while the backup failed for weeks. Now the Overnight check reads GitHub's own results for the backup, learning, Lock probe and Publish rules and writes `analysis/jobs` per live venue; the Inbox shows a failure of the backup, lock check or rules publish first and red for the owner, a stopped check first too, the rest last, a quiet Owner to fix row for a later venue's head chef, and a dated all-clear clause. A failed Publish rules opens a `night-watch` issue; a failed Lock probe gets one from the night watch after its third try (it has started the probe since #1113). Note: `docs/overnight-checks.md`.

Files: `scripts/overnight-check.cjs`, `scripts/overnight-write.mjs`, `.github/workflows/overnight-check.yml` (new), `scripts/night-watch.cjs` (the Overnight check entry), `js/admin-dashboard.js`, `js/prep.js` (the adapter), `docs/overnight-checks.md` (new), `docs/night-watch.md`, `docs/firestore-usage.md`, `docs/backup-recovery.md`, `docs/open-work.md`, `docs/head-chef-decisions.md`, `CLAUDE.md`, `README.md`. Tests: `tests/overnight-check.test.js` (new), `tests/night-watch.test.js`, `tests/admin-inbox.test.js`, `tests/roles.test.js`, `tests/safe-text.test.js`, `tests/read-budget.test.js`.

## Functions and events smaller and flat, 14 December 2026

The owner asked for the events and the function cards on Functions and events to be a bit smaller and more in line with the guidelines. Quick check, then four independent reviewers. The owner said yes to all four changes to earlier looks: the events become a flat list under the page's own section heading (no dashed box, grey week labels, the shared fold, a straight name column on a phone, the source at the heading line's end); the function cards are a little smaller and keep their time and guest count whole; a day is no longer a raised box round raised cards. Events at 390 with no function today 581 to 426 px; Service view now on the first screen at 768 and 1920 with a function today. [Brief](events-options/brief.md#smaller-and-flat-owner-14-dec-2026).

Files: `js/functions.js` (`evHTML()`, `cardHTML()`), `css/app.css` (`.ev-*`, `.fn-c0`, `.fn-nw`, the function card, `.fn-daycard`), `tests/fn-events.test.js`, `tests/design-patterns.test.js`, `tests/proofs/fn-events-smaller.proof.js` (new), `docs/design-patterns.md`, `docs/events-options/brief.md`, `docs/fn-day-summary-options/brief.md`, `README.md`.

## The night watch: the 03:00 jobs start at 03:00, 14 December 2026

The owner asked that the nightly runs run every night and hand on their data. GitHub's own timer had started Nightly learning and Nightly backup 2 to 21 hours late from 21 Nov to 14 Dec (about 9 hours on a usual night, none at all for the night of 3 Dec), and Fold recipes 6 to 17 hours late. The jobs passed whenever they ran; the red backups were the Strand, fixed by #1097. Now the Night watch job in Cut-off pushes, which Google's scheduler starts every 10 minutes on time, starts each night job at its time, Fold recipes only once tonight's backup file is in, retries a failed run after 20 minutes up to 3 runs a night, and opens one `night-watch` issue after that. Each night job asks first (`done`): a timed run GitHub starts late, or a watch run queued behind it, does the work only when the watch would start it now, so the book is not read twice in service, the cap holds, and Fold recipes never folds the night before's backup. A green run that did no work counts as nothing. Note: `docs/night-watch.md`.

Files: `scripts/night-watch.cjs` (new), `.github/workflows/cutoff-push.yml` (Night watch), `.github/workflows/nightly-learning.yml`, `nightly-backup.yml`, `recipe-fold.yml` (the `night` step, the job's `if`, Actions read for learning), `docs/night-watch.md` (new), `docs/firestore-usage.md`, `docs/recipe-fold.md`, `CLAUDE.md`, `README.md`, `docs/session-map.md`. Tests: `tests/night-watch.test.js` (new, 65 checks: real nights of 3 and 13 Dec, the backup wait, retries and the cap, runs that did no work, the guard, the four workflows).

## Rules tests stay signed in across 04:00, 14 December 2026

The proofreader rules test failed 20 checks when a Click tests run crossed 04:00 Queensland time: each reset seeded sessions from the file's start, and those had already ended. Each reset now takes its sessions from `sessionTime()`, which waits out 04:00 when it is less than a minute away, and every rules file waits at its start when 04:00 is less than three minutes away. The story and the proof: `docs/flaky-tests.md` (A rules run that crossed 04:00).

Files: `tests/rules/device-auth-fixtures.mjs` (`sessionTime()` and the wait at a file's start), `tests/rules/proofreader.test.mjs` and `tests/rules/errlog.test.mjs` (`reset()`), `docs/flaky-tests.md`.

## Link from the recipe cards: many dishes in one go, 14 December 2026

Step 4 of the Sales links mix, version 1 as the owner chose, and the Import portion map button renamed Link from the recipe cards. Step 1 asks "Is it the X card? Yes / Choose another" once for each dish or group of till names that differ only in brackets, most sold first; step 2 asks each ingredient found by name once, then each supplier item's trim, pack count and any serve once, compares the week from the cards with what was ordered in the same days, and saves once. The workbook is the page's second source. Notes: `docs/supplier-sales.md` (Sales links), `docs/sales-links-recipe-options/brief.md` (Step 4), `docs/head-chef-decisions.md`, `docs/design-patterns.md`, `docs/firestore-usage.md`.

Files: `js/supplier-sales-core.js` (`cardWeek()`, `cardPlan()`, `farOff()`; loaded at `?v=8`), `js/supplier-portion.js` (`api: 2`, `?v=3`: the source chips, step 1 and step 2, the Save count), `js/suppliers.js` (the button and `salesCardsLine()`, `salesOrdered()`, the bridge's cards, trims and order history), `README.md`. Tests: `tests/supplier-cards-link.test.js` (new), `tests/supplier-sales-core.test.js`, `tests/supplier-portion.test.js`, `tests/supplier-module-version.test.js`, `tests/proofs/sales-links-many.proof.js` (new).

## Whole-app check: the fixes, 13 December 2026

Six of the seven fixes from the whole-app check merged; the seventh waits for the head chef. The owner confirmed the Strand's kitchen PIN is 4 digits. Each fix has its own pull request, with its tests and, where the book changed, a proof sheet sent to the owner.

- #1097: a venue that is not live (`"live": false` in `venues/<id>.json`) is skipped by Nightly backup, Lock probe, Nightly learning, Cut-off push and the automatic Publish rules runs, with a line naming it. Note: `docs/venues.md` (Skipped until set up).
- #1098: Fold recipes finds the backup by either name on every page of saved files, and goes red on an old or empty backup. Note: `docs/recipe-fold.md`.
- #1099: every job and script checks the kitchen PIN is exactly 4 digits; `tests/venues.test.js` scans for any other length.
- #1100: the covers card says when KBSnap's email could not be read and names the day its numbers are from (`js/cover-chef.js` at `?v=2`). Note: `docs/kbsnap.md`.
- #1101: Publish site builds `_site` from `scripts/site-files.cjs` (shared with `scripts/venue-site.cjs` and `scripts/site-changed.sh`) and uploads 236 files, 18.4 MB, not the whole repo. First deploy checked live with #1102: the book, its saved shell and the contact page load; notes, scripts and the rules file are gone. Note: `docs/site-publishing.md`.
- #1102: about 11.7 KB of unused styles and Dashboard chart code out; `tests/design-patterns.test.js` fails on a listed name no code builds. Note: `docs/design-patterns.md`.
- #1104: `tests/admin-learning-clarity.test.js` waits for the list to redraw after a Save (old 1 of 30 failed under load, new 0 of 30).
- #1103: the old page names after the 3 Dec renames (REN-1 to REN-5). Asked, the owner chose "Log wastage" for the Wastage button, like Night close, in place of the 20 Oct 2026 "Log waste" (14 Dec 2026).

Files in this entry: `docs/open-work.md` (items 17 to 21 renumbered, the done ones out, two Bringing the code in line lines), `docs/backup-recovery.md` (Gaps), `docs/session-map.md`.

## Sales links smarter: most sold first, the same link for a dish's other till names, the trim said before, 13 December 2026

The head chef chose three ideas to make Sales links easier. The list runs from the most sold dish down, with one line on how far the links reach and how many of the most sold reach 80 %. After a link is saved, the dish's other till names (only the words in brackets differ, never a size or a serve) are offered the same link in one tap, with Undo. The trim question offers the trim another dish's link holds for the same supplier item ("10 %, same as 500g Rump"). Nothing new is saved. Note: `docs/supplier-sales.md` (Smarter and easier); brief: `docs/sales-links-recipe-options/brief.md`.

Files: `js/supplier-sales-core.js` (`salesCover()`, `siblingKey()`, `trimMemory()`; loaded at `?v=7`), `js/suppliers.js` (the sort and `salesCoverHTML()`, `salesAlikeHTML()` and `linkSalesAlike()` with Undo, the trim chip from `salesTrimsFor()`, "1 piece" in `salesAmount()`), `css/app.css` (`.su-sales-cover`, `.su-sales-alike`, the trim chip wraps), `docs/supplier-sales.md`, `docs/design-patterns.md`, `README.md`. Tests: `tests/supplier-sales-core.test.js`, `tests/supplier-sales-smarter.test.js` (new), `tests/supplier-module-version.test.js`, `tests/design-patterns.test.js`, `tests/proofs/sales-links-smarter.proof.js` (new).

## Whole-app check after the November and December upgrades, 13 December 2026

The owner asked whether this month's work missed links, dependencies, counts or insights, lost consistency or plain words for a non-technical head chef, left dead code, or tracks things nobody sees, and whether `CLAUDE.md`, the skills and the council need updating. Six independent reviews (wiring, tracking, a new venue's setup, consistency, dead code, the rules and council), each checked by an adversarial reviewer; CI history read from GitHub. Source review only, nothing exercised in a browser. No change to the book in this entry: the findings went into the registers that already exist, and the fixes and choices are open work items 17 to 23.

Headline: the book shows its kitchen data well but not its own health. Leichhardt's encrypted backup failed from 20 Nov to 12 Dec 2026 unseen, hidden by the Strand's red runs. The kitchen PIN length differs between the phones (4) and the checks (4 to 8, 4 to 6). Dead code is small (one function, about 9 KB of styles, the Dashboard's point reading).

Files: `docs/open-work.md` (items 14 and 17 to 23, Bringing the code in line), `docs/backup-recovery.md` (Gaps), `docs/venues.md` (Red until set up, the PIN, the move and new venue steps), `docs/chef-first.md` (plain words and defaults rows; Cleaning's two missed lines), `docs/consistency-sweep-options/findings.md` (REN-1 to REN-6), `docs/firestore-usage.md` (the covers row), `docs/keeping-usage-down.md` and `CLAUDE.md` (sizes, `js/cover-chef.js`, red by design).

## Sales links: the likely recipe card for a till name, 13 December 2026

The till names dishes its own way ("Chicken Wings - Small", "Add Prawns 1 - (Pasta/Salad Mod)"), so step 2 rarely found a card by name. The row now says which card a dish looks like and Link asks "Is it the recipe card ...?", filling only on Yes; a serve size leaves the amount to the chef. Note: `docs/supplier-sales.md` (The till's own names); brief: `docs/sales-links-recipe-options/brief.md`.

Files: `js/supplier-sales-core.js` (`dishGuess()`, `tillPortion()`, `cardFill()` says a serve size; loaded at `?v=6`), `js/suppliers.js` (the row hint, `salesCardGuessHTML()`, Yes, a serve size in the part), `css/app.css` (`.su-card-ask`), `docs/supplier-sales.md`, `docs/design-patterns.md`, `README.md`. Tests: `tests/supplier-sales-core.test.js`, `tests/supplier-sales-cards.test.js`, `tests/supplier-module-version.test.js`, `tests/design-patterns.test.js`, `tests/proofs/sales-links-guess.proof.js` (new).

## Supplier order: the delivery day in words, room to search beside Sales links, 13 December 2026

Two things the head chef saw on a phone. The cut-off card said "Delivery: 2026-12-16" under a line that already said "for Wed 16 Dec"; Find an item beside Sales links (96) showed only "Ite". Note: `docs/supplier-workspace.md` (Find an item, and the cut-off card).

Files: `js/suppliers.js` (`deliveryHTML()`, the Sales links count in its own span), `css/app.css` (`.su-toolbar-sales`), `docs/supplier-workspace.md`. Tests: `tests/supplier-sales.test.js`, `tests/cutoff-lead-days.test.js`, `tests/supplier-rail-history.test.js`, `tests/proofs/supplier-order-tidy.proof.js` (new).

## Each cook's line on Home (step 3 of 4), 14 December 2026

On a morning the night job wrote a cook their line, the mascot says it in the welcome bubble on Home: one read of their own record, never another day's, a line about today only when the phone holds today's plan with them on it, gone on a lock or Not me. The head chef gets "Not right? Change" under it. Lowering last night's number after the lines went out says the fix shows from tomorrow. Note: `docs/kbsnap.md` (The line on Home).

Files: `js/app.js` (`cheerSync()`, the welcome words), `js/prep.js` (`cheerRead()`, `cheerOnToday()`), `js/cover-chef.js` (Fix from tomorrow, `?v=3`), `css/app.css` (`.hm-cheer-fix`), `firestore.rules` (`cheer/{pid}`), `docs/kbsnap.md`, `docs/head-chef-decisions.md`, `README.md`. Tests: `tests/covers-home.test.js` (new), `tests/proofs/covers-home.proof.js` (new), `tests/covers-chef.test.js`, `tests/rules/access.test.mjs`, `tests/rules/client-shapes.test.mjs`.

## The head chef's covers card (step 2 of 4), 13 December 2026

Lunch and dinner covers at the foot of the admin Inbox and the head chef's Today at a glance: last night in words, a record held for the head chef's look, Change per day, and the switch for the team's morning lines (after 14 days of numbers). Note: `docs/kbsnap.md` (The head chef's covers card).

Files: `js/cover-chef.js` (new, lazy), `js/prep.js` (`coversHTML()`), `css/app.css` (`.cov-*`), `firestore.rules` (`kbsnap/{kb}`), `docs/kbsnap.md`, `README.md`. Tests: `tests/covers-chef.test.js` (new), `tests/proofs/covers-chef.proof.js` (new), `tests/rules/access.test.mjs`, `tests/rules/client-shapes.test.mjs`.

## Each cook's line from the covers: the night job (step 1 of 4), 13 December 2026

The owner chose each cook's own line from last night's covers, all five kinds mixed ([brief](cover-stats-options/brief.md#chosen-13-december-2026)). Step 1 is the night job only: after the mail read it works out who was on each service from the saved team plan, lays the head chef's fixes over the numbers, holds a record a third above the best, and writes each person's lines once the head chef turns them on. No phone reads any of it yet ([note](kbsnap.md#each-cooks-line-from-the-covers-step-1-of-4-the-night-job-13-december-2026)).

Files: `scripts/cover-lines-core.mjs`, `scripts/cover-lines.mjs`, `scripts/cover-lines-check.mjs` (new), `scripts/nightly-kbsnap.mjs`, `.github/workflows/pr-tests.yml`, `docs/kbsnap.md`, `README.md`. Tests: `scripts/cover-lines-check.mjs` on the emulator; it fails with the slow-night guard or the hold taken out.


## Cover numbers in the book: council round 2, 13 December 2026

How KBSnap's nightly numbers show in the book, drawn after the 03:00 reader. Three designs (A the bubble says it, B a yesterday line and a covers report, C only records speak); C first for six of seven reviewers. The recommendation is a mix: Home unchanged on ordinary mornings, the mascot cheers a record, the head chef fixes a wrong number where it shows, a record far above the best waits for the head chef, the detail in an Inbox fold. The owner then chose a better way: each cook's own line in the mascot's welcome, all five kinds mixed (you were there, today like a day you worked, your own best, milestones, team streaks), with who was on from Today's team and the mix's guards kept. Nothing in the book changes yet ([brief](cover-stats-options/brief.md#chosen-13-december-2026)).

Files: `docs/cover-stats-options/brief.md`, `docs/cover-stats-options/previews/` (new: `design.html`, `shared.css`, `shots/`), `docs/head-chef-decisions.md`, `docs/session-map.md`. Tests: none (docs only).

## One item off Reports, and old names, 13 December 2026

Rebuilt from main at the owner's request (first built on 3 Dec 2026 as pull request 1011, which fell too far behind). The head chef took One item off Reports. It stays as Item evidence, the Explore evidence step of Match item names in Prep (`A_HIDDEN_TABS`), so Reports has six tabs and needs no More. A renamed page says its old name after its line until the end of 2026 (`A_TAB_WAS_SHOW`, "Was Insights."). No new reads.

Files: `js/prep.js`, `css/app.css` (`.ad-was`), `tests/lib.js` (`adminTab()` opens Item evidence from Match item names), `tests/admin-nav.test.js`, `tests/admin-chefs-desk.test.js`, `tests/kitchen-home.test.js`, `docs/admin-intelligence.md`, `docs/admin-charts-rooms-options/brief.md`.
## KBSnap's cover numbers read each night, 13 December 2026

The owner set up the book's mailbox (a label and filter for KBSnap's copies, an app password in the leichhardt environment) and asked for the reader job. Nightly learning now reads the label read only and keeps each day's items and times in a private record no phone can read. No screens yet. Note: [kbsnap.md](kbsnap.md#numbers-in-the-book-read-each-night-no-screens-yet).

- `scripts/kbsnap-core.mjs` (the data line, the newest report per day, the keep), `scripts/nightly-kbsnap.mjs` (the mailbox, Gmail's signature line, the first sender, the record).
- `scripts/venues.cjs` (optional `kbsnap: { mailbox, label }`, the matrix flag), `venues/leichhardt.json`, `.github/workflows/nightly-learning.yml` (the step), `scripts/package.json` (imapflow, mailparser).
- Tests: `scripts/kbsnap-check.mjs` (in `pr-tests.yml`), `tests/venues.test.js`, `tests/rules/access.test.mjs` (no phone reads or writes it).

## Sales links from the recipe cards (step 2 of the mix), 13 December 2026

The owner asked to start step 2 of the chosen mix: the recipe cards fill the one-dish link. A dish still to link says what its card says; Link fills each card line with one clear supplier item (the item the same line, name and note, was linked to for another dish, else one clear name match), asks trim or cooking loss before a weighed amount (No trim, or Add trim in %: 250 g and 10 % is 275 g), fills a count with no trim and asks a missing unit, leaves the amount to the chef when the till name's size differs from the card's, names what it does not count, and adds the item's whole week to the sum. No card, or several: the chef chooses one. Nothing new is stored and nothing is read. Counted on the made-up week: a dish its card knows is Link, No trim, Save link (was 9 taps, 4 boxes and a refused Save). All 81 dishes in `js/data.js` find their own card by name. Proof: `tests/proofs/sales-links-cards.proof.js`, 9 of 9 on the new book, 8 fail on step 1.

Files: `js/supplier-sales-core.js` (`?v=5`: `dishCard()`, `cardLines()`, `cardMemory()`, `cardFill()`, `withTrim()`, `itemWeek()`), `js/suppliers.js` (the card line on rows, the filled form, the trim chips, the card picker, the item total), `css/app.css`, `docs/supplier-sales.md`, `docs/design-patterns.md`, `README.md`, the brief. Tests: `tests/supplier-sales-core.test.js`, `tests/supplier-sales-cards.test.js` (new), `tests/supplier-module-version.test.js`, `tests/design-patterns.test.js`. Left: before step 3, the head chef counts on the real book how many dishes match a card; step 3, the recipe cards on the Import portion map page.

## Sales links in plain words and Order from sales (step 1 of the mix), 13 December 2026

The head chef chose the council's mix, fixes first: today's traps fixed where they are, no recipe matching yet. Sales links opens on To link under one count that adds up ("3 to link · 4 linked · 2 left out · 1 not sold"), says each dish in kitchen words, and the one-dish form fills the unit, works out the conversion whenever the units allow it and says the sum back as you type. Ignore is now Leave out; several ticked dishes leave out in one save with Undo. Refusals show in the form. Plan order or prep is now Order from sales, answer first: the days come from the cut-offs (from today to the day before the next delivery), On hand from the row (kg and g convert, blank asks), one question about anything else coming, and the par top-up hides while it is open. A links-only Save no longer reads the 8 planning weeks again. Counted on the made-up week: linking a 250 g dish to a kg item is Link, the item, 250 and g, Save link (was 9 taps, 4 boxes and a refused Save); leaving out 5 dishes is 5 ticks and Leave out 5 (was 15 taps); a plan from a week with trading days is the row’s On hand, then Order from sales, Nothing coming and Use (was 7 taps, 3 boxes and a date). Proof: `tests/proofs/sales-links-plain.proof.js`, 10 of 10 on the new book, 9 fail on the old.

Files: `js/suppliers.js` (the list, the form, ticks, the dock, Undo, the planner bridge), `js/supplier-planning.js` (`?v=3`, `api: 2`: Order from sales), `js/supplier-sales-core.js` (`?v=4`: `coverDays()`, `countIn()`), `js/supplier-portion.js` (`?v=2`: Leave out, To link), `css/app.css`, `docs/supplier-sales.md`, `docs/design-patterns.md`, `docs/firestore-usage.md`, `README.md`, the brief. Tests: `tests/supplier-sales.test.js`, `tests/supplier-planning.test.js`, `tests/supplier-sales-core.test.js`, `tests/supplier-portion.test.js`, `tests/supplier-module-version.test.js`, `tests/design-patterns.test.js`. Left: step 2 (the recipe card reader filling the one-dish Link) and step 3 (the recipe cards on the Import portion map page).


## Sales links in plain words, from the recipe cards: council, 13 December 2026

The owner said Sales links on the supplier order confuse a normal chef after a sales upload, and asked for fewer taps and links through the recipe cards. Measured today with made-up data: linking a 250 g dish to a kg item took 9 taps and a refused Save (a hidden conversion "1"), and the plan asked for on hand in g while the row counts in kg. Round 1: Build smaller, 5 of 5, ten conditions (amounts from a card are a starting point, never copied silently; nothing new on order rows; incoming never 0 by itself). Round 2: three designs and seven scorers (A 46, B 41, C 29 of 70); the recommendation keeps A's places, takes B's answer-first plan and Coming question and C's week setup on the Import portion map page, built in steps with A's mends first. Nothing built; the head chef chooses.

Files: `docs/sales-links-recipe-options/brief.md` and `previews/` (new), `CLAUDE.md` (reading map). No app, test, rules or data change.

## Functions and events: the hotel's events, 13 December 2026

The owner chose F2 with three changes after the service council: front of house only staff see the events, Functions opens on 14 days, and the page is Functions and events with the events in one card across the top, labelled as events, not functions. A nightly step reads the venue's What's On page and each event page and keeps only each event's name, days, start time and a kind word (never a price or a description). Days come from the line under the title only and are never guessed; weekly offers skip Queensland's public holidays when the page says so. A failed night keeps the last good list and the card says when it was read. Today's team shows a word and a time under each event night.

Files: `scripts/events-core.mjs`, `scripts/nightly-events.mjs`, `scripts/events-check.mjs` (new), `scripts/venues.cjs` and `venues/leichhardt.json` (an optional `events` entry: page and skip list), `.github/workflows/nightly-learning.yml` (a step that never turns the night red), `.github/workflows/pr-tests.yml`, `firestore.rules` (`summary/events` also for functions only), `js/functions.js` (`evLoad()`, `evHTML()`, `evDay()`, `LK_FN.events()`, 14 days), `js/prep.js` (`tmEvWord()`, the strip, `bookApi()` gives `dayCache`), `js/app.js` (the Home tile's name), `css/app.css` (`.ev-*`, `.tm-ev`), `tests/fn-events.test.js` (new), `tests/fake/firebase-firestore.js`, `tests/safe-text.test.js`, `tests/design-patterns.test.js`, `tests/venues.test.js`, `tests/rules/access.test.mjs`, `tests/rules/client-shapes.test.mjs`, `docs/design-patterns.md`, `docs/firestore-usage.md`, `docs/events-options/brief.md`, `README.md`.

## A locked shared screen lets the next person in, 11 December 2026

A shared screen held "Bal, enter your PIN" for a cook who had gone home: Not me said only Bal's PIN finishes the held save. The owner chose two taps for anyone. The second Not me tap, or a second tap on another name on the shift card, lets every kind of held work go (a save on its way, refused, waiting for a new PIN, a cooling stage, typed words), never as the next person. What held a screen is counted once a lock (`pf.hold`, slots 0 to 7 in `holdNote()`), summed each night with the other speed counts and shown in Insights as Locked screens held for someone; the last 20 with detail stay on the device (`lk.prep.holdlog`, `LK_PREP.holdLog()`). No new read, write path or rule.

Files: `js/prep.js` (`heldHere()`, `heldMsg()`, `heldLine()`, `dropHeld()`, `lockHandOver()`, `shiftHandOver()`, `holdCause()`, `holdNote()`, `holdHTML()`, `changeArmed()`; `whoChange()` and `shiftTap()`; tickets keep their start time), `js/cooling.js` (`drop()`), `tests/fake/firebase-firestore.js` (`__fake.failHeld()`), `tests/lock-held-escape.test.js` (new), `tests/device-lock-handover.test.js`, `tests/prep-standards-lock.test.js`, `tests/wastage-review-recovery-lock.test.js`, `tests/usage.test.js`, `docs/device-sessions.md`, `docs/easy-to-break.md`, `docs/head-chef-decisions.md`, `CLAUDE.md`.

## The hotel's events in the kitchen book: council round 1, 10 December 2026

The owner asked for the hotel's What's On events in the kitchen book before any front of house work, mainly for rostering. The What's On page and its event pages read cleanly; the Ticketed Events page shows no gigs to anyone (its search answers "not found"). Round 1: Build smaller, 5 of 5: What's On only for now, where the chefs plan (Today's team), kitchen meaning first, a Hide the nightly read never undoes, the record in `summary/events`. Nothing built; the owner answers two questions, then round 2.

Files: `docs/events-options/brief.md`, `proposal.md`, `packet.md`, `today/` and `today.cjs` (new), `CLAUDE.md` (reading map). No app, test, rules or data change.

## Front of house side: council round 1, 10 December 2026

The owner asked whether front of house could get the kitchen's everyday tools in its own Firebase project, in one app: sections set by the venue manager, open and close lists, a manager to-do shared with the assistant managers, roster names, a privacy note, later requests, wastage and events. Round 1: Build smaller, 4 of 5 (the skeptic: not before the venue manager is asked). Four of five would pilot it at its own address from the venue copy, not one app. Nothing built; the owner talks to the venue manager and chooses.

Files: `docs/foh-side-options/brief.md`, `proposal.md`, `packet.md`, `today/` and `today.cjs` (new), `CLAUDE.md` (reading map). No app, test, rules or data change.

## Today's team: a 2 hour split and the usual break filled in, 9 December 2026

The head chef asked for the book to learn when most people go on a break and pre-set it, and for a 2 hour default. Chosen: the split is 2 hours on long days (`TM_SPLIT` 120), and when someone with no break is put on a service (Add staff, Add a service, Fill from the roster file) the kitchen's usual break for that weekday and service is filled in, unsaved. The nightly count learns it from the 8 weeks of plans it already reads: no new read. Quick check, the head chef chose the design.

Files: `js/prep.js` (`TM_SPLIT`, `tmBrDefault()` takes a wanted time, `tmBrPreset()`, `tmPresetWords()`, `tsClean()` reads `brk`, the three add paths and the roster summary), `js/analysis-core.js` (`teamBreaks()`), `scripts/analysis.mjs` (`teamsum/main` `brk`), `docs/team-break-times-options/brief.md` (new), `docs/prep-book.md`, `docs/head-chef-decisions.md`, `CLAUDE.md` (reading map). Tests: `tests/team-break-times.test.js` (new), `tests/analysis-core.test.js`, `tests/todays-team.test.js` and `tests/team-hours.test.js` (the 2 hour split), `tests/roster-import-ui.test.js` (the roster fill), `tests/proofs/team-break-times.proof.js` (new), `scripts/analysis-check.mjs`. Notes also: `README.md`, `docs/firestore-usage.md`.


## Cancelled functions: tonight's function first, and Clear for everyone, 9 December 2026

The head chef asked for cancelled functions to stop showing on the functions bar, or for someone in the kitchen (not Functions) to confirm a cancellation so it no longer shows as to be prepped or upcoming. Council: Build smaller, 5 of 5; A (a chef clears it for everyone) 45, B (each person says Got it) 29, C (time makes it quiet) 41. Chosen: C's order plus A's clear, by anyone in the kitchen. Tonight's function leads the band and the strip; a cancellation stays named and red, second, until someone taps Clear for everyone in its sheet, then it leaves every screen's band, strip, Home and Coming up; `#/fn` keeps it with who cleared it.

Files: `js/functions.js` (`cleared()`, `onBar()`, `liveFirst()`, the strip's `.fn-strip-x`, the name before the platters, `clearHTML()`, `setCleared()`, the sheet and card words), `js/fnedit.js` (a save keeps `seen`), `css/app.css` (the strip's second line), `firestore.rules` (`fnSeen()`, `seen` in `fnCheck()`), `docs/cancelled-fn-options/` (brief, evidence, previews), `docs/function-cancellation.md`, `docs/code-contracts.md`, `docs/firestore-usage.md`, `docs/easy-to-break.md`, `docs/head-chef-decisions.md`, `README.md`, `CLAUDE.md` (reading map). Tests: `tests/fn-cleared.test.js` (new), `tests/proofs/cancelled-fn-clear.proof.js` (new), `tests/prep-strip-place.test.js` and `tests/functions.test.js` (the new order), `tests/fake/firebase-firestore.js` (the clear, like the rules), `tests/rules/rules.test.mjs` (22 checks) and `tests/rules/client-shapes.test.mjs` (two rows).


## Proof with pictures for every change, 9 December 2026

The owner asked for proof, every time code changes, that what they wanted works, with pictures. A new skill and a line in `CLAUDE.md` make it a step of every change to the book: a proof file walks the request on the click-test stand-in, on the old book and the new one, and `npm run prove` builds one sheet of pictures side by side with every check, PASS or FAIL. The sheet is sent to the owner, never committed. Example: Sam adds a Prep line on a phone, 5 checks.

Files: `.claude/skills/prove-it/SKILL.md` (new), `docs/proof.md` (new), `tests/prove.js` (new), `tests/proofs/prep-add-line.proof.js` (new), `tests/lib.js` (`scale` in `L.open`, 1 unless set), `tests/package.json` (`npm run prove`), `.github/pull_request_template.md` (Proof), `CLAUDE.md` (step 2 and the reading map), `AGENTS.md`, `docs/testing.md`. Tests: the example proof, old and new; the click tests that use `L.open`, unchanged.


## KBSnap: easier setup, public holidays and a screen off all day, 9 December 2026

The owner asked what else KBSnap could do by itself, then for a council on finding the ODM by its numbers, copying the setup and public holidays, and a nudge that is not annoying when the screen was off all day. Round 1: Build smaller for finding the ODM (4 of 5), holidays (5 of 5) and the off day (4 of 5); copying the setup split, the owner's call. Round 2: A (set it once), B (the email) and C (Today's card); B led five of seven. Recommended: a mix of A's setup pick and holiday list, B's "Use this window from now on" and quiet email lines and C's Last 7 days row, keeping today's late email, nothing new on the kitchen screen. The owner chose the mix, to be built as 2.6, and no copying of settings.

Files: `docs/kbsnap-setup-ease-options/brief.md` and `previews/`, `docs/kbsnap.md` (link; the old "Now: version 2.2" heading), `CLAUDE.md` (reading map). Tests: none (notes only).


## Night close guide pictures: the close moves on by itself, 9 December 2026

The owner: update the guide's pictures for the step that opens by itself. `docs/guide-sheets/night-close-shots.cjs` now ticks every Pack down job and lets Cleaning open by itself (picture 3), ticks Cleaning so Wastage opens, taps Checked, nothing to add on Wastage so Orders opens (picture 5) and on Orders so Prep opens, and checks Prep so all five are done with Finish (picture 7). Each picture waits for the Recorded message to clear. The picture's typed line is cleared before Close, because a kept line holds the close on its step. [Night close](night-close.md).

Files: `docs/guide-sheets/night-close-shots.cjs`, `guides/night-close-3.png`, `-5.png`, `-7.png`, `docs/night-close.md`. Tests: `tests/night-close-guide.test.js` (unchanged, seven pictures).


## Records cleaning test after the 8th, 9 December 2026

The Live click tests after #1059 failed in `tests/cleaning-results.test.js`, on unchanged code too. Records lists one month at a time, and the test only moved its clock back to last month up to the 8th. Since 3 Dec it also opens a trimmed day 22 days back, which on the 9th fell in November and was not on the page. The clock now moves back up to the 22nd, so every day it opens is on one page. The book is unchanged. [Flaky tests](flaky-tests.md).

Files: `tests/cleaning-results.test.js`. Tests: the same file, which fails on the old window from the 9th to the 22nd of a month.

## KBSnap's other windows by finger, 8 December 2026

The owner asked to look at the other windows a finger can meet, such as The last 7 days. Round 1: Build smaller, 5 of 5: only The last 7 days needs designs; the question boxes, Check everything, setup and the small dialogs take small fixes from 2.5's pieces, with a check that every window fits at 150 %. Round 2: B 7.1, C 6.6, A 5.4. The recommended mix is the week beside the day with a Kitchen column, two-line day names, pictures 500 px wide, a plain reason on a late or not sent day, opening by the card. On two question boxes six of seven wanted the safe choice orange; the recommendation keeps orange for the main action (the 2.4 look) with Enter on the safe choice and the cost named. The owner chose the mix and the recommendations. All three 8 Dec designs are built as KBSnap 2.5 (kbsnap pull request #21, merged and published on 9 Dec 2026 with 2.4 inside it); each brief has a Built section with the measured sizes and the differences from its preview.

Files: `docs/kbsnap-other-windows-options/brief.md` and `previews/` (new), `docs/kbsnap.md`, `docs/head-chef-decisions.md`, `CLAUDE.md`.

## KBSnap tray icon by finger, 8 December 2026

The owner asked whether the tray icon should be made for touch too. Round 1: Build smaller, 5 of 5. Round 2: A and B tied (7.6), C 3.6; the recommended mix is A's finger-size card with a quiet Mark today closed row, B's morning Last night line in the email's own words, and Send today's email now only when late and a tap can help. Two quick taps give the card, never Settings. The owner chose the mix; for KBSnap 2.5.

Files: `docs/kbsnap-tray-touch-options/brief.md` and `previews/` (new), `docs/kbsnap.md`, `CLAUDE.md`.

## KBSnap Settings by finger, 8 December 2026

The owner asked whether KBSnap's Settings and More settings should be made for the touch kitchen screens. The service council said Build smaller (5 of 5), drew three designs, scored them with seven reviewers and recommends a mix: B's flow (status in the header, tap a time to pick it, Close and Save in a bar, Sign out in More settings) with full addresses, a named Undo and a line under each time. The owner chose the mix; to be built as KBSnap 2.5.

Files: `docs/kbsnap-touch-settings-options/brief.md` and `previews/` (new), `docs/kbsnap.md`, `CLAUDE.md`.

## KBSnap council: the dinner window and the whole app, 8 December 2026

The owner asked the service council about taking dinner pictures until Send by and sending the newest, then for a UI and UX review of the whole of KBSnap. Round 1 on the dinner window: Build smaller (keep both times, no early send on an empty pass, the newest picture wins, a fresh picture at shutdown). The whole-app review: 14 findings, the top ones that the tray, Settings and Today's card can show a green tick on a lost lunch or a broken sign-in, and that problem messages give no deadline ([brief](kbsnap-council-options/brief.md)). The owner held KBSnap pull request #20 and asked for the redesign first, with a reminder to log in before lunch: round 2 drew three designs and recommends a mix (previews in the brief's folder).

Files: `docs/kbsnap-council-options/brief.md` and `previews/` (new), `docs/kbsnap.md`, `CLAUDE.md`, `docs/session-map.md`. Tests: none (notes only).

## Night close moves on by itself, 8 December 2026

The owner: once every item in a step is ticked, move to the next (Pack down, Cleaning, Wastage, Orders, Prep). When the step the cook is on becomes Done on this screen, `autoNext()` waits for the tick (0.7 s) and opens the next step not done, then any earlier one left open. Not on opening, a book visit, mid-entry or mid-save, or after another tab was tapped; with all five done it stays on the step, with Finish. [Night close](night-close.md).

Files: `js/night-close.js` (`autoNext()`, `paintFacts()`), `js/prep.js` (`G_CLOSE` Cleaning words), `docs/night-close.md`, `docs/head-chef-decisions.md`. Tests: `tests/night-close-finish.test.js` (fails on the old code).

## Pack down and Cleaning in a chef's order, 8 December 2026

The owner asked for Pack down and the section cleaning jobs in the order a chef cleans down: food first, then top to bottom. He approved the order per section. `closeOrder` and `inCloseOrder()` in `js/cleaning-schedule.js`; `chefOrder()` in `js/cleaning.js` sorts Pack down groups, section groups and the chef's view by it; jobs not in it keep their places. No data changes. [Cleaning](cleaning-schedule.md#the-order-a-chef-cleans-down-in-8-december-2026).

Files: `js/cleaning-schedule.js`, `js/cleaning.js` (`chefOrder()`, `groups()`, `chefGroups()`, the Pack down reminder), `guides/night-close-1.png` and `-2.png` (taken again for the reminder), `js/app.js` (the two lazy files' versions), `js/prep.js` (`G_CLOSE` Pack down words), `docs/cleaning-schedule.md`, `docs/night-close.md`, `docs/head-chef-decisions.md`. Tests: `tests/cleaning-schedule.test.js`, `tests/cleaning-sections.test.js`, `tests/cleaning-chef-layout.test.js`.

## Night close guide pictures: any section, 8 December 2026

The owner asked for the guide's pictures to match. `docs/guide-sheets/night-close-shots.cjs` now takes Wastage (picture 4) and Prep (picture 6) with the open form, Pass picked, "any section" in its heading, and a seventh picture, the Prep step, for the Finish step (each step shows the picture with its number, the last one after that). Pictures 1, 2, 3 and 5 came out unchanged.

Files: `docs/guide-sheets/night-close-shots.cjs`, `guides/night-close-4.png`, `-6.png`, `-7.png` (new), `js/prep.js` (`G_CLOSE`: 7 pages), `docs/night-close.md`. Tests: `tests/night-close-guide.test.js` (seven pictures).

## Night close: Prep and Wastage for any section, line after line, 8 December 2026

The owner: staff could not enter prep for other sections in the close before their pack down was done. The close's Prep visit refused any section but the station's, and each saved line returned to the guide. Now the Prep and Wastage visits take any section (an empty box is never guessed), stay open after each line, and Close with nothing typed returns; two idle minutes still return. Wastage was added at the owner's ask the same day. Orders unchanged. No rules change. [Night close](night-close.md).

Files: `js/prep.js` (`nightBookCanSave()` prep and waste, `nightBookLabel()`, `wSheetDone()`, `addWaste()`, `G_CLOSE` words), `js/night-close.js` (`afterAcceptedSave()`, `armTrip()`, `lk:night-book-done`), `docs/night-close.md`, `docs/head-chef-decisions.md`, `README.md`. Tests: `tests/night-close-books.test.js`, `tests/night-close-prep-start.test.js`.

## Off today on Today's team, 8 December 2026

The owner asked for a way to mark a person who is sick that day and cannot be rostered, with every dependency handled. Council round 1: Build smaller. The owner chose a neutral "Off today" everywhere (no health word saved) and the Dishy fix in its own pull request (#1053). Round 2: B first for four, A first for three, C last for all seven. The owner chose every recommendation: B's Off today button and off line with A's "off all day" link, no Tap again, the staff line. Step 1 (no screen): every save keeps `off: [{ id, by, at, was, br }]` in `team/<day>`, one record builder for both Saves, the rule allows it ([brief](sick-day-options/brief.md)). Step 2, the same day at the owner's ask: Off today beside Add staff with the day's names, "Sick or off: off all day" after a Take off, one off line with Put back (services already over stay off), Add staff says who is no longer off, the roster summary names anyone left out, staff Home and Records name who is off. The list stays open after each name, so several people off are one tap each (owner, same day).

Files: `docs/sick-day-options/proposal.md`, `evidence-packet.md`, `brief.md`, `fixture.cjs`, `baseline-run.cjs`, `preview-run.cjs`, `mix-run.cjs`, `oneline-run.cjs`, `measured-*.txt`, `preview-prep.patch`, `preview-css.patch` (the preview, never merged), the screenshots; `CLAUDE.md` (reading map); step 1: `js/prep.js` (`tmHrsClean()`, `tmOffClean()`, `teamClean()`, `tmFrom()`, `tmOut()`, `tmOffCopy()`, `tmRecord()`, `tmOffStamped()`, `teamSaveNow()`, `tmRsSaveAll()`, `tmRsAdd()`, `tmUseLast()`, `tmAddShift()`, Clear this day), `firestore.rules` (`teamOk()`), `docs/prep-book.md`, `docs/head-chef-decisions.md`. Step 2: `js/prep.js` (`tmOffWhen()`, `tmOffList()`, `tmOffBy()`, `tmOffMark()`, `tmOffBack()`, `tmOffDayBtn()`, `tmOffLineHTML()`, `tmOffPickHTML()`, `tmUndoHTML()`, `tmPersonListHTML()`, `tmAssignHTML()`, `tmFocusToolbarHTML()`, `tm-off-pick`, `tm-off-day`, `tm-off-back`, Add staff, `tmRsAdd()` and the roster summary, `homeTeamHTML()`, `recTeam()`), `css/app.css` (`.tm-off-btn`, `.tm-off-pick`, `.tm-off-names`, `.tm-offline`, `.tm-off-k`, `.tm-off-one`, `.tm-off-back`, `.tm-off-day`, `.tm-home-off`), `docs/design-patterns.md` (Off for the day), `README.md`, `docs/sick-day-options/step2-run.cjs`. Tests: `tests/todays-team.test.js`, `tests/rules/rules.test.mjs`, `tests/rules/client-shapes.test.mjs`, `tests/safe-text.test.js`, `tests/design-patterns.test.js`.

## KBSnap home page and privacy policy, 6 December 2026

KBSnap 1.9 signs in with Google to send its report from the venue's own Gmail. Google publishes an app that asks to send email only with a public home page and privacy policy, or every sign-in expires after 7 days. The owner chose two plain pages on the book's site: `kbsnap/index.html` and `kbsnap/privacy.html`, styled like the book by `kbsnap/kbsnap.css`. They load only the book's fonts and icon, are not in the saved shell, and the book never links to them ([note](kbsnap.md)).

Files: `kbsnap/index.html`, `kbsnap/privacy.html`, `docs/kbsnap.md`, `docs/session-map.md`, `CLAUDE.md` (the KBSnap row). Tests: none, two static pages with no script.

## KBSnap 1.8 can be handed out: dinner waits for an empty pass, 6 December 2026

1.8 waits for the dockets to clear before the dinner picture (21:10, every 2 minutes, last call 21:30), crops to the box even with dockets beside it, and asks for the screen to be left on during the wait ([note](kbsnap.md)). 1.7 stays listed until the kitchen PC has 1.8.

Files: `scripts/kbsnap-file.mjs` (lists 1.8 beside 1.7), `docs/kbsnap.md`, `docs/session-map.md`. Tests: on the Windows machine in the private `kbsnap` repository, on the 5 Dec pictures.

## Roster file: a late close past midnight reads, 6 December 2026

The head chef's roster for the week of 7 December was refused whole because two people close at 00:30. A finish before the start, by 06:00, is now the next morning: the shift stays on its own day, each service's part stops at that service's end, and the whole roster time keeps its real finish (00:30 as 1470). Today's team shows it as "10:00 to 00:30". Anything else that ends before it starts is still refused. No rules change. [Brief](roster-import-options/brief.md#fix-a-late-close-past-midnight-6-dec-2026).

Files: `js/roster-import.js` (the reader), `js/prep.js` (`tmHHMM()` reads past midnight as the next morning, `teamClean()` keeps a late finish, the reader loads as `?v=5`), `docs/roster-import-options/brief.md`. Tests: `tests/roster-import.test.js`, `tests/roster-import-ui.test.js`, `tests/roster-fixture.js`.

## Amounts: one of a counted unit in the singular, 6 December 2026

The owner saw "1 packs" in the day's ingredients on Functions. `LK_AMT.say()` in `js/amounts.js` now says exactly one of a counted unit in the singular ("1 pack", "1 piece", "1 loaf"). Only the words shown change: `key()` and `parse()` still give the plural unit, so saved lines, hidden Orders suggestions and groups are as before. Shown wherever the book adds amounts up: the day's ingredients, Orders' function needs, the recipe multiplier. Not the supplier order quantities, which build their own words (`js/supplier-sales-core.js`).

Files: `js/amounts.js`. Tests: `tests/amounts.test.js` (the new check fails on the old helper).

## Functions: Print prep sheet opens with a day page, 6 December 2026

The owner asked that the prep sheet print as neatly as the run sheets, keep the platter tiles, and that the rule be written down. Quick check (Build), no new button. Print prep sheet prints a portrait day page in the run sheet look (each function a tile, then the platters to make added up), then the landscape platter tiles as before. The day's ingredients on paper were tried and left off. The rule for any later print: [printing](function-printing.md#anything-a-chef-prints-6-dec-2026), `docs/design-patterns.md` (A printed sheet), the council skill.

Files: `js/functions.js` (`printPrepSheet()` the day page, `printPrepTiles()` the tiles), `css/app.css` (`.fn-paper-prep`, `.fn-paper-fns`, `.fn-paper-fn`; the tiles' landscape page set on `.fn-prep-paper`), `docs/function-printing.md`, `docs/design-patterns.md`, `docs/code-contracts.md`, `docs/head-chef-decisions.md`, `docs/fn-day-summary-options/brief.md`, `.claude/skills/service-council/SKILL.md`, `README.md`. Tests: `tests/function-prep-print.test.js`, `tests/design-patterns.test.js`.

## Functions: each day a card, and the day's ingredients, 6 December 2026

The owner asked for a button beside each day on Functions with the whole day's prep, and a card around each day's functions. Service council round 1: Build smaller (5 of 5): no new button, the day's To make for the day box opens instead, and the overnight count fixed first (#1038, booking day everywhere). Round 2: A first for all seven; the owner chose the recommended mix ([brief](fn-day-summary-options/brief.md)). Each day on `#/fn` is a card (a 2 px edge on a phone, a light edge from 768 px), Today too. Its box links each platter to its card, says a platter with no card in words, and opens to the day's ingredients added up by `M.platterNeeds()`, grouped as Orders groups them, amount first, "Amount to come" where the card does not say.

Files: `js/functions.js` (`dayBoxHTML()`, `dayNeeds()`, `dayAmt()`, `DAYP`, the `day-prep` tap), `js/prep.js` (`LK_PREP.dupKey`), `css/app.css` (`.fn-daycard`, `.fn-dp-*`), `docs/fn-day-summary-options/` (proposal, packet, brief, designs, previews, `study.cjs`), `docs/head-chef-decisions.md`, `docs/prep-book.md`, `docs/code-contracts.md`, `README.md`, `CLAUDE.md`. Tests: `tests/function-day-prep.test.js` (new), `tests/design-patterns.test.js`.

## KBSnap: only 1.7 can be handed out, 5 December 2026

1.7 is live at Leichhardt (Publish rules run 47454841864, the kitchen PC on 1.7). 1.4, 1.5 and 1.6 came off the publisher's list, so a Publish rules run with an older build in the secret now fails instead of handing it out.

Files: `scripts/kbsnap-file.mjs` (`KNOWN_BUILDS`: 1.7 only), `docs/kbsnap.md`, `docs/session-map.md`.

## Tap your name: a chef's kept work opens their PIN, 5 December 2026

A shared screen showed Tap your name with one chef on it, and said a sous chef's work was kept and they type their PIN. The sous chef was not on the card, every name refused while the work waited, and Someone else? refused too, so nobody could get in. Now, when work waits for a chef or for someone not on the card with a pass, the lock shows that person's own PIN card instead of the names. Files: `js/prep.js` (`shiftCardOn()`, `shiftCardHTML()`), `tests/shift-pass.test.js` (a sous chef's line held, his name off the card: his PIN card shows and the line saves as him; fails on the old code), `docs/device-sessions.md`.

## Dishy on a section left empty, 8 December 2026

A Save picks Dishy again for a service whose Dishy section has nobody on it any more, and says why. Found by the Off today council. Files: `js/prep.js` (`tmDishyGone()`, `tmDishyOpen()`, `tmDishyFill()`, `tmDishyUndo()`, the Take off and Dishy line words), `tests/todays-team.test.js`, `docs/dishy-fair-options/brief.md` (A section left empty), `README.md`.

## Dishy picked fairly, by itself, 6 December 2026

The head chef asked for Dishy to be random and fair, not the same person again before everyone else has done dishes. Round 1 of the council: Build (3 of 5), Build smaller (2 of 5). The head chef chose no button: a Save fills each service left Not set with the section whose person has waited longest, from the nightly count plus the saved days after it, and says who and why ([brief](dishy-fair-options/brief.md)).

Files: `docs/dishy-fair-options/proposal.md`, `brief.md`, `js/analysis-core.js` (`teamDishy()`), `scripts/analysis.mjs` (`teamsum/main.dishy`), `js/prep.js` (`tsClean()`, `tmDishySecs()`, `tmDishyOpen()`, `tmSeed()`, `tmDishyAt()`, `tmDishyLoad()`, `tmDishyFill()`, `teamSave()` and `teamSaveNow()`, `tmRsSaveAll()`, `tmUseLast()`), `docs/prep-book.md`, `docs/firestore-usage.md`, `docs/head-chef-decisions.md`, `README.md`, `CLAUDE.md` (reading map). Tests: `tests/analysis-core.test.js`, `tests/todays-team.test.js`, `tests/team-grid.test.js`, `tests/roster-import-ui.test.js`.

## Dishy on Today's team: the council's designs, 5 December 2026

The head chef asked for one section per service to also do the dishes ("Dishy"), shown on Today's team and the cook's Home. Round 1: Build smaller (5 of 5), Cleaning and the Dashboard left for later. Round 2: three designs drawn into the real page and scored by seven reviewers (B first for all seven); recommended mix M, B's pickers on a plain line above the services head plus A's Home sub-line. The head chef chose M. Step 1: every save keeps a day's Dishy and the rule allows it; nothing on screen yet. Step 2: the Dishy line above the services line, its warning words, Same as last <weekday>, and "and Dishy at Dinner" on the cook's Home. Step 3: Cleaning gives today's Night KP jobs to the last service's Dishy section, and the Dashboard's Inbox says when Dishy is not set ([brief](dishy-options/brief.md#build)).

Files: `docs/dishy-options/proposal.md`, `brief.md`, `designs.md`, `preview.js` (draws the designs in the click-test stand-in), `js/prep.js` (`tmDishyClean()`, `teamClean()`, `tmFrom()`, `tmOut()`, `teamSave()`, `tmRsSaveAll()`, clear the day; step 2: `tmDishyHTML()`, `teamField` tm-dishy, Take off, `tmUseLast`, `homeDishyWords()`; step 3: `cleaningDishy()`, `dishyNeed()`), `js/cleaning.js` (`dishyNow()`, `dishyJob()`, `dishyGroups()`), `js/admin-dashboard.js` (the Inbox row), `docs/cleaning-schedule.md`, `css/app.css`, `docs/design-patterns.md`, `firestore.rules` (team), `docs/head-chef-decisions.md`, `docs/session-map.md`, `CLAUDE.md` (reading map). Tests: `tests/todays-team.test.js`, `tests/design-patterns.test.js`, `tests/safe-text.test.js`, `tests/cleaning-sections.test.js`, `tests/admin-dashboard.test.js`, `tests/rules/rules.test.mjs`, `tests/rules/client-shapes.test.mjs`.

## KBSnap 1.7 reads a box of zeros, 5 December 2026

The 1.6 check on the kitchen PC read text for the first time but no numbers: before service they are all 0, Windows reads 0 as O, and the saved picture stopped at the E column. 1.7 reads a lone O right of the labels as 0 and grows the box past the number columns ([note](kbsnap.md)). Checked on a Windows machine on seven pictures, all right.

Files: `scripts/kbsnap-file.mjs` (lists 1.7), `docs/kbsnap.md`, `docs/session-map.md`. Tests: the secret halves unpacked by hand; the app's own checks (66 schedule, 52 reading, 12 fold) run outside the repo with its source.

## Night close, step by step, 4 December 2026

Changed in a fifth guide that comes with the book, Night close, step by step (Opening and closing): seven steps from the close opening to Finish section close, each with a picture of the section screen on a phone. The pictures are the book's own screens with made-up data (the real Grill pack down jobs, a made-up cook), taken by `docs/guide-sheets/night-close-shots.cjs`; run it again when the close's screens change. No reads, on no recipe card, nothing new on the close itself.

Files: `js/prep.js` (`G_CLOSE`, `NC_DIM`; `gPagesFor()` serves a bundled guide's `urls`, so the smoke sheets use the same path), `guides/night-close-1.png` to `-6.png` (new, 780 x 1688, about 100 kB each, loaded only when the guide opens, not in the saved shell), `docs/guide-sheets/night-close-shots.cjs` (new), `docs/prep-book.md` (Guides), `docs/night-close.md`, `README.md`. Tests: `tests/night-close-guide.test.js` (new), `tests/guides.test.js` and `tests/admin-bundled-guides.test.js` (one more bundled guide).

## KBSnap 1.6 reads the numbers, tested on Windows, 4 December 2026

KBSnap 1.6 joins 1.5 with a reading built against Windows' own text recognition, numbers placed by column, several reads with a vote and a single-number close-up for anything missed ([note](kbsnap.md)). Checked on a Windows machine in GitHub Actions on six pictures from the 1, 3 and 4 Dec emails: all right (1.3's way missed two).

Files: `scripts/kbsnap-file.mjs` (lists 1.6 beside 1.4 and 1.5), `docs/kbsnap.md`, `docs/session-map.md`. Tests: the new secret halves unpacked by hand against the new list; the app's own checks (66 schedule, 45 reading, 12 fold) run outside the repo with its source.

## Heat up mashed potatoes on the iCombi, 4 December 2026

Changed in a fourth guide that comes with the book, Heat up mashed potatoes on the iCombi (Equipment): steam bake, 160 °C, 70% steam, 6 min, in a flat 1/1 gastro bain. It links to the Potato Mash card. The Potato Mash method and the Lamb Rissoles and Vegan Rissoles lines now say the same setting instead of steam off for 20 min.

Files: `js/prep.js` (`G_MASH`, `heatMashHTML()`), `js/data.js` (`mash`, `lamb-rissoles`, `vegan-rissoles`), `tests/heat-mash-guide.test.js` (new), `tests/guides.test.js` and `tests/admin-bundled-guides.test.js` (one more bundled guide), `docs/prep-book.md` (Guides).

## Holiday orders, step 2b: the calendar fill, 3 December 2026

Changed in the Holiday box opens a calendar from the Monday a week before the holiday to the Sunday after it, instead of guessing a first line. Each tap moves a day on: an ordinary day or a public holiday to a holiday order and back; a usual order day to a holiday order, then off, then usual again. Simon George's Christmas notice is four taps. The calendar draws from the lines below it; Save refuses Changed with no day yet.

Files: `js/prep.js` (`holCalDays()`, `holCalUsual()`, `holCalHTML()`, `holStD()`, `S.holChg`, the `hol-day` tap, `holAdd()` takes a day and that weekday's usual time), `css/app.css` (`.hol-cal*`), `docs/design-patterns.md` (A month of days to tap), `docs/code-contracts.md`, `docs/open-work.md`, `docs/holiday-orders-options/brief.md`. Tests: `tests/holiday-question.test.js` (the calendar, 58 checks), `tests/design-patterns.test.js` (the new classes).

## Tutorial videos in step with the renamed admin, 3 December 2026

Five videos and their written guides said old names after the admin rooms were rebuilt and staff requests moved onto the supplier rows. The storyboards now say what is on screen (Admin: Home; Admin: Reports with its new tab names; Admin: Team, Prep and Kitchen setup; the chef panel; Supplier order), all five were filmed again in both cuts (version 1.1) with new moving previews, and the guides were made again from the storyboards. A new test stops the guides drifting from the storyboards again.

Files: `scripts/tutorials/storyboards/admin-today.mjs`, `admin-reports.mjs`, `admin-kitchen.mjs`, `chef-panel.mjs`; `scripts/tutorials/catalogue.mjs` (`build()` and `current()` for the test, the write only when run); `js/tutorials.js` (made); `guides/videos/` (the five videos' previews); `js/prep.js` (`GV_PV` 2); `docs/tutorial-videos.md`. Tests: `tests/tutorial-catalogue.test.js` (new, no browser: 6 failed of 128 on `main`, 0 now), `tests/guide-videos.test.js` (`?v=2`).

## Every section and every supplier in one spreadsheet, 3 December 2026

Use a spreadsheet takes one file for every section's prep minimums, and one for every supplier's items and pars, with a Section or Supplier column first. Each part goes through the same reader and rules as one section's or one supplier's file. Quick check in the pull request; owner's go-ahead 3 Dec 2026.

Files: `js/sheet.js` (`split()`, `remap()`, `csvText()`; `cells()` takes a row limit), `js/prep-standards.js` (`loadAll()`, `sheetDownAll()`, `sheetFileAll()`, `sheetRowHTML()`; a saved row goes to its own section), `js/suppliers.js` (`sheetFileAll()`, `sheetSaveAll()`, `sheetApply()` split out of `sheetSave()`, `sheetRowHTML()`, `sheet-down-all`), `docs/prep-standards.md`, `docs/supplier-workspace.md`, `docs/chef-first.md`, `docs/firestore-usage.md`. Tests: `tests/sheet.test.js` (split), `tests/prep-standards-sheet.test.js` and `tests/supplier-sheet.test.js` (every section, every supplier).

## Transfers: Mark all returned, 3 December 2026

A loan card with two or more items out has Mark all 2 returned: one tap, one write, each item with who and when, and one Undo for all. Quick check in the pull request; owner's go-ahead 3 Dec 2026. [Transfers](transfer-returns.md#mark-all-returned-3-december-2026).

Files: `js/prep.js` (`xOps()` split out of `xWrite()`, `returnXferAll()`, `xAllHTML()`, `tr-return-all` in `GUEST_WRITES` and `trClick()`), `css/app.css` (`.tr-all`, `.tr-ret-all`), `docs/transfer-returns.md`. Tests: `tests/transfer-return-all.test.js` (new), `tests/rules/client-shapes.test.mjs` (one row).

## Same as... for a staff request no item matches, 3 December 2026

Supplier order: under "Staff requests not on this list", the head chef taps "Eggs is on this list as...", picks the item in place, and Eggs is saved as one of that item's other names. The request moves onto that row, with Undo. Before, the only way was Manage catalogue, the item, More item details. Quick check in the pull request; owner's go-ahead 3 Dec 2026.

Files: `js/suppliers.js` (`sameAsOffered()`, `samePickHTML()`, `sameDoneHTML()`, `sameLink()`, `same-as`, `same-pick`, `same-cancel`, `same-undo`, the `sameQ` search), `css/app.css` (`.su-same-*`), `docs/supplier-workspace.md`, `docs/chef-first.md`. Tests: `tests/supplier-request-rows.test.js` (Same as..., sous chef, 390 px).

## Holiday orders, step 2a: the question on Home and the supplier states, 3 December 2026

The question on Home (head chef only, own device, Home only, 14:00 to 16:00, once a day, from 21 days before a Queensland holiday period, while any supplier is Waiting for a notice) and Waiting for a notice, Same as usual and Changed per supplier in the Holiday box, kept as `config/main.cutHols._ask`. A delivery on a public holiday is marked, never refused. The Queensland list is worked out by rule in a new lazy file, pinned to the government's 2026 to 2028 dates. The calendar fill is step 2b.

Files: `js/qld-holidays.js` (new, lazy: `LK_QLD.year()`, `on()`, `periods()`, `daysText()`), `js/prep.js` (`holAskOf()`, `holAskSaved()`, `qldNeed()`, `holPeriod()`, `holStatus()`, `holStHTML()`, `holPhText()`, `holAdd()`, `holDrop()`, `holRepaint()`, `hq*` for the question; `adminOpen('cutoffs:holiday-orders')`), `css/app.css` (`.hol-per`, `.hol-st`, `.hol-ph`, `.hqp-*`), `tests/lib.js` (`lk.holq.off` on every test phone, `o.holq`), `README.md`, `CLAUDE.md`, `docs/code-contracts.md`, `docs/open-work.md`, `docs/holiday-orders-options/brief.md`. Tests: `tests/qld-holidays.test.js` (new, 18 checks), `tests/holiday-question.test.js` (new, 40 checks; the Changed line and the answer kept over a box save fail on the first version), `tests/holiday-orders.test.js` (Add starts a week before the holiday), `tests/rules/client-shapes.test.mjs` (the answer's write), `tests/rules/owner-saves.test.mjs` (an older copy's merge keeps the states, on real Firestore).

## Night close Wastage after a failed read, 3 December 2026

A cook could not reach Wastage during the night close. On a station screen the tab bar is off while the close is open, so the Wastage step's Log wastage is the way in, and it went whenever the book's read failed (weak Wi-Fi, or the close's own record not read). The step now keeps its add button when the read fails: `nightBookCanAdd()` in `js/prep.js` makes the same checks as opening the form, none of them the read. Only the mark still waits. Files: `js/prep.js`, `js/night-close.js`, `docs/night-close.md`. Tests: `tests/night-close-look.test.js` (both failures; fails on the old code).

## Holiday orders rules guard, 3 December 2026

The head chef said yes to the guard: once `config/main.cutHols` is stored, the admin update rule refuses a write without it (beside the night close pause guard), so an older copy's full settings save cannot wipe the holiday orders. Stricter: published after the code that keeps it (#1013, live).

Files: `firestore.rules`, `tests/rules/client-shapes.test.mjs` (a delete of cutHols is refused for everyone; the full saveConfig() rows carry it), `docs/code-contracts.md`, `docs/head-chef-decisions.md`, `docs/holiday-orders-options/brief.md`.

## Holiday orders, step 1, 3 December 2026

After round 2 the owner chose the recommended mix (`docs/holiday-orders-options/brief.md`). A Holiday box on Order cut-offs keeps each supplier's holiday order days (order by, time, delivery) in `config/main.cutHols`, with its own Save; every reminder, list, Home row, Dashboard week and push follows the dated orders, the usual orders between go off, and the usual days come back after the last holiday delivery. Step 2 (the calendar, the Home question, the statuses) is to come.

Files: `js/cutoffs.js` (`cleanHols()`, `holSpan()`, `holOff()`, `onDay()`, `offDay()`), `js/prep.js` (`cutHols()`, `cutAtDay()`, `cutHolW()`, `cutHolHTML()`, `hol*` for the Holiday box, `saveConfig()` keeps `cutHols`), `css/app.css` (`.hol-*`, `.cut-hol`), `scripts/cutoff-push.mjs`, `README.md`, `CLAUDE.md`, `docs/code-contracts.md`, `docs/head-chef-decisions.md`, `docs/holiday-orders-options/`. Tests: `tests/holiday-orders.test.js` (new, 46 checks; the mid-holiday save fails on the first version), `scripts/emulator-check.mjs` (the push job), `tests/rules/client-shapes.test.mjs` (the admin write).

## Staff requests on the supplier rows, 3 December 2026

After the service council the owner agreed to every recommendation (R, `docs/supplier-requests-options/brief.md`). Opening a supplier reads today's staff requests once; a matched row says what was asked, who and when, with a 44 px Use for one request in the order unit (hidden once the item has a newer order); requests that match nothing are named below the list; a failed read is one line with Try again; after Record one line says what was ordered against what was asked. The Staff requests chip and strip go. Nothing ticks Orders.

Files: `js/suppliers.js` (`requestsFailHTML()`, `unmatchedHTML()`, `askedHTML()`, `askedUse()`, `askUse()`, `recordedAskedHTML()`, read on open), `css/app.css` (`.su-asked-line`, `.su-ask-use`, `.su-unmatched`, `.su-asked-after`, a filled To order box), `scripts/tutorials/storyboards/supplier-order.mjs`, `README.md`, `docs/supplier-workspace.md`, `docs/firestore-usage.md`, `docs/session-map.md`. Tests: `tests/supplier-request-rows.test.js` (new, 29 checks; fails on the old code), `tests/supplier-rows.test.js`, `tests/supplier-workspace.test.js`.

## Drinks run takes the plan too, 3 December 2026

The drinks run counted only the people who had opened the book today. Now it also has anyone on today's saved plan for a shift that is on now, starts within the hour or has no hours, without a tick (the smart book audit's S20). It only adds people ([note](drinks-notebook.md#on-the-run-from-the-plan-3-december-2026)).

Files: `js/prep.js` (`dkPlanned()`, `dkOn()`), `docs/drinks-notebook.md`, `docs/prep-book.md`, `docs/session-map.md`. Tests: `tests/drinks-plan.test.js` (new, 14 checks; 6 fail on the old code).

## Staff requests on the supplier order, council study, 3 December 2026

The owner asked to automate hand work; the smart book audit's C7 (Record never ticks matched staff requests) and C8 (the asked amount is never on the row) went to a full service council. Round 1: Build smaller, 5 of 5 (the amount on the row with Use; no bulk tick). Round 2: a frame, designs A, B and C as previews and seven scorers: B first for 6 of 7, C's ticks rejected by all. The lead's synthesis R (read on open, unmatched named, no count after Record, no ticks) is drawn for the head chef, who decides ([brief](supplier-requests-options/brief.md)). Nothing in the app changed.

Files: `docs/supplier-requests-options/` (brief, round 1 packet and reviews, round 2 reviews, shots, previews and `preview/designs.cjs`), `docs/chef-first.md` (one row), `CLAUDE.md` (Suppliers row), `docs/session-map.md`.

## Admin rooms rebuilt, 3 December 2026

The head chef chose the council's mix: five rooms, Home (Inbox, How we're going, Kitchen mail, Shift pings), Reports, Team (Staff and roles, Today's team, Meeting minutes), Prep (Prep minimums, Guides, Match item names with Saved matches, Spelling fixes) and Kitchen setup (Kitchen settings, Order deadlines, Suppliers and pars, Kitchen PIN and backup). Every page has a kitchen name and one line under the room's name saying what it is for. Nothing is pinned above the rooms. Kitchen settings no longer repeats its own tabs. Settings and Find take room names from the panel's list, and Find still knows the old names. Page ids are unchanged. [Brief](admin-charts-rooms-options/brief.md).

Files: `js/prep.js` (`A_GROUPS`, `A_TAB_NAMES`, `A_TAB_NOTES`, `A_TAB_WAS`, `adminWhere()`, the rail, Kitchen settings rows, `C_GROUPS`), `js/app.js` (`stWhere()`), `js/admin-intelligence.js`, `js/admin-dashboard.js`, `js/prep-standards.js` (`pageNote`), `css/app.css`. Tests: `admin-nav` (rooms, cheap first pages, one room per page), and the admin, chef panel, Settings and Kitchen settings tests renamed.

## Book file changed clears itself after a fold, 3 December 2026

A recipe folded into `js/data.js` was still marked Book file changed on the recipe list, so the head chef had to tap Go back to the book file's copy on each one. Now the list marks a recipe only when the head chef's copy still differs from the newer file (`LK_RX.sameAsFile()` in `js/overlay.js`, the fold's own rule for book drawings).

Files: `js/overlay.js`, `js/manage.js`, `docs/prep-book.md`, `docs/recipe-fold.md`, `scripts/recipe-fold-pr.sh` (the fold's pull request text), `docs/session-map.md`. Tests: `tests/fold-flag.test.js` (new, 12 checks, a real fold included), `tests/manage.test.js` (Needs a look counts only the recipe that differs).

## The three steak sauces on Maggi Supreme, 13 December 2026

The owner asked for the peppercorn, Diane and mushroom sauces at 12 L on Maggi Classic GF Supreme, with the current amounts kept (`docs/head-chef-decisions.md`, 13 Dec). The powder line names Maggi; the slurry is 6 L of cold water, from Maggi's pack (half the water) and Nestle Professional's own sauce recipe (500 ml for every 120 g); the method pours it into the boiling pot, back to the boil, simmer 3 minutes. Diane's pot water goes from 8 L to 3 L, so its total water stays 9 L. The head chef's book copies still win on the phones until Go back to the book file's copy is tapped on each card.

Files: `js/data.js`, `docs/head-chef-decisions.md`, `docs/session-map.md`. Tests: `tests/recipes.test.js` (Maggi and the 6 L slurry on all three; the 1 L cards fail them), `tests/proofs/sauce-maggi.proof.js`.

## Every sauce has the same slurry, 13 December 2026

The fold had made the mushroom sauce a 5 L card. The owner asked for the old 12 L card back and the same slurry on every sauce: the powder whisked into 1 L of cold water (`docs/head-chef-decisions.md`, 13 Dec). Mushroom: the old card, with the head chef's Milk line and finished mark kept. Diane: 400 ml becomes 1 L. Gravy and red wine jus: 1 L of the batch water is the slurry, totals unchanged. Peppercorn already said 1 L. The head chef's book copies still win on the phones until Go back to the book file's copy is tapped on each card.

Files: `js/data.js`, `docs/head-chef-decisions.md`, `docs/session-map.md`. Tests: `tests/recipes.test.js` (the 12 L mushroom card, the 1 L slurry on each sauce; the old cards fail them), `tests/compose-read.js` (Button mushrooms), `tests/proofs/sauce-slurry.proof.js`, `tests/proofs/diane-sauce.proof.js` (1 L now).

## The Diane sauce adds up, 13 December 2026

The folded Diane card said 5 L with about 24 L of amounts, and two slurry amounts. The owner chose 12 L with the amounts halved and a 400 ml slurry (`docs/head-chef-decisions.md`, 13 Dec). The head chef's book copy still wins on the phones until Go back to the book file's copy is tapped on the card.

Files: `js/data.js`, `docs/head-chef-decisions.md`, `docs/session-map.md`. Tests: `tests/recipes.test.js` (the batch, the halved amounts, the slurry in both places; the old card fails them), `tests/proofs/diane-sauce.proof.js`.

## The first fold merged: the head chef's copies, woven, 13 December 2026

Draft #1074 (the Fold recipes workflow's) broke confirmed tests because the head chef's copies changed amounts and dishes the tests named. The owner chose the head chef's copies everywhere, with newer file-only bits woven in (`docs/head-chef-decisions.md`, 13 Dec). Woven: the 4 Dec mash heating steps on Lamb and Vegan Rissoles, the Bacon and Sweet chilli Pass labels' ingredient links, the Pub Caesar's dressing line linked to its card. Feast of the Feather and the Yorkshire pudding keep the file's confirmed method (their book copies were older drafts), with the head chef's amounts. The six new cards are numbered 144 to 149 (130 to 135 were taken). The tests follow the cards: 12 party pies an Aussie platter, 13 whole garlic breads, the 5 L mushroom and Diane sauces, croutons on the Caesar, Chantilly cream on the sticky date, the Beast Burger under Specials, 29 folded lines not checked yet.

Files: `js/data.js`, `docs/head-chef-decisions.md`, `docs/session-map.md`. Tests: `tests/allergen-check.test.js`, `tests/beast-burger.test.js`, `tests/feast-of-the-feather.test.js` (now under Specials), `tests/compose-read.js`, `tests/fn-order-needs.test.js` (a book copy keeps the handful check), `tests/fn-prep-feed.test.js` (60 party pies for 5 platters), `tests/plating-check.js` (a dish with no plate drawing is not measured), `tests/recipes.test.js`, `tests/smart.test.js`.

## Fold keeps the file's allergen marks, 12 December 2026

The fold in draft #1074 wrote the head chef's copies into `js/data.js` as they stood, and copies made before 19 Nov had dropped allergen marks the file had (milk on mash, gluten on fettuccine and spaghetti, egg on aioli). The head chef chose to keep the marks. Now a line in the copy with no allergens and no No allergens takes the marks of the line with the same name (a Pass label: the same label) in the same recipe in the file; a line the copy marked itself, a line the file has not marked and a new line are left alone. A copy that differs from the file only by those marks is not folded. The report lists the recipes. `docs/recipe-fold.md`.

Files: `scripts/fold-recipes.mjs`, `docs/recipe-fold.md`, `docs/session-map.md`, `docs/head-chef-decisions.md`. Tests: `tests/fold-recipes.test.js` (9 new checks; the old code fails 5 of them).

## Fold finds recipes written in quoted style, 12 December 2026

The first fold after the backup came back (12 Dec) stopped with "Could not find the block for house-bbq-sauce": four smoker batches in `js/data.js` are written in quoted style (`"id": "..."`), and the fold only looked for `id: '...'`. It now finds both.

Files: `scripts/fold-recipes.mjs`, `docs/recipe-fold.md`, `docs/session-map.md`. Tests: `tests/fold-recipes.test.js` (3 new checks; the old code fails them).

## Fold recipes each night, 3 December 2026

Folding the head chef's recipe changes back into `js/data.js` was done by hand and last done on 29 Oct 2026. The Fold recipes workflow now does it at 04:40 from last night's backup (no reads) and keeps one draft pull request up to date for the owner to check ([note](recipe-fold.md)).

Files: `.github/workflows/recipe-fold.yml` (new), `scripts/recipe-fold-pr.sh` (new), `docs/recipe-fold.md` (new), `CLAUDE.md`, `README.md`, `docs/open-work.md`, `docs/prep-book.md`, `docs/session-map.md`. Tests: `tests/recipe-fold-pr.test.js` (new, 20 checks), `tests/venues.test.js` (covers the new job).

## Before service: not on today's prep first, 3 December 2026

Before service lists the minimums with no open line today first, then the ones already open, each part A to Z, so a cook adds what is missing from the top (the smart book audit's C3). Quick check in [the note](prep-standards.md#not-on-todays-prep-first-3-december-2026): a filter was measured and dropped for costing a row on a phone.

Files: `js/prep-standards.js`, `docs/prep-standards.md`, `docs/session-map.md`. Tests: `tests/prep-before-service-missing.test.js` (new, 25 checks; 8 fail on the old code).

## Admin charts and rooms study, 3 December 2026

The head chef found Insights' "Lines each day" bar graph unclear and asked for a regroup of the admin rooms and Settings. Chart options A, B and C (B, take it away, recommended) and round 1 of the service council on the rooms (Build smaller, 5 of 5): [brief](admin-charts-rooms-options/brief.md). Nothing in the app changed.

Files: `docs/admin-charts-rooms-options/` (brief, proposal, packet, charts.html, previews).

## KBSnap 1.5 opens folded stats, 4 December 2026

At lunch on 4 Dec 2026 the ODM's stats were folded away by accident, so no numbers. 1.5 finds the ODM's white "<" under ONLINE in its picture and taps it once when the stats are missing, never when they are open, then reads a fresh picture; one tap every 10 minutes at most, none for the day after one that did not work ([note](kbsnap.md)). It also carries 1.4's reading fix. The publisher lists 1.5 beside 1.4 and drops 1.3.

Files: `scripts/kbsnap-file.mjs`, `docs/kbsnap.md`, `docs/session-map.md`. Tests: KBSnap's own checks pass (66 schedule, 36 parser, 12 new button checks on the real folded and open pictures); the tap can only be tested by Check everything on the kitchen PC.

## KBSnap 1.4 reads the numbers on Windows, 4 December 2026

KBSnap 1.3 still read no numbers on the kitchen PC ("Windows answered in an unknown way", 4 Dec 2026). The cause in 1.2 and 1.3 was the wait for each Windows step: it looked for the step's status on the answer's own type, where Windows shows nothing. 1.4 reads it from the Windows interfaces, falls back to Microsoft's AsTask helper, and names what each found if both fail ([note](kbsnap.md)). The publisher lists 1.4 beside 1.3 and drops 1.2, which no secret holds.

Files: `scripts/kbsnap-file.mjs`, `docs/kbsnap.md`, `docs/session-map.md`. Tests: KBSnap's own 102 checks pass; the Windows reading can only be tested by Check everything on the kitchen PC.

## KBSnap 1.3 reads the numbers from memory, 3 December 2026

On its first day (3 Dec 2026) KBSnap 1.2 sent the pictures and the email but could not read the numbers ("Windows could not open the screenshot to read it"); the nightly check read them from the pictures. 1.3 reads from memory, falls back to a long-path file in its own folder, and puts Windows' own reason in the email ([note](kbsnap.md)). The publisher lists 1.3 beside 1.2 until the secrets hold 1.3.

Files: `scripts/kbsnap-file.mjs`, `docs/kbsnap.md`, `docs/session-map.md`. Tests: the 1.3 secret value unpacks by hand; KBSnap's own 102 checks pass.

## KitchenSnap dropped, 3 December 2026

KBSnap 1.2 is live at Leichhardt (Publish rules, 3 Dec 2026, 01:15), so the publisher no longer accepts the KitchenSnap 1.0 build, and its scripts take the new name ([note](kbsnap.md)).

Files: `scripts/kbsnap-file.mjs` and `scripts/publish-kbsnap.mjs` (renamed from `kitchensnap-file.mjs` and `publish-kitchensnap.mjs`), `.github/workflows/publish-rules.yml`, `CLAUDE.md`, `docs/kbsnap.md`, `docs/session-map.md`. Tests: the unpacking checked by hand (KBSnap 1.2 accepted, the 1.0 build refused).

## KBSnap 1.2 (once KitchenSnap) for the kitchen screen, 2 December 2026

The Windows covers app is rebuilt after a restart of the kitchen screen meant no email (1 Dec 2026): it catches up and retries, always sends the daily email with the reason for any missing picture, keeps itself running, reads meals and kitchen and front of house times from the picture into the email beside it, uses the book's look, and shows how it is going in the tray ([note](kbsnap.md)). Renamed KBSnap the same day: the download is KBSnap.exe; the settings folder, the download record and the secret names keep the old name. The council's round 1 on putting the numbers in the book: Build smaller, the email first ([brief](cover-stats-options/brief.md)). The publisher accepts the 1.0 and 1.2 builds, gzip or Brotli, so the secret can change on either side of the merge.

Files: `scripts/kitchensnap-file.mjs` (new), `scripts/publish-kitchensnap.mjs`, `docs/kbsnap.md` (new), `docs/cover-stats-options/brief.md` (new), `docs/venues.md`, `README.md`, `CLAUDE.md`. Tests: none in the suite (the unpacking was checked by hand against both builds and three bad secrets).

## Depth levels across the book, 2 December 2026

A static depth audit of every page and three levels for the whole book: Flat, Raised paper (`--lift-raised`) and Floating (`--lift-float`, `--lift-float-up`), folded into each rule ([brief](depth-options/brief.md)). Orders, Wastage, Transfers and Minutes keep their notebook paper on a laptop; guides lose the box in a box on a phone; tiles share one recipe; every pop-up casts its shadow the right way.

Files: `css/app.css`, `css/cooling.css`, `docs/design-patterns.md`, `docs/depth-options/brief.md`. Tests: `tests/depth-levels.test.js` (new), `tests/design-patterns.test.js` (the tokens).

## Tell Chef from a guide, 2 December 2026

The owner's choice for guide fixes: under a guide's title, anyone signed in who cannot change it gets "Something wrong here? Tell Chef" (`g-suggest`), which opens Kitchen mail with "Guide \"<title>\": " written in, Other and This week picked (both can be changed). An ordinary mail: no new record, no rules change. [Chef first](chef-first.md). Files: `js/prep.js`. Tests: `tests/chef-first-links.test.js`.
## Plain room names and Change sections on Prep, 2 December 2026

The owner chose plain names for the admin rooms (Review desk is Things to check, Item evidence is Where items came from, Item links is Name links, Confirmed links is Saved name links, Assessments is Training checks, Section standards is Prep minimums; page ids unchanged) and a head-chef-only Change sections after Prep's section chips (`.sec-change`). [Chef first](chef-first.md). Files: `js/prep.js`, `js/admin-intelligence.js`, `js/proofreader-admin.js`, `js/admin-dashboard.js`, `js/prep-standards.js`, `js/tutorials.js`, `css/app.css`, `docs/design-patterns.md`. Tests: `tests/chef-first-links.test.js`, `tests/admin-dashboard.test.js`, `tests/chef-panel.test.js`, `tests/design-patterns.test.js`.

## Recipe fade class taken off after it plays, 2 December 2026

A recipe opened from a list kept `.lk-fade-in` after its fade, so Back could briefly show it on the page being left (a flaky "Back stays still"). `pageFadePaint()` removes it on `animationend`. [Flaky tests](flaky-tests.md#a-class-left-after-its-animation). Files: `js/app.js`. Tests: `tests/felt-taps-2.test.js`.

## Cleaning keeps its list when the settings arrive during a tick, 2 December 2026

The kitchen settings arriving while a tick was sending made Cleaning book a full read for after the save, and the list flashed "Loading cleaning..." and was read again. `load()` now returns before that when nothing needs reading ([flaky tests](flaky-tests.md#a-flaky-test-that-was-a-real-flash-2-dec-2026)).

Files: `js/cleaning.js`, `docs/flaky-tests.md`. Tests: `tests/cleaning-sections.test.js` (a new check, and the station tick's failure now says what it saw).

## Use a spreadsheet: supplier items and pars, 2 December 2026

Suppliers, Manage: Download a supplier's items, change pars or add items, Bring it back. Named columns only (Item, Pack, Par, Par unit, Order unit, Other names, Book ref); price, code, GP and any other column are left out by name and said. Par, par unit and other names change ("was, now"); name, pack and order unit stay; new items are manual; one `store.saveCatalogue()` with the version and audit action `sheet`. [Brief](chef-uploads-options/brief.md). Files: `js/sheet.js` (`parsRows()`, `parsRead()`), `js/suppliers.js` (`sheetHTML()`, `sheetFile()`, `sheetSave()`), `css/app.css`, `docs/design-patterns.md`, `docs/supplier-workspace.md`. Tests: `tests/sheet.test.js`, `tests/supplier-sheet.test.js` (a priced file: nothing stored), `tests/design-patterns.test.js`.

## Use a spreadsheet: prep minimums, 2 December 2026

Section standards: Download a section's minimums, change numbers or add items, Bring it back; "was, now" for a change, a close name unticked, the ticked rows saved one at a time through `api.save()` with each item's version. Only a fully loaded section. [Brief](chef-uploads-options/brief.md). Files: `js/sheet.js` (`minimumsRows()`, `minimumsRead()`), `js/prep-standards.js` (`sheetHTML()`, `sheetFile()`, `sheetSave()`), `js/prep.js` (the adapter's `csv`), `css/app.css`, `docs/design-patterns.md`. Tests: `tests/sheet.test.js`, `tests/prep-standards-sheet.test.js`, `tests/design-patterns.test.js`.

## Use a spreadsheet: staff names, 2 December 2026

People and Manage staff: Download your list (Name, Role), add names, Bring it back; new names ticked, a close name unticked (Check), Add puts them on the draft list as cooks and the list's Save keeps them. Names are added only. [Brief](chef-uploads-options/brief.md). Files: `js/sheet.js` (`peopleRows()`, `peopleRead()`, `nearName()`), `js/prep.js` (`stSheetHTML()`, `stSheetFile()`, the st-sheet actions), `css/app.css`, `docs/design-patterns.md`. Tests: `tests/sheet.test.js`, `tests/staff-sheet.test.js`, `tests/design-patterns.test.js`.

## Use a spreadsheet: the cleaning list, 2 December 2026

The owner's choice after the council ([brief](chef-uploads-options/brief.md)): Download your jobs, change or add rows, Bring it back, check what the book read, save the ticked rows. Files: `js/sheet.js` (new, lazy, pure: `cells()`, `cleaningRows()`, `cleaningRead()`), `js/cleaning.js` (`sheetBarHTML()`, `sheetReviewHTML()`, `sheetFile()`, `sheetSave()`), `css/app.css`, `CLAUDE.md` (the lazy list). Tests: `tests/sheet.test.js`, `tests/cleaning-sheet.test.js`, `tests/design-patterns.test.js`.

## Your season on the phones, 2 December 2026

From 25 December to 7 January a quiet paper offer at the top of Home, Your season is ready, opens a full-screen story of the person's own recap and the kitchen's, in the chosen still textures, with particles that respect reduced motion and Still and wait for the New Year show. Skip counts as seen (seenAt on their private record): the offer goes on that device at once and on their other devices from the next kitchen day. The chef hat menu keeps Your season until 7 May. One read of the person's own record per device per kitchen day from 25 December to 7 May, one of the kitchen's when the story opens. The device keeps only whether a record exists and whether it was seen, never the numbers.

Files: `js/prep.js` (`SEASON`, `seasonRead()`, `seasonKitchen()`, `seasonSeen()`), `js/app.js` (`seasonSync()`, `seasonOpen()`, the `#hm-season` slot, the chef hat row), `js/season.js`, `css/season.css`, `css/app.css` (`.ys-offer`), `tests/fake/firebase-firestore.js` (the recap read rule), `tests/lib.js` (`o.season`, `lk.season.off`), `docs/design-patterns.md`. Tests: `tests/season.test.js`.

## Chef looked: last night's close, by section, 2 December 2026

The head chef asked to track who ticks what and when, with a look for the admin and head chef ([brief](close-look-options/brief.md)). Step 1: the 03:00 run keeps, for the night it has just finished, each Pack down station's facts from the action log on that day's Records row (`fs.pk`): done, not done, who and the first to last tick, Someone else, undone and done again. Step 2 (the look, the Records block, the Inbox line and To fix) follows.

Files: `scripts/records-core.mjs`, `scripts/analysis.mjs`, `docs/close-look-options/brief.md`. Tests: `scripts/analysis-check.mjs` (emulator), `tests/records-core.test.js`.

## Change this job from Night close, 2 December 2026

Chef first: a chef's Change this job in Night close takes the existing trip to Cleaning (`LK_NIGHT.openBook()`, Back to Night close) and opens the editor on that job; "Pass checker not set" offers Choose the checker. Files: `js/cleaning.js` (`changeAsked`), `js/night-close.js`. Tests: `tests/night-close-change-job.test.js`.

## Plain words on the service pages, 2 December 2026

Chef first: Cleaning says job everywhere (the tab is Repeat jobs) and drops "coverage", "occurrences" and "repeats apply"; Before service says minimums and other names; pings, minutes, the expiry check and a past day on Today's team say what to do in kitchen words. [Note](chef-first.md). Files: `js/cleaning.js`, `js/prep-standards.js`, `js/prep.js`, `js/prep-expiry-ui.js`. Tests changed to the new words: `tests/cleaning-sections.test.js`, `tests/cleaning-suggest.test.js`, `tests/pages-wide.test.js`, `tests/prep-standards.test.js`, `tests/prep-chart-report.test.js`, `tests/prep-expiry.test.js`.
## Plain words in admin, Suppliers and the recipe editor, 2 December 2026

Chef first: supplier errors say what to do and label any code "for the owner"; a new recipe's Short id is its Link name, filled in from its name; the kitchen PIN change and the backup say "the owner", not "rules"; Reports names what was left out instead of printing raw counts. [Note](chef-first.md). Files: `js/suppliers.js`, `js/manage.js`, `js/prep.js`, `js/app.js`, `js/admin-intelligence.js`. Tests changed to the new words: `tests/admin-tools.test.js`, `tests/prep-standards-recovery.test.js`.
Step 2: the look (`closeLooks`, admin only), **The night's close, by section** in Records' day view with All good and To fix (one write: the look, a kitchen mail and a chef to-do line), and an Inbox row while last night has a station with something unusual and no look.

Files: `firestore.rules`, `js/prep.js` (`recCloseHTML()`, `clkSave()`), `js/admin-dashboard.js` (`closeNeed()`, v=9), `css/app.css`, `docs/design-patterns.md`. Tests: `tests/chef-looked.test.js`, `tests/safe-text.test.js`, `tests/design-patterns.test.js`, `tests/rules/client-shapes.test.mjs`.

## Change where you see it, 2 December 2026

Chef first: quiet links from the page to the editor that holds what it shows, for the roles that may change it. Today's team (`tmChangeHTML()`), Orders' cut-off fold (`cutChangeHTML()`), Before service (`.ps-change`, `prep-standards` joins `ADMIN_OPEN`), the recipe card (Check allergens, Write the method). [Pattern](design-patterns.md#change-where-you-see-it-2-december-2026). Files: `js/prep.js`, `js/app.js`, `css/app.css`. Tests: `tests/chef-first-links.test.js`, `tests/design-patterns.test.js`.
## A new kitchen's first setup, 2 December 2026

Chef first: the PIN screen with no names is a quiet line with Open the admin panel, and the usual sections offer says to change them before saving. The council's round 1 on uploads, defaults and guide changes: [brief](chef-first-uploads-options/brief.md). Files: `js/prep.js`. Tests: `tests/first-setup.test.js`, `tests/offline-open.test.js`.

## Change this job, 2 December 2026

A head chef or sous chef changes a cleaning job from its details on Today: the existing editor on the job's current version, then back to the same job. [Brief](cleaning-change-options/brief.md). Files: `js/cleaning.js` (`changeLink()`, `currentOf()`, `backToJob()`), `css/app.css`, `docs/chef-first.md` (the whole-book audit). Tests: `tests/cleaning-change-job.test.js`, `tests/design-patterns.test.js`.

## Chef first, 2 December 2026

The rule that head chefs fix things where they see them, in plain words, and the list of places still to bring in line. [Note](chef-first.md). Files: `CLAUDE.md`, `.claude/skills/service-council/SKILL.md`, `.claude/skills/service-council/reviewers.md`, `docs/head-chef-decisions.md`. Tests: none (docs and council process).


## Pack down in one tap, 2 December 2026

A Pack down job with checks shows them as one line under its name (`.cln-checks-line`) and records in one tap with every check (`packTap()` in `js/cleaning.js`, through the existing `flow-quick` path); a job not started only. [Rule](cleaning-schedule.md), [council](felt-taps-options/brief.md#pack-down-in-one-tap-2-december-2026). Files: `js/cleaning.js`, `css/app.css`. Tests: `tests/packdown-one-tap.test.js`, `tests/design-patterns.test.js`.
## Rules make room, 2 December 2026

Google refuses rules that compile to more than 256,000 bytes; `main` was at about 255,900, so no new rule fitted. `request.resource.data` and `resource.data` are now `nd()` and `od()`, and text, number, time and changed-field checks are said once, outside the function cancellation path (which sits at Firestore's per-request limit and stays spelled out): about 225,700, roughly 30,200 bytes of room. Who may read or write what is unchanged. `scripts/rules-size.mjs` with `scripts/RulesSize.java` measures Google's size locally; Click tests fail from 250,000.

Files: `firestore.rules`, `scripts/rules-size.mjs`, `scripts/RulesSize.java`, `.github/workflows/pr-tests.yml`, `docs/rules-publication.md`. Tests: the whole rules suite on the emulator, unchanged.

## Felt taps, round 2, 1 December 2026

After the council's round 2 ([brief](felt-taps-options/brief.md)): the functions shelf flashes a newly arrived trip and washes a confirmed one green, a new to-do flashes, a guide's next step rises in, a page opened from a link inside a page fades in, the supplier minus and plus press. Files: `js/functions.js`, `js/prep.js`, `js/app.js`, `css/app.css`. Tests: `tests/felt-taps-2.test.js`, `tests/fn-confirm-hold.test.js`, `tests/design-patterns.test.js`.

## Named saves and the ping sheet's Got it, 1 December 2026

After the council's round 2 ([brief](felt-taps-options/brief.md#round-2-the-rest-of-the-book-1-december-2026)): after Got it goes on to the minutes, Got it's place stays empty (`.nt-got-slot`), so Close never slides under the finger; Deliveries says "Saved: Bidfresh delivery, 14:02."; Minutes says "Signed: Kitchen meeting, Monday 30 November. Thank you." Files: `js/prep.js`, `js/deliveries.js`, `css/app.css`. Tests: `tests/shift-start.test.js`, `tests/minutes-sign.test.js`, `tests/deliveries.test.js` and the other delivery tests.
## Felt taps, 1 December 2026

After the flatness audit and the council: an add sheet enters once, a new line flashes once, a confirmed Cleaning tick washes green, a recipe tick draws in. [Patterns](design-patterns.md#felt-taps-1-december-2026), [note](action-feedback.md#felt-taps-1-december-2026). Files: `js/controls.js`, `js/prep.js`, `js/cleaning.js`, `js/app.js`, `css/app.css`. Tests: `tests/felt-taps.test.js`, `tests/design-patterns.test.js`.

## Your season: staff recap design, 1 December 2026

A Spotify Wrapped style thank you for each cook, designed through the service council (round 1 Build smaller; round 2 C 49.5, A 44.5, B 35; a texture round with the still blend). Chosen: a quiet offer on Home opens a full-screen story of seven panels (the kitchen's season, the dish we made most, our biggest night, your dish, new to you, new sections, the head chef's line), saved in the chef hat menu until 7 May. Not built yet.

Files: `docs/staff-recap-options/` (proposal, brief, previews and shots), `docs/head-chef-decisions.md`. Notes and previews only, no tests.

## Council UI and UX designer, 1 December 2026

The council's UX and interaction designer became a UI and UX designer: flow and a rich, calm, simple look, judged against the design reference apps. Depth is allowed and rare. The screen designer measures contrast with any shadow or gradient in place.

Files: `.claude/skills/service-council/reviewers.md`, `.claude/skills/service-council/SKILL.md`, `docs/design-patterns.md` (The look), `docs/keeping-usage-down.md`, `docs/head-chef-decisions.md`. Notes only, no tests.

## Tap your name on a shared screen, 1 December 2026

The head chef asked to stop typing the PIN over and over on the shared screens. The 10-minute lock stays. A cook who typed their PIN on a shared screen this shift (04:00 to 16:00, 16:00 to 04:00; the admin moves 16:00) taps their name on the lock card and is back in. Chefs always type their PIN. Council: round 1 Build smaller 5 of 5 twice, round 2 A first for six of seven, the mix chosen. [The brief](shift-pin-options/brief.md).

Files: `firestore.rules` (`shiftPass()`, `passDoc()` and the `passes` block inside `sessions`; `shiftAt` in `nightCloseConfigOk()`), `js/prep.js` (`shiftAtOf()`, `shiftWin()`, `shiftList()`, `shiftAdd()`, `shiftAfterPin()`, `shiftTap()`, `shiftOpen()`, `shiftCardHTML()`, `shiftNewWords()`, `shiftChips()`; `lk.prep.shift`), `css/app.css` (`.p-shift*`), `tests/fake/firebase-firestore.js` (the pass rules). Tests: `tests/shift-pass.test.js`, `tests/rules/shift-pass.test.mjs`.
## Import portion map, 1 December 2026 (B chosen, built)

The head chef's protein order workbook fills Sales links: Import portion map in Sales links, or `#/suppliers/upload/portion`. The first import goes one order item at a time with every dish that uses it, and offers related dishes from the week's sales; later imports open on what needs attention and show changes with both numbers. Units first: an item with no order unit is refused; an each item bought by the case asks for the count. One revision-checked save of `suppliersales/weekly`, nothing else stored. After a weekly report saves from the same workbook, one quiet line offers its portion map. Council: round 1 Build smaller 4 of 5; round 2 B first with six of seven. [Brief](sales-portion-import-options/brief.md)

Files: `js/supplier-portion.js` (new, lazy: the import page, `create()` and `detect()`), `js/supplier-sales-report.js` (`openWorkbook()`, `portionMap()`, `?v=3`), `js/supplier-sales-core.js` (`portionSuggestions()`, `planPortionMap()`, `?v=3`), `js/suppliers.js` (the `portion` task, `openPortion()`, `saveSalesLinks()`, `detectPortion()`, the Sales links button, `?v=38`), `js/app.js` (the `portion` upload route), `css/app.css` (`.su-attn`, `.su-warn`, `.su-portion-*`). Tests: `tests/supplier-portion.test.js` (new, with `tests/xlsx-fixture.js`), `tests/supplier-module-version.test.js`.

## Night close friction: no lock during the close, ticks for the PIN cook, Prep last, 1 December 2026

The head chef tested the guided pack down that night: too many taps and Who did this confirmations, and the station screen locked during the close. Audit: 55 taps for one cook to close Grill (12 Who did this, 18 checks, 7 Record done); tonight's 35 live ticks all named the cook signed in, in bursts after 14 to 44 minute gaps. Service council round 1: Build smaller 5 of 5. His calls: no idle lock while a station's close is open (against the council; the hold ends at Finish, the close going off, midnight and 04:00, and a gap of 10 minutes or more locks the screen as soon as it ends); a shared-screen cleaning tick goes to the PIN cook with Someone else; Prep last and startable in the close; the checks that repeat the job trimmed as a separate data change. A recorded job folds shut; unrecorded checks say Not recorded; the entry band no longer shows behind Your section today. [Brief](night-close-friction-options/brief.md), [Night close](night-close.md).

Files: `js/prep.js` (`nightHold()`, `nightHoldOn()`, `idleExpired()`, `nightPrepFrom()`, `nightBookDestination()`, the Prep snapshot, `nightAsking`), `js/night-close.js` (`holdSync()`, the step order, add words by step, `cue()`), `js/cleaning.js` (`askWho()`, `whoLine()`, `forWho()`, the tick paths, the fold, `closeStep()` Not recorded), `js/app.js` (`cleaning.js?v=13`), `css/app.css` (`.cln-who`). Tests: `tests/night-close-hold.test.js`, `tests/night-close-prep-start.test.js` (new); `tests/cleaning.test.js`, `tests/cleaning-night-close.test.js`, `tests/cleaning-sections.test.js`, `tests/cleaning-toggle.test.js`, `tests/cleaning-feedback.test.js`, `tests/night-close-look.test.js`, `tests/night-close-finish.test.js`, `tests/night-close-station.test.js`, `tests/night-close-timer.test.js`, `tests/design-patterns.test.js`.

## Santa hats on the logo and chef hat, 1 December 2026

From 13 December to Boxing Day (the countdown's last 12 days, then the three days) the mascot wears the Santa hat and the top bar's KB mark wears a Santa hat and the chef hat button is a Santa hat, by the mascot's rule (`mascotHat() === 'santa'` in `js/app.js`). Changed: `js/app.js` (`SANTA_MARK`, `SANTA_CHEF`, `logoMark()`, `chefIcon()`, `santaPaint()` on `kb-seasonal-state`), `css/app.css` (end). Test: `tests/mascot-hats.test.js` (top bar step: Home and Prep, Off and On in place, plain day, New Year's Eve, Boxing Day midnight). Decision: `docs/head-chef-decisions.md`.

## Pings on a locked kitchen screen, and missed pings, 1 December 2026

The head chef found shift pings for everyone were missed (the gaming room snacks) when nobody was signed in. Service council: round 1 Build 3 of 5, round 2 A 44, B 46, C 24; he chose the mix M. A shared screen he turns on in Settings reads the pings for everyone with its own listener (a new rule for a device with a `pingscreens` record) and shows them beside the sign-in while locked, with the ping sound once; a ping nobody read or put off on a device shows as one line with Got it for the next person in there. [Contract](locked-pings.md), [brief](locked-pings-options/brief.md).

Files: `firestore.rules` (`pingScreen()` on `notes`, the `pingscreens` block), `js/prep.js` (the locked pings section: `lpWatch()`, `lpInner()`, `lpPaint()`, `lpRing()`, `lpTick()`, `lpSetOn()`, `lpOff()`, `lpLoadAll()`, `missedNotes()`, `missedHTML()`; `noteMarkSeen()` and `noteOffSet()` mark what was read here), `js/app.js` (`lockPingsRow()`, the panel under Kitchen sign in, `#hm-missed` on Home), `css/app.css` (`.lp-*`, `.hm-missed`), `tests/fake/firebase-firestore.js` (the new rule). Tests: `tests/locked-pings.test.js`, `tests/rules/locked-pings.test.mjs`, rows in `tests/rules/client-shapes.test.mjs`, three checks in `tests/rules/probe-checks.mjs`, names in `tests/design-patterns.test.js`.

## Sales planning live, weekly sales line gone, 1 December 2026

The head chef chose sales planning over the weekly suggestion: "Don't try it. Send it live. Everything else is just too loud." Planning loads with a report and reads its weeks only when a chef opens Sales links, an import or Plan order or prep. Every published week joins the history with its trading dates, read from the first file pick. The weekly line beside To order, the With sales chip and the Try sales planning switch are removed. [Sales planning](supplier-sales.md#sales-planning)

Files: `js/suppliers.js` (`ensurePlanner()`, `needPlanning()`, `planningHTML()`, the save always sends the days; `salesRowHTML()`, `salesIds()` and the `sales` filter removed; `?v=37` in `js/app.js`), `js/supplier-planning.js` (`need()`, `refresh()`, the row shows for a linked item before the weeks are read; `?v=2`), `css/app.css` (the weekly line's rules removed). Tests: `tests/supplier-sales.test.js`, `tests/supplier-planning.test.js`, `tests/sales-recipe-handoff.test.js`, `tests/supplier-module-version.test.js`.

## README as an overview again, 1 December 2026

`README.md` went from 178 KB to 25 KB: its original intro, a new What it does list (one line per part of the book, linking its note) and the sections other notes or code comments cite, unchanged. Everything else moved word for word: Good to know to `docs/good-to-know.md`, the rest to `docs/readme-history.md`, with only link paths changed. Checked: all 378 original lines are in the three files, and no link is broken. `CLAUDE.md`, How changes ship step 5: a feature's dated detail goes in its note and its entry here, not at the top of the README.

## Night close look, 1 December 2026

After Cleaning by day the head chef asked what Night close would look like. Service council: round 1 Build smaller 5 of 5; round 2 a frame, three designs (A the guide tidied, B two parts, C what's left tonight), seven scorers (A first for five), a combined preview reviewed again; the head chef chose the mix, without the rest of the kitchen's counts. [Brief](night-close-look-options/brief.md), [Night close](night-close.md).

Files: `js/night-close.js` (`holds()`, `holdClass()`, `reviewHTML()`, `put()`, the layout in `repaint()`), `js/cleaning.js` (`refusedHere()` and `M.refusals`, the compact `drawClose()` behind `mountClose(..., { compact: true })`), `css/app.css` (the guide's two layouts, `.cln-row.is-refused`), `js/app.js` (`cleaning.js?v=12`), `js/prep.js` (the book visit's words). Tests: `tests/night-close-look.test.js` (new), `tests/cleaning-night-close.test.js`, `tests/night-close-finish.test.js` (after midnight), `tests/night-close-sections.test.js`, `tests/read-budget.test.js` (Check again: 112 reads, budget 120), `tests/design-patterns.test.js`.

## Cleaning by day, 1 December 2026

The head chef found the Cleaning page too loud and unstructured on the section screens and ran the service council: round 1 Build smaller 5 of 5, round 2 B first with all seven scorers, then the blend he chose (B's own station first with one line per other section, A's name Section clean, C's own section clean at the top of the right column). [Brief](cleaning-day-view-options/brief.md), [Cleaning](cleaning-schedule.md#cleaning-by-day-1-december-2026).

Files: `js/cleaning.js` (`dayStations()`, `lineStates()`, the station layout in `daily()`, the `line` action, Refresh closing lines), `css/app.css` (`.cln-station`, `.cln-line`). Tests: `tests/cleaning-sections.test.js`, `tests/night-close-sections.test.js` (the same lists as Night close), `tests/design-patterns.test.js` (the new names).

## Guidelines checked against the repo, 1 December 2026

`CLAUDE.md` names the files, routes, server jobs and secrets added since 26 November, and one broken reading map row is split in two. `AGENTS.md` lists what Codex and other agents do by hand that Claude Code's hooks and skills do by themselves; Codex may use `codex/` branches. The Cleaning rule moved from the reading map to `docs/easy-to-break.md`. Then `CLAUDE.md` was trimmed in place, from 43.5 KB to 38.7 KB, with every heading and step number kept because notes cite them: history and detail went to the notes that already hold them, decisions came out of the map rows, the rules publish race moved to `docs/rules-publication.md`, and the 17 Dec 2026 mascot reminder moved to `docs/open-work.md`. Notes only. The main-branch guard fix is its own pull request (#948); the two account skills are updated by the head chef in claude.ai.

## Venue settings, 29 November 2026

The existing admin Kitchen room becomes Venue. [Settings ownership and dependencies](venue-settings-dependencies.md). [Venue restyling council and previews](venue-restyle-options/brief.md).

## Night close look and motion, 1 December 2026

The station screen wears the notebook frame and its rules (row dividers had no colour there), one footer gutter, a green underline and a tick on each Done step's tab, the tick drawn in when it becomes Done, a step change that lifts the work in, and a named Finish slip. [Note](night-close.md). Files: `css/app.css`, `js/night-close.js`. Tests: `tests/night-close-finish.test.js`, `tests/design-patterns.test.js`.

## Night close, 29 November 2026

The approved section notebook uses a scheduled shared-station foreground, temporary book visits, section reviews and the current PIN lock. [Workflow and access](night-close.md).

Files: `js/night-close.js` (shell: the station close guide holds navigation only; jobs, entries and saves stay in their own books; the service day ends at the 04:00 PIN boundary). Tests: `tests/night-close-books.test.js`, `tests/night-close-finish.test.js`, `tests/night-close-station.test.js`, `tests/night-close-timer.test.js`, `tests/cleaning-night-close.test.js`.

## Done today and Quick add on Prep

29 November 2026. The head chef chose B’s interactions with highlighted Expiry check first, then Quick add and Done today last. An outstanding tick is named in the ordinary Prep signal notice. Draft PR #926 implements the layout. [Chosen screens and checks](prep-handy-options/brief.md#chosen-layout) · [Three council designs](prep-handy-options/index.html).

## Function stock reminders

29 November 2026. Orders confirms each booking's stock on the shared Functions service feed. Home and the work pages clear that booking's buying prompt. The venue job in `scripts/function-order-receipts.mjs` picks up ticks from older installed copies. [Audit, implementation and tests](fn-order-ingredients-options/brief.md#audit-of-the-order-today-reminder).

## Night close design study

29 November 2026. Four routes through Pack down, Cleaning, Wastage, tomorrow’s Prep and Order requests, plus a combined section notebook. The head chef selected the mix for a [timed transition preview](night-close-options/transition.html) with a venue admin setting. Shared stations keep pack down in front, allow a temporary book visit and resume after the normal PIN lock. Production approval is pending. [Original previews](night-close-options/index.html) and [council brief](night-close-options/brief.md).

## Finding uploads from the private panels

29 November 2026. Design review requested. The current app has five file choosers across four workspaces. The council compared Find, a sixth room and a Kitchen fold, then examined the combined entry beside the Kitchen heading. The head chef chose the compact File uploads control in the existing Kitchen room. The personal reminder is opt-in and uses Queensland time. [Proposal and council](weekly-sales-reminders-options/room-proposal.md), [actual app screenshots](weekly-sales-reminders-options/actual/index.md), [file and role inventory](weekly-sales-reminders-options/upload-inventory.md).

## Section expiry checks

29 November 2026. The head chef chose compact inline design D for Prep. The chart, live batch store and section controls are in `js/food-expiry.js`, `js/prep-expiry-store.js`, `js/prep-expiry-ui.js` and `css/prep-expiry.css`. The normal Prep and Wastage paths share atomic updates. [Decision, comparisons and release](reminder-options/brief.md).

## Ask Prep, 26 November 2026

[Study and runner](ask-prep-options/brief.md). The council recommends the separate personal trial. The live interface choice and shift results are pending.

## Section cleaning, 25 and 26 November 2026 (all three steps built)

The head chef gave a written cleaning list for Grill, Pans, Fryers with salads and dessert, and Hot larder. Council: round 1 Build smaller 5 of 5; round 2 A first of three for 5 of 6, B last 6 of 6, closed rows rejected 5 of 6; a follow-up on the mix. Chosen: D, your section first with nothing hidden, in three steps. [Brief](cleaning-sections-options/brief.md), [designs](cleaning-sections-options/index.html), [contract](cleaning-schedule.md#section-cleaning-25-november-2026).

| Files | Role and checks |
| --- | --- |
| `js/cleaning-schedule.js` | `sectionClean`: 21 jobs with a stated day that Pack down and the general list do not hold, `sectionDrafts()`, `sectionGroups`, `sectionGroupOf()`. Three monthly jobs repeat every 28 days with no first date. `tests/cleaning-sections.test.js` (data). |
| `js/cleaning.js` | **Load section cleaning** with a section picker per group (`sectionImportPanel()`, `sectionChoice()`), how often on the row (`rhythm()`, `.cln-often`), "Grill: section clean" headings, the first date notice (`firstDateNotice()`), no empty Method. Step 2: the page opens on the cook's section (`M.lead` from `C.section()`, `.cln-mine`), the Pack down link by the section chosen at Load (`packLinks()`), one place per job. `tests/cleaning-sections.test.js` (109 checks at step 2: load, sections, first date, the row at 390, 768 and 1280, one tap and Undo, a held save, the chef's view, section first, the link's four cases, Refresh after a move). |
| `js/prep.js` | `mySecNow()`: the person's section today by id (`mySec()` gives its name); on the Cleaning bridge as `section`. No read. Step 3: `screenSection()` and `setScreenSection()` (head chef only, no sign-out, no read). |
| `js/device.js`, `js/app.js` | Step 3: a shared kitchen screen's section, `sec` in `lk.device.v2` (`LK_DEVICE.section()`, `setSection()`, the `lk-device-section` event), and its Settings row (`screenSecRow()`). `js/cleaning.js` leads with it (`leadNow()`, `leadPlan()`). `tests/cleaning-sections.test.js` (145 checks), `tests/safe-text.test.js`. |
| `tests/read-budget.test.js` | Cleaning opened by a cook with all three lists: 81 reads, budget 90. |
| `docs/cleaning-sections-options/` | Proposal, brief, both reviewer packets, the design page, previews with `build.cjs`, and `implementation/` (the built page measured by `measure.cjs`). |

Next: the tab's name and the page's design are looked at again with the head chef (`docs/open-work.md`, Open items). Open with the head chef: `docs/open-work.md`, Open items.

## One reading of a cleaning day, 24 November 2026 (code in line)

Records' nightly cleaning count kept its own copy of how the Cleaning page reads a day, as did `cleaningDue()` in `js/prep.js`. All three now use `js/cleaning-core.js` (lazy, shared with node, like `js/analysis-core.js`). `cleaningDue()` asks the core, which loads with the Cleaning page, and refuses a write without it. A tidy-up, no council: the results are the same, proved on a synthetic programme of 124 jobs and 14,089 records against the copies as they were, so `CLEAN_V` stays 1. `tests/cleaning-core.test.js`, [Cleaning](cleaning-schedule.md#one-reading-of-a-day).

## Cleaning: its name and its look, 26 November 2026 (M chosen, the name stays Cleaning; to build)

Once every cleaning step was built, the head chef asked to "brainstorm name and design again" and chose the full council. Round 1: the look Build smaller 5 of 5 (the cook's page only: cut the frame above the first job, keep the order, nothing folded), the name his call between Cleaning and Clean down. Round 2: three designs drawn inside the real page and ticked for real (A the same page tidied, B your section beside the rest, C tonight first with the rest folded); A first for 4 of 7, B for 3, C last for all 7. Recommended: M, A's page on every device with B's two columns on the section screens and a quiet "You: Pans" band, checked by four scorers after it was drawn. The name: keep Cleaning (4 of 7). Also carries his four open list questions. No change to the book. [Brief](cleaning-look-options/brief.md).

| Files | Role and checks |
| --- | --- |
| `docs/cleaning-look-options/` | `proposal.md`, `round1-packet.md` (contract excerpts copied by heading), `round2-packet.md`, `brief.md`, `baseline/` (today's cook, section screen and chef pages from main, with the tab names measured at 360 and 390 px and Extra large text, by `designs/baseline.cjs`), `designs/` (A, B, C and M put into the real page after every redraw by `build.cjs`, with a real tick, Undo, Not sent and Who did this measured, `measurements.json`). Uses `docs/cleaning-tracking-options/designs/frame.cjs`, which now also exports `cleaning`, `browser()` and `base()`. |

## Cleaning results by section and planning the days, 26 November 2026 (the combined design chosen; steps 1 to 3 of 4 built)

The head chef asked for cleaning tracking in the admin panel and a button that plans which day each cleaning job falls on: a weight in three steps on each job, each weekday set for the heaviest job it takes, Friday and Saturday light only, dated jobs can move, same-kind jobs on one day, a missed job as its section's with a flag the next morning. A first council ran, then he asked for it to start again from scratch with the screen designer in both rounds. Second council: round 1 Build smaller 6 of 6; round 2, three whole designs drawn inside the book's real pages, B (one list) first for 5 of 6; a combined design checked by three reviewers and redrawn. Chosen by the head chef: the combined design, built results first (the nightly count, the Inbox row and Records, the weights list, then suggested days), each step its own pull request. These notes change nothing in the book. [Brief](cleaning-tracking-options/brief.md).

| Files | Role and checks |
| --- | --- |
| `docs/cleaning-tracking-options/` | `proposal.md`, the three reviewer packets, `brief.md`, the design page (`index.html`), `baseline/` (today's pages from main, `shots.cjs`), `designs/` (A, B, C and the combined design drawn inside the real pages by `build.cjs` and `frame.cjs`, with `measurements.json`), `previews/` (the preview planner `planner.js` with `plan()`, `check()`, `tonight()`, 40 node checks run by hand, `many.js` for 2,000 random weightings, `jobs.js` with made-up kinds and weights), and `first-council*` (the first council, set aside). |

Step 1, the nightly count (pull request 890): `scripts/analysis.mjs` (`cleanFrom`), `scripts/records-core.mjs` (`CLEAN_V` 2, `cleanDay()`, `rostered()`, `fitClean()`), `round()` in `js/cleaning-core.js`, checked by `tests/records-core.test.js`, `tests/cleaning-core.test.js`, `tests/records.test.js` and `scripts/analysis-check.mjs` on the emulator. What it keeps: `docs/cleaning-schedule.md`, What the nightly count keeps.

Step 2, the Inbox row and that night in Records: `cleanCount()` and `cleanNeed()` in `js/admin-dashboard.js` (lazy, loaded as `?v=8`), `recCleanSecs()`, `recBefore()`, `recWhoWords()`, `recJump()` and the dash API's `openRecords` and `secName` in `js/prep.js`, `.dsh-need-miss`, `.rec-miss` and `.rec-sec-h` in `css/app.css`. Checked by `tests/cleaning-results.test.js` (new), `tests/safe-text.test.js` and `tests/design-patterns.test.js`. As built against the previews: the brief, and `docs/cleaning-tracking-options/built/`.

Step 3, Weights and days: `cleaningPlan/{id}` in `firestore.rules` (one record, `main`), `cleaningPlanRead()` and `cleaningPlanSave()` in `js/prep.js` (on the Cleaning bridge as `planRead`, `planSave`; in the owner's backup), `weightsNotice()`, `weightsPage()`, `saveWeights()` and `patchWeigh()` in `js/cleaning.js`, `.cln-weigh-*` in `css/app.css`, `scripts/nightly-backup.mjs`. Checked by `tests/cleaning-weights.test.js` (new), `tests/rules/cleaning.test.mjs`, `tests/rules/client-shapes.test.mjs`, `scripts/backup-recovery-check.mjs`.

Step 4a, What each day takes (26 Nov 2026, his days and the staffing suggestion): `d` in `cleaningPlan/main`, set by the same chefs as the weights; `cleaningStaffing()` (through `tsLoad()`) and `cleaningPlanSave(w, k, d)` in `js/prep.js` (bridge `staffing`); `daysBlock()`, `daySuggest()`, `loadStaff()`, `patchDays()` and `saveDays()` in `js/cleaning.js`; `.cln-day*` in `css/app.css`. Checked by `tests/cleaning-days.test.js` (new) and `tests/rules/cleaning.test.mjs`. Pictures: `docs/cleaning-tracking-options/built/days-*`.

Step 4b, Suggest the days (26 Nov 2026, in bulk only while Cleaning is off, fewest moves): `js/cleaning-plan.js` (new, lazy, `LK_CLEANING_PLAN`, the council's preview planner with `even`, `twoHeavy`, `avoid`, `jobsFrom()` and `changes()` added; not in the saved shell), loaded by `sugStart()` in `js/cleaning.js` with `sugRun()`, `sugBlock()`, `sugRows()`, `sugDock()`, `sugSave()` and `patchSug()`; `cleaningMoves()` and `teamOn` in `js/prep.js` (bridge `moveTasks`, `teamOn`); `.cln-sug*` in `css/app.css`; `__fake.lose` in `tests/fake/firebase-firestore.js`. Checked by `tests/cleaning-plan.test.js` (new, node, with `tests/cleaning-plan-jobs.js`), `tests/cleaning-suggest.test.js` (new), `tests/rules/cleaning.test.mjs` and `tests/rules/client-shapes.test.mjs`. Pictures: `docs/cleaning-tracking-options/built/suggest-*`.

Step 4c, a new job's day (26 Nov 2026, after switch-on, in the Add form only, the council's `c3`): `addOn()`, `addPlan()`, `addDayBlock()`, `addDayMore()`, `patchAddDay()` and `addWeigh()` in `js/cleaning.js` (the planner loaded on the form, `only: 'new'`); `cleaningSave(draft, old, weigh)` in `js/prep.js` puts the weight in the job's own batch, with `cleaningPlanData()` shared with `cleaningPlanSave()`; `.cln-day-chip`, `.cln-add-*` in `css/app.css`. No rules change. Checked by `tests/cleaning-add-day.test.js` (72 click checks at 390, 768 and 1280) and a row in `tests/rules/client-shapes.test.mjs`.

Open with the head chef: whether Sunday, Monday and Wednesday take heavy jobs, which section owns a shared job that names two, who sets what each day takes, and the lead's two suggested planner rules.

## Fewer reloads and a clearer long wait, 24 November 2026 (chosen)

The head chef found the book slow to load. 16 to 36 new versions a day reloaded phones coming back after 5 minutes, and a fresh open after a publish started twice. Round 1 Build smaller (5 of 5); round 2 three designs scored by six reviewers. Chosen: the card names the step with rows breathing on a long wait (against the council's advice), a fresh open starts once, and phones get new versions at 15:05 and 22:35. [Brief](loading-wait-options/brief.md).

## The release window open at all times, 24 November 2026 (head chef)

The owner asked to keep the window open at all times. `RELEASE_WINDOWS` in `.github/workflows/auto-merge.yml` is `0000-2400`; the window logic is unchanged and `tests/auto-merge-queue.test.js` still checks it on the old windows, plus the all-day setting at the times that used to be closed. [Auto-merge](auto-merge.md), [decision](head-chef-decisions.md).

## Live click tests: a run that skips no longer cancels one that tests, 24 November 2026 (fix)

A merge that published nothing (#850, #849) started a Live click tests run that cancelled #851's live tests, then skipped. The cancelling moved from the whole workflow to the test jobs in `.github/workflows/live-tests.yml`. A CI fix, no council. `tests/site-publish.test.js`. [Note](site-publishing.md).

## The lists open one server answer sooner after a cold start, 24 November 2026 (fix)

The head chef: the Prep list sat on Loading for a long time when the app first opened. The roster, the kitchen's settings and the page's own list were three server answers in a row; the list now asks with the settings (`listsMay()` in `js/prep.js`, prep, orders, wastage and transfers). About 0.3 to 0.6 s sooner on the test stand-in with a slowed phone. A fix, no council. `tests/cold-start.test.js`. [Note and measurements](loading-motion.md#the-first-list-after-a-cold-start-24-november-2026).

## Fixing a flaky click test, 24 November 2026

The four most retried files of the weekly report (#523) were fixed: swipe-dismiss (#844), mascot (#845), section-box (#846) and update-confirmation (#848). Each failed only on a busy runner and each cause was a race in the test. The method that made them fail here (the runner's fallback font, several copies at once, full Chrome) and its scripts are kept: [the note](flaky-tests.md), `scripts/flaky/annotations.sh` (which check failed in CI), `scripts/flaky/side-by-side.cjs` (old and new copies under the same load), `scripts/flaky/fonts-ci.conf` (DejaVu Sans as on the runner).

## The platform owner's Admin at a second venue, 24 November 2026 (built)

The client follow-up of the venue plumbing. At a venue the platform owner signs in with his own PIN and his Google and gets Admin; the venue admin's People page shows his row locked ("The owner's own profile. Only the owner can change it.") and every save from the venue admin leaves it as stored. One new read rule, `config/platform` (`{ id }`, written only by `scripts/access-bootstrap.mjs` from `PLATFORM_STAFF_ID`; none at Leichhardt): looser, so rules first. In `js/prep.js`: `loadAdmins()` reads it with each owner check, `platformLockLoad()` for the venue admin, `platformKeep()` in `saveConfig()`, `googleKeeps()` and `whoAdmin()`. At Leichhardt nothing changes but one read per owner check. Tests: `tests/venue-platform-admin.test.js`, `tests/rules/venues.test.mjs`, `tests/access-bootstrap.test.js`. [Venues, Two admins at a venue](venues.md#two-admins-at-a-venue).

## The venue name under the KB mark on a phone, 24 November 2026 (chosen and built)

Below 720 px the top bar showed only the KB mark. Three looks were drawn at 360 px (beside, under, in place of the mark); only under fits both Leichhardt and Strand beside Back and every ring, and the head chef chose it for every venue. `.rb-venue` in `js/app.js` and `css/app.css`, `tests/venue-name.test.js`, the venue copy check in `tests/venues.test.js`. [Quick check and measurements](second-venue-options/brief.md#the-venue-name-on-a-phone-chosen-24-november-2026).

## The reading map in CLAUDE.md grouped by area, 24 November 2026

The owner asked for `CLAUDE.md` to be kept short. Its reading map had grown to 86 rows with dates and design detail, against its own rule (one short row, the detail here). The rows are now grouped by area, about 30 of them, and keep every note's path; the dates and the designs chosen stay in the sections below. The file went from 47 to 39 KB. A new note joins its area's row.

## Reopen a Wastage draft after midnight, 23 November 2026 (B chosen and built)

A synthetic sous chef lost Sunday's typed review after Queensland midnight: Monday's sheet replaced it on Save. The head chef chose B, Switch inside the review. Today opens in the review sheet, and an unfinished earlier review of the same person has a dated Resume inside the sheet. Back to today returns to the current date. The main Wastage page stays on today. Built in #835. [Council, previews and checks](wastage-overnight-options/brief.md).

## Order day reminder, 24 November 2026 (chosen and built)

The head chef asked for a favourite order day with a nudge to the chef on, the head chef first. Round 1 Build smaller, five of five: count from the existing supplier ticks, nothing on the Order list, the setting in `config/main`. Round 2 ranked A (a line in Your day) first with all six. Recommended: A's line for the head chef, with a quiet second chance in the sous chef's Your day (13:00 with nothing ticked, or after the head chef's shift), no push, no rules change. The head chef chose the recommendation: one or more order days, unrelated to the cut-offs, set by the head chef on the admin Order cut-offs page; no push. Built in `js/prep.js` (`odRow()`, `odAdminHTML()`, `odSave()`; the People save keeps `orderDay`), `tests/order-day.test.js`. [Brief](order-day-options/brief.md).

## Private booking contact in the function editor, 23 November 2026

Round 1 Build smaller, five of five. Round 2 ranked C first with all six. It puts the private contact name or state beside the booking facts and reveals the existing inputs there with Add contact or Edit contact. The same Save writes a changed contact with its booking. The editor carries forward contact fields this person edited and uses the newly read contact for the rest. Older local drafts use the existing conflict decision when saved contact values may have changed. See `js/fnedit.js`, `css/app.css` and `tests/function-booking-contact.test.js`. [Council and checks](function-booking-contact-options/brief.md).

## Orders cut-offs beside the requests, 22 November 2026 (chosen)

The head chef chose the combined view. View opens one supplier on phone and tablet, with other cut-offs and reminder settings one tap away. It opens the same details in a laptop rail. Original request ticks and Add request stay in reach. [Decision and checks](order-list-options/brief.md#orders-cut-offs-beside-the-list-22-november-2026).

## Supplier order context and History, 22 November 2026 (A chosen and built)

The existing cut-off and Last order sit in the wide supplier rail, with More on narrower screens and when the rail is hidden. One opening Order history action jumps to the existing list. Back keeps the draft and return position. [Two council rounds and measurements](supplier-order-rail-options/brief.md).

## Sales planning trial, 29 November 2026

Chef-approved opt-in pilot using recent private reports, separate pre-cut item counts, section minimums, and the ordinary supplier draft and Prep Add sheet. [Workflow, read costs and verification](supplier-sales.md#sales-planning).

Files (lazy, supplier tools only): `js/supplier-planning.js` (the optional chef workspace; inputs stay in this person's supplier session), `js/sales-recipe-prep.js` (a chef confirms which reported dishes use a prepared item), `js/supplier-sales-core.js` (portion links and suggestions, no reads or writes; also loaded by `js/prep.js`), `js/supplier-sales-report.js` (reads product names and amounts from a sales file in the browser and keeps nothing else). Tests: `tests/supplier-planning.test.js`, `tests/sales-recipe-prep.test.js`, `tests/sales-recipe-handoff.test.js`, `tests/supplier-sales-core.test.js`, `tests/supplier-sales-report.test.js`, `tests/supplier-sales-history.test.js`.

## Sales suggestions beside To order, 1 December 2026 (A chosen)

The suggestion and Use in draft move up against the To order box. Full council: round 1 Build smaller, 5 of 5; round 2 ranked the filter chip (A) first with six of seven, over a From sales group (C) and a Next line in the dock (B). The head chef chose A with the five repairs: With sales after In this order, hidden when it lists everything, a redraw when it drops, kept in view, and "On hand not taken off" in ink. [Council, previews and measurements](supplier-sales-inline-options/brief.md)

## Sunday sales suggestions in Supplier order, 22 November 2026 (chosen)

The head chef chose A's inline amount and Use, B's visible current amount in a Keep or Replace step and C's calculation disclosure and focus on the draft field. Round 1 was Build smaller, four of five. All six round 2 reviewers ranked A first. One weekly CSV or XLSX and confirmed links feed the chef's manual draft. A single private weekly snapshot serves authorised chefs. [Design, preview measurements, data contract and pending checks](supplier-sales.md)

## Consistency sweep, 19 November 2026 (council; the head chef chose all 22 picks on 20 November, built in grouped pull requests)

The head chef asked whether to restyle every page for consistency. Nine auditors and nine verifiers checked every page against `docs/design-patterns.md` and the colour contracts (main `83f8ddd`, 390, 768 and 1280 px). They found 126 findings: 102 confirmed, 16 deliberate and 8 refuted. None needs a page redrawn, and 4 touch service. Round 1 said Build smaller, 3 of 5; the other 2 said Don't build the restyle. The recommendation is no restyle, but a sweep in four grouped pull requests: the service fixes, one failed-read and empty state, the head chef's 25 choices with a stronger `tests/design-patterns.test.js`, then names and the cosmetic tidy. `docs/consistency-sweep-options/brief.md`, register in its `findings.md`.

## The functions strip and Prep keeping your place, 19 November 2026 (chosen and built)

On a busy day the two bars take 310 px and the head chef's Prep shows 1 line when it opens on a 390 px phone. Coming back from another tab, Prep always starts at the top. There were three council rounds, all Preview on the real book in the stand-in:
- Round 2: A (fold by the clock) 41, C 38, B (the head chef's split bar) 26.
- Round 3: D + E (the slim strip the book already pins, used on Prep from the start, and Prep keeping your place) 48.5, E only 38.5, D + E + F 33.5, A 30.

The head chef chose all three steps, built on `ux/prep-strip-place`:
- the strip mended (`stripItems()`, `stripInner()`, `staleWords()`);
- Prep keeping your place (`prepPlaceSave()`, `prepPlaceBack()`);
- Prep starting with the strip (`prepStrip()`).

F (the cut-off in the strip) is held. Tests: `tests/prep-strip-place.test.js`. `docs/band-options/brief.md`, `variants.js`, `shoot.js`, `shoot-strip.js`, `previews/`.

23 November 2026. Orders starts with the existing fold for routine functions. Live warnings keep their detail and actions, and the band and function-derived list updates wait through a held touch. [Council, decision and checks](band-options/brief.md#orders-starts-with-the-existing-functions-fold-23-november-2026). `tests/orders-functions-fold.test.js`.


## Venues: each kitchen its own project, address and book, 19 November 2026 (build step 2, merged)

Build step 2 of the second venue mix (`docs/second-venue-options/brief.md`), with no Venues room (`docs/venues-room-options/brief.md`). Each venue is `venues/<id>.json` (name, address, its own Firebase project and web settings; nothing secret) and its own GitHub environment (`VENUE_PROJECT` variable; `FIREBASE_SA`, `KITCHEN_PIN`, `OWNER_EMAIL`, `PLATFORM_EMAIL`, `PLATFORM_STAFF_ID`, `BACKUP_KEY`, `APPCHECK_DEBUG_TOKEN`). Every job that holds a venue's secrets runs once per venue in its environment and guards first (`scripts/venues.cjs guard`): nightly learning, cut-off pushes, backup (its artifact and file keyed by venue and project), Publish rules, Lock probe, live checks; Publish site makes each new venue's own copy (`scripts/venue-site.cjs`: its config, security header, name, an empty book and its QR) on `<project>.web.app`. Rules: two admins, the venue owner's Google with the `headId` PIN or the platform owner's Google with his own profile's PIN (`PLATFORM_EMAIL`, `PLATFORM_ID`), the venue admin unable to change, lock out or reset that profile; at Leichhardt both are one person and every rule is as it was (78 emulator rows, 18 of them fail on `main`'s rules, the 24 Leichhardt rows pass on both). The checklist for adding a venue and changing its head chef, the owner's steps and the published-rules order: `docs/venues.md`. Not built yet: the client offering Admin to the platform owner at a venue. 20 Nov 2026: #766 merged; Leichhardt's secrets moved into its `leichhardt` environment (verify, Nightly learning and Lock probe green, repository copies deleted); `venues/strand.json` and `venues/strand/` (qr.svg, qr.png, qr-sign.pdf, the same QR settings and sign as Leichhardt's) added. State of each venue: `docs/venues.md` (The venues now).

## AVC card reader, 19 November 2026 (second venue build step 4, the reader only)

The owner asked to build the AVC reader early, while the venue plumbing is built in its own session. `js/avc-reader.js` (`LK_AVC.read()` on text items, `LK_AVC.fromPdf()` on a pdf.js document) turns an AVC Live "Print Recipe" PDF into a hidden recipe draft: names and amounts only, money and codes never read or returned, kind and allergens left for the chef, house batches flagged to link, fails closed. Lazy and loaded by nothing yet. Owner's 13 real cards: 13 of 13 read, 60 lines (run locally, never in the repo). Tests `tests/avc-reader.test.js` (48), fixture `tests/avc-fixture.js` (made-up cards in both real layouts, and a small real PDF for pdf.js). Next: the private draft store, then the review card. `docs/second-venue-options/brief.md` (Built so far).

## Allergens checked or not, 19 November 2026 (chosen and built)

The second venue council found that an ingredient with no allergen tags read as allergen free: the card said "None in the ingredients." and Free from listed it. Reproduced in the stand-in (13 of 19 checks failed on the old code). Now an ingredient is checked (its allergens, No allergens `none: true`, or a checked recipe it links) or not; a recipe with a part not checked says "Allergens not checked yet", leaves Free from and counts as may have under Contains; the recipe form offers No allergens first on every row. Hand-set recipes are checked as a whole. Quick check: build it. The head chef chose how `js/data.js` counts: A, its untagged lines say `none: true` (186 lines), except 29 label-dependent products (49 lines: chips, bacon, ham, bought-in sauces and more) left Not checked, so 39 cards (29 of 74 guest menu dishes) say Allergens not checked yet until he reads those labels. B (check all 80 cards again) and C (a recipe-level tick) were not chosen. Older copies of file recipes take the file's checks by exact name (`LK_RX.carry()`). Files: `js/app.js`, `js/manage.js`, `js/overlay.js`, `js/recipe-print.js`, `js/functions.js`, `css/app.css`, `js/data.js`, `tests/allergen-check.test.js`. [Brief](allergen-check-options/brief.md).

## Print cards, 19 November 2026 (chosen and built)

The owner asked to print recipe cards: all or chosen, A4 or A5, upright or sideways, one page where it fits and keeping its context where not; then chefs only (head chef, sous chefs, admin). Round 1 Build smaller 5 of 5; round 2 B 41.5, A 38, C 32; the mix (B's list and paper card, A's one-card entry beside Change this recipe, C's remembered paper and bigger ingredients, a boxed allergen band) re-checked 8.5 and 7 of 10. Side views added after the owner asked about stacked dishes. A5 upright held back. Files: `js/recipe-print.js`, `css/recipe-print.css` (lazy, from `js/manage.js`), `LK_PRINT` in `js/controls.js` (shared with `js/functions.js`), `tests/recipe-print.test.js`. [Brief](print-cards-options/brief.md).

## Tutorial videos, 18 and 19 November 2026 (all 21 pages)

The head chef asked for tutorial videos of every page, the admin included, and one video of them all. They want chalk circles, a realistic free voice over, captions, the mascot, tap ripples, quiet music, Desktop and Phone cuts, and Drive. No app change, so no council; the PR's verdict is Not needed (tooling only). Built in `scripts/tutorials/` (`make.mjs`, `film.mjs`, `kit.mjs`, `overlay.js`, `fixtures.mjs`, `compose.mjs`, `voice.py`, `stage/`, `storyboards/prep.mjs`). It films the book on the click tests' stand-in, one Chrome per cut drawing finer, with Kokoro's voice, "Easy Lemon" (CC BY, credited) and ffmpeg. The trial was the Prep list in both cuts plus a voice sample pack; the head chef chose the American female voice (Kokoro `af_heart`) after hearing their own cloned voice, then said go. All 21 pages were filmed by five helper sessions, joined with `make.mjs join`; the picture-behind-voice drift (frames out of order, long intros) was fixed in `compose.mjs`. Note: `docs/tutorial-videos.md`.

In the book (19 November 2026): the head chef asked for the videos in Guides, the staff ones for everyone and the chefs' ones for the head chef, sous chefs and admin only. They chose YouTube unlisted, the proposed split, the phone cut on phones, and a quick check in place of the full council. `scripts/tutorials/catalogue.mjs` makes `js/tutorials.js` (lazy) from the storyboards and `order.mjs`; `js/prep.js` lists them as a Videos group (`gVids`, `gShown`), plays them over the page (`gvOpen`) and has the admin's links box (`vfHTML`, `saveVidLinks`); the links are in `tutorials/staff` and `tutorials/chefs` (rules: chefs only for the second); `index.html` lets youtube-nocookie.com into a frame. Tests: `tests/guide-videos.test.js` and the `tutorials` rows in `tests/rules/`. Note: `docs/tutorial-videos.md` (In the book). Moving previews (19 November 2026, the head chef chose Both from a mock-up): `scripts/tutorials/previews.mjs` makes `guides/videos/<id>-card` and `-wide` loops and stills; `gThumbHTML`, `gvBlockHTML` and `gvLoops()` in `js/prep.js` show them; since 19 November 2026 a loop plays only under a mouse, never on a touch screen (the head chef).

## Prep lines for a later day, 18 November 2026 (chosen and built)

19 Nov 2026: planning starts with tomorrow (`planDayOk()`), and the head chef without the admin sign-in on a device is told how to plan (`listHTML()`'s note). Tonight's list checks tomorrow's plan (`nightNow()`, `tmrPlanLoad()`, `tmrTwin()`, `tmrTwinSay()`; `twinPlan()` keeps a `dupOk` line). `tests/prep-ahead.test.js` parts 4, 4b, 7 and 7b; client-shapes rows.

The head chef asked to put items on the prep list for days in the future, then "only for admins". Round 1 Build smaller 5 of 5; round 2 A first with all six (4 to 4.5 of 5), C 3, B 2; the mix (A's day row and named add sheet, C's note and one column, B's tomorrow sentence) chosen 18 Nov 2026. Study, previews and built screens in `docs/prep-ahead-options/` (`packet.md`, `brief.md`, `capture-baseline.cjs`, `break-rollover.cjs`, `capture-previews.cjs`, `capture-built.cjs`). Built in `js/prep.js`: `planned()`, `planOK()` (the one gate), `planDayOk()`, `addDayOk()`, the `plan` field written by `newItem()`, `rollSource()` and `maybeRoll()` (a day of planned lines only is not a written day; its open planned lines roll; a planned twin from the night list is not copied), `firstAt()` and `startHere()` (never Waiting longest for being written early), `rowHTML()` and `listHTML()` (a later day). `css/app.css` (`.nb-later`, `.pa-cal`, `.pa-for`, `.pa-n`, `.pa-row`). `firestore.rules`: `planKept()` and `laterDay()` in the prep lines block (stricter; publish after the code). `scripts/nightly-backup.mjs` reads the next 28 days. Tests: `tests/prep-ahead.test.js`, `tests/rules/prep-ahead.test.mjs`.

## April Fools that people cannot see coming, 18 November 2026

The head chef asked for the joke to be smarter and less predictable for people fooled the year before. Round 1: Don't build yet, 3 of 5 (the other two Build smaller; all five cut another day, a decoy and a slow start, and keep "Year 2, Ann."). The head chef chose "Wait, get ready now": `foolsDay()` in `js/app.js` starts at 04:00 (it started at midnight), and `js/fools.js`, `LK_PREP.foolsMark()` and `firestore.rules` keep which joke each person got (`joke`). Tests: `tests/april-fools.test.js` (59), `tests/rules/client-shapes.test.mjs` (two rows). Study: `docs/april-fools-smarter-options/` (`proposal.md`, `evidence-packet.md`, `brief.md`).

## April Fools on Home, 17 November 2026

The head chef asked for a fake "hacked" Home on 1 April that says the person's name. Round 1 Build smaller 5 of 5; round 2 A 6.7, B 5.7, C 3.2 (the council recommended A ending on B's 1 APRIL). The head chef then asked for 24 jokes, a different one for each person every year, 35 seconds each. Review-only preview and pool in `docs/april-fools-options/` (`preview/fools.js`, `fools.css`, `build.mjs`, `snapshot.mjs`, `capture.mjs`, `widths.mjs`). Built the same day: `js/fools.js` and `css/fools.css` (lazy, 1 April and the admin preview only), `foolsSync()` and `LK_APP.fools()` in `js/app.js`, the Kitchen row `foolsAdminHTML()` and `LK_PREP.foolsIds()` in `js/prep.js`, `tests/april-fools.test.js` (49 checks), and `lk.fools.off` on every other test phone (`tests/lib.js`). The contract: `docs/april-fools.md`; the study: `brief.md`, `pool.md`.

## Function platters on Orders, 18 November 2026 (the mix chosen and built)

The head chef asked for the platter ingredients on the order list instead of the one Function stock line, worked out in a smart way. Council: Build smaller 5 of 5 (keep the one `fn-<id>` line, its ids, Orders tag, lines off and Cancel rules; sum on the phone; no written rows). Round 2: A 44, B 23, C 23 of 60, A first with all six. Recommended: A's closed What it needs fold on the function's own line + B's shared-order totals and Also on the list words, one helper shared with Prep's `fnNeeds()`. The head chef chose the mix. Built: `M.platterNeeds()` in `js/functions.js` (Prep's `fnNeeds()` calls it too), the fold in `js/prep.js` (`fnoFn()` to `fnoHTML()`, from `ordRow()`), `.fno-*` in `css/app.css`, `fnStock` in `js/data.js`. Tests: `tests/fn-order-needs.test.js` (42 checks). Previews from `docs/fn-order-ingredients-options/capture.cjs` (run from `tests/`). Brief: `docs/fn-order-ingredients-options/brief.md`.

## Opening the installed app again, 16 November 2026

The kitchen tablet's Home button reloaded the whole book on every tap. The manifest's `launch_handler` (`focus-existing`, then `auto`) keeps the open book, and the `launchQueue` consumer in `js/app.js` moves it to the address (`#/kiosk-home` is Home). Quick check: Build (no new tab, button, step or pop-up; 0 extra taps). Note: `docs/app-launch.md`. Test: `tests/launch-home.test.js`.

## Function sent, lines off, 14 November 2026

The head chef asked that a function's prep and order tasks come off once it is prepped and sent out (trigger: the last round ticked Sent; all three kinds of line). Council: Build smaller 4 of 5, round 2 A 3.4, C 3.1, B 2.3; the mix chosen. The maths is in `js/functions.js` (`roundSent()`, `allSentAt()`, `lineOf()`, `lineOff()`, run by node), used by the phones (`fnOffMark()` and the `fnOff*` helpers in `js/prep.js`, `offSlip()` and `offLine()` in `js/functions.js`) and by the 03:00 job (`scripts/fn-sent-tidy.mjs`, from `nightly-learn.mjs`). The ingredient link is `fnFor` on a prep line (written with the line, only cleared later; no rule, the cancellation budget); Put back writes `keep`. Tests: `tests/fn-sent-tidy.test.js` (25 checks), `scripts/fn-sent-tidy-check.mjs` (emulator), rows in `tests/rules/client-shapes.test.mjs`. Brief: `docs/fn-sent-tidy-options/brief.md`.

## Shifts by section on a person's page, 14 November 2026

From the same staff-data audit as the section renames: the person page showed only prep lines. Quick check Build (small); the owner said yes. `personShiftsHTML()` in `js/prep.js` uses `tsCount()` (Who has worked where), so no new read shape: `teamsum/main` once a kitchen day. `tests/team-person.test.js`: the line, a person with none, a failed read, late counts and one read for two pages (10 of 36 fail on the old code). Note: `docs/admin-pages-options/brief.md`, step 5, part 3.

## Renamed kitchen sections keep their history, 13 November 2026

The owner asked whether staff data should be linked together more. An audit found people already linked by a fixed staff ID, but sections stored by name in prep lines, wastage, the learned usual section and the nightly summaries, so a rename split their history. The owner: "I might rename sections." Chosen: option A of the audit (old names kept, folded on read), not ids on every line. Council quick check (small change). `kitSecs[].was` saved by `ksClean()`; `secFold()`, `secNow()`, `lineSec()`, `alsoNow()`, `ksSecNow()`, `ksWasHTML()` in `js/prep.js`; `api.secNow` folds in `js/admin-dashboard.js` (v5) and `js/admin-intelligence.js` (v8). Nightly jobs unchanged. `tests/section-renames.test.js` (17 of 25 fail on the old code). Note: `docs/section-renames.md`.

## A smarter book: audit and council, 13 November 2026

The head chef asked to make the whole book smarter: record tracking, easier inputs for staff and chefs, smart suggestions with fewer taps. Four read-only explorers mapped staff inputs, the head chef's records, the smart engine and the chefs' planning flows ([registers](smart-book-options/audit.md)). Two gaps were reproduced on the stand-in: Wastage (and Transfers) fill nothing when the item is typed in full, and Orders has no double-up check. Round 1 on 18 proposals: build first the two fixes, records that disagree (R4) and counting every suggestion (E1, 5 of 5); merge a day log and food safety records into one records page; not built: Add all, Send to to-do, platters from guest numbers. Round 2 on two screens, three designs each, scored by six reviewers, then a combined preview for each set. The owner chose both recommended mixes the same day, with no invoice tracking: built Filled for you (Wastage, Transfers, Orders; `tests/filled-for-you.test.js`) and Reports, Records (`recordsHTML()` in `js/prep.js`, the nightly `fs` count with `scripts/records-core.mjs`; `tests/records.test.js`, `tests/records-core.test.js`, `scripts/analysis-check.mjs`). The owner said yes on 14 Nov 2026 to the audit's fixes (built: Orders double-up, every suggestion counted, old loans in the Transfers report and CSV, On it and amount changes in the CSVs; `tests/smart-fixes.test.js`) and to keeping each day's cooling batch (the nightly job keeps it for Records: `coolDay()` in `scripts/records-core.mjs`; same pull request). [Brief](smart-book-options/brief.md).

## README split and housekeeping decisions, 12 November 2026

`README.md` went from 169 KB to 104 KB. Three sections moved word for word into their own notes, with a short summary left under the same heading: [The first screen on a phone](phone-screens.md) (34 KB, what each page shows first under 900 px), [Testing](testing.md) (21 KB, the story behind particular checks) and [Supplier order and catalogue](supplier-order.md) (11 KB; its data contract stays in `supplier-workspace.md`). Links in the moved text now point from `docs/`. The owner also chose to keep Chicken Adobo and Pork Knuckle hidden (`head-chef-decisions.md`) and to keep the three page toasts as they are (`open-work.md`, Checked and kept).

## At a glance on Reports, Team, chosen and built 12 November 2026

The owner asked whether the admin panel says what the book records in clear, easy language. Round 1 Build smaller (5 of 5): no new "Worth a look" box; the Team page's findings first, worded as time-bound activity. Round 2 A first (6 of 6) over Dashboard cards (B) and a weekly Inbox row (C); the owner asked for a better look and chose Look 1, the Dashboard's headline cards. The council's break-it review found three faults in the Team report (a renamed section read "nobody", old counts showed as the whole time, missing order days dropped standing order candidates), fixed first in #682 (`tests/team-report-truth.test.js`). Built in #683: `tsCount()`, `tsStatus()`, `glanceHTML()`, `whoWorkedHTML()`, `standingRows()`, `standingLost()` in `js/prep.js`, `.tm-glance` in `css/app.css`, `tests/team-glance.test.js`. Record: `docs/team-glance-options/brief.md`.

## Housekeeping, 11 November 2026

`CLAUDE.md` went from 48 KB to 35 KB. Four long sections moved word for word into notes, and `CLAUDE.md` keeps a short version of each under the same heading: `docs/keeping-usage-down.md` (Keeping usage down, What GitHub enforces), `docs/easy-to-break.md` (Things that are easy to break, Changes that went wrong before) and `docs/coding-rules.md` (Coding rules). The legacy session diagnostic (`scripts/session-check.mjs` and its workflow, 22 Oct 2026) is removed: it was run by hand only and nothing called it. Current session and grant checks: `docs/device-sessions.md`, `tests/rules/device-auth.test.mjs`.

## Cross-training and admin Today, chosen and built 10 November 2026

The head chef asked to remove written assessments, improve cross-training and consider restyling the admin dashboard. Both rounds ran on synthetic previews. Cross-training: Build smaller (5 of 5); recommended R retires the assessment screens (data kept), one Reports page "Who has worked where" from shifts in `teamsum/main`, and a planner line only where a pairing is possible in this plan, at most two a shift. Admin Today: Build smaller (3 of 5); recommended R puts needs first, keeps one always-visible comparison table with today's change rule, folds only the charts and removes the laptop picked-row pane (a departure from 8 Nov for the head chef). Chosen by the owner and built the same day: `js/prep.js` (Training and Assessments pages out, a saved retired page opens the Inbox, `whoWorkedHTML()`, `tmLearnHints()`, `adminHeadingHTML()`), `js/admin-dashboard.js` (loader `?v=4`, `LK_DASH` API 1 kept: needs first, no picked-row pane, `cmpHTML()`, `chartsHTML()`), `css/app.css`; tests in `admin-nav`, `admin-dashboard`, `admin-inbox`, `todays-team`, `team-person` and the other admin files. No reads, rules or saved fields changed; `training/*` kept. [Cross-training brief](cross-training-options/brief.md), [Admin Today brief](admin-dashboard-restyle-options/brief.md).

## On it job times and Waiting longest, 10 November 2026

Prep drops "Usually takes" (it timed a line from written to ticked, so a line written at 07:00 and ticked at 15:00 read 8 h). The tick keeps the On it stamp, hidden on a ticked line, and the admin's Insights, Timing shows a **Time on it** card: from On it to the tick, per job, typical and slow days. Start here tags waiting lines "Waiting longest" with no time and orders them by when each line was really written (`byFirst()`), so an overnight copy no longer reads "Waiting since 00:08". `js/prep.js` (`startHere()`, `tickNow()`, `ptSave()`, `onTook()`, `onItHTML()`), `tests/on-it-timing.test.js`, `tests/prep-on-it.test.js`, `tests/written-late.test.js`, a client shapes row for the tick that keeps the stamp. No new reads and no rules change. Detail in `docs/prep-book.md` (search "Time on it"). Pull request #664.

## Home section board, 10 November 2026

On today on Home is a small board, sections down and shifts across (`homeRotaHTML()`, `.hm-rota`), each name with its break and "back 15:00" in bold while on one; up to three shifts share a board, four or more stack one board per shift. The full-team fold shows only when the card holds one shift's coworkers. The head chef chose C from three previews in the real app: a synthetic day of 8 chefs went from 858 px to 446 px on a phone. `tests/home-rota.test.js` (57 checks). No reads, rules or saved data change. [Contract](home-staff-first.md). Pull request #658.

## Functions ahead of time, 10 November 2026

The head chef could not find a Saturday function on Tuesday and asked how to get everyone's attention on a function during the week. The band shows a function only on its order day, the day before and the day; Home's Coming up sits at 955 px on a 390 px phone with a team saved (Implemented app). Round 1: Build smaller, 5 of 5. Round 2: A (quiet Next function line) 39, C (once-per-person heads-up card) 38, B (week strip and milestones) 26; five of six recommend a mix (A's line as the base, C's card under Your day collapsing to the line, B's open-only rule and Orders tag), previewed in `design-mix/` and endorsed with changes by all six and re-checked by four. **Chosen 10 Nov 2026: the mix**, line kept for everyone, Function tomorrow card shown to everyone once more. Build in three pull requests (brief, Build plan). [Brief](function-ahead-options/brief.md), [evidence](function-ahead-options/evidence.md). Built on 10 Nov 2026: step 1, the work-page line (`tests/fn-ahead.test.js`), and step 3, the Orders tag (`orderTag()` in `js/functions.js`, `ordRow()` in `js/prep.js`, `.o-fn-tag`, `tests/fn-order-tag.test.js`, 45 checks). Step 2, the Home card (`tests/fn-home-card.test.js`). Step 4, who has seen it (`huSync()` and `seenHTML()` in `js/functions.js`, `fnseen` with `fnSeenOK()` in `firestore.rules`, `tests/fn-seen.test.js`): one write per Got it, one read when a chef asks, a looser rule published before the client. Steps 1 to 3: no reads, writes or rules.

## The New Year show, 17 November 2026 (built)

The owner asked for fancy New Year animations, then for Home's own pieces to burst and rockets to "go crazy", then for the cards and icons to dance, and approved a playable preview. Quick check, not a council round: the head chef's own design. Built: `newYearShow()`, `showStop()`, `dance()`, `DANCE`, the firework and kitchen-burst pictures and the `new-year-streamers` preset's `show` in `js/seasonal/theme-effects.js`; `#kb-ny-show` and the `burst` ambient motion in `css/seasonal-effects.css`; `tests/new-year-show.test.js`. Note: `docs/seasonal-celebrations.md` (The New Year show), with the exception to the celebrations' rules for these two days.

## Festive hats on the mascot and a Christmas countdown, 17 November 2026 (built)

The owner asked to dress the mascot for the celebrations, then for a Christmas countdown. Round 1 Build smaller 5 of 5 (hats only, never animated on, no bandana colours, no dress-up play); round 2 B first for 5 of 6, the blend (A's hat on every frame, on Home only) named by 5 of 6; the countdown K2 (Coming up) for all six. The owner: "go with your recommendations, both in one pull request". Built: `HATS`, `HEAD`, `hatDraw()` and `wear()` in `js/mascot.js` (now `?v=4` from `js/app.js` and `js/prep.js`), `mascotHat()` in `js/app.js`, `countdown()` in `js/seasonal/seasonal.js`, `scripts/mascot-head-points.py` (run only when the art changes), `tests/mascot-hats.test.js`, `tests/christmas-countdown.test.js`. Notes: `docs/mascot-festive-options/brief.md` (both rounds, the mix, the evidence), `docs/kitchen-mascot.md` (Festive hats on Home), `docs/seasonal-celebrations.md` (Coming up).

## AI drawing in the studio, 18 November 2026 (round 1 only; waiting for the owner)

The owner has US$100 of Claude API credit and asked whether Claude could draw in the app, limited per day and before the credit runs out. Round 1: Build smaller, 3 of 5 (the head chef and the skeptic: Don't build, not now). All five: only Claude picking and placing the book's own library pieces, never a whole new SVG (no parts means no Pass labels for the allergen lens). Three of five: prove it offline first, against Draw it for me (98% matched, plating median 0.01 since 15 Nov). The lead recommends that bake-off (about US$10 to 15) before round 2. `docs/ai-drawing-options/brief.md`, `proposal.md`, `shots/`. 24 Nov 2026: the owner chose the bake-off; `scripts/ai-bakeoff/` runs it (Claude places the book's parts on all 81 dishes, scored by `tests/plating-check.js`, US$15 cap, a blind page of 15), run on the owner's Mac on 26 Nov 2026: the head chef picked Claude's plate 10 times of 15 blind (Draw it for me once, neither 4, three of them boards), at US$2.46 for all 81 (US$0.03 a plate, 9 s median wait). `tests/plating-check.js` scored Claude worse (median 0.44 against 0.01) and disagrees with the eye on loaded and share dishes, so it is not a gate for AI plates. Round 2 (26 Nov 2026): a design frame, designs A (in the note, seconds), B (two buttons, a panel) and C (tonight, a review page), seven scorers (first place A 4, C 3; B last for all seven), and a blend endorsed in follow-up by the UX designer, screen designer and keeper: Ask Claude tonight in the book's note, the nightly job (about US$0.19 for a night's first plate, US$0.03 for each further one; no Blaze or header change), a Claude's plates chip in Recipes & drawings, Claude's plate full size on the canvas and Save keeping the plate on screen. `round2/`. Chosen 26 Nov 2026: the blend, and the drawings already saved stay (the bake-off's plates are not filled in); the build plan is in the brief's Chosen section.

## A smarter mascot, 17 November 2026 (round 1 only; Orders and Functions held a month)

The owner asked for the mascot to say time-sensitive and page-related things, maybe on every page. Round 1: Build smaller, 4 of 5 (skeptic: Don't build). All five: not on every page and not instead of the cut-off and function bands; Home is where he talks, and the welcome he now says already changes with the person's shift. Four would draw one narrow plain-type line under his welcome, copied from Coming up's first row with its gates. Waiting for the owner. `docs/mascot-voice-options/brief.md`, `proposal.md`.

## The mascot a little more present on the shared screens, 17 November 2026 (study; the Home welcome and A built, #741)

The owner asked for the mascot to be "a tiny bit more dominant" on the shared kitchen screens, because new lines keep coming and the prep list barely ever finishes. Read in code: lines written tonight for tomorrow sit on today's list under "Tonight, for tomorrow" and count as open, so once tomorrow's list is started today's list cannot finish. Round 1: Build smaller, 5 of 5. Round 2: A (today finishes today, one count everywhere) 24 of 30 and first for all six, C (a still in the Handy header) 15, B (a done line on All) 13; the preview had flattered B, which by the book's own rule is silent once each section has a line for tomorrow. Recommended: A built whole, drawn as R (the header, Home's bars, Closing soon, the waiting marks, the finish and a section's tab on one cut, only with a real night list). Waiting for the owner's choice. `docs/mascot-presence-options/brief.md`, `designs.md`, `proposal.md`, `evidence-packet.md`, `evidence/`, `preview/` (review-only).

## The finished words on the kitchen's wide screens, 11 November 2026

The owner asked to enhance the mascot "at least on desktops" and said the kitchen works on five 21 to 24 inch screens, one in every section. On a 1920 x 1080 screen the mascot was 64 x 85 px, the section's sentence was 16 px for 9 seconds, and the card never showed on a section's own tab (`finOk()`), so a screen kept on its section's tab showed him on Prep 0 times a day. Round 1: Build smaller, 5 of 5 (bigger only at a finished state, in the page, words first; no resident, no wall board host, no new moments). Round 2, six reviewers, scores from 1 to 5: A (words first) 21, B (the finished page is his) 22, C (beside the page) 12; B first for four, C last for all six; four of six named one blend. **Chosen 11 Nov 2026 ("yea lets go") and built in #677**: from 900 px wide a finished section's own tab says the slip's own sentence in the page, 40 px where it fits, with the mascot under his words, 96 x 128 px at most, never taller than his words, and a still; the finished list's card says it the same way and only there is he 192 x 256 px, with his one Serve play. In `js/prep.js`: `secSaid()` (one sentence for the slip and the page), `secPage()` (the tab's gate), `secDue()` (the words come with the server's answer), `finFit()` (after each draw, a resize and a change of signal: words first, one size for both states on a screen from the room in view above the slip, then the largest mascot that fits, then none; under 900 px, with no signal or with an older stylesheet the book is as it was), and `finPaint()` keeps the read out and the play with the finished list. `.nb-scene`, `.nb-w40`, `.nb-w28`, `.nb-f192`, `.nb-f96`, `.nb-f64`, `.nb-f48`, `.nb-f0`, `.nb-noart`, `.nb-fin-sec` in `css/app.css`. No reads, writes, rules or saved data. `secView()` and `secWaiting()` are the slip's and the page's one copy of the view and of nothing waiting; `itemsCold` is the list's own word that its last answer came from memory. `tests/mascot-wide-finish.test.js` (247 checks; 96 of 233 fail on the files before). [The mascot note](kitchen-mascot.md#the-finished-words-on-a-wide-screen); the study: [brief](mascot-desktop-options/brief.md), [designs and measurements](mascot-desktop-options/designs.md), [packet](mascot-desktop-options/evidence-packet.md), [proposal](mascot-desktop-options/proposal.md), the review-only preview and its walk in `mascot-desktop-options/preview/` (nothing the book loads), nine Preview pictures in `evidence/` (about 1 MB).

## The mascot cheer study's record on main, written 11 November 2026

The record behind the finished-list card (#671) and the slip's section sentence (#673): `docs/mascot-cheer-options/brief.md` (the owner's ask, the research, round 1 Build smaller 5 of 5, three designs, round 2, the mix, the recommendation, break-it findings, Chosen), `ideas.md` (the research in six lines, 30 ideas in nine families, with the ones still open: Thanks from Chef, started and finished, the pack down card, the Top tickers strip), `designs.md`, `proposal.md`, `evidence-packet.md` and ten Preview pictures in `evidence/` (1.1 MB in all). Notes and pictures only: nothing the book loads. The review-only preview code, both verification files and the other 166 screens and films stay in pull request #670, which is kept off `main`: it sat on the mascot studies branch (#654, closed) and was about 48 MB with it. What is built is in [the mascot note](kitchen-mascot.md); the study's pictures are Previews, not the built book.

## A finished section, on the slip, 10 November 2026

The owner said go ahead on step 2 of the council's recommendation (pull request #670; the council split three to three and advised waiting about four weeks after the card). When this phone's tick finishes a section of two or more lines and the tick's own write is answered, `secSay()` in `js/prep.js` puts one line of words on that tick's own slip, where it stands, with no redraw: "Sauce is done. Grill has 1 left." (`.p-toast-two`, `.p-toast-say`). True on every screen or not said: done means every line of the section anywhere (`secLines()`), and the next section is one the All list, its own tab and Home count the same (`secNext()`, with `tonightLine()`, the rule `pageBody()` now uses too). `secWords()` checks it again on every draw and takes it away for good; `secFit()` takes it off when it would not fit on one line or would grow the slip. Decided once at the answer; never late (under 3 seconds of the slip left, or the slip not on screen); never on another slip; once a kitchen day per section per device, kept and read out after 2 seconds (`lk.said.day`, private); on All or a section's own tab only. No art, reads, writes or rules. Two break-it reviews before the code, a read of the Firestore SDK source and an independent review of the build shaped it (7 of 140 checks failed before the review's fixes: leaving for Home or a recipe inside 2 seconds, the room beside the sentence, more names that read wrongly): the SDK answers a write's promise before its listeners hear, so `tests/fake/firebase-firestore.js` gains `__fake.answer()` for that order. `tests/mascot-section-done.test.js` (157 checks, the phone measured in Barlow; with ten guards taken out of the code on purpose, 10 of them fail), names in `tests/design-patterns.test.js`. [Note](kitchen-mascot.md#a-finished-section-on-the-slip), [pattern](design-patterns.md).

## Mascot under a finished prep list, 10 November 2026

The owner approved the council's recommendation (pull request #670). When every line of today's own prep list is ticked and the server has every tick, `finOk()` in `js/prep.js` draws `.nb-fin` in place of the page's "ticked off" sentence: the mascot (`.mascot-still`, `LK_MASCOT.sprite()` in `js/mascot.js`, now loaded as `?v=2` by `js/app.js` and `js/prep.js`) beside "Every line ticked. 6 of 6." and the page's own pointer to Done today. `finPaint()` runs after each draw, moves the still into the new markup and plays Serve once on the phone whose tick finished the list (`finNote()`, still true by `finStill()`), after the ticked lines have left, once a kitchen day (`lk.fin.day`); then the Welcome pose. A state, not an event: nothing while a line is left or Not sent; Undo, another phone and a reload correct it. Not on a one-line list, a section's tab, the wall board or another day. No reads, writes or rules. `tests/mascot-finished-list.test.js` (81 checks), names in `tests/design-patterns.test.js`. [Note](kitchen-mascot.md#under-a-finished-prep-list), [pattern](design-patterns.md). The slip sentence (step 2) followed the same day, above.

## Kitchen mascot on Home, 9 November 2026

The owner chose a per-person shuffled daily action of all 11 mascot actions, design A (plays once, then the Welcome pose) at the right end of the Welcome row, and a tap that replays today's action. `js/mascot.js` (lazy, `LK_MASCOT.api` 1, loaded by `mascotSync()` in `js/app.js`), `art/mascot/` (11 compact sprite sheets and 11 stills, loaded with `?v=1` so `sw.js` never keeps them), `LK_PREP.whoId()`, `.mascot` and `.mascot-host` in `css/app.css`, `tests/mascot.test.js` (92 checks). No reads, writes or rules. Since 10 Nov 2026, when the varied welcome fills the corner it stands on the Your day card, then makes room (`.mascot-room`) ([note](kitchen-mascot.md)). [Feature note](kitchen-mascot.md). The artwork, both council rounds and the placement mock are in pull request #654.

## Per-person service and section review, 10 November 2026

The head chef requested both service/shift and section pickers beside each selected person and then chose **C, Roster and focus**, saying "okay lets go with c". [The feature review](team-page-options/brief.md) preserves frozen source `29258e6`, original current-contract packets, Build smaller (5 of 5) and six independent design rankings: C first four times and A twice, scores C 16, A 14, B 6. The exact original C flow is chosen, with dissent and the rejected all-three blend retained. [The implementation contract](team-page-options/implementation.md) covers row view state versus membership, responsive break details, disclosed week, reachable dated Save, saved-today authority and preservation of full production defaults/references. New A/B/C labels are separate from the 9 November worksheet. Implemented-app evidence must retain its own source, shell, forms, font conditions and actual task/row measurements; preview checks do not establish production recovery, permissions or rollover.

## Operandio daily window, 10 November 2026

The owner approved expiry at 21:00 Queensland even for an unfinished batch, a visible inert overnight clock and unarmed idle at 10:00 until a fresh manual Start. One batch per window retains separate manual stages and shared recording confirmations; expiry stops pings/chimes without claiming external work was recorded. `js/cooling-core.js` derives the window and active run, `js/cooling.js` retains the canonical raw run for revision checks, and the existing UI preserves the B desktop pill and fixed mobile ring with neutral **Back at 10:00** status. `js/prep.js` lets logically expired retained records pass the existing Move PIN check. The timer adds one immutable `windowAt` stamp on new starts so a queued old start cannot become tomorrow’s batch; legacy records remain readable. The mixed `firestore.rules` tighten operating hours and permit replacing an unfinished prior-window batch. Publish rules before the client; older clients need **Update**. No reset write, job, additional subscription or query. The raw timer and confirmation records remain available to existing backup/recovery. [Contract, quick check and current validation](operandio-cooling.md#daily-window-10-november-2026).

## Operandio shared confirmation, 10 November 2026

The owner approved the audit’s recommendation and live implementation: one explicit staff declaration clears each stage’s reminder for the kitchen, while **Not yet** leaves a quiet check on the existing clock. The same stage presents once per device across page changes, reloads and logins. `js/cooling-core.js`, `js/cooling.js` and the existing UI handle independent confirmation states and accepted-write feedback; `js/prep.js` supplies the second named subscription, write authority, local presentation storage and browser export. This earlier release added the bounded `cooling/recorded` record without changing `cooling/current`, publishing its additive rules before the client. `scripts/nightly-backup.mjs` and `scripts/backup-recovery-check.mjs` preserve exact confirmation timestamps and actors. The extra live document costs one read on subscription and each accepted confirmation; ticks do no database work. The later daily window above bounds outstanding checks and adds a stamp to new timer records. [Decision, quick check and validation](operandio-cooling.md#shared-confirmation-10-november-2026).

## Varied Home welcomes, 10 November 2026

`js/app.js` extends the chosen named welcome with short random phrases and authored wishes for the active celebratory calendar occasion. Keep the phrase through paints and renames, change on Home re-entry/day/identity/occasion, avoid the previous phrase, and retain neutral locked/public headings. Existing compact sizing counts the complete heading. No saved name/history, network read, timer, new asset or rule. The [feature record](staff-personalisation-options/brief.md#varied-welcomes-10-november-2026) owns the quick check, failure scenarios and verification; `tests/home-welcome-randomiser.test.js` covers the new behaviour. Since 10 Nov 2026 it also adds Queensland time of day words and the person's shift moment from the held plan (`LK_PREP.homeGreet()`, `lk-greet`) ([record](staff-personalisation-options/brief.md#shift-and-time-of-day-welcomes-10-november-2026)).

## Staff welcome A and personalisation audit, 9 to 10 November 2026

The [bounded whole-app personalisation audit](staff-personalisation-options/brief.md) records existing identity context, source evidence, independent role-based review and the reproduced rename/initial inconsistencies. On 10 November the owner chose A, Welcome at the top. `js/app.js` adds the full-roster-name Home heading and weekday/date, repaints current identity after a rename, and shares one Unicode-aware initial helper across the hat, menu and Settings. `css/app.css` wraps names and uses smaller relative type for long phone headings. The original council split between A/B, with the visual reviewer preferring C; preserve that dissent and distinguish the [historical previews](staff-personalisation-options/index.html) from final implementation measurements. `tests/staff-personalisation.test.js` covers the focused identity and greeting contract; the brief owns final checks and release status. No new read, rule, saved-data or permission change. First-daily Home routing in PR #599, Kitchen mail sender wording and later Orders filters remain separate scope.

## Working guidance reconciliation, 10 November 2026

The head chef approved reconciling the 7 to 9 November work: `CLAUDE.md` now follows the [shared modal cancellation contract](adaptive-controls.md#shared-modal-frame-9-november-2026), retaining mandatory gates and pending-save guards. The [council](../.claude/skills/service-council/SKILL.md#try-to-break-it) explicitly checks relevant calendar/deadline/recurrence boundaries and required-record readiness separately from 04:00 unlock. [Current design contracts](../.claude/skills/service-council/SKILL.md#current-design-contracts) separate Preview from Implemented app measurements and require complete-shell/full-form validation before layout readiness. Redesign and notebook summaries below distinguish delivered work from historical proposals and dated verification.

## Orders request list and smaller cut-offs, 9 November 2026

The owner clarified that Orders is the staff request list, followed by separate supplier preparation and manual external ordering, then chose C after the council and three previews. `docs/order-list-options/` holds the review and implementation record. Round 1: Build smaller, 5 of 5. Round 2: five of six preferred C; scores C 17, B 13, A 6. The new starter's written View cue is included in C, alongside Add request. The current design has one flat chef request list and a compact native supplier cut-off disclosure with View / Hide; item ticks and supplier confirmation remain independent. The owner's 10 November follow-up removes waiting-age labels, earlier-day groups, creation times and rollover reminders from staff Orders while keeping all requests and access. Chef age context remains. Orders no longer loads the supplier catalogue, and there are no new reads, listeners, saved fields or rules. The [brief](order-list-options/brief.md) separates synthetic preview evidence, implementation checks and release status.

## Council design references, 9 November 2026

The head chef requested the seven-app recommendations as standing council guidance. The [service council](../.claude/skills/service-council/SKILL.md#design-references) owns the principles, evidence questions and comparison format. Its reviewer briefs pass them to every reviewer in both rounds; small changes use a short reference-fit note. Whole-app audits share the criteria through section 5 of their brief. Current contracts and approved designs win. `CLAUDE.md`, the README and the pull request template point sessions to this guidance; the advisory Council check remains unchanged.

The follow-up request makes [current design contracts](../.claude/skills/service-council/SKILL.md#current-design-contracts) explicit: every fresh reviewer receives the same relevant excerpts, source commit and evidence. Visual work checks surface purpose, operational states, non-colour cues, exceptions, rendered contrast and service continuity. Briefs separate Contract fit from reference preferences and name unresolved evidence or proposed departures. This extends the existing rounds and quick checks without new agents, palettes or app changes.

The head chef then required three structurally different designs and a clear recommendation that explicitly considers a mix of all three through the seven-app principles. [Compare a mix](../.claude/skills/service-council/SKILL.md#compare-a-mix) records contributions, rejections, conflicts and cost. A recommended blend needs one combined preview, its own measurements and clear review status; original scores do not transfer. The same rule applies to whole-app redesigns. Small-change and fix exemptions remain.

The accepted [Try to break it](../.claude/skills/service-council/SKILL.md#try-to-break-it) improvement makes the existing Skeptic challenge concrete failure paths in both rounds, with the Keeper covering technical recovery. Findings record trigger, expected/observed result or hypothesis, impact, bounded evidence and disposition. Quick checks apply relevant scenarios themselves; whole-app audits assign the duty to an existing reviewer. No extra round, reviewer or live-data testing is introduced; security details remain private.

## Cleaning schedule and checks, 9 November 2026

The owner requested the supplied unbranded 26-task programme and then the ordered 25-step Hot larder, Grill and Pans pack down in the existing Cleaning page. Keep the chosen C daily notebook + A chef week review. [The current contract](cleaning-schedule.md) covers explicit imports, Sunday deep cleaning, two-day drip trays anchored to 9 November 2026, immutable plans, per-event checks, Pass mapping, blocked states, audit snapshots and the temperature reminder. `js/cleaning-schedule.js` is a lazy runtime dependency, never a startup or saved-shell file.

## Shared book, block and banner surfaces, 9 November 2026

After the three actual-app colour previews, the owner approved B's book structure with A's purpose meanings and C's restraint, implemented in the existing colour-consistency PR #632. `docs/surface-colours.md` records the chosen contract, original council scores and new-starter dissent. `css/app.css` owns shared work, people, paper and reference tokens; work books including Orders use steel, people use sage, interiors stay warm paper, current live boards stay charcoal, and amber/green/red retain local operational meaning. `docs/design-patterns.md` defines the bounded surface exception to the attention-fill rule; `docs/colour-coding.md` retains the earlier status audit and tests. No new controls, geometry, reads, rules or saved fields. The 42 matched screenshot pairs across 14 scenes and three widths retain all 2,202 measured boxes; no overflow or browser errors. The new surface test passes 172 assertions and 12 focused test files pass. Screenshots, measurement summary and broader gate/release references are in the feature note.

## Grill and Pans prep minimums, 9 November 2026

The owner supplied both station sheets and asked to use them in the existing prep feature. `scripts/import-prep-standards.mjs` performs a bounded transactional, create-only setup with dry-run, exact section resolution and conflict refusal. `scripts/prep-import-crypto.mjs` keeps operational source data encrypted outside the application assets; `.github/workflows/prep-minimums.yml` uses existing server secrets and removes temporary plaintext. Synthetic transaction and tamper checks are in `tests/prep-standards-import.test.js` and `tests/prep-import-crypto.test.js`. Source preparation, stand-in UI checks and production setup evidence are recorded separately. No app layout, daily work, permissions, rule or rollout change. [Contract](prep-standards.md#grill-and-pans-setup-9-november-2026).

## Shared modal frame, 9 November 2026

The owner approved the existing picker frame across all dismissible sheets: touch-visible ×, matching title/spacing/corners, swipe cancellation and one 768 px responsive breakpoint. `js/controls.js`, `css/app.css`, menu history in `js/app.js`, native-dialog queue recognition in `js/prep.js` and occasion history in `js/seasonal/theme-bridge.js`. Real forms, native dialogs, guide pages, cooling and gestures are covered by modal-frame, modal-overlays, modal-close, swipe-dismiss, cooling, seasonal and the full Click tests. No reads, saved fields or rules change. [Contract, quick check and comparisons](adaptive-controls.md#shared-modal-frame-9-november-2026).

## Supplier Latest/Earlier purchase labels, 9 November 2026

The head chef selected A, Label the reference, after the [council and three visual directions](supplier-last-order-status-options/brief.md#chosen). Latest order / Earlier order uses loaded order IDs, keeps quantity/date visible and adds no read, tap or measured row height. `js/suppliers.js?v=24`, its loader in `js/app.js`, `css/app.css` and the focused `tests/supplier-order-status.test.js` implement and check the labels. Unknown history remains neutral, including old-record replay after a failed read. [Actual measurements and screenshots](supplier-last-order-status-options/brief.md#implementation-evidence).

## Planning staff sections ahead, 9 November 2026

The later requested empty-break-board refinement hides only confirmed valid empty current status; clock paints can show it again without reads or replacing draft inputs. The notebook suite passes 76 checks, including four failures on the prior source. [Contract](team-notebook-options/brief.md#hide-a-confirmed-empty-board-9-november-2026).

The head chef requested dated section planning a week ahead, reviewed three isolated previews, then chose A, a week strip in Today's team, and authorised coding. Round 1: Build smaller, 5 of 5. Round 2: A first for 6 of 6. `js/prep.js` and `css/app.css` extend the roster notebook with Monday to Sunday, previous/next week, Today, written day status and dated Save. Each date retains its own memory-only draft and version, separate from today's live record. Future saves do not invalidate today's staff view; older dates are read-only. The week query is bounded, with no listener. `tests/team-week.test.js`, existing team/Home/device/read-budget checks, the design registry and the real-emulator client shape matrix cover the changed contracts. `docs/team-week-options/` retains the proposal, previews, council, actual-app screenshots, density measurements and release status. [Feature record](team-week-options/brief.md).

## Quieter team management review, 9 November 2026

The head chef asked to tidy the noisy planner across the existing management entry points, initially chose A, Quiet notebook, one list, then changed to **C, Person worksheet**, on 9 November 2026. Round 1 remains Build smaller, 5 of 5. Round 2 remains A first for 5 of 6, scores A 16, C 13, B 7; the new starter preferred C. [Three isolated interactive previews](team-tidy-options/index.html) retain that comparison. C keeps one person list, each row's own section picker, visible break summaries and labelled details, compact date/status and a single dated Save before secondary tools. Week navigation, configured shifts, Whole day, independent date drafts, saved current-break authority and current access/data contracts remain. C is implemented and locally verified: six focused suites passed 430 checks, 15 integration files passed, and twelve actual-app route/width/text captures preserve read counts and target sizes. C was deployed in #639; its live suite was cancelled, not passed. The later selected-day refinement in #645 passed Pages and Live click tests. See the [notebook release evidence](team-notebook-options/brief.md) for the bounded results. The brief keeps the earlier A measurements and checks as historical evidence, separate from C's results. [Feature record](team-tidy-options/brief.md).

The head chef then specified Who's working?, an inline staff/service multi-selector with explicit Add selected staff into the draft and repeat group adds. No staff member starts selected; the current service is visibly preselected. Unfinished quick picks stay private and separate by date/shift, participate in protected-work guards and clear on handover. Spread them separately chooses each break's duration and the interval between group starts; After previous break retains the default, while shorter intervals allow deliberate overlap. The existing one/two/all-together modes and one dated Save remain. The brief records a session quick check reusing the original council, with actual implementation measurements and passed local checks. It shipped in #639; the later #645 release passed Pages and Live click tests. [Follow-up contract](team-tidy-options/brief.md#whos-working-and-independent-break-spacing).

## Each supplier item's last order, 9 November 2026

The existing supplier row shows its last recorded quantity and Queensland date, including purchases omitted from the newest supplier order. One bounded history page on selection, explicit Older orders coverage and no new saved fields for this reference. Split entries merge their own and inherited history chronologically, at most 42 order reads for 20 returned rows. `js/suppliers.js?v=24`, `css/app.css`, the lazy URL in `js/app.js`; `tests/supplier-last-ordered.test.js`, supplier workspace, quantities and module versions. [Contract, quick council and verification](supplier-workspace.md#each-items-last-order-9-november-2026).

Moved from `CLAUDE.md` on 8 November 2026, word for word, so the file every session loads keeps one short row per note and a short list of files. This page keeps the full rows: the dates, the chosen designs, the tests and the notes for each file. Search it for the note or file name you need (Grep), then read that row.

When a note or a file is added: its full row goes here, and one short row (what it covers, where it is) goes in `CLAUDE.md`. When the two disagree, the note itself wins, then `CLAUDE.md`.

## Operandio daily lockout, 9 November 2026

Historical release, superseded by the 10 November daily window above. The owner originally requested disabling the timer after the second deadline until the following Queensland midnight. The core, controller, UI, rules and matching stand-in enforced that date gate without a reset write. Its checks covered roles, refreshes, two screens, exact midnight and cross-midnight deadlines. [Historical contract, quick check and checks](operandio-cooling.md#daily-lockout-9-november-2026). Its client-before-rules release order no longer applies: publish the current daily-window rules before the client.

## Sheet and modal close button, 9 November 2026

Historical rollout, superseded by the shared modal frame above. The owner initially requested a small × on bottom sheets and modals for non-touch screens. The shared `SwipeDismiss()` helper in `js/controls.js` adds a missing header close using the original cancellation callback. `css/app.css` controls pointer/hover visibility and title spacing; `js/app.js` and `js/upkeep.js` keep the visible control in their keyboard loops. [Contract and verification](adaptive-controls.md#swipe-to-close-9-november-2026); `tests/modal-close.test.js`, `tests/update-confirmation.test.js` and existing overlay/swipe checks. No reads, rules, stored fields or saved-shell manifest changes.

## Colour meanings, 9 November 2026

The owner requested a whole-app audit and authorised the council to decide whether consistent coding should be applied. Five independent role reviewers recommended a bounded operational-colour pass. `docs/colour-coding.md` records the route-family inventory, decision, exceptions and verification. `css/app.css` owns shared light/dark failure and success tokens; `css/cooling.css` uses the shared failure treatment. `docs/design-patterns.md` defines their use. `tests/colour-semantics.test.js` verifies actual state contrast, semantic consistency and readable claimed Prep work; `tests/prep-on-it.test.js` retains takeover/tick behaviour, and `tests/design-patterns.test.js` guards the documented tokens. No data, permissions, listeners, shell membership or service steps change.

## Swipe to close, 9 November 2026

The owner requested swiping to dismiss the existing sheets and modals. The small-change quick check retains the same layout, visible rows and service taps. `js/controls.js` shares header/grip drag handling and routes dismissal through the original backdrop/Cancel action; `css/app.css` adds pointer feedback and reduced-motion support. [Contract, council and verification](adaptive-controls.md#swipe-to-close-9-november-2026), [shared pattern](design-patterns.md#over-the-page); `tests/swipe-dismiss.test.js`, `tests/adaptive-controls.test.js`, `tests/overlays-back.test.js`. No new reads, rules or saved data.

Fixed 15 November 2026, after the owner said swiping did not seem to work: on phones the grip was a 44 x 5 px target, so the top of 12 of the 14 sheet families took no touch, and a flick that slowed as the thumb lifted stayed open. `css/app.css` makes every phone grip a full-width 23 px touch strip (same height, nothing moves); `js/controls.js` measures flick speed over the last 100 ms, and (owner's choice the same day) a touch pull on a sheet's body closes it when everything under the finger is scrolled to its top. `tests/swipe-dismiss.test.js` swipes from the top edge and the body and flicks on a real clock: 7 checks fail on the old grip and flick code, 3 more without the body pull; 60 of 60 pass. [Fault, cause and the rules for next time](adaptive-controls.md#fault-on-phones-found-and-fixed-15-november-2026).

## Operandio clock motion, 9 November 2026

The owner chose B's desktop countdown pill and the fixed mobile filling ring, authorised implementation and live release, and requested three louder chimes. The 4-hour stage still waits for a separate tap after 2 hours. [Decision, comparison and verification](operandio-clock-motion-options/brief.md), [feature contract](operandio-cooling.md). `js/cooling-ui.js` and `css/cooling.css` own the presentation; `js/app.js`, `js/prep.js` and `js/cooling.js` retain the clock while headers redraw and adapt the existing controller. `js/chime.js` owns the bounded three-chime sound. No new data reads, writes or rules. The preview source and recordings remain under `docs/operandio-clock-motion-options/` as the decision record.

## Operandio cooling, 8 November 2026

The head chef approved the compact 248 by 155 px clock dropdown, everyone with kitchen PIN access starting two hours, and a separate manual Start for four hours. Council: Build smaller, 5 of 5. The latest clarification needs pings only on logged-in open screens; saved start times preserve the timer after closure. No new service or billing change. [Feature contract](operandio-cooling.md), [chosen design and council](operandio-cooling-options/brief.md).

| Files | Role and checks |
| --- | --- |
| `js/cooling-core.js`, `js/cooling.js`, `js/cooling-ui.js`, `css/cooling.css` | Shell: timing contract, shared subscription, direct writes and compact UI. Core/controller/UI/access/integration tests are `tests/cooling*.test.js`. |
| `js/prep.js`, `js/app.js` | Existing session/write/overlay adapters, top chip and guarded route. |
| `sw.js`, `index.html`, `js/upkeep.js` | Saved shell membership. Existing supplier push handling is unchanged. |
| `firestore.rules`, `tests/rules/cooling.test.mjs` | Strict stage, confirmation and daily-window transitions, including the immutable stamp on new starts. Publish reviewed rules before dependent client. |
| `scripts/nightly-backup.mjs`, `scripts/backup-recovery-check.mjs` | Current run, recording declarations, daily-window stamp and precise start-time recovery. Move PIN waits for an active unfinished batch; expired raw records do not block it. |

## Compact Cleaning management designs, 9 November 2026

The owner requested three alternatives to the endless list for admin, head chef and sous chefs. `docs/cleaning-chef-options/` contains the actual-app 51-template baseline, three isolated interactive concepts, phone/tablet/desktop screenshots and measurements. Round 1: Build smaller, five of five. Round 2: A first for six of six, A 18, B 12, C 6. A uses grouped notebook folds, B a task workspace, C a weekly group board. A requested fresh mix council ranks A+B setup 17, A+C week 13 and all three 6; all six still prefer plain A initially, with the head-chef reviewer preferring A+C among mixes. [Mix record](cleaning-chef-options/mix-council.md). A later request to see M1 adds [a concrete preview](cleaning-chef-options/mix-preview.md), 75 passing local checks and a generated download; the original 117 checks still pass. **M1 subsequently chosen and authorised by the owner after the concrete preview.** The grouped chef layout and responsive real editor are implemented in `js/cleaning.js` and `css/app.css`; seven focused files (101 new chef assertions) and 15 shared suites pass, with 21 native-font scenes and staff CSS geometry unchanged. Actual tests and release status are in [the implementation record](cleaning-chef-options/implementation.md). Keep the existing schedule, checks, roles, event coverage, drafts and records authoritative. [Brief and recommendation](cleaning-chef-options/brief.md).

## Which note to read before you change it

Supplier template replacement and separate delivery schedules, 9 November 2026: the owner clarified that five supplied templates replace their active lists and explicitly approved archiving absent products; Reward Distribution stays unchanged. Import-only supplier `replaceItems: true` makes listed archive flags authoritative and retains unlisted current records as archived, preserving all other raw fields, stable IDs, current pars, immutable orders and complete split history maps. Listed active products are restored. Review uses the existing sequence, reminder mapping and visible completion frame. Unsent amounts on products becoming archived block writes and retain the draft. Apply checks all reviewed replacement revisions before any save and retains existing transaction/partial-retry guards. Legacy additive and order-only files remain supported. Existing Seafood IDs, own orders and separate delivery settings remain; complete original-name/full-pack matching and immutable history maps preserve previous quantities. Split history retains its two bounded streams, at most 42 order reads per UI page. Replacement adds no reads, fields or rule changes. UI/core/store APIs are 12/7/5 at URLs25/8/8. Contract and current private-data application status: `docs/supplier-workspace.md`, Template order updates, Replace supplied templates and Separate delivery schedules. Checks: `tests/supplier-replacement.test.js` and existing supplier core/import/split/module suites. Actual private files and supplier goods remain outside Git; release results belong in the pull request.

Section prep standards, chosen 8 November 2026: `docs/prep-standards.md` records the Prep room, canonical head-owned minimums, normal typed matching, complete Before service reference, private per-item schema, paged read policy, drafts and release requirements. `js/prep-standards.js` is lazy and uses the bridge in `js/prep.js`; it is not a startup shell file. `docs/prep-par-options/brief.md`, `index.html` and `refined.html` retain the council and design comparison. The implemented real-font density is recorded separately in `implemented-density.json`; browser, rules and backup checks cover the feature. PR #612 records release evidence.

`CLAUDE.md`, "Read the note before you change it", has the short version of this table.

| Changing | Read |
| --- | --- |
| A new page, tab, button, setting, sheet or workflow; how a service task is done; removing a feature; any design choice | `.claude/skills/service-council/SKILL.md`: run the service council first (5 Nov 2026); `docs/design-misses.md` (changes reworked after use, 26 Nov 2026) |
| Building any screen piece: the look, a page card, chips and pickers, Save, a sheet, a top bar chip, a list header line, a fold, an admin block, a chef hat tile; where a piece goes (inline, fold, sheet, page) and how loud it is (26 Nov 2026) | `docs/design-patterns.md` (8 Nov 2026): use one, or add the new one there and its names to `tests/design-patterns.test.js` |
| Whole-app audit, consistency, redundancy, security and performance review | `docs/whole-app-audit.md` (brief), `docs/ux-council-audit.md` (evidence), `docs/whole-app-inventory.md` (route coverage) |
| Login, who can read or write what, recipes, function writes | `docs/private-kitchen-access.md` (wins over anything older in this file) |
| Head chef / sous chef panel (chosen 8 Nov 2026): dedicated `#/chef` panel like the actual admin, sharing its four-room shell, rail, tabs and Find; Today uses current-day lists and existing editors, Reports reads one selected prep/order day, Team embeds planner/roster/minutes register, Kitchen links to existing tools. Canonical chef PIN access, current permissions, separate in-memory chef tabs, existing locks and drafts | `docs/chef-panel-options/brief.md` (Chosen implementation, read costs, failure states, focused browser checks and release status), `docs/private-kitchen-access.md` and `docs/navigation.md`. `proposal.md` and `index.html` there retain the earlier design comparison; the owner's clarification selects the dedicated panel |
| Chef panel Kitchen room (the mix chosen and built 15 Nov 2026): the audit found five tabs that each held one Open button. Round 1 Build smaller, 4 of 5 (leave Run the shift). Round 2: A tiles that open 24, B no Kitchen room 15, C tools on the Dashboard 14. The mix (A's room, C's rows that say Open) was previewed, 3 of 3 for it with conditions, and chosen. `C_TOOLS`, `chefToolAllowed()`, `chefKitchenHTML()` in `js/prep.js`; `.c-tool` rows; Find lists the tools; checks in `tests/chef-panel.test.js` | `docs/chef-kitchen-options/brief.md` |
| Head chef decisions; open items and older code to bring in line; how each prep and admin part works | `docs/head-chef-decisions.md`, `docs/open-work.md`, `docs/prep-book.md` (search, then read the part) |
| Code contracts per feature: pings, minutes, mail, to-do, drinks, sections, guides, recipes and drawings, functions, wastage, transfers, cut-offs, the clock | `docs/code-contracts.md` |
| Kitchen cleaning (8 Nov 2026, extended 9 Nov): approved C daily list + A chef week review, unbranded general schedule and ordered pack down, methods/checks, anchored intervals, explicit service/prep/use occurrences, Pass verification, immutable actions and admin-controlled team release | `docs/cleaning-schedule.md`, `docs/cleaning-options/brief.md`, `docs/cleaning-options/implementation.md`, `docs/cleaning-options/release-toggle.md`; runtime drafts in lazy `js/cleaning-schedule.js`, operational revisions and history in Firestore |
| Drinks run notebook (8 Nov 2026; one drink each, coffee first, 10 Nov 2026): grouped order on the left, Your usual and people on the right from 1100 px; original phone reading order and one usual-drink editor on a single sheet; same colours, data and taps | `docs/drinks-notebook.md`, `docs/code-contracts.md` (Drinks run), `tests/drinks-notebook.test.js`, `tests/drinks.test.js` |
| Staff Add/Tick/Delete, canonical capability lists and staged publication | `docs/staff-capabilities.md` |
| Saved public shell generations, update migration and compatible rollback | `docs/saved-shell-generations.md` |
| GitHub rules publication, release confirmation and synthetic publisher checks | `docs/rules-publication.md` |
| Device choice, Google persistence, daily PIN unlock, Update confirmation | `docs/device-sessions.md` (2 Nov 2026, replaces earlier session wording) |
| Multiplying recipe amounts | `docs/recipe-multiplier.md` |
| Shared-screen Prep attribution, modal picker, recorder identity and completion credit | `docs/shared-prep-attribution.md` |
| Admin analysis, references, training records and nightly analysis | `docs/admin-intelligence.md` |
| Admin autocorrect repairs, shared protected words and private correction history | `docs/proofreader-admin.md` |
| The error log: errors and app events caught on the devices, sent within daily limits, grouped for the admin (11 Dec 2026) | `docs/error-log.md` |
| Admin visual design, selected A: The Chef's Desk | `docs/admin-design-options/brief.md` |
| Cross-training without written assessments, and the admin Inbox and Dashboard restyle: council 10 Nov 2026, both Build smaller, R chosen and built 10 Nov 2026 | `docs/cross-training-options/brief.md`, `docs/admin-dashboard-restyle-options/brief.md` |
| Admin dashboard, selected A with B's headlines (3 Nov 2026) | `docs/admin-dashboard-options/brief.md` |
| Admin pages redesign, selected B: Four rooms on the shared page kit (4 Nov 2026), built in seven steps by 5 Nov 2026 | `docs/admin-pages-options/brief.md` |
| Prep, Orders, Wastage, Transfers and chef hat redesign, selected: shared fixes, then A with four pieces of B (3 Nov 2026), built in steps, the last on 4 Nov 2026 | `docs/work-pages-design-options/brief.md` |
| Keep the screen on with a recipe open (14 Nov 2026): round 1 Build smaller 3 of 5; round 2 A 44, B 34, C 20; chosen and built: A's chip on the trail line (`koRow()`, `koSync()` in `js/app.js`, `.ko-*` in `css/app.css`) + B's Settings row, off until tapped, the trail without the recipe's own name on phones; `tests/keep-screen-on.test.js` | `docs/keep-screen-on-options/brief.md` |
| Function times typed, with a list of times on a laptop (18 Nov 2026): round 1 Build smaller 5 of 5; round 2 B 46, C 32, A 30 (B first for all six); D's list added at the owner's question and the mix checked by three reviewers; chosen and built: B plus the list (`readT()`, `timeProblems()`, `tboxHTML()`, the `TL` list in `js/fnedit.js`; `.fe-tcell`, `.fe-tl` in `css/app.css`; `tests/function-time-boxes.test.js`). Not built: ask before moving hand-set round times | `docs/fn-time-picker-options/brief.md` |
| Function handover, a two-way check on the service view (14 Nov 2026): the kitchen sends platters in trips (part of a round, part of a kind), every trip waiting for Functions on one shelf at the end of the board, the Functions coordinator confirms each trip; round 1 Build smaller 5 of 5 (and 5 of 5 after the head chef's per-platter addendum); round 2 C 39, A 37, B 23; recommended mix (C's trips, A's shelf and kind buttons, B's order for Functions) scored 7 to 8 by five reviewers; **chosen as a trial 14 Nov 2026**, built the same day: `roundState()`, `sendTrip()`, `tripOut()`, `tripUndo()`, the picks and the shelf in `js/functions.js`, `.fn-svc-k`, `.fn-svc-shelf`, `.fn-ws` in `css/app.css`, `tripOk()`, `tripOut()`, `tripVoid()` in `firestore.rules`; `tests/fn-handover.test.js`, `tests/rules/rules.test.mjs` (trips), `tests/rules/client-shapes.test.mjs` (6 rows) | `docs/function-handover-options/brief.md`, `designs.md` |
| Settings page for each role, selected A: One sorted page (3 Nov 2026) | `docs/settings-options/brief.md`, `docs/device-sessions.md` |
| Seasonal celebration redesign, recommended set selected (3 Nov 2026) | `docs/celebration-options/brief.md` |
| Recipe and drawing editor layout, selected A's chapters with B's full-screen studio (3 Nov 2026) | `docs/recipe-editor-options/brief.md` |
| Drawing studio, selected B: quiet canvas, with more servingware colours (4 Nov 2026) | `docs/studio-options/brief.md` |
| Shared controls, deferred search, table interactions and council audit | `docs/adaptive-controls.md`, `docs/ux-council-audit.md` |
| Long amounts and recipe headings | `docs/responsive-overflow.md`: 16 November 2026, broader overflow audit and CSS wrapping repair; `tests/line-amount-wrap.test.js`, `tests/recipe-title-wrap.test.js`. |
| Loading, saving, measured progress and reduced motion | `docs/loading-motion.md` (current), `docs/loading-feedback-options/brief.md` (recommended set chosen 4 Nov 2026, findings and build steps) |
| What a tap shows after it: a save, add, tick, Undo or Refresh, its words, where the person is left (5 Nov 2026) | `docs/action-feedback.md` (the rule), `docs/action-feedback-options/brief.md` (audit of 307 actions, designs, scores) |
| What reads and writes Firestore, what each page costs, and the plan to stay inside the free plan (audit, 5 Nov 2026) | `docs/firestore-usage.md` |
| Nightly backup format, protected decryption and isolated recovery checks | `docs/backup-recovery.md` |
| Suppliers, order history, cut-off sheets | `docs/supplier-workspace.md` |
| Order cut-off patterns (a day and time per delivery day) and the heads-up the day before, selected the recommended mix (5 Nov 2026) | `docs/cutoff-options/brief.md` |
| Supplier order and Delivery received redesign, selected A: The Order Sheet (3 Nov 2026) | `docs/receiving-design-options/brief.md` |
| Wastage history, ranges and CSV, including entries first (22 November 2026, chosen A and built) | `docs/wastage-history.md` |
| CSV text, quoting and numeric values across reports | `docs/report-exports.md` |
| Transfer storage and returns | `docs/transfer-returns.md`: 16 November 2026, phone card width repair in `css/app.css`, verified by `tests/transfer-overflow.test.js`. The original index migration needs rules published first; this CSS repair needs no rule or data change. |
| Function cancel, Undo, delete | `docs/function-cancellation.md` |
| Function print copy | `docs/function-printing.md` |
| Delivery temperatures | `docs/delivery-received.md` |
| Shift ping recipients | `docs/ping-recipients.md` |
| Ping sound and the head chef's choice of sound | `docs/ping-sound.md` |
| Saving a changed ping: removed elsewhere, or after midnight (`tests/ping-form.test.js`, `tests/proofs/ping-form.proof.js`) | `docs/prep-book.md` (Removed stays removed) |
| Back arrow, page trail and main-tab swipes | `docs/navigation.md`: 15 November 2026, owner chose main-tab order and smooth motion; `js/app.js`, `css/app.css`, `tests/swipe-pages.test.js`. Touch swipes use the permitted tabs, keep fields/sheets/scrollers and fixed controls steady, and respect reduced motion. |
| Merging: ready means merge in the next release window, the one-at-a-time queue, `urgent`, the token | `docs/auto-merge.md` |
| Publishing the site (13 Nov 2026): Publish site compares `main` with the live commit and publishes only when `scripts/site-changed.sh` finds a file the phones or live tests load; Live click tests follow its Deploy job, Publish rules its Published job; after a window run (started by GitHub's bot, which starts no follower) that run starts both itself, Publish rules told its run and commit (27 Nov 2026); needs Pages Source: GitHub Actions; `tests/site-publish.test.js` | `docs/site-publishing.md` |
| Seasonal celebrations, festival dates and their sources | `docs/seasonal-celebrations.md`, `docs/seasonal-calendar.md` |
| Admin flow baseline behind The Chef's Desk | `docs/admin-flow-spec.md` |
| Smoker batch cards and what was left out (30 Oct 2026) | `docs/smoker-batches.md` |
| Fill Today's team from the Humanforce roster file (14 Nov 2026): council Build smaller 4 of 5, round 2 A 41, B 31, C 27; the owner chose the combined design (fill empty days as drafts, tap a day to open it, one dated Save, unmatched names first), admin panel only, no wages processed. Built: `js/roster-import.js` (reader, money wiped as read, fails closed, day-total check, services, names; lazy, loaded on Choose roster file), the admin Team room's Today's team page with the roster block (`tmRs*`, `tmDayStatus()` in `js/prep.js`; `.tm-roster*` in `css/app.css`); Save the filled days (one all-or-nothing batch, `tmRsSaveAll()`; the sous chefs set the breaks on the day); name links for nicknames in the admin-only `config/rosterLinks` (`tmRsLink*`, rules and emulator rows); tests `tests/roster-import.test.js` (68), `tests/roster-import-ui.test.js` (57), fixture `tests/roster-fixture.js`. Roster hours (15 Nov 2026): `team/<day>.on[]` carries `from`/`to` per shift from the import (`tmRsAdd()`), kept by `teamClean()`, `tmFrom()`/`tmOut()` (draft `hrs`), shown by `tmHoursWords()` in the grid, Whole day, `tmShiftWords()`, Your day and `homeRotaPerson()` (`.hm-tp-hrs`); `tests/team-roster-hours.test.js` | `docs/roster-import-options/brief.md` |
| All day rolls over (17 Nov 2026): All day dining takes a cook's Lunch section, else Dinner. `js/prep.js`: `tmBridge()` (a usual shift between two others by its hours), `tmRollSrc()`, `tmRollFollow()`; `tmAddShift()` gives a bridge its source's section; the `tm-sec` change says "All day follows"; the bridge's picker offers "Same as Lunch" first | `docs/team-sections-options/brief.md` (Quick check), `tests/team-allday.test.js` |
| One break per person on Today's team (17 Nov 2026): the head chef asked for one break per person for the whole day, not one per service, with an optional second, "in a smart way". Council round 1 Build smaller 3 of 5; round 2 A 18, C 11, B 7 (A first for all six); the follow-up said D beats A; the owner chose D, two breaks at most, no Fill. `js/prep.js`: `TM_MAXBR`, `tmBrSh()`, `tmBrTimes()`, `tmBrOutside()`, `tmNames()`, `tmBrName()`, `tmBrLen()`, `tmBrDefault()`, `tmBrAlone()`, `tmBrFocus()`, `tmBrAddHTML()`, `tmBrLineHTML()`, `tmOffWords()`; `tm-addbr` by person; pickers `tm-bat:<id>:<at>:<n>`, `tm-blen:...`; `tmFrom()` merges identical breaks; `tmRemoveShift()` keeps a break another service holds; Spread capped; the too-few mark by minutes; Go to <name>'s break with `data-from`/`data-to`; Home's break row without a service name; retired `tmOutside()`, the per-service break pickers and `TM_BREAKS`. `css/app.css`: `.tm-tlday`, `.tm-brline`, `.tm-brone`, `.tm-braddwho`, `.tm-addbr.is-second`; `.tm-tlsvc` without break areas. `tests/lib.js`: `brKey()` | `docs/team-one-break-options/brief.md`, `tests/team-hours.test.js`, `tests/team-picker-context.test.js` and the team test files |
| Today's team on one clock, step two (16 Nov 2026): D's rows replace the day grid, the details panel and its chips, and Whole day review. `js/prep.js`: `tmSpans()`, `tmDayRange()`, `tmPc()`, `tmDayBreaks()`, `tmBarHTML()`, `tmTicksHTML()`, `tmDayWords()`, `tmPlanHeadHTML()`, `tmPlanRowHTML()`, `tmAddSvcHTML()`, `tmUndoHTML()`, `tmPersonListHTML()`, `tmAssignHTML()`; taps `tm-off` (second tap keyed by date, person and service), `tm-off-undo`, `tm-addbr` by service; pickers `tm-at:<id>:<sh>:<n>`, `tm-len:...`, `tm-addsvc:<id>`; retired `tmRow()`, `tmFocusHTML()`, `tmWholeHTML()`, `tmGridHeadHTML()`, `tmGridRowHTML()`, `tmWorkbenchPlace()`, `tmRowService()`, `tmWhole`, `tmUi.focus`, the Too few hold. `css/app.css`: the `.tm-plan` block; `.tm-focus-grid` one column. Old grid and panel CSS goes in step three | `docs/team-order-clear-options/brief.md`, `tests/team-hours.test.js` and the team test files |
| Today's team on one clock (16 Nov 2026): the head chef found Monday's plan confusing (the roster had put Lunch cooks on Smoker) and asked for time order, a way to clear a day and a bar from start to finish, mostly on a computer. Council round 1a and 1b Build smaller 5 of 5; round 2 C 18, B 10, A 8; the owner chose D, the mix, and that the roster file cuts each roster time to each service and a service added by hand takes that day's roster hours. Step one built in `js/prep.js` (`tmShiftCmp()` for `tmServiceChoices()` and `homeRotaHTML()`, `tmHrs()`, `tmHrsWords()`, `tmOutside()`, `tmSet()`, `tmTimes()` with a person, + Break, Spread, `tmAddShift()` roster hours, Clear this day `tm-clear`, `unarm()` on a date pick, `tmHoursWords()` joining touching parts) and `js/roster-import.js` (`plan()` cuts to each service, with `day`; loaded as `?v=3`) | `docs/team-order-clear-options/brief.md`, `tests/team-hours.test.js`, `tests/roster-import.test.js` |
| Today's team, a shift hidden until someone is on it (15 Nov 2026): the head chef asked to hide shifts like Smoker on Today's team and add them when needed, keeping the shift in the whole book. Council round 1 Build smaller 5 of 5 (Remove already hides from the whole book; the clutter is Add staff's box and the details chip); round 2 B 16, A 14, C 6 (C's grid-head start hides on phones with three services); the owner chose B repaired and that the roster never fills a hidden shift. Built in `js/prep.js` (`occ` in `kitShifts()` and `shClean()`, `tmShown()`, `tmServiceShown()`, `tmServiceHidden()`, `tmOccShow()`, "+ Smoker" in `tmQuickHTML()` and `tmFocusHTML()` through `tm-on`, the admin tick box in `shAdminHTML()`), `css/app.css` (`.tm-occ-row`, `.tm-occ-add`, `.a-sh-occ`) and `js/roster-import.js` (`services()`) | `docs/occasional-shifts-options/brief.md`, `tests/team-hidden-shifts.test.js`, `tests/roster-import.test.js` |
| Today's team smarter section suggestions (15 Nov 2026): the head chef asked for smart suggestions from data already kept. Council round 1 Build smaller 5 of 5 (young record since 7 Nov, a fill reaches Home as truth, clash flags fight the cross-training hint, gap flags need data the book does not keep); the owner chose the smaller version. Built in `js/prep.js`: `tsFresh()` one freshness rule (today or yesterday) for `tmUsual()`, `tmLearnHints()` and `tmOften()`; `tmOften()` the 30-day top section per person and service by days (at least 3, no tie, `secNow()` name to one section), offered in `tmGridCellHTML()` only with no weekday usual, never applied. Fill and warnings held until real empty-cell counts around 6 Dec | `docs/team-smart-sections-options/brief.md`, `tests/team-grid.test.js` |
| Today's team day grid (15 Nov 2026): the head chef asked for a simpler way to give sections than Service to edit then Section for each service. Council round 1 Build smaller 5 of 5; round 2 B 15, C 13, A 8; all six reject an automatic fill; the owner chose the recommended mix (B's day grid from person rows sharing subgrid columns, A's worded Breaks, C's "Same as Lunch" offered inside the later service's picker, plain counts in sticky service heads; C's guided pass held). Built in `js/prep.js` (`tmGridShifts()`, `tmGridHeadHTML()`, `tmGridCellHTML()`, `tmGridRowHTML()`, `teamField()` key check `tm-sec:<id>:<sh>`, details chips, Save words) and `css/app.css` (`.tm-grid*`). Baseline 41 taps for a two-service day (53 with three) | `docs/team-sections-options/brief.md`, `tests/team-grid.test.js`, `tests/team-row-service.test.js`, `tests/team-picker-context.test.js` |
| Today's team, too few on the plan at a busy time (15 Nov 2026, the mix chosen and built): the head chef asked for a visual warning when too many are on break and a setting for the minimum for a time frame. Council round 1 Build smaller 5 of 5 (warning only, the head chef sets it in Admin, Kitchen with no rules change, one place, words that claim only what the plan knows, no strip, Home, board or Spread change); round 2 B 15, A 13, C 8; all six reject all three together; recommended the mix (B's short Save dock line "Saved plan: too few now until 19:00 ...", C's "break when too few" mark on Breaks held still while a panel is open, A's busy time and people needed per shift, counted per shift from now on), and four of the six reviewed it again (all Recommend with a change, each made). The owner chose it. Built in `js/prep.js` (`tmBusy()`, `tmBusyClean()`, `shBusyHTML()`, `tmShortOf()`, `tmShortNow()`, `tmShortLineHTML()`, `tmShortIds()`, `tmShortMarkHTML()`, `tmShortPaint()` from `tmAwayPaint()`), `css/app.css` (`.tm-short-line`, `.tm-short-mark`, `.a-sh-busy`), `tests/team-minimum.test.js`; counts within saved roster hours (#712). No read, rule or listener. Previews and the count (`core.js`) in `docs/team-minimum-options/`. Board above the dock (16 Nov 2026, its own pull request, chosen by the head chef the same day): on the admin phone the dock covered the board's last names (in the book's fonts 3 of 4 while too few, 3 of 5 with five away; in the stand-in's 3 of 4 and 2 of 4); below 720 px the admin's Today's team takes the chef panel's one-line Team heading (`.tm-admin-plan`), 4 of 4 both ways and 6 of 6; `tests/team-minimum.test.js` part 10 measures in Barlow (the stand-in fonts are wider on GitHub's runner), `board-dock.cjs`. Short phones (16 Nov 2026, chosen "Yes go"): below 720 px the board is first in Today's team's notebook, above the head and the date (CSS grid areas only); admin 375 x 667 from 0 of 4 to 4 of 4, chef panel 2 to 3 of 4 to 4 of 4; part 11 and `short-phones.cjs`. | `docs/team-minimum-options/brief.md` |
| Today's team, a louder Too few warning and Accept for today (16 Nov 2026, the mix chosen and built): the head chef asked to "warn myself or skip and approve", for "a live warning ... like a red bar" and to "OK it for the day", head and sous chefs. Council round 1 Build smaller 5 of 5 (amber, not red: red is Save's failure; louder words, not a taller dock; name what is accepted; send it with the versioned Save; it lapses with a reason); round 2 A 43, C 32.5, B 27, A first for all six; the mix (A's band and Accept + C's jump as a 44 px link + B's break times in the marks) reviewed again by three, every change made. `js/prep.js`: `tmOkClean()`, `tmOkCovers()`, `tmOkOverlaps()`, `tmOkKeep()`, `tmOkStamp()`, `tmShortView()`, `tmShortBandHTML()`, `tmShortMarkWords()`, the band in the dock (`has-short`), `tm-short-ok`, `tm-short-undo`, `tm-short-go` in `teamClick()`, `ok` in `teamClean()`, `tmFrom()`, `tmOut()`, `teamSave()`, the roster's Save the filled days and Clear; `css/app.css` the `.tm-short-band` block; `firestore.rules` `teamOk()` allows an optional `ok` list (24 at most, looser: publish before the client). Tests: `tests/team-minimum.test.js` part 11 (Accept, Undo, a worse plan, a refused tap, Go to, the clock not ready, a fixed plan), parts 2 to 10 in the new words; `tests/safe-text.test.js` (the accepting chef's name); `tests/rules/rules.test.mjs` (6 rows) and `client-shapes.test.mjs` (a save with `ok`); `tests/design-patterns.test.js`. | `docs/team-short-ok-options/brief.md` |
| Today's team: shifts, sections, breaks and the team chip, selected A with three pieces of B (7 Nov 2026), all four steps built (the chef's page, the staff side, the training numbers in `teamsum/main`), then split shifts and chefs' own sections (7 Nov 2026) | `docs/todays-team-options/brief.md`, `docs/prep-book.md` (Today's team) |
| Today's team roster notebook, refined A chosen (8 Nov 2026): planner left and saved scheduled-away status right from 1100 px, one flow below; pinned Whole day draft review, scrollable configured shifts and section-first assignment; one draft and version-protected Save. Original Build smaller 5 of 5, A 4 of 6 and six-reviewer follow-up recorded. Historical notebook delivered in #601 with successful Pages/live checks; the current C Person worksheet in #639/#645 supersedes section-first assignment. Original eight-file and 63-check local results remain dated evidence | `docs/team-notebook-options/brief.md` (Chosen, Build, preserved contract, historical preview comparison, actual tap/phone visibility checks and local validation), `docs/prep-book.md` (Today's team), `docs/code-contracts.md` (Today's team roster notebook); `a.html`, `b.html` there are the original concepts |
| Today's team management tidy-up, current choice C Person worksheet (9 Nov 2026), replacing initial A Quiet notebook: one person row with its own section picker, break summary and labelled details; shared week/shift/Whole day controls, independent date drafts and one Save before tools. Quick staff/service groups and independent break-start spacing are included. Original council scores and A's checks remain historical; C locally verified with 430 focused checks and 15 integration files, deployed in #639 with the selected-day refinement in #645. The #639 live run was cancelled; #645 Pages/live checks passed | `docs/team-tidy-options/brief.md` (current choice, preserved contract, historical comparison and separate evidence), `docs/code-contracts.md` (Today's team roster notebook), `docs/design-patterns.md` (A person worksheet) |
| Chef to-do: selected B, Open notebook (8 Nov 2026), after the council recommended A; jobs left and the single editor right from 1100 px, one flow below; released in #600, with colour refinements in #602/#632; dated local and Pages/live evidence is retained | `docs/chef-todo-options/brief.md` (Chosen, preserved contract, preview history and implementation validation), `docs/prep-book.md` (Chef to-do) |
| Staff-first Home, approved 9 Nov 2026: section/shift, break/return, scheduled coworkers before work; saved full team in a disclosure; desktop spacing/alignment refinement on 9 Nov; the first PIN of a person's day opens Home, later PINs keep the page (10 Nov, rebuilt from #599) or go back to the person's own last page (15 Nov, `lk.prep.last.<person>`, `lastNext()`); the signed-out Home's day heading and Kitchen sign in (15 Nov, `signInBlock()` in `js/app.js`, `docs/signed-out-home-options/brief.md`) | `js/prep.js` (`homeNext()`, `lk.prep.home.<person>`), `js/app.js` (`whoFlipEnd`), `css/app.css`; `docs/home-staff-first.md`; Home browser checks, `tests/login-home.test.js` |
| The whole book redesigned from seven apps (Linear, Things 3, Airbnb, Todoist, Flighty, Duolingo, Headspace): chosen 8 Nov 2026 (B's now and next home with the celebrations, admin B Inbox with a dashboard, handwritten line words, Urgent in one tap), all eight steps delivered in #589 to #596 on 8 Nov, followed by #598; later feature refinements supersede the original previews where recorded | `docs/whole-app-redesign-options/brief.md` (Chosen, Build), `every-page.html` there: read them before changing Home, list rows, the chef hat, the function page or the admin panel |
| A second venue, its setup and Add from AVC Live (19 Nov 2026): council Build smaller (no wizard; each venue its own address, Firebase project and empty book; AVC drafts private and hidden until every ingredient's allergens are checked), round 2 A 41, B 30, C 29; recommended mix: A's Getting started rows + B's Inbox row and one-card review + C's Checked words and remembered products (follow-up 7 to 8). Found: untagged ingredients show "None in the ingredients" today; every recipe write is copied to the public mirror. The owner chose the mix; each venue's head chef is its admin, the owner admin everywhere (rules change); no new roles (later ones global); the owner's Venues room: council Build smaller 4 of 5 (a read-only health list later; adding venues and changing head chefs stay in GitHub, no keys on a page), the owner agreed: no room now, a checklist and a hand-run workflow, round 2 at the third venue (`docs/venues-room-options/brief.md`); nothing built | `docs/second-venue-options/brief.md` |
| The admin panel's People page restyle (the mix chosen and built 19 Nov 2026, `peopleListHTML()`, `personRowHTML()`): round 1 Build smaller (4 of 5; the new starter Build); round 2 B first for 5 of 6 (the skeptic A); recommended mix: B's rows that open in place + A's deleted-row cue + C's words, with a Save bar that names deletions and keeps Undo unsaved changes; the skeptic, the screen designer and the keeper said the mix beats their earlier choice. Previews drawn over the real admin panel on the stand-in (`preview/designs.js`) | `docs/people-room-options/brief.md` |
| Admin, Team, People (22 Nov 2026): Name, Role and Permissions columns on desktop, stacked rows on smaller screens, and one editor that sits beside the roster or takes the page. The header Back restores the list's place and filter. The editor holds Reset PIN and the existing draft fields. | `docs/people-room-options/brief.md` (Compact roster and focused editor), `js/prep.js`, `css/app.css`, `tests/people-safety.test.js` |

## Every file

`CLAUDE.md`, "Files", has the short version of this table.

**Shell** below means: loaded by `index.html`, listed in `SHELL` in `sw.js` and in both lists in `js/upkeep.js` (a startup file missing from one of the three breaks the saved copy; `tests/seasonal-shell.test.js` checks all three). **Lazy** means loaded by the page that needs it and in none of them.

| File | What it is |
| --- | --- |
| `AGENTS.md` | Added 8 November 2026: Codex reads the full `CLAUDE.md` at the start of every task, including its required notes and skills. Shared rules stay in `CLAUDE.md`; this entry point only refers to them. Checked the relative link and Markdown-only scope. |
| `index.html` | The page and its security header (which outside services may load) |
| `js/boot.js` | Runs first in `<head>`: the install offer, the saved text size, the book's clock (`LK_TIME`) |
| `js/device.js` | Personal/shared device choice and guarded Settings controls. `docs/device-sessions.md` |
| `js/upkeep.js` | Runs at the end of `<body>`: the daily 04:00 self-refresh, automatic updates, the service worker registration |
| `js/data.js` | Every recipe (the only file staff edit). Field guide at the top |
| `js/overlay.js` | Lays the head chef's recipe changes (`book/index`, `recipes/<id>`, `lk.rx` on the phone) over `js/data.js`. After `js/data.js`, before `js/prep.js` and `js/app.js` |
| `js/art.js` | Plates, pans, side views, build views, technique diagrams |
| `js/amounts.js`, `js/learn.js`, `js/cutoffs.js`, `js/chime.js` | Shared with node, before `js/prep.js`, shell: typed amounts (`LK_AMT`), when tomorrow's list was written (`LK_LEARN`, `tests/learn.test.js`), order cut-offs (`LK_CUT`, also `scripts/cutoff-push.mjs`), ping sounds (`LK_CHIME`, `docs/ping-sound.md`) |
| `js/controls.js`, `js/motion.js` | Shared pickers, deferred search and report tables (`docs/adaptive-controls.md`); Ink in motion helpers, callers own wait and offline states (`docs/loading-motion.md`). Shell |
| `js/functions.js` | Functions: schedule maths (also run by node), the band under the top bar, the function sheet, `#/fn`, the landing card. Shell |
| `js/app.js` | Routing, top bar, recipe views (Pass, Tiles), recipe cards, settings, install, QR |
| `js/prep.js` | Prep list, orders, wastage, guides, admin panel, staff lock, insights, learning, suggestions |
| `js/seasonal/`, `css/seasonal*.css`, `css/celebration-ticker.css`, `fonts/` | Seasonal celebrations: catalogue, calendar, effects, six-language copy, the Devanagari font. Shell. `docs/seasonal-celebrations.md` |
| `js/firebase-config.js`, `css/app.css` | Public Firebase web config; the Leichhardt look |
| `js/night-close.js` | Shell. The station close guide on a shared screen after dinner. It holds navigation only: jobs, entries and saves stay in their own books, and the service day ends at the 04:00 PIN boundary. `docs/night-close.md`. `tests/night-close-*.test.js` |
| `js/food-expiry.js`, `js/prep-expiry-store.js`, `js/prep-expiry-ui.js`, `css/prep-expiry.css` | Shell. The expiry check on Prep: the Food Acceptance Chart (`js/food-expiry.js`, also run by node for the chart matching), the live batch store keyed by the Prep line and its tick, and the section's expiry fold. `docs/reminder-options/brief.md`. `tests/food-expiry.test.js`, `tests/prep-expiry*.test.js`, `tests/expiry-index.test.js` |
| `js/cooling-core.js`, `js/cooling.js`, `js/cooling-ui.js`, `css/cooling.css` | Shell. Operandio cooling: the shared timing and record checks (no requests, timers or storage), the control the host supplies with the PIN, `W()` and the kitchen clock, and the clock chip and sheets. `docs/operandio-cooling.md`. `tests/cooling*.test.js` |
| `js/manage.js` | Manage Recipes & Drawings (`#/manage`). Lazy: `mountManage()` in `js/app.js`, for the head chef, sous chefs and the admin |
| `js/recipe-print.js`, `css/recipe-print.css` | Lazy, from `js/manage.js`. Print cards: the team's paper recipe cards, for the head chef, sous chefs and admin. `docs/print-cards-options/brief.md`. `tests/recipe-print.test.js` |
| `js/draw.js`, `js/library.js`, `js/lib/*.js` | The drawing editor (`#/manage/draw/...`) and its library. Lazy, with the editor. `tests/library-check.js`, `tests/contact.js` |
| `js/smart.js`, `js/compose.js` | Draw it for me (`book/matches`) and the recipe reader that draws a card in the book's look. Lazy, after `js/draw.js`. Plates laid out from the book's own and kept until redrawn (`layout.lv`, 15 Nov 2026). `tests/smart-match.js`, `tests/compose-read.js`, `tests/style-check.js`, `tests/plating-check.js` (every dish's plate against the book's own, and the rules each keeps) |
| `menu-survey.md` | The 120 Queensland menus behind the library (inspiration only, no prices) |
| `js/suppliers.js`, `js/supplier-core.js`, `js/supplier-store.js` | Supplier workspace (`#/suppliers`). Lazy, for an authorised chef. `docs/supplier-workspace.md` |
| `js/supplier-planning.js`, `js/sales-recipe-prep.js`, `js/supplier-sales-core.js`, `js/supplier-sales-report.js`, `js/supplier-portion.js` (Link from the recipe cards and Import portion map) | Lazy, supplier tools only. The optional chef planning workspace, which reported dishes use a prepared item, the portion links and sales suggestions (no reads or writes; also loaded by `js/prep.js`), and the sales file reader, which keeps only names and amounts. `docs/supplier-sales.md`. `tests/supplier-planning.test.js`, `tests/sales-recipe-*.test.js`, `tests/supplier-sales-*.test.js` |
| `js/order-names.js` | Names staff see (`#/order-names`): the head chef's clean names for ordered items. Lazy. `docs/order-names.md` |
| `js/deliveries.js` | Delivery received (`#/deliveries`). Lazy. `docs/delivery-received.md` |
| `js/cleaning.js`, `js/cleaning-schedule.js` | Cleaning (`#/cleaning`), lazy API 2 workspace plus version 1 schedule drafts. Unbranded explicit imports, ordered section pack down, inline methods/checks, anchored intervals, independent recorded events and mapped Pass verification. `docs/cleaning-schedule.md`, focused Cleaning browser and rules checks |
| `js/cleaning-core.js` | How a cleaning day reads (`LK_CLEANING_CORE`, 24 Nov 2026): due, each job's checks that day, their counts and how a finished day reads. Pure and shared with node: the Cleaning page, `cleaningDue()` in `js/prep.js` and Records' nightly count (`scripts/records-core.mjs`). Lazy, loaded with Cleaning before `js/cleaning.js`. `tests/cleaning-core.test.js` |
| `js/cleaning-plan.js` | Lazy, from `js/cleaning.js`. Suggest the days: what each cleaning day takes, ported from the council's tested preview engine. `docs/cleaning-schedule.md`, `docs/cleaning-tracking-options/brief.md`. `tests/cleaning-plan.test.js` |
| `js/avc-reader.js` | The AVC Live card reader (`LK_AVC`): an AVC "Print Recipe" PDF to a recipe draft, names and amounts only, never money or codes; fails closed. Shared with node. Lazy; nothing loads it yet (second venue step 4). `tests/avc-reader.test.js`, `tests/avc-fixture.js`, `docs/second-venue-options/brief.md` |
| `js/fnedit.js` | Manage functions (`#/functions`). Lazy, for someone ticked for Functions |
| `js/admin-dashboard.js` | The admin Dashboard (`LK_DASH`): headlines, tiles and charts from the nightly `analysis/dashboard` record. Inbox priority rows precede the detailed kitchen mail. Lazy, from `js/prep.js` when the page opens. `docs/admin-dashboard-restyle-options/brief.md` |
| `js/analysis-core.js`, `js/admin-intelligence.js`, `js/proofreader-admin.js` | Admin Review desk: analysis maths (shared with node), the analysis workspace, the proofreader. Lazy, from `js/prep.js`, admin only. `docs/admin-intelligence.md`, `docs/proofreader-admin.md` |
| `js/errlog-admin.js` | The admin's Error log (`LK_ERRLOG`): one card a group, Mark fixed, Open again. Lazy, from `js/prep.js`, admin only. The catching is `LK_ERR` at the end of `js/boot.js`. `docs/error-log.md`. `tests/error-log.test.js`, `tests/rules/errlog.test.mjs` |
| `js/prep-standards.js` | Lazy, from `js/prep.js`. Section prep standards: minimums and Before service; private records and drafts stay in this person's tab. `docs/prep-standards.md`. `tests/prep-standards*.test.js` |
| `js/qld-holidays.js` | Lazy, for the head chef only: the holiday question on Home and the Holiday orders box. Queensland public holidays by rule (`LK_QLD`), also run by node. `docs/holiday-orders-options/brief.md`. `tests/qld-holidays.test.js` |
| `js/roster-import.js` | Lazy, on Choose roster file in Today's team. Reads the Humanforce weekly roster CSV or the roster app's CSV into who works which day and when. `docs/roster-import-options/brief.md`. `tests/roster-import*.test.js` |
| `js/mascot.js` | Lazy, from `js/app.js` when a named person opens Home. The kitchen mascot; never in the saved shell. `docs/kitchen-mascot.md`. `tests/mascot*.test.js` |
| `js/fools.js`, `css/fools.css` | Lazy, from `js/app.js` (`foolsSync()`) on 1 April or for the admin panel's preview. April Fools on Home. `docs/april-fools.md`. `tests/april-fools.test.js` |
| `js/season.js`, `css/season.css` | Lazy, from `js/app.js` (`seasonOpen()`) when a person opens Your season (Home's offer, 25 December to 7 January, or the chef hat menu until 7 May). The story. `docs/staff-recap-options/brief.md`. `tests/season.test.js` |
| `firestore.rules` | Rules template (see Never in this repo). A helper one collection uses lives inside its match block (14 Nov 2026). `PLATFORM_EMAIL` and `PLATFORM_ID` (19 Nov 2026): the platform owner at a venue, off at Leichhardt (`docs/venues.md`) |
| `venues/<id>.json`, `venues/<id>/`, `scripts/venues.cjs`, `scripts/venue-site.cjs`, `scripts/venue-deploy.sh`, `scripts/venue-live-check.cjs`, `scripts/rules-compile-check.mjs`, `.github/workflows/venue-setup.yml` | The venues (19 Nov 2026): each its own project, address, environment and copy of the book; check, matrix and guard; a venue's copy, its publish to its own project and its live check; Set up a venue. Never loaded by the phones. `tests/venues.test.js`, `tests/rules/venues.test.mjs`, `docs/venues.md` |
| `scripts/rules-weight.cjs`, `tests/rules-weight.test.js` | How heavy the rules are for Google's compile check (14 Nov 2026): fails on a top-level helper only one match block uses, an unused one, more than 110 top-level helpers or 200 KB. Plain node, in the Click tests. `docs/rules-publication.md` |
| `scripts/rules-size.mjs`, `scripts/RulesSize.java` | Google's compiled size of `firestore.rules`, measured with the compiler inside the Firestore emulator (Click tests fail from 250,000; Google refuses from 256,000). `docs/rules-publication.md` |
| `manifest.webmanifest`, `sw.js`, `icons/`, `icon.svg` | Installable app: manifest, service worker (saved shell generations), rope KB logo |
| `qr.svg`, `qr.png`, `qr-sign.pdf` | QR code to open the book, and the A4 sign |
| `README.md` | What the app does, for people and for the next session: the overview only, with the long parts in `docs/head-chef-decisions.md`, `docs/prep-book.md` and `docs/open-work.md`. Its earlier text, word for word: `docs/readme-history.md`; its Good to know: `docs/good-to-know.md` (1 Dec 2026) |
| `tests/` | Click tests (Playwright with a stand-in for Firebase in `tests/fake/`). `tests/rules/`: the rules on the emulator ; `tests/prove.js` and `tests/proofs/`: proof with pictures for the owner (`docs/proof.md`) |
| `.claude/settings.json`, `scripts/guard-main.mjs` | The main-branch guard: a Claude Code hook that refuses edits and commits on `main` |
| `scripts/sync-on-start.sh` | The session start hook in `.claude/settings.json`: brings the main checkout up to date with GitHub when no tracked file is changed, and only fetches anywhere else. Never merges, never resets. |
| `scripts/pre-merge.sh`, `.github/pull_request_template.md` | Run before marking ready (open pull requests with their merge state, worktrees, whether `main` moved); the pull request sections. Reads GitHub through the REST API, since cloud sessions refuse GraphQL (10 Nov 2026). Says when the branch changes the rules, the saved shell and startup files, or `js/prep.js` or `js/app.js` by 100 lines or more, and so needs a `/code-review medium` first (25 Nov 2026; first version counted every code change, 151 of 200 pull requests, and was narrowed to 37). `tests/pre-merge.test.js` |
| `.github/workflows/auto-merge.yml` | Merges a ready pull request once Click tests pass, in a release window (15:00 to 16:30 or 22:30 to 09:30, to 09:30 since 15 Nov 2026; `urgent` at any time), and brings `main` in one at a time, with the `AUTOMERGE_TOKEN` secret. `docs/auto-merge.md`. One-off `RELEASE_UNTIL` expires at 08:00 Queensland on 10 Nov 2026 (owner, 9 Nov); switch, queue and waiting job share the dated cutoff. `tests/auto-merge-queue.test.js` runs the queue step (found by its name, "Move the queue on by one") with a stand-in for `gh`: change the two together |
| `docs/device-coverage.md`, `docs/device-coverage/` | The kitchen's screens (phones, the kitchen tablet, five touch section screens, a front of house screen for Functions, a laptop), which widths each merged pull request's text names and each page's tests cover, and a proposed plan for the rest (26 Nov 2026, after the cleaning sessions, each step with the head chef's go). `prs.md` is the per pull request list; the three scripts rebuild it. The Screens row (Admin, Kitchen, 26 Nov 2026) read the screens and was removed the same day; the rules refuse `screens/`, checked in `tests/rules/client-shapes.test.mjs`. `tests/pages-wide.test.js` (26 Nov 2026): every page, admin tab and Manage page at 1920 x 1080 with touch and with a mouse, and the eight pages `tests/pages.test.js` leaves out at all five sizes |
| `docs/screen-1920-options/` | The service council on how the service pages use the 1920 x 1080 section screens (26 Nov 2026, head chef asked for a full council). `proposal.md` and `round1-packet.md` (what the reviewers read), `brief.md` (round 1: Build smaller, five of five; the fold measured before and after; round 2 scope waits for the head chef), `taps.cjs` and `taps.json` (the real tap areas of the row controls at 1920, 768 and 390: 44 px) |
| `docs/foh-layout-options/` | The front of house layout study (26 Nov 2026; the head chef chose a design study from step 3 of the device coverage plan): `proposal.md` and `packet.md` (what the frame and scorers read), `brief.md` (the design frame, designs A, B and C, seven scores, break-it findings, the mix and the recommendation; chosen: B's form with A's service view, and the second-tap fix), `scores.md` (the scorers' answers as given), `study.cjs` (the implemented app on the stand-in at 1920, 1536, 1280, 768 and 390, with a design's CSS laid over it: `DESIGN=a`, `b`, `c` or `mix`; tap, order and same-pixel checks), `designs/` (each design's CSS, and `mix.js`, the wrappers the build draws in `js/fnedit.js`), `today/` and `previews/` (pictures and `study.json`) |
| `docs/locked-pings.md`, `docs/locked-pings-options/` | Pings on a locked kitchen screen and missed pings: the contract, and the council papers with the preview tool (`designs/preview.cjs`, run by hand, never loaded by the book) and its screenshots (1 Dec 2026) |
| `docs/design-misses.md` | The cases where a change was reworked after use (too loud, too crowded, in the wrong place), seeded from `docs/head-chef-decisions.md` on 26 Nov 2026 for the head chef to correct, each with a question to ask next time. Pasted into the council's evidence packet with the Where it goes rule in `docs/design-patterns.md` |
| `.claude/skills/service-council/`, `scripts/council-check.mjs`, `.github/workflows/council-check.yml` | The service council (when it runs, the two rounds with a design frame first and a UX and interaction designer scoring, the Where it goes questions, the reviewer briefs) and the Council check: red on a ready pull request that changes the app without a `Verdict:` line. Advice only, not required. `tests/council-check.test.js` |
| `scripts/flaky-report.mjs`, `.github/workflows/flaky-report.yml` | Every Monday 07:13: the files that passed only on retry, hit the 10 minute limit or failed on the live site, kept in one issue (label `flaky-report`). `tests/flaky-report.test.js` |
| `.github/workflows/pr-tests.yml` | The **Click tests** check on every pull request to `main` (branch protection requires it) |
| `.github/workflows/publish-site.yml`, `scripts/site-changed.sh` | Publish site: republishes only when a merge changes a file the phones load, in the publish windows or at once for `urgent`, then starts Live click tests and Publish rules. `docs/site-publishing.md`. `tests/site-publish.test.js` |
| `.github/workflows/publish-rules.yml`, `scripts/publish-rules.sh`, `.github/workflows/lock-probe.yml`, `.github/workflows/live-tests.yml` | Publish the rules from GitHub (secrets `FIREBASE_SA`, `KITCHEN_PIN`, `OWNER_EMAIL`) or from your own computer, prove the lock on the live book after (`tests/rules/probe.mjs`, also weekly), and run the click tests on the live site after each Pages deploy. `docs/rules-publication.md` |
| `scripts/publish-rules.cjs`, `scripts/rules-publisher-check.cjs` | The rules publisher Publish rules runs for one venue's project, with the pinned CLI's compile and upload; the check runs it against synthetic adapters only. `docs/rules-publication.md` |
| `scripts/publish-kbsnap.mjs`, `scripts/kbsnap-file.mjs` | Run by Publish rules: puts KBSnap (once KitchenSnap), the Windows covers app, in each venue's own project, from the repository secret `KITCHENSNAP_WINDOWS_GZIP` (gzip or Brotli; only builds listed by checksum). `docs/kbsnap.md`, `docs/venues.md`. `tests/kitchen-home.test.js` |
| `scripts/nightly-learn.mjs`, `scripts/nightly-analysis.mjs`, `scripts/analysis.mjs`, `scripts/dashboard.mjs`, `.github/workflows/nightly-learning.yml` | Nightly at 03:00 kitchen time: learning counts (`learned`, `ordlearned`), `summary/waste` and `summary/transfers`, then the analysis (`analysisDaily`, `analysis/*`, the admin Dashboard's numbers) and the day digests (`digest/<day>`, one record per past day, 5 Nov 2026), and Today's team's training numbers (`teamsum/main`, chefs and admin only, 7 Nov 2026), published only after every read succeeds. The phones never write learning counts. `docs/admin-intelligence.md` |
| `scripts/records-core.mjs`, `scripts/fn-sent-tidy.mjs` | Run by the nightly job at 03:00. Records: each finished day's food safety summary, on the same maths as `js/cleaning-core.js`; and a sent function's lines off. `docs/smart-book-options/brief.md`, `docs/fn-sent-tidy-options/brief.md`. `tests/records-core.test.js`, `tests/fn-sent-tidy.test.js`, `scripts/fn-sent-tidy-check.mjs` |
| `scripts/nightly-backup.mjs`, `scripts/backup-crypto.mjs`, `.github/workflows/nightly-backup.yml` | Nightly encrypted backup at 03:30 kitchen time (AES-256-GCM, `BACKUP_KEY`, kept 90 days). Reads only. KBSnap's numbers and fixes, Chef looked and the station closes since 14 Dec 2026. `docs/backup-recovery.md` |
| `scripts/cutoff-push.mjs`, `.github/workflows/cutoff-push.yml` | Phone pushes for order cut-offs every 10 minutes (`push`, once each in `pushsent`, none once ticked in `cutdone`) |
| `scripts/night-watch.cjs` | Run by the cut-off timer's Night watch job every 10 minutes: starts Nightly learning (03:00), Nightly backup (03:30) and Fold recipes (04:40, after tonight's backup file), and on Mondays Lock probe (04:00) and Flaky test report (07:13), at most 3 runs a night or week, one `night-watch` issue after that, then the Overnight check from 05:07; `done` is the guard each night job asks first. `docs/night-watch.md`. `tests/night-watch.test.js` |
| `scripts/overnight-check.cjs`, `scripts/overnight-write.mjs`, `.github/workflows/overnight-check.yml` | The Overnight check: GitHub's results for the backup, learning, Lock probe and Publish rules per live venue into `analysis/jobs`, a `night-watch` issue for a failed rules publish. `docs/overnight-checks.md`. `tests/overnight-check.test.js` |
| `scripts/match-live-prep.mjs`, `scripts/prep-chart.mjs`, `scripts/food-acceptance.mjs`, `scripts/function-order-receipts.mjs` | Run by the cut-off timer every 10 minutes. Prep chart matching: one private snapshot per Queensland clock hour, from the same chart as the book; and function order receipts carried into the Functions feed. Public logs hold counts only. `docs/prep-standards.md`, `docs/reminder-options/brief.md`. `tests/prep-chart.test.js`, `tests/food-acceptance.test.js`, `scripts/function-order-receipts-check.mjs` |
| `scripts/access-bootstrap.mjs`, `scripts/ping-index.mjs`, `scripts/transfer-index.mjs`, `scripts/*-check.mjs` | One-off index and migration jobs the Publish rules workflow runs before a rules change that needs them, and the emulator checks that prove them and the server jobs. Read the matching `docs/` note before running one |
| `.github/workflows/prep-minimums.yml`, `scripts/import-prep-standards.mjs`, `scripts/prep-import-crypto.mjs` | One-off, by hand: the Grill and Pans minimums from an encrypted import, in Leichhardt's environment only. It creates missing standards and never changes saved ones or daily work. `docs/prep-standards.md`. `tests/prep-standards-import.test.js` |
| `scripts/mascot-head-points.py` | Measures the top of the mascot's star in each of his 99 pictures and writes `HEAD` and `HEAD_SUM` into `js/mascot.js` (`--write`), for the festive hats on Home. Run it only when `art/mascot/` changes; it needs Python 3 with Pillow. `tests/mascot-hats.test.js` |
| `scripts/tutorials/` | Makes the tutorial videos: `make.mjs <page>` voices, films (on the stand-in, made-up people, outside requests refused) and composes each page in Desktop and Phone cuts. Output in the git-ignored `scripts/tutorials/out/`, finished videos on Drive. Needs ffmpeg and a Python with Kokoro. `docs/tutorial-videos.md` |
| `js/tutorials.js`, `scripts/tutorials/catalogue.mjs`, `scripts/tutorials/order.mjs` | The tutorial videos as guides for Guides: made by `catalogue.mjs` from the storyboards (never by hand), loaded only when Guides opens; `order.mjs` holds the viewing order and the chefs-only list. Tests: `tests/guide-videos.test.js`. `docs/tutorial-videos.md` (In the book) |
| `guides/videos/`, `scripts/tutorials/previews.mjs` | The moving previews of the tutorial videos (a card loop and a page loop, each with a still), made from the filmed app recordings; played only under a mouse (touch screens keep the stills), with `?v=` so the saved copy never keeps them. Tests: `tests/guide-videos.test.js`. `docs/tutorial-videos.md` (In the book) |
| `scripts/fold-recipes.mjs` | Folds the head chef's recipe changes from a Backup file into `js/data.js`: run it without `--write` first. Never commit the Backup file. `tests/fold-recipes.test.js` |
| `.github/workflows/recipe-fold.yml`, `scripts/recipe-fold-pr.sh` | Fold recipes: each night at 04:40 the fold runs on last night's backup and one draft pull request (`feat/recipe-fold`) is opened or refreshed. `docs/recipe-fold.md`, `tests/recipe-fold-pr.test.js` |
