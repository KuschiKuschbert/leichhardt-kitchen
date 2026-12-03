# Drinks run notebook

8 November 2026. The head chef asked for Drinks run to use the same style as the chosen Chef to-do and Today's team notebooks. This applies that direction to the existing drinks page.

## Scope and quick check

**Verdict: Build smaller (quick check).** Reuse the approved notebook and colour pattern. Keep the grouped order, usual-drink form and people list; add no navigation, step, database read, dependency or saved field. The style direction is settled by the request to match the existing pages.

The order is read from the left page on laptops from 1100 px, with Your usual and the team on the right, joined by the notebook spine. Phones and tablets keep their existing reading order: heading, Your usual, The order, On today and the folded people who have not signed in. Use warm paper, burnt-orange headings and selected choices, green existing ticks, handwritten drink names and typed quantities. The page grows with its contents; it has no inner list scroll or fixed height.

Changing a usual uses the existing single form on one notebook sheet. The team still steps aside while editing. Resizing keeps the same draft and controls. First-PIN One more thing, the usual-drink nudge, session authority, Save and Cancel, grouping and caching keep their existing contracts in `docs/prep-book.md` and `docs/code-contracts.md`.

## One drink each (10 November 2026)

The owner said the order showed all possible drinks for the people on shift. A usual can hold a coffee and a soft drink, and the order counted both, so one person with both added two drinks to the run. The owner chose **coffee first** from three options (the others were a main drink marked in the usual, and a pick for today on each row, which both need a new saved field and a rules change).

**Verdict: Build (quick check).** One drink per person on today goes on the order: `dkPick()` is the coffee, otherwise the soft drink and anything else (`dkCold()`). The row shows the other as "(or ...)" and Your usual says "Or" instead of "Also", so whoever does the run knows what to swap to. Same taps (0 to read the order), same lines; the order has fewer lines when people have both. No new read, field, rule or saved copy. The "Anything else for the run" words go with the soft drink, so they reach the order only when there is no coffee.

Tests: `tests/drinks.test.js` and `tests/drinks-notebook.test.js` count one drink each and check a person with only a soft drink still gets it (7 failed on the old code, 0 with the change).

## On the run from the plan (3 December 2026)

The order counted only the people who had opened the book today, so a cook on shift who had not signed in yet got no drink, and the runner had to ask around (the smart book audit's S20). Now On today also has anyone on today's saved plan for a shift that is on now, starts within the hour, or has no hours set (`dkPlanned()`, `DK_EARLY` 60 minutes). The dinner crew stays off a morning run. Those from the plan show without a tick. The rule only adds people: with no plan, or a plan that is loading, out of date, failed or not readable for this person, the page is exactly as before. Someone rostered but off sick still shows; the runner skips them.

**Quick check.** Verdict: Build. Round 1: a real gap on every run, and the plan is already on the phone. Chef first: a chef who sees a wrong name fixes Today's team, which is where the plan is set; plain words unchanged (the fold still says "Not signed in today", which stays true: everyone who opened the book is on). Where it goes: the existing list, no new control, no tick for plan rows. Taps 0, lines: one row per extra person on the plan, which is the point. Reads: today's team through `teamLoad()`, one read a day shared with Home and Today's team, so none once Home has it and 1 on a first open of the run. Fiftieth use: the list follows the plan through the day as shifts start. Not evidenced: real use on a run.

Tests: `tests/drinks-plan.test.js` (14 checks; 6 fail on the old code), with `tests/drinks.test.js` and `tests/drinks-notebook.test.js` unchanged and passing.

## Preserved behaviour

- Change is one tap; Save my usual is one tap after choosing or typing. Existing folds and Show them each take one opening tap. No new tap is added.
- The order counts one drink for each person on today (10 Nov 2026: the coffee, or the soft drink when there is no coffee), the same drinks together. It is rendered once. On today is everyone who opened the book today, plus (3 Dec 2026) anyone on today's saved plan for a shift that is on now, starts within the hour or has no hours. A tick still means the person opened the book with their PIN, not that a runner has collected their drink: someone from the plan shows without one.
- A checked empty order says Nothing on the order yet. Loading and failed reads stay distinct and retain Try again.
- One form writes only the signed-in person's existing drinks record. No new listener, read, storage, role, schema or rule is introduced.
- Text still goes through the existing escaping helpers. The notebook uses existing colour and font tokens.

## Verification

Use synthetic drinks and people with the Firebase stand-in. Compare actual-font layouts at 320, 390, 768 and 1280 px with normal and largest text, including long names and drink notes. Check grouped quantities, off-today people, one form, draft retention during resizing, exact saved fields, empty and failed reads, control sizes, contrast and read reuse. The existing drinks tests cover first-PIN onboarding and the original form/save paths.

Local verification passed the new 30-check `tests/drinks-notebook.test.js` and the existing drinks, kitchen-page, safe-text and design-pattern tests. The usual form preserved its words and exact save fields across phone, tablet and laptop reflow. Grouped quantities, off-today people, unknown versus empty, first-PIN onboarding and read reuse passed.

The actual-font comparison used the same synthetic people and drinks, with 844 px viewport height. At 390 px, complete rows are counted above the bottom navigation:

| Measure | Before | Notebook |
| --- | ---: | ---: |
| Complete order rows, normal text | 3 | 3 |
| Complete people rows, normal text | 3 | 3 |
| First order row top | 306.6 px | 265.9 px |
| First person row top | 513.0 px | 478.2 px |
| Complete order / people rows, largest text | 3 / 1 | 3 / 1 |
| Change a usual | 1 tap | 1 tap |
| Save after choosing or typing | 1 tap | 1 tap |
| Show the other people | 1 tap | 1 tap |

All 40 layout/scenario samples and 872 sampled text contrasts passed at 320, 390, 768 and 1280 px with normal and largest text. This includes long names, maximum notes, editing and active choices. No sideways overflow, page error or visible target under 44 px was found. The lowest sampled text contrast was 4.864:1; selected Size and Strength were 5.266:1, and enabled Save was 5.048:1. These are sampled checks, not a full accessibility certification. The same drinks and activity records were read before and after.

Implementation screenshots with synthetic data: [phone](drinks-notebook/phone.png), [laptop](drinks-notebook/laptop.png). The pull request records CI, Pages deployment and live verification; local mocked checks do not claim real kitchen-data verification.
