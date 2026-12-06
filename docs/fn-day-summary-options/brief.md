# Functions: a card for each day, and the day's prep (brief)

Asked by the owner, 5 December 2026: a button next to each day on Functions (`#/fn`) for a summarised list of the whole day's prep, and a card around each day's functions. The owner chose both pieces and the full council. [Proposal](proposal.md), [evidence packet](packet.md), [baseline study](study.cjs) with [today's pictures](today/).

## Round 1 (6 December 2026): Build smaller, 5 of 5

Five fresh reviewers (Opus), each given the proposal and the packet. Role-based review on the click-test stand-in; nobody watched a cook use the page.

| Reviewer | Verdict | The one change |
| --- | --- | --- |
| Cook mid-service | Build smaller | Fix the totals line's day rule first; Day prep as a closed fold under each upcoming day |
| Head chef | Build smaller | Fix the overnight count, then fold the ingredients into the totals box; no new button; each platter links to its recipe (Chef first) |
| Skeptic | Build smaller | Fix the day rule as its own fix; turn "To make for the day" into a fold with the summed ingredients; card edge only if 390 px loses no lines |
| New starter | Build smaller | Totals by round and kitchen day with a "Stag night, after midnight" line under Tuesday; the summed ingredients inline in the same box, not behind a new button |
| Keeper of the book | Build smaller | One shared day helper (`prepCounts`, its entries, `M.platterNeeds`) used by the totals line, the new list and Prep's tomorrow block |

**What to cut:** the new "Day prep" button (a third prep word on the date line; it breaks the 390 px row and puts "Print prep sheet" and "Day prep" side by side with no clue which is which). The summed ingredients go into the existing **To make for the day** box as a fold, closed by default. The day card is a light edge, kept only if it loses no lines at 390 px.

**Disagreement:** on Today. The cook and the skeptic say a Today list repeats Prep's "What the platters need" (say it once); the head chef and the new starter put it in every day's box, Today included. The owner answered Both.

### Break-it findings

| Scenario | Evidence | Repair or check |
| --- | --- | --- |
| Overnight function: To make for the day says 7 Pizza on Mon, the print sheet 5; Tuesday's line leaves out the after-midnight round | **Reproduced** (`today/study.json`, `checks.agree`) | One day helper by round and Queensland kitchen day; a test with the stag night that fails on today's code |
| Prep's tomorrow block (`fnNeeds()`) and Orders' What it needs count a function's whole lines on its booking date: a list built on `prepCounts` would be a fourth number for that round | Risk (read in the code, not run) | The same helper for Prep's tomorrow block, in the same change, or say why not |
| `fnNeeds()` drops a platter with no recipe card before the sum can report it: the list looks complete | Risk (read in the code) | Show `missing` platters in words at the top of the list |
| The page redraws whole on each server answer ("Up to date, HH:MM" changes), so an open fold would shut mid-read | Risk (read in `js/app.js`) | Keep the open day in the module's state, like `pageDays`; a test that a snapshot leaves it open |
| An offline or cached list shown as a finished day's prep | Not evidenced | Draw only when `known()`; an old copy carries the same warning as the print sheet |
| A total with an amount "To come" reads as final | Not evidenced | Say it on the closed line ("2 amounts to come") as well as in the row |

### Contract fit

One sum (`M.platterNeeds`): passes. No reads, writes or rules: passes. One day rule: **fails today**, before anything is built. Where it goes: fits as a fold; a sheet would need the head chef's OK (service rule 2). Say it once: at risk for Today.

## Round 2

Not started. Waiting for the owner on the smaller scope (see the pull request).
