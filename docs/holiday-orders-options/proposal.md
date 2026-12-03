# Holiday orders: proposal (round 1)

Requested 3 December 2026 by the owner, after a supplier email: "wouldn't it be nice to have a holiday delivery schedule and order cut-offs for the holiday seasons that comes up shortly before public holidays and asks the user of the app for those? So the supplier order reminders will be updated for a short period of time." Source commit `400899c`. Role-based analysis, not research with staff.

## The problem in the kitchen

Simon George (SGS) emailed on 3 December 2026. Closed Fri 25, Sat 26, Mon 28 Dec, Fri 1 Jan and Sun 3 Jan; normal deliveries from Mon 4 Jan. For the Leichhardt Hotel (code LEIHO) the "order by" days are Mon 21 Dec, Wed 23 Dec, Mon 28 Dec and Wed 30 Dec. "Orders are delivered the day after they're placed." (Mon 21 arrives Tue 22; Wed 23 arrives Thu 24; Mon 28 arrives Tue 29; Wed 30 arrives Thu 31.) The email gives no cut-off time. It also gives a table for nine other venues, which is not ours and is never read.

Today the book reminds on the supplier's usual weekdays and times (Order cut-offs: one line per delivery day, "Wed delivery, order by Fri 16:00"). Nothing in it knows about a holiday. A holiday period is a few weeks a year (Christmas and New Year, Easter, and others) where one or more suppliers change their days. If the head chef does not change anything the book keeps reminding on the wrong days, and a missed order means no stock over a closed weekend. Every supplier sends its own notice (email, flyer, text). The head chef reads them and has to remember to change the book.

Who has it: the head chef (and whoever may change cut-offs). How often: a few periods a year, several suppliers each. What people do today: change the weekly lines for the period and change them back after (nothing reminds them to change back), or ignore the book's reminders and keep the dates in their head.

## The change

1. **A holiday period, set per supplier.** From a date to a date, the supplier's usual lines are replaced by **dated orders**: "Order by Mon 21 Dec, 14:00, arrives Tue 22 Dec". The time starts as the supplier's usual time, shown and editable; the book never invents one. After the last day the usual lines come back by themselves.
2. **The book asks.** About 14 days before a public holiday (Queensland list, sourced) the person who can change cut-offs gets one quiet, dismissable question: "Christmas and New Year are coming. Do any suppliers deliver on different days?" with Add changes and Nothing changes. Not on staff phones, not on service pages for cooks.
3. **Everything that reads cut-offs follows**: the bar, the Supplier orders tick list, Home's Coming up, the 15:00 heads-up and the phone pushes. The shared ticks (`cutdone/<day>_<supplier id>`) are already keyed by date.

Not in scope: opening hours of our own kitchen, rostering, other venues' schedules, supplier prices, reading an email by machine.

## Touch points and cost

- `js/cutoffs.js` (the phones and the push job both run it): `on(list, dow)` and `next()` are weekday-only. A date-aware path is needed: for a given date, a supplier in a holiday period uses its dated orders, otherwise its weekly lines. One copy of the maths, so the bar and the pushes agree.
- Callers: `js/prep.js` around lines 3015 (Dashboard week), 8681 (Home's Coming up), 15614 (the bar and tick list), the Order cut-offs page near 16513, `scripts/cutoff-push.mjs` (`occ`).
- Stored data: no new read. `config/main` is already read by every phone and by the push job. A holiday period would be a new top-level field in `config/main` (or inside each supplier's cut-off record). Only the head chef's verified Google account writes it (`isAdmin()`).
- **Findings from reading the code (the Keeper must confirm on the emulator):**
  - `saveConfig` in `js/prep.js` (about line 5410) builds `config/main` field by field and does NOT spread what is stored. A field it does not list is dropped when it does `b.set(cfgDoc(), clean)` (a book that never had `nightCloseEnabled`) and kept when it does `b.update(cfgDoc(), clean)`. The `orderDay` field is kept by an explicit line (`clean.orderDay = S.config.orderDay`). A new field needs the same line, or an older copy's People save can drop it.
  - `js/cutoffs.js` `clean()` keeps only `{ id, name, days, dd, at, pre, lead }` per supplier, so a field inside each supplier's record is dropped by any older copy's `cutClean` on a People save.
  - `firestore.rules`, `config/main` `allow update` for `isAdmin()`: it checks `proofConfigKept()`, `capabilitiesKept()`, `platformKept()` and `nightCloseConfigOk()`; nothing in what was read restricts other keys. So a new field needs no rules change (to confirm on the emulator). A rules change would be needed only to let sous chefs write it.
- **Older copies of the book during the holiday.** An older copy keeps the usual weekdays (the saved `dd`, `at`, `pre` still describe the usual rule). During a holiday period it would remind on the wrong days: late for a holiday-only order day. The contract for the existing cut-off shape is "early, never late" (`docs/cutoff-options/brief.md`). Phones update by themselves, but publishing happens in windows (`docs/site-publishing.md`). Needs a decision.
- **Dates.** A small sourced Queensland public holiday list, from the Queensland Government page (https://www.qld.gov.au/recreation/travel/holidays/public, read 3 Dec 2026, "last updated 16 January 2026"): 2026 Christmas Eve Thu 24 Dec (6pm to midnight), Christmas Day Fri 25 Dec, Boxing Day Sat 26 Dec and Mon 28 Dec; 2027 New Year's Day Fri 1 Jan, Australia Day Tue 26 Jan, Good Friday Fri 26 Mar, Easter Sat 27 Mar, Sun 28 Mar, Mon 29 Mar, Anzac Day Mon 26 Apr, Labour Day Mon 3 May, King's Birthday Mon 4 Oct, Christmas Eve Fri 24 Dec, Christmas Day Sat 25 Dec and Mon 27 Dec, Boxing Day Sun 26 Dec and Tue 28 Dec. Show holidays differ by district: Rockhampton's own show day is on a separate Queensland page and is NOT in the list above. The celebration calendar (`js/seasonal/calendar.js`) says it is "not a substitute public-holiday calendar", so it is not reused as the trigger. The list needs a yearly review, like the celebration calendar.
- Tests: `tests/cutoff-patterns.test.js`, `tests/order-cutoffs.test.js`, `tests/cutoff-lead-days.test.js`, `tests/cutoff-push.test.js`, a node test for the date-aware maths (midnight and New Year boundaries), an old-copy test, `tests/read-budget.test.js` unchanged.
- Docs: this brief, the CLAUDE.md Suppliers row, `docs/session-map.md`, `docs/head-chef-decisions.md`, `docs/supplier-workspace.md` or `docs/cutoff-options/brief.md`, `README.md`.
- Phones: no new reads or listeners. Push job: no new reads (it already reads `config/main` every run).

## Constraints the request implies

- No times in the email. A dated order defaults to the supplier's usual cut-off time, shown and editable. A date typed wrongly is never guessed.
- Who enters it: the head chef (admin, as in Order cut-offs and the Change cut-offs link on Orders). Letting sous chefs enter it is a rules departure and the head chef's call.
- Where the question goes: off service pages and staff phones. The order-day brief settled this 5 of 5 (`docs/order-day-options/brief.md`: "keep it off the Order list, off staff phones and away from service").
- Chef first: the head chef already changes cut-offs from Orders (`js/prep.js` `cutChangeHTML`), so holiday entry starts there. Plain words only. A pasted or uploaded supplier email would fit "upload what they already have", but "never guess" means any reading of it needs a review before Save.
- The usual lines come back automatically after the period. Nothing for the chef to undo.

## Chef first

- **Fix where you see it:** the head chef sees the cut-off on Orders and can change it there ("Change cut-offs"). A holiday change should be one tap from the same place, in their role, not a trip into the admin panel.
- **Plain words:** "Holiday orders", "Order by", "Arrives", "Back to normal on Mon 4 Jan". No supplier codes, no "override".

## Design-reference principles to test

Flighty (what matters now and next, real dates, a clear deadline; no stale status), Things 3 (today's work distinct from upcoming; occasional detail tucked away), Todoist (quick adding with visible, editable defaults), Headspace (calm, one name for each thing). Duolingo: the answer after a tap must be immediate and true. Linear and Airbnb: not clearly relevant.

## Baseline

Baseline screenshots (the cut-offs as built on 5 Nov 2026, from the click-test stand-in, not retaken at `400899c`): `docs/cutoff-options/previews/built-orders-390.png` (Order list, 390 px), `docs/cutoff-options/previews/built-settings-390.png` and `built-settings-1280.png` (Order cut-offs page), `docs/order-day-options/previews/base-home-head-390.png` (head chef Home), `docs/order-day-options/previews/today-todo-sous-390.png` (Chef to-do). The Order list shows today's cut-offs in a fold ("Supplier cut-offs") and a "Tomorrow, heads-up" line the day before a long-lead cut-off. A tick is 1 tap. Not retaken: 768 px and 1920 x 1080 baselines, so those widths are Not evidenced until the designs are drawn.
