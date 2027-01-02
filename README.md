# Leichhardt Kitchen Book

The Leichhardt Hotel kitchen's app: the recipe book, the prep list, the order list, the wastage log, the transfer list (stock shared with the other venues) and the team's how-to guides, plus the head chef's admin panel. It works on any phone, tablet or computer with a web browser and can be installed as an app. Working rules for changing it are in `CLAUDE.md` (which note to read: `docs/reading-map.md`; every file, in full: `docs/session-map.md`), and each part's code contract (what a change must keep) is in `docs/code-contracts.md` and the feature notes in `docs/`. The [private error log](docs/error-log.md) includes service delay and recovery signals. [AGENTS.md](AGENTS.md) tells Codex to read `CLAUDE.md` at the start of every task, so both agents use the same rules.

> **Current access and device policy:** recipes and plating drawings are public. Kitchen operations require the kitchen PIN plus a personal login. Functions-only accounts may use functions and today's delivery temperature records; they receive no other kitchen access. Head chef, sous chef and admin can manage recipes. Personal devices remember Google and unlock daily with a PIN after 04:00. Shared screens also clear Google on idle/nightly lock. Admin requires verified owner Google, this device's live head-chef PIN session and its matching grant. See [private kitchen access](docs/private-kitchen-access.md) and [device sessions](docs/device-sessions.md) for the current storage, rollout and recovery contracts. Dated owner decisions below retain their historical context.

## What it does

Each line names a part of the book and the note that holds its detail. The text this page used to hold, word for word, is in [README history](docs/readme-history.md).

- **Home** (`#/`): the now and next board, your section, shift and break, and the mascot's welcome. [Home](docs/home-staff-first.md), [the mascot](docs/kitchen-mascot.md). [Hidden games and the team score ladder](docs/mini-games-options/brief.md) on personal devices.
- **Recipes** (`#/recipes`, Pass or Tiles): every recipe card with its drawing and allergens, the Free from filter, amounts for more portions, and Print cards for the team's paper copies. The head chef changes recipes in Manage. [Amounts](docs/recipe-multiplier.md), [the editor](docs/recipe-editor-options/brief.md), [Print cards](docs/print-cards-options/brief.md), [allergens](docs/allergen-check-options/brief.md).
- **Prep** (`#/prep`): the day's prep list by section, Done today and Quick add, lines for a later day, section minimums and the expiry check (on All, the head chef and sous chefs see every section's tubs in one row; a tub's usual details are one tap, with Undo). [Prep book](docs/prep-book.md), [section minimums](docs/prep-standards.md), [the expiry check](docs/reminder-options/brief.md), [every section](docs/expiry-seen-options/brief.md).
- **Orders** (`#/orders`): a shared request list with Low and Out, the supplier cut-offs and Delivery received. [The order list](docs/order-list-options/brief.md), [Delivery received](docs/delivery-received.md). The head chef names the items on the order buttons: [Names staff see](docs/order-names.md). Holiday orders: when a supplier changes its order days for a holiday, the head chef adds them under Holiday orders on Order cut-offs; the reminders follow them, then go back to the usual days by themselves. From 3 weeks before a Queensland public holiday, between 14:00 and 16:00, Home asks the head chef whether each supplier has sent a notice, and the days a notice gives are tapped on a calendar in the Holiday box. [Holiday orders](docs/holiday-orders-options/brief.md).
- **Wastage** (`#/waste`): log waste, its history and the CSV export. [Wastage history](docs/wastage-history.md), [exports](docs/report-exports.md).
- **Transfers** (`#/transfers`): stock shared with the other venues, and loans returned in full. [Transfers](docs/transfer-returns.md).
- **Cleaning** (`#/cleaning`): pack down, section jobs and the repeat schedule. A cook's station sees its own Pack down first and each other section as one line it can open. Each list counts beside its heading, not in the header, and a job's small line shows in full (design M, 15 Dec 2026). Today's Night KP jobs go to the section on Dishy for the last service. A weekly or monthly job missed on its turn stays on the list, "Not done since", until it is done, and Records shows it done late, or not possible, against its turn. A chef changes a job from its details (Change this job, from tomorrow), or the whole list from a spreadsheet (Repeat jobs, Use a spreadsheet). [Cleaning](docs/cleaning-schedule.md), [by day](docs/cleaning-schedule.md#cleaning-by-day-1-december-2026).
- **Night close** (`#/night-close`): the station close guide on a shared screen after dinner: five steps that each say what holds them, with the station's rows as by day, Prep last so the cooks can start tomorrow's list there, line after line and for any section (Wastage too). The screen stays open while the close is open, and a tick goes to the cook signed in. [Night close](docs/night-close.md).
- **Today's team** (`#/team`): shifts, sections and breaks, filled from the roster file (with its breaks when the file has them), and which section is Dishy each service, picked fairly by the Save when a chef leaves it Not set, or when nobody is on its section any more (shown on the cook's Home). A chef marks someone off for the whole day, sick or otherwise, with Off today or from a Take off; Put back undoes it, and staff see "Off today" in the full team. A split is 2 hours on a long day, and the kitchen's usual break for that weekday and service is filled in, unsaved, when someone is put on a service. [Today's team](docs/todays-team-options/brief.md), [the roster file](docs/roster-import-options/brief.md), [Dishy](docs/dishy-options/brief.md), [Off today](docs/sick-day-options/brief.md), [picked fairly](docs/dishy-fair-options/brief.md), [usual break times](docs/team-break-times-options/brief.md).
- **Functions and events** (`#/fn`, `#/functions`): bookings, the service view, the front of house screen, platters on Orders and printing. The page opens on 14 days, with the hotel's events in one read-only list across the top (read each night from the hotel's What's On page and its ticketed shows, with each show's act and genre, a cancelled show said in words, and every show further ahead behind Shows ahead at the card's foot, [brief](docs/events-options/brief.md), [show nights](docs/show-nights-options/brief.md)); Today's team shows the event nights in its week strip. Functions and events is the one page for functions: the chef hat has its one tile for everyone; someone ticked for Functions finds New function and Drafts at its top, changes a function from its sheet (Change this function), and finds Past, cancelled and deleted functions at its foot (`#/functions`, the booking list, keeps only drafts, past, cancelled and deleted, with search). [Cancelling and Clear for everyone](docs/function-cancellation.md), [printing](docs/function-printing.md), [the front of house screen](docs/foh-layout-options/brief.md), [each day's card and its ingredients](docs/fn-day-summary-options/brief.md). Print prep sheet opens with a day page like the run sheets, then the platter tiles. Dietary needs are counts on the booking (coeliac, nut allergy, gluten free, dairy free, other allergy, vegan, vegetarian), said first on every round, trip, card, Home and run sheet with the notes whole, and each platter's allergens come from the book's ingredients ([dietary needs and allergens](docs/fn-next-options/brief.md)).
- **Supplier order** (`#/suppliers`, chefs only): the supplier draft, what staff asked for on each item's row, cut-offs, order history and sales suggestions. [Supplier workspace](docs/supplier-workspace.md), [sales](docs/supplier-sales.md).
- **Guides** (`#/guides`): the team's how-to guides and tutorial videos, with Night close, step by step under Opening and closing. [Tutorial videos](docs/tutorial-videos.md).
- **Cooling** (`#/cooling`): the Operandio cooling clock and its pings. [Cooling](docs/operandio-cooling.md), [pings](docs/ping-recipients.md).
- **Pings on a locked screen** (1 Dec 2026): a shared screen the head chef turns on in Settings shows the pings for everyone beside the sign-in while nobody is signed in, and a ping nobody read shows as one line for the next person in. Since 14 Dec 2026 it also shows an Operandio cooling check that is due, first, with the cooling chimes once. [Locked pings](docs/locked-pings.md).
- **Minutes, mail, the drinks run and the chef to-do** (`#/minutes`, `#/mail`, `#/drinks`, `#/todo`). [Drinks run](docs/drinks-notebook.md), [chef to-do](docs/chef-todo-options/brief.md), [code contracts](docs/code-contracts.md).
- **Admin and chef panels** (`#/admin`, `#/chef`): five rooms, Home (the Inbox and How we're going), Reports, Team, Prep and Kitchen setup, each page with one line saying what it is for ([the rooms](docs/admin-charts-rooms-options/brief.md)). Team, Staff and roles shows [today’s game activity](docs/mini-games-options/brief.md#score-and-access-contract) to the admin, head chef and sous chefs. Staff names, the cleaning list, prep minimums and supplier pars can come from a spreadsheet ([Use a spreadsheet](docs/chef-uploads-options/brief.md)). [Venue settings](docs/venue-settings-dependencies.md), [analysis and Records](docs/admin-intelligence.md), [Chef looked, the night's close by section](docs/close-look-options/brief.md), [the chef panel](docs/chef-panel-options/brief.md).
- **Booked covers**: today and the next 7 days from the booking system's report emails, on Home and by the hour on their own page. [Booked covers](docs/booked-covers.md).
- **Bookings on your computer**: a browser extension from Settings that floats SevenRooms' covers for today and the next 7 days. [Bookings Numbers](docs/bookings-addon.md).
- **Sign-in, Settings and updates**: device choice, the daily PIN unlock, tap your name on a shared screen (PIN once a shift, chefs always), the installed app and when new versions reach the phones. [Device sessions](docs/device-sessions.md), [who can read or write what](docs/private-kitchen-access.md), [site publishing](docs/site-publishing.md).
- **More than one venue**: each kitchen its own project, address and book. [Venues](docs/venues.md).
- **The look**: three depth levels (flat, raised paper, floating) and the book's surface colours. [Depth levels](docs/depth-options/brief.md), [design patterns](docs/design-patterns.md).
- **Celebrations**: seasonal looks, April Fools and Your season (each cook's year in the kitchen, 25 December to 7 January). [Seasonal celebrations](docs/seasonal-celebrations.md), [April Fools](docs/april-fools.md), [Your season](docs/staff-recap-options/brief.md).

## Adding or changing a recipe

The ingredient arrow keeps the related details beside the list on a wide screen and under the row on a smaller one. Amount and ingredient stay in the row. Closing the details keeps the draft for the recipe’s existing Save action. [Recipe editor](docs/recipe-editor-options/brief.md#ingredient-details-beside-the-list-22-november-2026)

All recipes are in **`js/data.js`**. The top of that file explains every field. Recipes the head chef changes or adds in the book itself are kept in Firestore and laid over this file, and the book's copy wins (see Recipes changed in the book below). Each night the Fold recipes workflow brings them back into this file as a draft pull request for the owner to check, keeping whichever change is newer, the file's or the book's, and telling the phones which newer cards to show by themselves, so the head chef chooses only where the file never held his version ([recipe fold](docs/recipe-fold.md)). To add one here:

1. Copy an existing recipe block, from `{` to `},`.
2. Give it a new `id` (short, no spaces, for example `gravy`) and the next card number.
3. Fill in the name, yield, ingredients, steps and allergens.
4. To make an ingredient tappable, add `link: 'gravy'` (the other recipe's `id`).
5. Put anything that isn't confirmed yet in `[square brackets]` so it shows as a placeholder.
6. Allergens: tag each ingredient (`tags: ['Milk', 'Soy?']`) and leave out `contains` and `check`; the book works them out from the tags.
7. If it is a dish on the guest menu, add its `id` to the right section in `menuOrder` at the top of `js/data.js`, in the spot where the menu prints it. A dish left out of `menuOrder` still shows, under "Other dishes". Batch recipes and components are not listed there.
8. Change `updated` at the top of the file to today's date.

Oysters Kilpatrick (card 150, Other dishes) gives the amounts for one dozen. Tap the 60 ml sauce line to open the 1 L batch of Smoked Kilpatrick Sauce (card 151).

Mushroom Sauce and Peppercorn Sauce have illustrated 12 L batch cards. Both use 1 L of water for the gravy slurry and top up to the finished yield. Mushroom Sauce uses 500 mL of red cooking wine. Peppercorn Sauce uses 400 g of green peppercorns (half an 800 g tin). The peppercorn onion quantity and wine unit are marked for confirmation.

### Batch cards still to come

Dishes already link to these ids. Add a recipe with the same `id` and the links, "Used in" lists and allergens switch on by themselves. Most-used first:

| id | Used by cards |
| --- | --- |
| `beer-batter` | 24 58 64 |
| `smash-patty` | 22 23 135 |
| `french-topper` | 18 |
| `mexican-topper` | 19 |
| `americana-topper` | 20 |
| `pico` | 32 123 |
| `pulled-pork` | 32 |
| `smoked-mac` | 39 |
| `rum-butterscotch`, `honeycomb` | 43 |

Card 104 (Cob Loaf Mix) is the batch for the Brisket Cob, from the kitchen's own printed recipe doubled to a 5000 ml batch (October 2026). Where a drawing is supplied, batch cards show a GN pan from above (`pans` in `js/art.js`) and dishes show a plate. Pans for gravy, mash, red wine jus and cards 105 to 115 were drawn on 18 October 2026 from the written recipes, not from photos of the real batches, so check the colours. Card 111 is called Skillet Cookie Dough Prep since 7 November 2026 (prep lines still say Cookie dough), checked line by line against the printed sheet; its pan is now drawn as it is prepped: 15 dough balls, one tub, each wrapped in glad wrap on the freezer tray. Card 116 (Asian Greens) is the pre-prep for the barramundi: pak choy, gai lan, choy sum and broccolini. Stems off the leafy greens, broccolini trimmed at the bottom, perforated steam tray, 2 min, then ice water. One serve is 2 pieces of each green. The batch size, the storage and the plate drawing's greens are to come. Card 115 (Cowboy Butter, 1500 g butter and 350 g bourbon BBQ dry rub, for the flank steak on card 17) is mixed, rolled, frozen and cut to about 80 g portions as needed. Card 114 (Spaghetti) is the pasta for the senior and kids bolognese plates; its quantity and method are to come. Card 112 (Korean-Style Cucumber) uses the whole 1500 ml batch of Korean dressing on 4 kg sliced cucumbers. Card 113 (Kids Spaghetti Bolognese, Kids section of the menu) uses the Bolognese Sauce batch (card 91, now for the senior and kids plates) and the senior plate's drawing; its sauce and parmesan amounts are to come. Cards 105 to 112 (Bourbon BBQ Sauce, Chilli Jam, Korean Dressing, Seed Granola, Cowboy Candy, Braised Beef Cheek, Skillet Cookie Dough Prep, Korean-Style Cucumber) are batch cards from the kitchen's own printed recipes (18 October 2026), with only the printed quantities; the handwritten scale-ups on the chilli jam sheet were not readable and are not used. Cards 66 and 67 are batch cards taken from the AVC Live pages (October 2026). Only fully confirmed ingredient lists were added. The rest of the batch cards below wait for confirmed quantities.

Diane Sauce is a 12 L batch. It starts with 3 diced onions, then the garlic and half a bunch of thyme, deglazes with 1000 ml of red cooking wine, adds the Worcestershire sauce, then the tomato sauce, thickens with 1150 g of Maggi gravy powder in a 6 L cold slurry, and takes the cream off the heat. The ingredient lines follow the order they go in the pot.

Cards 13 to 45 came from the AVC Live costings (Spring 26). Only ingredients and quantities were taken over; prices and supplier codes stay in AVC.

Cards 46 to 65 are dishes on the online menu that had no AVC costing. Their components come from the menu and their quantities show as "To come" until they are costed.

On GitHub you can edit `js/data.js` straight in the browser: open the file, press the pencil, make the change and press **Commit changes**. The live page updates within a minute or two.

Drawings for The Pass are in `js/art.js`. A recipe with no drawing still shows, with a blank plate or pan.

## Supplier order and catalogue (24 Oct 2026)

**Chef hat > Supplier order** (`#/suppliers`) is for the head chef, sous chefs and the verified admin; staff cannot open it or read its data. The catalogue, private import, order sheet and cut-offs are described in full in [docs/supplier-order.md](docs/supplier-order.md); the data contract is [docs/supplier-workspace.md](docs/supplier-workspace.md).

The supplier rail shows the current cut-off, delivery and last order beside the quantities on wide screens. **More** gives the same context on a smaller screen or with the rail hidden. **Order history** opens the existing list directly, and **Back to draft** restores the place and draft. [Chosen layout and checks](docs/supplier-order-rail-options/brief.md)

In **Order history**, select a matching date to see its details, copy its text or use its quantities. Changing the search or selected date cancels a pending draft replacement. [Supplier order contract](docs/supplier-workspace.md#order-history-search-and-reuse)

**Find an item** in Supplier order and Manage catalogue keeps the caret while results update. Keyboard Clear returns focus to the search. [Supplier search behaviour](docs/supplier-workspace.md#find-an-item-in-supplier-order-and-catalogue)

**Lunch and dinner covers** is in Admin → Kitchen setup → Kitchen settings at every venue ([KBSnap](docs/kbsnap.md)). Choose **Download for Windows** for the newest KBSnap.exe (the same public file as the install guide), save it on the kitchen screen and open it to set the recipient and capture times. It keeps itself up to date. KBSnap's public home page and privacy policy are `kbsnap/` on this site. Beside the download, **How to install it, step by step** opens the public install guide, with pictures of each step on Windows. Each night at 03:00 the book reads the copies KBSnap sends to its own mailbox and keeps each day's items and kitchen and front of house times in a private record; the head chef sees them as **Lunch and dinner covers** at the foot of the admin Inbox and their own Today at a glance, where they fix a wrong number, say a big record is right and turn the team's morning lines on; after a night the mailbox could not be read, the card says so and names the day its numbers are from ([note](docs/kbsnap.md#the-head-chefs-covers-card-step-2-of-4-13-december-2026)). If two KBSnap screens at the venue both sent a day's report, the card's top line names them and says what to untick on the extra one ([note](docs/kbsnap.md#two-screens-sent-the-report-kbsnap-212-21-december-2026)). From them the same job works out each cook's own line for the morning (who was on comes from Today's team), kept private until the head chef turns the lines on ([note](docs/kbsnap.md#each-cooks-line-from-the-covers-step-1-of-4-the-night-job-13-december-2026)). Once they are on, the mascot says each cook's own line in the welcome on Home the next morning ([note](docs/kbsnap.md#the-line-on-home-step-3-of-4-14-december-2026)).

**File uploads** is in the Kitchen room of the Head chef and Sous chef panels. In Admin, open Kitchen setup → Kitchen settings → Files & roster uploads → File uploads. Choose **My sales reminder** for a personal day and time in Queensland. When the expected report is due, the chef Dashboard or Admin Inbox opens the sales task. Find also recognises upload, sales, catalogue and roster for the current role. [File uploads and personal reminders](docs/supplier-sales.md#file-uploads-and-personal-reminders)

**Sales planning** (live for every chef since 1 December 2026) uses one reviewed POS export and confirmed product links. Each published week, with its trading dates, joins a private sales history. A linked item counted in On hand shows its own answer for the days to the delivery after this one (since 17 December 2026): **From sales 0.5 kg · Use**, with the working under it, and **Use** puts it in your draft. Coming is asked once for the supplier, in the first linked row ("For some items" puts a Coming box on each row). A quiet **Sales plan** on each linked row opens the plan, with the days, the need and **Tomorrow’s prep**, which puts the shortfall into the usual Prep form. **Sales links** opens on the dishes still to link, says each in kitchen words, does the unit sums for you, and leaves out several ticked dishes in one save with Undo. **Link** fills a dish from its recipe card (step 2): the supplier item, then the trim question before the amount, and the item's whole week in the sum. When the till's name is not a card's name, the dish says which card it looks like and Link asks "Is it the recipe card ...?", filling only on Yes. The most sold dishes come first, with how far the links reach; a saved link is offered to the dish's other till names (only the words in brackets differ, never a size); and the trim another dish's link holds for the same item is one tap. Plan each pre-cut size as its own supplier item: Link from the recipe cards asks each steak size on its own, and a pre-cut steak of the card's weight links as 1 piece a sale. The weekly line beside **To order**, the **With sales** chip and the **Try sales planning** switch are gone. **Link from the recipe cards** in Sales links (once Import portion map) links many dishes in one go: one Yes for each dish's card, then each supplier item asked once (its trim, a pack count) and one Save; its second source is the head chef's protein order workbook. When the head chef raises a line on a recipe card after its dish was linked, Sales links says which line went up, by whom and when, and asks to check the link with Change (no item is guessed: [Card changed](docs/supplier-sales.md#sales-links)). A link made from the dish's own card keeps which card line each item is for, so that dish offers **Update to 198 g**: the same trim on the new amount in one tap, with Undo; Change can fill an older link again from the card, and Link from the recipe cards fills every older link again in one go. [Sales planning](docs/supplier-sales.md#sales-planning), [Import portion map](docs/supplier-sales.md#import-portion-map)

## The first screen on a phone (20 Oct 2026)

What each page shows first on a phone (under 900 px): recipe cards, the landing dockets, Settings, the Prep list, the Order list and the other work pages, with the date each part last changed. The full page-by-page description: [docs/phone-screens.md](docs/phone-screens.md).

## Installing it as an app

- The logo is a chalk "KB": off-white handwriting (Caveat) with an orange underline on a dark specials board, chosen by the head chef from five options (18 Oct 2026). The letters are drawn as paths, so no font is needed. `icons/` holds the app icons (512 with "kitchen book" and a flame; 192, 180 and 96 with just KB; the maskable one drawn smaller for Android's circle crop), `icon.svg` is the browser tab version, and the same mark sits in the top bar (`LOGO_MARK` in `js/app.js`) and on the QR sign. Below 720 px, the top bar uses the KB mark in place of the Kitchen Book title on every page, beside Back on task pages; the mark stays a Home link with a 44 px tap area. Larger screens keep their current branding. Phones that installed the app earlier may need it removed and added again to show the new icon (iPhone always does).
- The book is an installable web app: `manifest.webmanifest` (name, colours, icons in `icons/`, shortcuts to Prep list, Orders, Wastage and Recipes on a long press of the icon) and `sw.js` (service worker).
- Opening the installed app again with an address (the kitchen tablet's Home button, a link to a page) moves the open book there instead of loading it again (16 Nov 2026, `launch_handler` in the manifest and the `launchQueue` consumer in `js/app.js`; [app launch](docs/app-launch.md)). The tablet's Home sends `#/kiosk-home`, which means Home.
- Phones, tablets and computers that have not installed the book yet see an **Install the app** card at the top of the landing page (18 Oct 2026; computers from 20 Oct 2026). In Chrome, Edge and Samsung Internet it has an Install button; on iPhone and iPad it explains Share, then Add to Home Screen; on a Windows or Mac computer without the button it points to the install icon at the right of the address bar (in Edge, Apps, Install this site as an app), in Safari on a Mac it says File, Add to Dock, and in Firefox on a computer it says to use Edge or Chrome, because Firefox cannot install apps there; elsewhere it points to the browser menu. "Not now" hides it on that device only (`installNo` in the saved settings). It never shows in the installed app.
- Settings has the same **Install the app** section with the same wording for each device (`computerSteps()` in `js/app.js` is the computer text for both). Click tests: `tests/install-card.test.js` (Windows Chrome, Edge and Firefox, Mac Safari and Chrome, iPhone).
- The browser's install offer (`beforeinstallprompt`) is caught by a small script in `index.html` before the app scripts load, and `preventDefault()` is called on it, because Chrome only opens its install box from our button once that has been done. If the box fails to open, the card and Settings fall back to the manual steps. The manifest `id` is `/leichhardt-kitchen/`, so the app has its own identity on `kuschikuschbert.github.io` and cannot clash with another app on the same address.
- The service worker opens the book from the copy saved on the phone (21 Oct 2026; it was network first before), so the book opens at once even on weak kitchen wifi, and with no signal at all: the recipes work, and the kitchen pages say there is no signal until it is back (see Opened with no signal). Each opening checks for changes in the background. A complete new immutable generation is prepared before its active/previous pointers are published transactionally. For plain startup shell requests, a document with a proven binding uses its exact complete generation, including after a worker restart; a missing member is unavailable rather than replaced with an unrelated network file. Legacy or uncontrolled pages need a safe navigation to adopt a prepared generation. If something changed it tells the open book, which takes it up by the usual rules (since 24 Nov 2026 never part way through a start: it used to reload straight into it within the first 8 seconds after opening; before 13 Nov it showed the "New version available" bar) and updates the same way as before (straight away when brought back, otherwise after 2 minutes untouched, or with Update now). The update and 04:00 refresh retain their guarded worker handshake; explicit retry retires a background round older than eight seconds, and an obsolete round cannot publish. An opening shares a round that is already running only before that round has asked for its files; after that it gets one more round once that one ends (4 Nov 2026). It used to share the round whatever its state, so a version that came out between two quick openings was not found: no `lk-new`, and the book waited for the strip. That was the cause of the flaky "just opened" checks in `tests/saved-copy.test.js`. See [saved-shell generations](docs/saved-shell-generations.md). The pages loaded only when they open (Manage recipes and the drawing editor, Manage functions, Delivery received, Supplier order) load their non-shell scripts with a version (`?v=N`): the worker keeps each under its plain address, one copy per file, network first past the browser's own copy (28 Oct 2026: GitHub Pages lets the browser keep a file for 10 minutes, so after an update a page opened again ran its old scripts, and the worker kept those for no signal), so once a page has opened with signal it opens with no signal too (28 Oct 2026; before, nothing with a `?` was kept, and after the book reloaded those pages said they could not open). Each page checks the version it got (`MG_API`, `FE_API`, `SUP_API` in `js/app.js` and the files' own `API`) and offers Reload the book for a different one. Those numbers stay as they are when a change only adds (the file checks for a new helper before it uses it, and the book checks for what the file added): a phone keeps each page's file for no signal, so a new number shut that page with no signal until it had opened once with signal, and Reload could not help (29 Oct 2026; the `?v=` address can still go up, so a browser with no worker in charge fetches the new file). `tests/saved-copy.test.js` opens Delivery received and the recipe and drawing editors with no signal from files kept before a change. Their helpers with no version (`js/library.js`, `js/lib/*.js`, `js/smart.js`, `js/compose.js`) are first fetched with the `X-LK-Fresh` header, which the worker sends to the network first, past the browser's own copy, and waits for the cache-write attempt before replying. A storage failure can leave the older lazy copy saved even when the network response succeeds. A start file (`SHELL`) asked for with a version is never kept under its plain address, since that would replace the saved shell one file at a time; nothing loads one that way. Staff phones still never fetch `js/manage.js`: it is not in `SHELL`. A new worker saves the shell past the browser's own cache (28 Oct 2026; GitHub Pages lets the browser keep a file for 10 minutes, so an install could save files from before a deploy next to new ones). The worker keeps the book's own files only: nothing from Firestore. Google Fonts and the Firebase files are kept once loaded (see Firebase kept on the phone). Firebase's requests for data (prep list, orders, wastage) are not touched. Since 26 Oct 2026 (#387) Firebase keeps that data, and changes not sent yet, in the tab's memory only (`docs/private-kitchen-access.md`), so with no signal the saved copy opens the book but not the kitchen's data. Startup files, the manifest and shell icons belong in `SHELL` and both workerless fallback lists. Other lazy assets retain their own cache behaviour; changing `CACHE` requires an explicit compatible migration, not a blanket cache reset. `tests/saved-copy.test.js` (its own copy of the test server, with every file held back 4 s, then a changed `js/data.js`; the five pages opened with no signal after a visit and a reload; a changed `js/smart.js` sent slowly; a staff phone with no `js/manage.js`; a new worker with the browser keeping files for 10 minutes, and a deploy within those 10 minutes for `js/smart.js` with `X-LK-Fresh` and `js/manage.js?v=4`, in the separate native HTTP-cache case described below; a start file asked for with a version).

The final saved-copy case uses a separate native HTTP-cache context with 600-second caching and no Playwright routes. Its entry and cached index serve the same marked inert HTML; an assertion checks the bare worker marker and absence of `LK_PREP`/`LK_FN` after controlled navigation. The earlier app cases retain their routed setup.

## Testing

How the click tests, the rules checks and the live tests run, and the story behind particular checks. Running them: `CLAUDE.md` (How changes ship, step 2). The full section, check by check: [docs/testing.md](docs/testing.md).

## Files

Every startup and lazy file, with what each does: `CLAUDE.md` (Files) and the Every file table in [docs/session-map.md](docs/session-map.md#every-file). The longer table this page used to hold is in [README history](docs/readme-history.md#files).

## Good to know

Moved to [docs/good-to-know.md](docs/good-to-know.md) on 1 Dec 2026: how the book updates itself, the free reads, one clock, and what keeps it fast on a phone.

## Head chef decisions

Dated decisions, newest first, are in [docs/head-chef-decisions.md](docs/head-chef-decisions.md) (moved 3 Nov 2026). Check there before changing who sees or writes something, and add a new decision there with its date.

## Prep book and admin panel

The detail is in [docs/prep-book.md](docs/prep-book.md) (moved 3 Nov 2026). Search it for one of these headings and read that part:

- [More room on Prep Work on a phone](docs/prep-book.md#more-room-on-prep-work-on-a-phone). Shorter gaps put the working lines higher above Add while keeping the date and notices in view.
- Roles, rollover, insights, badges and recipe links
- Undo and second taps (October 2026)
- No signal and failed saves (October 2026)
- Lists and buttons (October 2026)
- Report CSV files
- Wastage log
- Transfers between venues (23 Oct 2026)
- Layout and admin, round three
- Suggestions and data, round two
- Insights added in October 2026
- Big lists in the admin area (October 2026)
- Shift pings
- Kitchen meeting minutes. **Go to sign-off** in unsigned minutes takes you to the attestation and your Sign button. The button says **Signing...** while it waits, and **Try again** checks a failed sign-off in place.
- Kitchen mail (October 2026)
- Chef to-do (23 Oct 2026)
- Drinks run (October 2026)
- Kitchen sections (21 Oct 2026)
- Order cut-offs (23 Oct 2026)
- Recipes changed in the book (21 Oct 2026)
- Manage Recipes & Drawings (21 Oct 2026)
- Drawing plates in the book (21 Oct 2026)
- Draw it for me (21 Oct 2026)
- Reuse plates and grow the library (21 Oct 2026)
- Functions (21 Oct 2026)
- Guides
- Smart prep list
- Proofreader
- Error log (11 Dec 2026): errors and app events (lock screens, sign-outs, reloads, redraws) on the kitchen devices, grouped in Admin, Kitchen setup, Error log, with Mark fixed. `docs/error-log.md`
- Nightly learning (on the server)
- Nightly backup (on the server)
- The night watch (14 Dec 2026): the 03:00 night jobs and the Monday lock probe and flaky test report start at their time, not hours late. `docs/night-watch.md`
- Backup and overnight checks (14 Dec 2026): a failed backup, lock check or safety rules publish is the first row of the owner's Inbox, from GitHub's own results; Settings' Backup row (the owner's, in About and help, always shown) says when the last real copy was, or that it failed or is late. `docs/overnight-checks.md`
- Security header (20 Oct 2026)
- Checking the rules
- Security setup
- Staff lock
- Complete saved shells (2 November 2026)
- Readable Prep rows on narrow screens
- Staff save presses
- Supplier quantity entry
- Changing the kitchen PIN
- Outstanding stock transfers and returns
- Number-only supplier quantities, 25 October 2026
- Date and time pickers (26 Oct 2026)
- Admin analysis, references and training
- Things to check (once the Review desk), training and name links

### Open items

Moved to [docs/open-work.md](docs/open-work.md).

### Bringing the code in line

Moved to [docs/open-work.md](docs/open-work.md).
