# Chef first: fix it where you see it

Owner, 2 December 2026. Head chefs are about to use the book for the first time. Most are not technical, and they should not have to be. They run a kitchen, not an app. The owner kept asking for the same thing change by change: make it easy, show less technical stuff, let a chef change things on the spot. This note makes that the default, so a session builds it in from the start instead of being told each time.

## The rule

1. **Fix it where you see it.** When a chef sees something out of date during service (a cleaning job, a guide step, a prep minimum, a supplier item), they can change it from that screen, in their role, without going to the admin panel. The admin panel is for setting up and for looking back, not for everyday fixes.
2. **Plain words, nothing technical on screen.** No IDs, field names, error codes, "sync", "document", "collection", "cache" or "permission". Say what happened and what to do next in kitchen words. Technical detail goes in the code and the notes, never in front of a chef.
3. **Hand it over, do not type it out.** Where a chef already has the information somewhere else (a roster, a supplier price list, an order workbook, a photo of a sheet), let them upload it, and check it with them before saving, rather than asking them to type it line by line.
4. **Sensible defaults, nothing to set up first.** A new head chef opens a page and it works with what the book already knows. Settings are for changing a default, not for making a page start working.
5. **Every quick change is safe.** A change made on the spot shows who made it and when (`W()` already sends `by`), says what it saved by name (`docs/action-feedback.md`), and can be undone or changed back. Fixing on the spot never means a chef can break the book for everyone.
6. **The service rules still win.** Fix it where you see it does not mean a new pop-up over a list during service. Changing a thing in place is a quiet link or a Change button on that line that opens its editor inline or in the page's existing editor, following [Where it goes](design-patterns.md#where-it-goes-and-how-loud-it-is). A new sheet or pop-up on a service page still needs the head chef's OK.

## How the council uses it

The [service council](../.claude/skills/service-council/SKILL.md) answers two questions for every change people will see, in round 1, round 2 and the quick check. These are part of the existing rounds, not an extra round:

- **Fix where you see it:** if a chef spots this is wrong or out of date on a service page, can they fix it from there, in their role, without the admin panel? If not, why not?
- **Plain words:** would a head chef who has never used the book understand every word on this screen without asking? Is there anything technical showing?

The head chef reviewer's brief includes the first-time, non-technical head chef who keeps the book's content up to date.

## Still to bring in line

From the whole-book audit, 2 December 2026: three read-only passes over the code (service pages; Cleaning, Night close, Functions and Suppliers; the admin and chef panels, Settings and first setup). Source review only, not checked in the app; the guide row was checked by hand. Each item is its own branch and pull request, with the council's quick check or round 1 first when it changes a page. Remove a row once it is merged; add one only after checking the code.

### Fix where you see it

| What the chef sees | Where they see it | Where they change it today | Notes |
| --- | --- | --- | --- |
| Prep minimums, Before service | Prep | Admin, Prep, Section standards (`js/prep-standards.js`) | No link from Prep |
| Order cut-offs and the cut-off bar | Orders, Home | Admin, Venue, Order cut-offs (`cutAdminHTML()` in `js/prep.js`) | Head chef's Google device only; sous chefs see the bar and cannot change it |
| Kitchen sections | Prep, Today's team, Home | Admin, Overview, Kitchen sections (`ksAdminHTML()`) | No link from Prep or Team |
| Shift names and times | Today's team | Admin, Overview, Roster shift times | A link shows only while there are no shifts |
| The same cleaning jobs | Night close | Cleaning, Repeat tasks | Cleaning Today has Change this job (2 Dec 2026); Night close has none yet |
| "Pass checker not set. A chef can choose the checker in Repeat tasks." | Cleaning, a job's row (`js/cleaning.js`) | Repeat tasks | Words, no link |
| A guide step | The guide (`#/guides/<id>`) | Change this guide under the title | Only on the head chef's Google device (`admDev()`); a sous chef or a PIN-only head chef has no way |
| "Allergens not checked yet", "Not written up yet" | Recipe card | Change this recipe on the same card | The warning tells a chef who can fix it to "ask the head chef or sous chef" |
| Past days of Wastage and Transfers | Those pages | Admin, Reports | Fine (looking back belongs in admin); a sous chef sees no link |

Already done this way: the recipe card (**Change this recipe**), cleaning jobs on Cleaning Today and Week (**Change this job**), function bookings (`#/fn/<id>` links to `#/functions/<id>`), pings (**Write or edit pings**), mail, the chef to-do, drinks and Today's team's day.

### Plain words

| On screen | Where | Plainer |
| --- | --- | --- |
| "repeats apply", "Repeated service, prep and use coverage is not configured.", "The count covers known occurrences", "All states" | Cleaning (`js/cleaning.js`) | Drop, or "Repeat jobs are not set up for this day", "All" |
| "task" and "job" for the same thing; "groups" and "sections" | Cleaning | One word each |
| "This repeat task changed. Refresh and choose its current version." | Cleaning save | "Someone else changed this job. Reload, then try again" |
| "active standards", "reference", "Minimum matching is paused", "Approved matching names" | Prep, Before service (`js/prep-standards.js`), seen by staff | Before service words: "minimums", "other names for this item" |
| "Ask the head chef to finish publishing the ping index." | Pings, all staff | "Personal pings are not working yet. Tell the head chef." |
| "the minutes rules must be published", "check that the supplier rules have been published", "The rules do not allow the new PIN yet", "Ask for the new PIN to be added to the security rules" | Minutes, Suppliers, admin PIN change | Say what the chef can do, never "rules" |
| "(permission-denied)" and other error codes after a message; "JSON"; "The read was refused." | Suppliers (`js/suppliers.js`) | Keep the code in the console or a details fold, not the sentence |
| "Short id" and "The short id is needed: lower case letters, numbers and -" | New recipe (`js/manage.js`) | Make it from the recipe's name |
| "Unlock Prep with the required permission", "saved copy" | The prep expiry check (`js/prep-expiry-ui.js`) | "Unlock with your PIN first" |
| "Item evidence", "Item links", "alias", "reference", "Assessments", a printed `{"prep":3}` | Admin, Reports (`js/admin-intelligence.js`) | Kitchen words; never print raw data |
| "Past day, read-only. Unsaved changes are retained on this device." | Today's team | "This day is over. Your changes are kept on this phone." |

### Upload, do not type

The council's verdicts on these, on default times and on guide changes for sous chefs: [round 1](chef-first-uploads-options/brief.md).

| What is typed | Where | Today |
| --- | --- | --- |
| Staff names | Admin, People ("Add several names") | No upload. The roster file has the names but never adds people, so names must be typed before a roster matches |
| The kitchen's own cleaning list | Cleaning | Only the built-in schedule loads; a chef's own sheet cannot |
| Supplier catalogue and pars | Suppliers, Manage | A checked JSON file only; a spreadsheet cannot be used (sales and the portion workbook already take xlsx or csv) |
| Prep minimums | Admin, Section standards | One at a time, no import |

### Sensible defaults

| What a new head chef sets first | Today |
| --- | --- |
| Shifts | Empty; "Add Lunch and Dinner" with blank times. Times stay blank: only times the head chef confirms are saved |
| Kitchen sections | Empty; a one-tap list of a usual kitchen's names, labelled to change before saving (2 Dec 2026) |
