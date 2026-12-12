# The hotel's events in the kitchen book: evidence packet (council round 1, 10 Dec 2026)

Source commit: `334d9e9` on `main` (Front of house side: council round 1, #1068). Excerpts from the repo's notes at that commit, shortened; file and heading named on each. Role-based analysis, not research with staff. The site findings were read by the lead from this container on 10 Dec 2026 (see the proposal).

## Service rules (head chef, 5 Nov 2026; CLAUDE.md)
1. The main job of each work page (add a line, tick a line, find a recipe) is one tap from its tab.
2. No new tab, top bar or tab bar button, or pop-up on a service page without the head chef's OK.
3. Nothing appears over a list during service unless it stops a mistake.
4. A change that adds taps or takes away visible lines says why it is worth it.

## Pictures of today's pages events might show on (`docs/events-options/today/`, Implemented app on the click-test stand-in, synthetic data, made by `today.cjs`)
- `home-sous-390.png`, `home-sous-1920.png`: Home for Sam, a sous chef, with today's team saved (Sam on Hot larder at dinner).
- `home-cook-390.png`, `home-cook-1920.png`: Home for Ann, a cook on Grill at lunch: Your day, On with you, Prep by section.
- `chef-panel-390.png`, `chef-panel-1920.png`: the sous chef panel's Today at a glance: Prep, Orders, Today's team tiles and Run the shift.
- `team-390.png`, `team-1920.png`: Today's team for a sous chef on a saved day (Sam, Ann, Bo at lunch and dinner): the day picker, Add staff, Off today, Dishy, the day grid and each person's row.
(Retaken for round 2 with a filled day; round 1's pictures showed a "Your section today" sheet over the cook's Home and an empty-looking team day.)
Not measured: taps and visible lines with events (no design yet).

## Home (`docs/home-staff-first.md`, Contract)
Home answers the staff questions first: what section and shift, when is my break and when do I return, who is on with me. Kitchen work follows. `#hm-day` is "Your day" on a personal phone and "<name>'s day" on a shared screen. On today shows the saved plan. There is no global section or service picker.

## Today's team and the week (`docs/todays-team-options/brief.md`; `docs/team-week-options/brief.md`; `docs/team-page-options/brief.md`)
`#/team`: the head chef and sous chefs put today's people on the kitchen's shifts, a section on each shift, breaks; one dated Save per day. Sections can be set a week ahead: a selected-date disclosure with the Monday-to-Sunday picker, Today and previous/next week; independent drafts per date, read status, bounded reads. The roster file import fills a week as drafts. The amber Too few band warns when a service is short.

## The functions band (`docs/band-options/brief.md`, chosen 19 Nov 2026)
A day's functions show in a band (a strip on Prep) from 00:00 on their day; the minus folds it to one 50 px line for the rest of that day on that phone. Busy-day measurement found it pushing Prep's work down; Prep starts with the strip.

## Chef panel (`docs/private-kitchen-access.md`, Chef panel boundaries)
Today at a glance reuses the loaded current-day lists; an unread list says Not read yet; opening it adds no analytics query.

## Server jobs (CLAUDE.md, Files: Server jobs; `docs/venues.md`)
Nightly jobs run in GitHub Actions at 03:00 Queensland time once per venue, each in its own GitHub environment with its own service account (`FIREBASE_SA`); the phones never write learning counts. `cutoff-push.yml` runs every 10 minutes. The server key writes past the rules; the rules govern only the phones.

## Access (`docs/private-kitchen-access.md`, Access contract)
- Signed out: public recipes only. Staff: prep, orders, wastage, transfers, guides and so on after a personal PIN. Functions coordinator (`fnOnlyIds`): functions and today's delivery temperatures only; this is the one front of house role today, on the FOH functions screen (1920 x 1080).
- Head chef and sous chefs: the chef panel, recipe management. Admin: owner Google + head-chef PIN session + device grant.
- Anything staff must not see is locked in the rules, not only hidden on screen.

## Rules size (`docs/rules-publication.md`, Google's compiled size limit; measured by the lead 10 Dec 2026)
- Google refuses a release whose compiled rules pass 256,000 bytes. Click tests fail from 250,000. `node scripts/rules-size.mjs` on `23ac1ee`: **about 229,634 bytes**. On 2 Dec 2026 the Your season personal panels were dropped because the rules had no room; they come back once the rules have room.
- The function cancellation path sits at Firestore's per-request limit; one extra helper call on that path refuses it.

## Reads and tests (`docs/firestore-usage.md`; `docs/keeping-usage-down.md`)
- Free plan: the book stops for the day at 50,000 reads. No reads in a loop; listeners only for today's live data; the rest once a day with `dayCache()`.
- Click tests: about 6 minutes on five runners per pull request; each merge of `main` runs them again. Every merge that changes the book makes each phone offer an update and reload.

## Saved shell (CLAUDE.md, Files)
Startup files are listed in `index.html`, `SHELL` in `sw.js` and both lists in `js/upkeep.js`; a startup file missing from one breaks the saved copy. The security header in `index.html` lists every outside service; a new one is a head chef decision.

## Surface and state contracts (SKILL.md, Colour and state checks; for round 2)
Work books (including Orders) use steel; people use sage; live boards charcoal; reading and writing quiet paper. Status is in words, icons or ticks, not colour alone. A sage people surface or green draft is not Saved. Red stays for a failed Save.

## Where it goes, and how loud it is (`docs/design-patterns.md`, excerpt)
- Inline is the start. A fold for detail wanted sometimes; never fold what stops a mistake. A bottom sheet (modal from 768 px) for a side task with its own choices; on a service page a new sheet needs the head chef's OK. Its own page for a task with more state than one screen, that needs Back and a link, or admin work.
- Loud is for a consequence. Say it once. Check the opening screen on the busiest day at 390 px.
- Devices: a phone (390 px), the kitchen tablet (768 px), five section screens (1920 x 1080, touch, read from the bench), a front of house screen for Functions (1920 x 1080), admin at 1920 and 1280.

## Design misses (`docs/design-misses.md`, the record's rows, shortened: decision | what the record says | question to ask next time)
| --- | --- | --- |
| 5 Nov 2026, I'm on it button ([adaptive-controls.md](adaptive-controls.md)) | At 390 px the new button left the words 58 px wide and broke "Laksa" mid-word. | With the new control added, how wide are the words at 390 px, and at Extra large text? |
| 9 Nov 2026, mobile Operandio clock ([record](head-chef-decisions.md)) | The expanding mobile pill was rejected as crowded: "just the ring filling". | Does a change of state keep the control's footprint on a phone? |
| 9 Nov 2026, Today's team planner | The admin, head and sous planner was noisy. A (Quiet notebook) was chosen, then C (Person worksheet) the same day. | Has the planner been judged with a whole real day on it, not a short one? |
| 9 Nov 2026, desktop Home | A less cluttered desktop Home was asked for after the staff-first release. | Was the page looked at at 1280 px as well as on the phone? |
| 9 Nov 2026, the empty break board ([contract](team-notebook-options/brief.md#hide-a-confirmed-empty-board-9-november-2026)) | The head chef asked to hide On break now when nobody is on a break. | What does it show when there is nothing, and is it hidden only when confirmed empty? |
| 9 Nov 2026, a close × for non-touch screens ([contract](adaptive-controls.md#swipe-to-close-9-november-2026)) | The owner asked for a visible close control on sheet and modal headers. | Can a person with a mouse or keyboard close it, not only a thumb? |
| 10 Nov 2026, On today on Home ([contract](home-staff-first.md#on-today-board-10-november-2026)) | It looked very loud. Each name was listed twice with the hours on every row, then again behind View today's full team. | Is any fact shown twice, including behind a fold? |
| 13 Nov 2026, the update band (PR 686) | The owner still saw "New version available / Update now" and asked whether it could update silently. A 48 px band covered the top of the page, possibly for a whole shift. | Does a notice sit over the page during service, and does the cook have to act on it? |
| 15 Nov 2026, a shift like Smoker | The clutter was the Smoker tick box under Add staff and the Smoker chip in a person's details. | Is a choice most days never need sitting on the everyday path? |
| 15 and 16 Nov 2026, the Too few warning | A line in the Save bar was built first. The next day the owner asked for a live warning before saving, "like a red bar", and for it to be louder. | Does how loud it is match what missing it costs? Too quiet is a miss as much as too loud. |
| 15 Nov 2026, swipe to close ([fault](adaptive-controls.md#fault-on-phones-found-and-fixed-15-november-2026)) | The owner said swiping a sheet down did not seem to work. The grip took a touch only on a 44 x 5 px spot, so 12 of 14 kinds of sheet ignored it. | Does the gesture work where a thumb actually lands? |
| 16 Nov 2026, transfer cards ([evidence](transfer-returns.md#phone-card-width-16-november-2026)) | Cards ran off the right edge. The loan grid expanded to its content width, and a wider check found long amounts and titles crossing controls. | Do long amounts and titles fit at 390 px and at enlarged text? |
| 16 Nov 2026, the phone's Home button on the kitchen tablet (PR 717) | Home on the tablet's Back or Home pill reloaded the whole book, about two seconds, and lost half-typed text. | Does a control on the shared tablet behave as it does on the phone? |
| 16 Nov 2026, On break now on short phones (PRs 722, 724) | The sticky Save bar covered the last On break names on the head chef's 390 x 844 phone (722). After that went live the head chef asked about shorter phones: 0 of 4 names showed at 375 x 667, and 3 of 4 or 2 of 4 at 360 x 740 (724). | Does the bar cover the content on t
| 19 Nov 2026, Prep's opening screen | With three functions tonight and a cut-off due, the function band (216 px) and the cut-off bar (94 px) left one line of Prep on a 390 px opening screen. | What does the opening screen show on the busiest day? |
| 19 Nov 2026, Guide previews (PR 762) | The tutorial previews looped on every device whenever on screen. The head chef: "the preview should only start playing when we hover over it, never play the preview when on mobile device/touchscreen device". | Does an idea that suits a mouse (hover, motion) still make sense on touch? |
| 19 Nov 2026, the People page (PR 770) | Every person was an open form: 375 px each at 390 px, a 6,761 px page, and nobody on the first screen at 390, 768 or 1280 px. The head chef asked for a restyle. | With a full roster, how many people are on the first screen at each width? |
| 22 and 23 Nov 2026, the opening-screen batch (PRs 784 to 811) | More than twenty pull requests in two days moved the main thing higher or beside something at 390, 768 and 1280 px. In the eight read: the Wastage review began 1,252 px down with 12 entries (788); the Prep Add bar covered part of the third tick (804) and its first

## Chef first (`docs/chef-first.md`, The rule)
1. Fix it where you see it, from that screen, in your role, without the admin panel.
2. Plain words, nothing technical on screen (no IDs, field names, error codes, sync, cache, permission).
3. Hand it over, do not type it out: upload what they already have, checked before saving.
4. Sensible defaults, nothing to set up first.
5. Every quick change is safe: who and when, says what it saved by name, can be undone.
6. The service rules still win: no new pop-up over a list during service.

## Held-back pages and text on screen (CLAUDE.md, Easy to break; Coding rules)
Everything read from Firestore goes through `esc()`, attributes included; a value placed in a URL is checked by type first. A new field others see gets a line in `tests/safe-text.test.js`. A new read says in a comment when it runs and what it costs; `tests/read-budget.test.js` holds the budget. An answer from the cache is not "nothing there". Never guess, never save nothing: no match, or more than one, shows a card that says so.

## What the book must never hold (CLAUDE.md, Never in this repo)
No prices, GP or supplier codes from AVC Live; no staff names in the repo. Event prices on the hotel's site are not kept either (proposal).
