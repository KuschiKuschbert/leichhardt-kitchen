# Step 5: last week's changes at the five sizes (30 Nov 2026)

Head chef, 30 November 2026: "Can we check their look on desktop, tablet and phone with our set parameters? My goal is to have nothing break visually in all views and I want consistent color and design across every screen, page, slide, bar, sheet comprehensively."

**What was checked.** The 140 pull requests opened and merged from Monday 23 to Sunday 29 November (Queensland time), #793 to #932; about 93 of them changed what the phones load. Later pull requests replace earlier ones, so the pages are checked as they are now, not each old pull request. 25 surfaces, each at the book's five sizes ([device-coverage.md](../device-coverage.md), The screens): a phone (390 x 844, touch), the kitchen tablet (768 x 1024, touch), a laptop (1280 x 900, mouse), a section screen (1920 x 1008, touch) and the head chef's computer (1920 x 1008, mouse). That is 125 views.

**What kind of evidence.** Implemented app on the click-test stand-in, synthetic data and made-up people, at commit `fa94be6` of `main`. Pictures and measurements from [`shots.cjs`](shots.cjs). Nobody has looked at the real screens in the kitchen for this pass. "Reproduced" below means the harness or a probe showed it every time; "Seen" means it showed in a picture.

**The 25 surfaces:** Home (personal, and a shared screen in night close), Prep (all sections, the Pans section with the expiry check open, the expiry Log wastage sheet, the Add sheet, the Wall board on a shared screen, night close), Orders on a shared screen, Wastage, Transfers, Today's team, Cleaning (a chef, and a cook on a shared screen), Settings, the chef panel (Dashboard and Kitchen), Functions (`#/fn`, the service view, a booking's form), Suppliers, Admin (Inbox, Venue, People) and a recipe card.

**Not pictured** (they pass the size tests, but have no picture or measurement here): Print cards, the transfer logging sheet, Your day, Minutes, the loading cards, Reports' Export menu, Deliveries and the drawing studio. A second pass can add them.

**Nothing in the app has changed.** These are findings for the head chef to choose from.

## The good news

- **No sideways scroll and no page errors** in any of the 125 views. `tests/pages.test.js` and `tests/pages-wide.test.js` also pass on current `main` (0 failed of 75).
- **The new files load the right way.** The five new startup files (`food-expiry.js`, `prep-expiry-store.js`, `prep-expiry-ui.js`, `prep-expiry.css`, `night-close.js`) are in `index.html`, `SHELL` in `sw.js` and both `js/upkeep.js` lists. The three new lazy files (`cleaning-plan.js`, `supplier-planning.js`, `sales-recipe-prep.js`) are in none of them.
- **Colours use the shared tokens.** Every colour token the new styles use is defined. Last week added only four raw colours to the styles (listed under F9).
- **Text contrast.** One low-contrast line in 125 views, and it is older (F11).

## Faults: fix, no council needed

**F1. Night close opens with an orange box around its heading.** Reproduced at every size (`home-shared-nightclose-390.png`, `prep-nightclose-768.png`). The guide moves keyboard focus to its heading (`#rtitle`) as it opens, and the heading shows the 3 px orange focus ring, so it looks like a selected field. Prep and the other pages do not do this. From #929.

**F2. The top bar's tabs break onto two rows on a laptop.** Reproduced from 1100 to 1399 px whenever four round buttons show on the right (the cooling clock, Today's team, Pings and the chef hat) and Cleaning is a sixth tab: "Cleaning" drops under the other five (`admin-kitchen-venue-1280.png`, `chef-kitchen-1280.png`). The rule for that width band in `css/app.css` was made for five tabs. At 1280 with three round buttons it stays on one row. Older than last week, but it hits the laptop size the plan checks.

**F3. Cleaning on a section screen: "You: Larder" looks like an empty text box.** Seen at 1920 with touch (`cleaning-shared-1920t.png`). When a cook's own section has no pack down, `.cln-you` shows only "You: Larder" in a 2 px ink frame with no count and no button. With a pack down it holds the count and "Go to … pack down", which reads fine. From #914 and #915.

## Departures from the shared patterns: quick check, then the head chef

**F4. The expiry check's sheets are not the book's sheet.** Reproduced at every size; compare `prep-expiry-sheet-390.png` with Prep's own Add sheet in `prep-add-sheet-390.png`. The Log wastage and Label sheets (#919) are a plain `<dialog>`: on a phone they float with gaps round them instead of sitting on the bottom edge, have no grip and no swipe to close, a darker shade of their own (`rgb(24 20 17 / 55%)`) and no blur behind. They also do not take their turn through `sheetBusy()` and `sheetNext()`, so they can open over another sheet ([design-patterns.md](../../design-patterns.md), A bottom sheet and A shared modal frame). Fix: open them in `ModalFrame()` like the other sheets. Their fields, buttons and words stay.

**F5. File uploads in the chef panel's Kitchen room looks different from every other tool.** Seen at 1280 (`chef-kitchen-1280.png`). It is a steel-filled toggle in the Kitchen tools header (#923). The five tools under it are plain rows with "Open ›", which is the room's chosen pattern (15 Nov 2026). Fix: make File uploads a row like the others.

**F6. One red pill says both "to check" and "overdue".** Seen at every size (`prep-pans-expiry-1920t.png`). The Expiry check fold's badge reads "2 to check · 1 overdue" in red. The colour rules keep red for errors and adverse states and orange for attention ([colour-coding.md](../../colour-coding.md)). Overdue food is adverse; "to check" is attention. Options: red only when something is overdue, or the two counts as two pills.

**F7. The booking form's left column falls out of line at 1920.** Seen with a mouse (`functions-form-1920m.png`). TBC sits alone on its own row with an empty space to its left; the label "Room, area or table (optional)" wraps to two lines, so its box sits lower than Guests beside it; the Room picker under it wraps to two lines and runs under the Save bar. From #911. Fix: shorter labels or labels that keep one line, TBC beside Event start.

**F8. Small alignment on Cleaning at 1920.** Seen (`cleaning-shared-1920t.png`): "Go to Pack down" floats in the middle of the Checked and Refresh line, and the right column's rows stop about 70 px short of the header's right edge. Nit.

**F9. Four raw colours from last week.** `rgba(251, 248, 241, 0.24)` (a trip card's edge on the service board, #910), `#fff` (a chosen cleaning day chip's small words, which matches the chosen chip), `rgb(24 20 17 / 55%)` (the expiry sheet's shade, goes with F4) and `#000` in a mask (fine, it is a mask). The first two could use a token. Nit.

## Older, found on the way

**F10. Touch targets under 44 px** at the touch sizes (390, 768, 1920 touch), from before last week: the "Lunch: Pans" line under Prep's title is a button 17 px tall; the functions band's round minus is 36 px; the function names on the service view are 24 px tall; the Suppliers chips are 36 to 38 px; the cut-off links on Suppliers are 22 px tall. The kitchen's own rule is 44 px ([design-patterns.md](../../design-patterns.md)).

**F11. Home's "3 left" is hard to read.** The small muted count (`.hm-sl`) on the beige board is 3.54 to 1, under the 4.5 to 1 for small text. Every size.

**F12. "WALL BOARD" breaks onto two lines** in Prep's side tabs at 1280 and 1920 (`prep-pans-expiry-1920t.png`). Nit.

## Checked and not a fault

- At 1280 the expiry sheet's Log wastage button was ink, not orange: the test's mouse was resting on it, and the main button turns ink on hover by design.
- Controls under an open sheet or behind the sticky Save bar, and the screen-reader-only labels, showed up in the raw measurements as covered or cut. They are meant to be.
- Pickers inside the Today's team and Drinks notebooks have a faint edge, other pickers an ink edge. That is deliberate (`css/app.css`, the notebooks).

## Suggested order, once the head chef chooses

Grouped by page, so the phones update as few times as possible (every merge that changes the book costs a reload on each phone):

1. **Night close and Cleaning:** F1, F3, F8.
2. **Prep's expiry check:** F4, F6, F9 (shade), F12.
3. **The top bar:** F2 (touches every page; its own pull request).
4. **Chef panel and Functions:** F5, F7, F9 (trip edge), F10 (functions minus and names).
5. **Older touch targets and contrast:** F10 (Prep and Suppliers), F11.

## How it was made

`node docs/device-coverage/step5/shots.cjs` from the repo root, with the click tests' packages installed (`NODE_PATH=tests/node_modules`, and `CHROME=` as for the click tests in a cloud session). It writes 125 pictures and `metrics.json` to `step5/shots/` (kept out of git). The pictures named above are copied into this folder. [`metrics.json`](metrics.json) here is the trimmed result: for each view its address, page errors, sideways scroll, text cut off, parts past the right edge, small touch targets and low contrast.
