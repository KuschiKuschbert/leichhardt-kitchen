# Front of house side: evidence packet (council round 1, 10 Dec 2026)

Source commit: `23ac1ee` on `main` (Today's team fills in the usual break, #1067). Everything here is excerpted from the repo's notes at that commit, shortened; the file and heading are named on each. Role-based analysis, not research with staff. Nothing here has been asked of the venue manager or FOH staff yet.

## Service rules (head chef, 5 Nov 2026; CLAUDE.md)
1. The main job of each work page (add a line, tick a line, find a recipe) is one tap from its tab.
2. No new tab, top bar or tab bar button, or pop-up on a service page without the head chef's OK.
3. Nothing appears over a list during service unless it stops a mistake.
4. A change that adds taps or takes away visible lines says why it is worth it.

## Pictures of today's kitchen pages the FOH side would reuse (`docs/foh-side-options/today/`, Implemented app on the click-test stand-in, synthetic data, made by `today.cjs`)
- `device-choice-390.png`: the signed-out front page (Kitchen sign in, the Recipes docket). The device type question (My own device / Shared kitchen screen) appears after sign-in starts; this picture does not show it.
- `todo-390.png`, `todo-1920.png`: Chef to-do (Sam, a sous chef), four open jobs, the add form.
- `cleaning-390.png`, `cleaning-1920.png`: Cleaning on a shared screen for a cook, first open of the day: the "Your section today" sheet over the list.
- `team-390.png`, `team-1920.png`: Today's team for a sous chef on an unset day: "Who's working?", services and staff to add, Save.
Not measured: taps and visible lines for any FOH design (none exists yet).

## Devices and sessions (`docs/device-sessions.md`, What the team sees; Authentication)
- Every browser or installed app is asked once how it is used: **My own device** (bound to the first person who enters their PIN; locks at 04:00 Queensland time for a daily PIN) or **Shared kitchen screen** (any authorised staff member enters their own PIN; 10-minute idle lock; 04:00 clears this device's PIN and Google). Choosing a device type grants no access.
- A shared screen can be given one kitchen section (**This screen's section**, head chef only). It orders the Cleaning page for cooks on that screen and nothing else: it grants no access.
- Every operational read and write uses a persistent anonymous Firebase identity per device; `sessions/<device id>` holds the PIN session (expires by the next 04:00). Admin = the owner's verified Google identity + this device's head-chef PIN session + a matching device grant. A device preference never substitutes for this proof.
- A second, named Firebase app already exists in the page for the owner's Google sign-in (`js/prep.js`, `initializeApp(FB, 'kitchen-owner')`).
- Handover on a shared screen clears the previous person's private work and authority; a scheduled lock keeps the same person's unfinished work behind the PIN screen.

## Access (`docs/private-kitchen-access.md`, Access contract)
- Signed out: public recipes only. Staff: prep, orders, wastage, transfers, guides and so on after a personal PIN. Functions coordinator (`fnOnlyIds`): functions and today's delivery temperatures only; this is the one front of house role today, on the FOH functions screen (1920 x 1080).
- Head chef and sous chefs: the chef panel, recipe management. Admin: owner Google + head-chef PIN session + device grant.
- Anything staff must not see is locked in the rules, not only hidden on screen.

## Venues: separate projects already exist (`docs/venues.md`, What a venue is)
- A venue is one file, `venues/<id>.json`, its own Firebase project (data, reads, sign-in, App Check, rules, backups, free daily reads), its own address ("a separate origin, so nothing a phone keeps (drafts, PIN sessions, the saved book) crosses between kitchens, and the installed app is its own"), its own copy of the book made from the same code by `scripts/venue-site.cjs`, its own GitHub environment with its own secrets (service account, kitchen PIN, owner email, platform owner).
- Two admins at a venue: the venue owner and the platform owner (Kuschi), each with their own profile and PIN there.
- Venues now: Leichhardt (live) and the Strand (set up, empty book, not yet live).

## Rules size (`docs/rules-publication.md`, Google's compiled size limit; measured by the lead 10 Dec 2026)
- Google refuses a release whose compiled rules pass 256,000 bytes. Click tests fail from 250,000. `node scripts/rules-size.mjs` on `23ac1ee`: **about 229,634 bytes**. On 2 Dec 2026 the Your season personal panels were dropped because the rules had no room; they come back once the rules have room.
- The function cancellation path sits at Firestore's per-request limit; one extra helper call on that path refuses it.

## Chef to-do (`docs/chef-todo-options/brief.md`; CLAUDE.md routes)
`#/todo`: one private list shared by the head chef and the sous chefs. One add form, search and filters, due-first sort, Done in the last 30 days read lazily. Open notebook design chosen 8 Nov 2026.

## Cleaning (`docs/cleaning-schedule.md`, Outcome; CLAUDE.md reading map)
Repeating jobs (every day, set weekdays, and so on) with methods, responsibilities, checks; a pack-down list by section; a cook's page by day with their own station first and the rest one line each; this screen's section orders it; the head chef and sous chefs manage jobs; the admin release switch turns the page on for the team. "The schedule is unbranded. Do not add another venue's name, company branding, source labels or staff identities."

## Night close (`docs/night-close.md`)
At a chosen time a shared section screen opens five steps: Pack down, Cleaning, Wastage, Orders, Prep. Each step says in words what holds it (jobs left, Not sent, Refused, try again). Off in existing kitchens until the venue owner switches it on. "Front of house, practice mode, read-only accounts and unassigned shared screens keep their ordinary pages."

## Today's team and the roster import (`docs/todays-team-options/brief.md`; `docs/roster-import-options/brief.md`, Round 1 and Step 4)
- `#/team`: the head chef and sous chefs put today's people on the kitchen's shifts, a section on each shift, breaks; one dated Save per day.
- The admin's Humanforce CSV import fills shifts for people already in the book. It fails closed: it requires Leichhardt Hotel and the Food department, and "anything else fills nothing and says why, without echoing a row (rows carry wages)". Exact name matches only; anything else shows as "Not in the book" with a way to Manage staff, and name links for nicknames are a private admin record.
- Round 1 advice kept: do not add people from the import automatically (nicknames become duplicates; given and family name order differs; each new person opens a first-PIN window). The Keeper advised offering the import only on a personal device, because the downloaded file with wages stays on the device.

## Staff and capabilities (`docs/staff-capabilities.md`)
Canonical lists in private `config/main`: `staffIds`, `sousIds`, `headId`, `fnIds`, `fnOnlyIds`, `addIds`, `tickIds`, `delIds`. Missing lists grant nothing. Only the owner's save changes them. `login/roster` is the minimal sign-in list: names and role ids, no settings or contact details.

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
