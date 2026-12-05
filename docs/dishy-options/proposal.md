# Dish duty on Today's team: round 1 proposal and evidence packet

Source commit `453261e` (main, 5 Dec 2026). Role-based analysis, not research with staff.

## The request (head chef, 5 Dec 2026, in their words, lightly tidied)

"In Today's team, when the admin or head chef assigns the sections, can we add a field where the head chef can assign an additional dishy section as well as the normal section. A picker for lunch and dinner, then each section that is rostered for the day, and then on Today's team it says their section and dishes."

Follow-up answers from the head chef:
- Anyone can be on dish. **One section per service. No names, just sections.**
- Placement idea: "Not on the person, just a small bar on top of Today's team, maybe 2 cards next to each other in one frame saying Dishy lunch, Dishy dinner, and then a rostered section picker? Or after I've confirmed the roster for the day?" (the open question: show the cards from the start, or only once the day's roster is saved).
- Show it on: Today's team; the cook's own Home "Your day"; the Cleaning page (dish jobs); the admin Dashboard and weekly planning.

## The problem in the kitchen

- Who: the head chef or a sous chef setting the day; every cook on a section that may carry the washing up for a service.
- How often: every service, Lunch and Dinner, every day.
- Today: nothing in the book says who does dishes. It is said out loud or not at all. The built-in cleaning list names "Night KP" and "Morning KP/Night KP" as owners of the dish jobs (`js/cleaning-schedule.js`: c12 Organise tubs, utensils, pots and pans; c13 Clean and empty bins; c25 Dishwasher and filters; c26 Dishes, utensils and equipment stored), but there is not always a kitchen hand rostered, so the jobs have no named owner.
- If we do nothing: dishes stay a verbal call each service, and the dish jobs in Cleaning stay ownerless on days with no KP.

## The proposed change (before design; round 2 would draw the layout)

1. **Set it (Today's team, `#/team`, head chef / sous chefs / verified admin, same people who set sections today).** One Dish choice per service: Lunch and Dinner (each shift set up in Admin, Kitchen, Shifts). Its choices are No dish plus the kitchen sections that have at least one person on that service on the selected date. Part of the same dated draft and the same versioned **Save <date>** as sections and breaks. No extra Save.
2. **Say it.** Everyone on that section for that service sees it with their section: "Grill and Dish" (or "Grill, and Dish at Dinner" when they work both services and dish is only one of them).
3. **Where it shows:** Today's team rows/headers; the cook's Home "Your day" (Your section: Grill, with "and Dish" under it); the Cleaning page's dish jobs (Dishwasher and filters, and the other Night KP jobs) say which section has dish tonight; the admin Dashboard's team line; the week strip in Today's team (planning ahead: each date keeps its own dish choice). "Same as last <weekday>? Use it" copies it with the team.
4. **Not in this:** names, a separate KP person, more than one dish section per service, pings.

## Cost

- **Reads: none new.** It rides on the existing `team/<day>` doc (one read per day per phone, already made; `teamLoad()` in `js/prep.js`).
- **Data:** an optional field on `team/<day>`, for example `dish: { lunch: 'grill', dinner: 'pans' }` (shift id to section id, at most 12 entries). Checked on every phone by `teamClean()` (unknown shift, removed section, renamed section through `secNow()`).
- **Rules:** `firestore.rules`, match `/kitchens/KITCHEN_PIN/team/{day}`, `teamOk()` has `d.keys().hasOnly(['day','on','br','ok','v','at','upd','by'])`. Add `dish` (a map, size at most 12). Looser rule: publish rules before the client. Emulator test needed. Old phones ignore the field, but an old phone saving the day would **drop** `dish` (it sends the whole doc with `set`): see break-it below.
- **Files:** `js/prep.js` (Today's team draft, save, clean, Your day, Home board, Dashboard line, Use it), `js/cleaning.js` (dish jobs label), `firestore.rules`, `css/app.css`, tests (`tests/todays-team.test.js` or a new `tests/team-dish.test.js`, `tests/rules/`, `tests/rules/client-shapes.test.mjs`, `tests/safe-text.test.js` if a new shown field). Probably 2 pull requests (rules plus setting; then the display places).
- **Risk:** medium. Today's team has many contracts (see below). Cleaning's grouping (`packSection()`, `chefGroupId()` in `js/cleaning.js`) knows only `pd-` template prefixes and `task.section`; the dish jobs are "Night KP" owner strings, not sections.

## Current contracts (excerpts)

Today's team (`docs/prep-book.md`, "Today's team"; `docs/team-tidy-options/brief.md`; `docs/team-order-clear-options/brief.md`):
- The record: `team/<day> { day, on: [{ id, sh, sec, from?, to?, roster? }], br: [{ id, sh, at, len }], ok?, v, at, upd, by }`. `v` counts saves: a save must carry the next number, so a chef never writes over another chef's newer save unread.
- "The day on one clock, D chosen 16 Nov 2026": a row per person with their bar on one clock, one sentence of hours and breaks, one line per service with Take off (then Undo), the section picker, break pickers and + Break; Add a service ends the last line.
- The header above the rows reads per service how many non-chef people have no section ("Lunch 10:00 to 15:00 All have one", see screenshot). A chef's role is not a missing section.
- Planning ahead (week strip, 9 Nov): each date keeps its own draft, one explicit full-date Save. Staff Home, Your day and the chip stay on today's saved record.
- Quick start: on an empty day, "Who's working?" offers staff and service checkboxes; Add selected staff.
- One Save dock at the bottom: "Save Saturday 5 December", off until something changed, then "Saved 13:00 · Sam". The amber Too few band also lives in the Save dock (loud, because missing it costs a short service).
- Hidden shifts (occasional, e.g. Smoker) show only once someone is on them.
- Staff side: Home "Your day" card (charcoal live board: Your section Grill, Lunch 10:00 to 15:00; Next break) and "On with you" (sage people board: section and name). Your day sheet from the round Team chip.

Surfaces and colour (`docs/surface-colours.md`, `docs/colour-coding.md`): people surfaces are sage (Today's team header, On with you); current live boards charcoal (Your day); work books steel; reading and writing quiet paper. Brand/action orange; amber is attention/pending; green confirmed Saved; red only a failed Save. Status must read without colour.

Where it goes (pasted from `docs/design-patterns.md`): Inline is the start. A fold for detail wanted sometimes, never fold what stops a mistake. A bottom sheet / centred modal from 768 px for a side task; on a service page a new sheet or pop-up needs the head chef's OK. Own page for more state than one screen. Loud is for a consequence. Say it once. Check the opening screen on the busiest day at 390 px. Devices: phone 390, kitchen tablet 768, five section screens 1920 x 1080 touch read from the bench, laptop 1280 for admin.

Design misses that touch this page (`docs/design-misses.md`):
- 9 Nov, Today's team planner: noisy after release; Quiet notebook chosen then Person worksheet the same day. Q: judged with a whole real day on it?
- 10 Nov, On today on Home: very loud, each name twice. Q: is any fact shown twice, including behind a fold?
- 15 Nov, a shift like Smoker: clutter from a choice most days never need on the everyday path. Q: is a rarely-needed choice on the everyday path?
- 15/16 Nov, Too few warning: built too quiet first. Q: does loudness match what missing it costs?

## Measurements (Preview of current app, mocked browser, synthetic data)

Fixture: `tests/fake` stand-in, sous chef Sam signed in, Saturday 5 Dec 14:00, sections Grill, Pans, Larder, Fryer; Lunch 10:00 to 15:00 (Sam, Ann Grill, Bo Larder), Dinner 16:00 to 22:00 (Ann Grill, Bo Larder, Cy Pans, Di Fryer), saved.
Screenshots (read them): `shots/ (baseline, not committed: ignored like tests/shots) team-390.png`, `team-390-full.png`, `team-768.png`, `team-1920.png`, `home-ann-390.png` (cook Ann's Home). Cleaning was off in this fixture (`cleaning-ann-390.png` shows "not open to the team yet"), so there is no Cleaning screenshot: Not evidenced.

- 390 px, Today's team: the opening screen shows the title, date, Add staff / Find, the one-line services header ("Lunch All have one   Dinner All have one"), Sam's whole row and half of Ann's. The people rows start at about y 360 of 776 visible.
- Taps today to set a section: 2 (open picker, choose) plus Save once for the day.
- Proposed: setting dish = 2 taps per service (open picker, choose), 4 for both, plus the existing Save. A two-card bar above the rows at 390 px would push the rows down about 70 to 90 px (Preview estimate, not measured), roughly a third of one person row.
- Cook's Home: Your day already says "Your section · Grill · Lunch 10:00 to 15:00". Adding "and Dish" adds no line if it sits under the section name.

## Chef first

- Fix where you see it: the dish choice sits on Today's team itself, the same page and role that sets sections. A cook who sees the wrong dish section cannot change it (only chefs set the team, as today).
- Plain words: "Dish", "Dish at Lunch", "No dish". The head chef says "dishy": is "Dishy" or "Dishes" the kitchen's word? To ask.
- Defaults: No dish until set. Could default to last <weekday>'s choice through Use it.

## Design references to test

Things 3: today's work vs later (dish per date). Todoist: a known default visible and editable. Airbnb: the job's place and time together ("Grill and Dish, Dinner"). Headspace: one name per thing ("Dish" everywhere, not Dishy/KP/Dishes). Flighty: now and next on Your day. Linear: one consistent control (reuse the section picker, `.ux-picker`), no second navigation.

## Break-it leads for reviewers to test

1. A section with dish has its only person taken off that service after dish was set: dish points at nobody. Expected: the picker says so ("Nobody on Grill at Dinner") and Save says it, not silent.
2. An older phone (before the update) saves the day: `set` with no `dish` drops the dish choice. Expected: avoided or at least visible.
3. Dish set on a section, then the section renamed or removed in Admin (`secNow()`): label must follow or clear.
4. Someone works Grill at Lunch and Pans at Dinner: dish on Grill at Dinner must not show for them at Dinner.
5. Planning ahead: dish on a future date must not show on today's Home.
6. Open question timing: if the cards show only after the roster is saved, setting dish costs a second Save; if they show from the start, the picker is empty on an empty day.

## Added after a first review of the packet (lead)

**Second and third writers of `team/<day>`.** Besides `teamSave()` (`js/prep.js` ~20489), the roster file import's **Save the filled days** (`tmRsSaveAll()`, ~20397) writes whole `team/<day>` records with `set` for each filled day, and its Clear does too. `tmUseLast()` (~20191) fills a draft from last week's record. The draft signature and dirty check, `tmOut()` / `tmSig()` / `tmDirty()` (~19025 to 19045), decide when Save turns on. The new field has to reach all of these, or: picking a dish section never turns Save on; a roster import silently wipes a dish choice; Use it leaves dish out. These are build cost, listed here so nobody finds them mid-build. The nightly job (`scripts/nightly-*.mjs`, teamsum) also reads `team/<day>`; counting dish there is optional and would be a server change.

**Cleaning, stated plainly.** "The dish jobs" are not defined anywhere in the book. The only link is the owner text on four built-in tasks in `js/cleaning-schedule.js`: c12 Organise tubs, utensils, pots and pans ("Night KP"), c13 Clean and empty bins ("Night KP", bins, not dishes), c24 Stock hand towels and soap ("Morning KP/Night KP"), c25 Dishwasher and filters ("Night KP"), c26 Dishes, utensils and equipment stored ("Night KP"). Cleaning groups jobs by `task.section` and by `pd-` template prefixes (`packSection()`, `chefGroupId()` in `js/cleaning.js`), not by owner text. Nothing maps "Morning" to Lunch or "Night" to Dinner. A head chef can also add their own cleaning tasks with any name. So showing dish on Cleaning means either a new rule for which jobs are dish jobs (and which service they follow), or a new per-task "dish" flag the head chef ticks. It is not a simple label change. Cleaning was behind its release toggle in the fixture, so there is no screenshot: Not evidenced.

**Questions kept for the head chef, not for round 1 to settle:** the word on screen ("Dishy", "Dish" or "Dishes"); whether the dish cards show from the start of planning or only once the roster is saved (a natural difference for round 2's designs).
