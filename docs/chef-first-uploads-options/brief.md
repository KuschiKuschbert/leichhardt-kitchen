# Chef first: uploads, defaults and access (round 1)

The bigger items from the Chef first audit ([note](../chef-first.md)), 2 December 2026. Round 1 of the service council: five fresh reviewers (cook mid-service, head chef, skeptic, new starter, keeper of the book), one verdict per item. Role-based analysis from source review and three code audits; nothing was drawn, measured or run in the app.

## Verdicts

| Item | Cook | Head chef | Skeptic | New starter | Keeper | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| 1. Staff names from the roster file | Build smaller | Build smaller | Build smaller | Build | Build smaller | **Build smaller (4 of 5)** |
| 2. The kitchen's own cleaning list | Build smaller | Build | Build smaller | Build smaller | Build smaller | **Build smaller (4 of 5)** |
| 3. Supplier catalogue from a spreadsheet | Your call | Build smaller | Build smaller | Build smaller | Your call (leaning Don't build now) | **Build smaller (3 of 5)** |
| 4. Prep minimums from a spreadsheet | Build smaller | Your call | Don't build yet | Your call | Build smaller | **Your call (split)** |
| 5. Defaults for a new venue | Build | Build | Build smaller | Build | Your call | **Build, as hints only** |
| 6. Guide changes for sous chefs and a PIN-only head chef | Your call | Your call | Your call | Your call | Don't build now | **Your call (access)** |
| 7. The PIN screen with no names | Build | Build | Build smaller | Build | Build | **Build** |

## What each Build smaller means

1. **Roster names.** Offer only names the roster could not match, each **unticked** by default and editable, with "Link to someone" beside "Add" so "Daniel" does not become a second "Kuschi". Say after: "Added 6 cooks. Each sets a PIN within 7 days." Check who may add people (`docs/staff-capabilities.md`: sous chefs may add people too). Test: `match()` output and a second writer on the people list.
2. **Own cleaning list.** Start with pasted job names, one per line (and a spreadsheet saved as CSV), through the existing import path (`cleaningImport`, at most 100 jobs, never from a cached answer). Review shows "N new, N already there, N not read"; only new jobs are added; "Adds to your list, never replaces it". A sample sheet to copy. No second workbook reader: the xlsx reader lives inside `js/supplier-sales-report.js` and would have to move to its own lazy file first.
3. **Supplier spreadsheet.** Add only, never the Replace path (which archives items left out). Read only named columns (item, unit, par); every other column is dropped by name and the review says "Price and code columns are left out". A test with a priced fixture proves no price or code is stored (the public-repo rule on AVC Live data).
5. **Defaults.** Shift times stay blank (only times the head chef confirms are saved); "Add Lunch and Dinner" already exists. The usual sections offer now says it is a usual kitchen's list to change before saving.
7. **PIN screen.** A quiet line, not an error, and Open the admin panel, where the owner's Google already lands on first setup.

## Break-it findings

| Scenario | Disposition |
| --- | --- |
| Roster names: an unmatched nickname saved as a second person with split shifts and PINs | Risk: repaired in the design (unticked, Link to someone); a `match()` test before release |
| Supplier spreadsheet: a Price or Code column slips past a drop list | Risk: read named columns only; a priced fixture test |
| Guide edits: a sous chef clears a guide's steps; guides keep no earlier versions, so there is no Undo | Risk: needs versions and a rules size check before any looser rule |

## Disagreement

- Item 3: the keeper and the cook would not build it now (large, and the AVC rule then rests on column handling in code).
- Item 4: no evidence a head chef keeps minimums in a file; the skeptic would wait until item 3 exists.
- Item 6: the keeper says don't build now (rules within a few hundred bytes of Google's limit, no versions); the others leave the access decision to the head chef.

## Built

- 2 December 2026: item 7 and the sections line of item 5 (`js/prep.js`, `tests/first-setup.test.js`).

## For the head chef

Items 1, 2 and 3 are new workflows: their designs come to the head chef before they are built. Items 4 and 6 are the head chef's call.
