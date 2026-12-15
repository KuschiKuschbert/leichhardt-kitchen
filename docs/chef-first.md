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
| Kitchen sections | Home | Admin, Overview, Kitchen sections (`ksAdminHTML()`) | Today's team and Prep have Change sections (2 Dec 2026) |
| A guide step | The guide (`#/guides/<id>`) | Change this guide under the title, head chef's Google device | Everyone else gets "Something wrong here? Tell Chef", which opens Kitchen mail with the guide named (owner's choice, 2 Dec 2026) |
| Past days of Wastage and Transfers | Those pages | Admin, Reports | Fine (looking back belongs in admin); a sous chef sees no link |

Checked 15 December 2026, no change needed: a cleaning job's "who does it" words ("CELLAR staff", "Senior chefs x 3") on a section screen. A chef who signs in on that screen opens the job and taps **Change this job**, which opens the editor at its Responsible role, as on a phone. While a cook is signed in there is no link, because changes go by who is signed in, not by the screen (`tests/cleaning-change-job.test.js`).

Already done this way: a staff request that matches no supplier item (**...is on this list as...** under the unmatched line on Supplier order, 3 Dec 2026), the recipe card (**Change this recipe**), cleaning jobs on Cleaning Today, Week and Night close (**Change this job**, a trip to Cleaning from Night close; **Choose the checker** where a second checker is not set), the shifts and sections on Today's team (**Change shifts**, **Change sections**), cut-offs on Orders (**Change cut-offs**), minimums on Before service (**Change minimums**), a card's allergens and method for a chef who may change recipes (**Check allergens**, **Write the method**), function bookings (`#/fn/<id>` links to `#/functions/<id>`), pings (**Write or edit pings**), mail, the chef to-do, drinks and Today's team's day.

### Plain words

Done 2 December 2026: Cleaning (one word, job; no "coverage", "occurrences" or "repeats apply"; two lines were missed and are back in the table below, 13 Dec 2026; those two done 15 Dec 2026: Night close's count says "Record each", and a chef's line about jobs recorded each time is the cook's sentence), Before service ("minimums" and "other names"), pings, minutes, the expiry check and a past day on Today's team.

Done 2 December 2026 (admin): supplier errors say what to do and label any code "for the owner"; a new recipe's "Short id" is its Link name, filled in from its name; the kitchen PIN change and the backup no longer talk about "rules"; Reports prints what was left out in words; the admin rooms are Things to check, Where items came from, Name links, Saved name links, Training checks and Prep minimums (owner's choice).

Done 15 December 2026 (admin): Where items came from says "Days counted", "What the book has", "Lines the book could not read cleanly", "What was written" and "Lines written on 30 Nov 2026", with no record ids; the Inbox says "The nightly numbers did not update" (14 Dec 2026). Match item names, its form and Saved matches say "names to check", "Not matched yet", "Check the match", "The name as the team writes it", "Change match", "Earlier versions" and "Last night's numbers did not come in"; the Inbox's row for them says "Names the team wrote that are not matched to a recipe or supplier item yet". The Training pages were retired on 10 Nov 2026, so nothing of theirs shows. Item evidence is Where items came from again (owner, 15 Dec 2026).

Done 15 December 2026 (sales planning on the supplier order): "You usually sell about 25 pieces a week, going by last week"; "Sales need tomorrow" and "Your own sales need, if different"; "prep minimum" for section standards everywhere in the plan and in Recipe prep; **Work out the prep**, answered "Needed: 20 pieces (the prep minimum). Still usable: 6 pieces."; Sales links says "1 week of sales saved, 0 with daily sales" and **Add this week's sales**. The working stays in view as one line under the answer, so no "How was this worked out?" fold was needed.

Done 15 December 2026 (Cleaning, one word): section for the kitchen's sections, list for a cleaning list, never "group". The search says "1 job found. Show the whole list" and its box "Find a job"; Repeat jobs' picker says Show and Every job, and "Searching every job. Clear the search to show one list again."; loading the section jobs says "The cleaning list has its own section names. Choose the kitchen's section for each one."; a Pack down is tied "only while all of its jobs are in that one section".

Done 15 December 2026 (Cleaning, the second check, the head chef's word): "Awaiting second check", **Confirm second check**, "Second check saved for ...", "second checker" and Night close's tab "Second check", on Cleaning, Night close, Records and the Cleaning how-to. The Pass is still the section; only the check's name changed.

| On screen | Where | Plainer |
| --- | --- | --- |

### Upload, do not type

Done 2 December 2026: the cleaning list (Repeat jobs, Use a spreadsheet) staff names (People and Manage staff, Use a spreadsheet; added only) prep minimums (Section standards, one section or every section in one file, 3 Dec 2026) and supplier items and pars (Suppliers, Manage, one supplier or every supplier in one file, 3 Dec 2026; price and code columns left out by name).

The council's verdicts on these, on default times and on guide changes for sous chefs: [round 1](chef-first-uploads-options/brief.md).

| What is typed | Where | Today |
| --- | --- | --- |

Done 15 December 2026 (Staff PINs): the head chef's People rows say who has no PIN yet and until when they can set one, "No PIN yet. The time to set one ran out: Reset PIN with them there" once it ended, with a **No PIN yet** filter. A roster uploaded early now shows who ran out.

### Sensible defaults

| What a new head chef sets first | Today |
| --- | --- |
| Shifts | Empty; "Add Lunch and Dinner" with blank times. Times stay blank: only times the head chef confirms are saved |
| Kitchen sections | Empty; a one-tap list of a usual kitchen's names, labelled to change before saving (2 Dec 2026) |
| What is left to set up | No list anywhere (13 Dec 2026). The Getting started rows and the Inbox row are chosen (step 3 of the [second venue brief](second-venue-options/brief.md)) and not built: build them first, before the Strand's first sign-in |
| Recipes | "No recipes yet." with no next step for the head chef (`js/app.js:1291`). The AVC card upload that would fill it is not built (open work, item 3) |
| Video guides | All 21 say "Video to come: the head chef adds it here" at a new venue; 42 links to paste. Leichhardt's videos as the default is the owner's call (they may show Leichhardt names) |
