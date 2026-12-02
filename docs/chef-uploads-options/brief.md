# Bring in a spreadsheet (round 2)

## Chosen (owner, 2 December 2026)

"Okay go with the recommendation, spreadsheet can change cleaning lists too." The recommended mix, with one change: a spreadsheet may also change existing cleaning jobs (shown "was, now"; a change starts tomorrow, as every cleaning edit does). New jobs start today, as Add cleaning job does (the rules only allow a new job from today). Staff names are added only. Build order: cleaning list, staff names, prep minimums, supplier pars. Guide changes: sous chefs suggest a change and the head chef taps OK (option c), its own council quick check later.

Owner, 2 December 2026: "Design first. Prep minimums can be entered manually, but I think we could make a template they'd download and then re-upload to get the data right where it needs to be." One shared flow for four lists: staff names, the kitchen's own cleaning list, supplier items and pars, prep minimums. Round 1: [chef first uploads](../chef-first-uploads-options/brief.md). Preview: [designs.html](designs.html) (synthetic data, no app shell; screenshots `designs-390.png`, `designs-1280.png`, `mix-1280.png`). Role-based analysis, Preview only, not research with staff.

## Frame (UI and UX designer)

The spreadsheet route is an extra way in beside each list's own Add, never a replacement. The review keeps the count line, Save and Cancel together; every row not read is listed with its reason in words; "Adds to your list, never replaces it"; suppliers say "Price and code columns are left out"; unmatched people come in unticked with Link to someone. Loudest: a row that will not be saved or a name that may double a person (amber and words). Red only for a failed Save. Fiftieth use: links beside Add forever, weekly pars scrolling 80 unchanged lines, a paste box read by a chef who only uses files.

## Designs

| | A. On each list | B. One spreadsheet page | C. Paste and check |
| --- | --- | --- | --- |
| Way in | Two links under Add | A Spreadsheets list in the chef panel and a link per list | A fold under Add, open while the list is empty |
| Template | Blank, one example row | A copy of the list as it is now | No file: copy the headings |
| Bring it back | Choose file | Choose file | Paste rows |
| Review | In place of the list | Its own page, "the same" folded | Under the paste box |
| Existing lines | Adds only | "was, now" changes | Adds only |
| New route | None | One per list | None |

## Scores (out of 10)

| Reviewer | A | B | C | Recommends |
| --- | --- | --- | --- | --- |
| Cook mid-service | 7 | 5 | 6 | A, with new jobs from tomorrow |
| Head chef | 7 | 7 | 4 | A's way in and review, B's copy of the list and groups |
| Skeptic | 7 | 4 | 5 | A, cleaning first, then staff names |
| New starter | 8 | 6 | 5 | A, Download first, no file name, B's "was, now" where a line changes |
| Keeper of the book | 6.5 | 4.5 | 8 | C (smallest build), with A's review layout and B's fold |
| Kitchen screen designer | 8 | 5 | 6 | A, with "was, now" for minimums and pars |
| UI and UX designer | 6 | 8 | 5 | B, reached from one link beside Add |
| **Total** | **49.5** | **39.5** | **39** | |

All seven: the designs differ structurally; none recommends all three blended (three ways in to learn and test).

## Mix considered

| Part | Take or reject | Why |
| --- | --- | --- |
| A: on the list, review in place, one Save naming the count | Take | Inline first, no new route, honest feedback (Linear, Duolingo) |
| A: two links under Add | Reject | One way in, 44 px, Download first |
| B: download a copy of the list as it is now | Take | The owner's idea in full; correct what is there, not only add (Todoist: known defaults visible) |
| B: "the same" folded to a count | Take | Weekly pars without scrolling 80 lines (Things 3) |
| B: "was, now" | Take for numbers only (prep minimums, pars) | Cleaning jobs and names add only, as round 1 said |
| B: its own route and the Spreadsheets list | Reject | A new page per list; counts would cost reads each time the panel opens |
| C: rows not read stay listed to fix | Take | A clear next step (Duolingo) |
| C: paste box as the way in | Reject for now | Fails Plain words at 390 px (columns drift); reads by position, so a supplier price could land in a pack size |

## Recommendation

**Recommend A's place and review, with B's copy-of-your-list download and folded "the same", "was, now" only where a number changes, and C's rows-not-read list** ([preview](mix-1280.png), lead synthesis on the reviewers' parts, not re-scored). It beats B because it adds no page or route and keeps the fix where the list is; it beats C because it is the owner's download and bring-back. Main downside: on a phone the file picker hides email attachments, and reading a real spreadsheet (.xlsx) needs the zip reader moved out of `js/supplier-sales-report.js` into its own lazy file first. Until then the download is a spreadsheet file the book writes as text (CSV, which every spreadsheet app opens) and the same kind comes back.

Build order (skeptic and keeper): cleaning list, then staff names, then prep minimums, then supplier pars.

## Break-it findings

| Scenario | Disposition |
| --- | --- |
| Supplier sheet with a price and code column read by position: the code becomes the unit, the price the par | Repair: read named columns only, never paste for suppliers; a test with a priced file |
| A renamed row in the downloaded copy reads as a new job; the old one stays, so it shows twice | Repair: cleaning and names add only; a near match shows as Check, unticked |
| "Degrease canopy filter" next to "Degrease canopy filters" | Repair: exact, case-blind match for "the same"; near matches in amber words, unticked |
| New jobs saved at 17:00 land on tonight's close | Repair: new cleaning jobs from the spreadsheet start tomorrow |

Not evidenced in any design: no signal, a refused save, double Save, 768 and 1920 widths, contrast as rendered, dark mode, focus. Each needs its check in the build.

