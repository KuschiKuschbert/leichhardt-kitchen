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

Places where a chef sees something during service but has to go somewhere else to change it. Each one is its own branch and pull request, with the council's quick check or round 1 first, because it changes a service page. Only add a row after checking the code; remove it once it is merged.

| What the chef sees | Where they see it | Where they change it today | Notes |
| --- | --- | --- | --- |
| A cleaning job that is out of date | Cleaning, Today (`#/cleaning`) | Cleaning's chef setup view (`startEditor()` in `js/cleaning.js` switches to `view = 'setup'`) | An edit takes effect tomorrow (`docs/cleaning-schedule.md`). A chef fixing a job mid-shift will expect it to change now: the council decides, not the code |
| A how-to guide step that is wrong | The guide (`#/guides/<id>`) | Admin panel, Guides (`gRowAdmin()` in `js/prep.js`, the only Change button) | |
| A section's prep minimum | Prep, Before service | Admin panel, Prep needed by section (`prep-standards`) | |

Already done this way: a recipe card has **Change this recipe** for the head chef, sous chefs and admin (`js/app.js`, `#/manage/r/<id>`).
