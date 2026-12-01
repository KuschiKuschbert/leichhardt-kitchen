# Sales suggestions beside To order

1 December 2026. **Built as a draft for the head chef's OK.** The head chef asked: "for the sales report functionality, with those suggestions, can we have that in line with the to order items somehow? I believe it would improve the workflow by a lot." They confirmed it is Supplier order. They were shown options A, B and C with a recommendation and did not pick one, so the recommended mix (A and B) is built and left as a draft. Nothing here is a head chef decision until they say so.

## Quick check

**Verdict: Build smaller.** This is a change on an existing page. It adds no tab, bar button, pop-up or step, so it gets the quick check from the service council skill, not the full council. This is role-based analysis, not research with staff.

**Today (22 November build).** The suggestion ("Sales suggests 20 kg", the week, **Use in draft**) is its own line at the bottom of each row. On a phone On hand sits between it and the To order box, so it is 85 px away from the box it fills. From 720 px it is already under the box, on the row's second line beside On hand. Finding which items have a suggestion means scrolling the whole sheet.

## Options

| | Idea | Taps to use one suggestion | Finding the suggested items | Cost |
| --- | --- | --- | --- | --- |
| A, Beside the box | The suggestion and Use sit directly under To order, before On hand | 1, as before | Unchanged: scroll the sheet | A reorder in the row and one CSS rule |
| B, Sales suggests chip | A chip beside Below par, Asked for and In this order lists only the suggested items | 1, then 1 per item | 1 tap | One chip, no read, no save |
| C, Check on Review order | Review shows your amount beside the suggestion for each line | 0 extra | Not helped | A new figure on a screen that is deliberately plain |

**Recommendation: A and B.** A is what the 22 November choice said ("amount and action beside To order"), and the built layout had drifted from it on a phone. B is the part that changes the Sunday job: the chef sees only the items the sales report speaks for, and uses each. C only checks a finished draft. It is left out for now and worth asking about again after the first real Sunday.

**Open question for the head chef.** A moves the suggestion only on a phone. From 720 px it was already under the To order box, so a tablet, laptop or section screen sees no change from A, only the chip. If the Sunday order is done on a computer, the next design is a Sales column beside To order, which is what "in line" looks like in a table. It is not built.

The 22 November decision dropped a checklist and one action for all, so the draft stays in view. B is a filter on the same sheet with the Review bar and typed amounts still in view, and nothing fills by itself. That decision stands.

## What was built

- The suggestion row comes before On hand in the DOM (`salesRowHTML` before `.su-count` in `rowHTML`, `js/suppliers.js`). On a phone both are full width, one under the other. From 720 px `.su-count { grid-row: 2 }` keeps On hand on the second line beside the suggestion, so tablet and wider layouts do not move.
- The trial's **Plan order or prep** row stays after On hand (`salesPlanHTML`).
- `salesIds()` lists the active items with a suggestion for this supplier, from the suggestions already calculated. The chip (`data-f="sales"`) shows only when the list is not empty, and the filter drops by itself if the list empties. Choosing another supplier clears the filter as before.
- Lazy file `js/suppliers.js?v=36`. `css/app.css` is a shell file, so phones are offered an update when this merges. Group it with other supplier or sheet changes if more are coming.
- No new reads, writes, listeners, saved fields or rules. The chip counts suggestions already in memory.

## Measured

Implemented app, the complete signed-in book with its header, cut-off card and review dock, head chef role, synthetic Northside data with two suggestions, system fonts as in the click tests, sheet scrolled to its first row. Before is `dfe66e6`.

| Width | Gap from the To order box to Use in draft | Row height | Complete rows / To order fields in view |
| --- | --- | --- | --- |
| 390 × 844 | 85 → 34 px | 290 → 290 px | 2 / 2 → 2 / 2 |
| 768 × 1024 | 35 → 35 px (79 → 79 on the wrapped case row) | 154 and 198 → same | 4 / 5 → 4 / 5 |
| 1280 × 900 | 35 → 35 px | 155 → 155 px | 4 / 5 → 4 / 5 |
| 1920 × 1080 | 35 → 35 px | 155 → 155 px | 5 / 6 → 5 / 6 |

So the phone gains the closeness and loses no rows. Wider screens are unchanged by A on purpose. The chip adds about 140 px to the filter chips, which already scroll sideways on a 390 px phone, so **In this order** sits one chip further along.

Tests: `tests/supplier-sales.test.js` (53 checks, 10 new). The new placement and chip checks fail on the old code: the 390 px placement check reads 85 px there. `tests/supplier-module-version.test.js` follows the new revision.

## Where it goes, and how loud

- **Placement.** Inline in both cases, and the chip in the filter row it belongs to. Not a fold, sheet or page: each would add a tap to a one-tap job.
- **Loudness.** Neither piece is loud. The chip is a plain pill like its neighbours. Missing it costs a slower Sunday, not a mistake.
- **Crowding.** No fact is shown twice. The chip appears only when a report gives this supplier a suggestion.
- **Devices.** Phone gets the change; tablet, laptop and the 1920 px section screen are unchanged by A and get the chip.
- **Fiftieth use.** The chip stays quiet and is off by default. If someone leaves it on it clears when they change supplier.

## Reference fit

Todoist: quick entry where you work, so the suggestion touches the field it fills (Works, measured). Things 3: today's work first, occasional detail tucked away; the sums stay behind a tap (Works). Flighty: what matters now, so the suggested items can be listed on their own (Works, one tap). Linear, Airbnb, Duolingo and Headspace: not relevant beyond the existing words, kept as they were.

## Try to break it

1. **Only part of the sheet is linked.** Today only confirmed protein links give suggestions. A chef who orders only from the Sales list could forget the vegetables. The chip is named for what it shows, has a count, is off by default and All is one tap. This is the leading risk and is **not evidenced** with real use. Check it on the first real Sunday.
2. **A filter left on after the report changes.** If the suggestions go, the chip goes and the list returns to All on the next draw. Reasoned from the code, **not tested** in a browser.
3. **Tab order.** Use now comes before On hand. The existing keyboard test (Use revealed above the review dock) still passes.

## Not evidenced

Real Sunday use, and the 1920 px chip with a long supplier list, were not reviewed beyond the screenshots. Extra large text was checked once at 390 px: Use is 45 px under the box and 44 px high, above On hand, with no sideways scroll, with the chip on and off. Contrast uses the existing chip and button styles and is unchanged.

## Rollback

Revert the pull request. No saved data changes.
