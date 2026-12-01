# Step 5: last week's changes at the five sizes (30 Nov 2026)

Head chef, 30 November 2026: "Can we check their look on desktop, tablet and phone with our set parameters? My goal is to have nothing break visually in all views and I want consistent color and design across every screen, page, slide, bar, sheet comprehensively."

**What was checked.** The 140 pull requests opened and merged from Monday 23 to Sunday 29 November (Queensland time), #793 to #932; about 93 of them changed what the phones load. Later pull requests replace earlier ones, so the pages are checked as they are now, not each old pull request. 25 surfaces, each at the book's five sizes ([device-coverage.md](../device-coverage.md), The screens): a phone (390 x 844, touch), the kitchen tablet (768 x 1024, touch), a laptop (1280 x 900, mouse), a section screen (1920 x 1008, touch) and the head chef's computer (1920 x 1008, mouse). That is 125 views.

**What kind of evidence.** Implemented app on the click-test stand-in, synthetic data and made-up people, at commit `fa94be6` of `main`, drawn in the book's real fonts (Barlow, Barlow Condensed, Caveat) loaded from Google Fonts. The click tests themselves answer Google Fonts with an empty file, so they draw in the wider fallback font; a first pass of this check did the same and reported two text-width faults that only happen in that font (F2 and F10, withdrawn below). Pictures and measurements from [`shots.cjs`](shots.cjs). Nobody has looked at the real screens in the kitchen for this pass. "Reproduced" below means the harness or a probe showed it every time; "Seen" means it showed in a picture.

**The 25 surfaces:** Home (personal, and a shared screen in night close), Prep (all sections, the Pans section with the expiry check open, the expiry Log wastage sheet, the Add sheet, the Wall board on a shared screen, night close), Orders on a shared screen, Wastage, Transfers, Today's team, Cleaning (a chef, and a cook on a shared screen), Settings, the chef panel (Dashboard and Kitchen), Functions (`#/fn`, the service view, a booking's form), Suppliers, Admin (Inbox, Venue, People) and a recipe card.

**Not pictured** (they pass the size tests, but have no picture or measurement here): Print cards, the transfer logging sheet, Your day, Minutes, the loading cards, Reports' Export menu, Deliveries and the drawing studio. A second pass can add them.

**Nothing in the app has changed.** These are findings for the head chef to choose from.

## The good news

- **No sideways scroll and no page errors** in any of the 125 views. `tests/pages.test.js` and `tests/pages-wide.test.js` also pass on current `main` (0 failed of 75).
- **The new files load the right way.** The five new startup files (`food-expiry.js`, `prep-expiry-store.js`, `prep-expiry-ui.js`, `prep-expiry.css`, `night-close.js`) are in `index.html`, `SHELL` in `sw.js` and both `js/upkeep.js` lists. The three new lazy files (`cleaning-plan.js`, `supplier-planning.js`, `sales-recipe-prep.js`) are in none of them.
- **Colours use the shared tokens.** Every colour token the new styles use is defined. Last week added only four raw colours to the styles (listed under F9).
- **Text contrast.** No text under WCAG AA in any of the 125 views (F9, first reported, was a measuring mistake).

## Decisions already made (not findings)

Checked against each feature's own record before writing these up. Approved choices win over the shared patterns (CLAUDE.md).

- **File uploads as a compact control in the Kitchen tools heading** (head chef's choice for a staff trial, [room proposal](../../weekly-sales-reminders-options/room-proposal.md)). It looks different from the "Open ›" rows under it on purpose.
- **The Expiry check's count pill** ("2 to check · 1 overdue") uses `--tag`, the book's shared attention colour; red stays for a failed read. That matches [colour-coding.md](../../colour-coding.md).
- **Cleaning's "You: Pans" band** on a shared screen, quiet, with the cook's pack down count and Go to … pack down (design M, [brief](../../cleaning-look-options/brief.md)). F3 is only the case the design did not draw.
- **Pickers inside the Today's team and Drinks notebooks** have a faint edge, other pickers an ink edge (`css/app.css`, the notebooks).

## Faults: fix, no council needed

**F1. Night close opens with an orange box round its heading.** Reproduced at every size (`home-shared-nightclose-390.png`, `prep-nightclose-768.png`). The guide moves focus to its heading (`h1#rtitle`) as it opens, so a screen reader reads the page's name; that is right and stays. But the heading then shows the book's 3 px orange focus ring, because nothing was tapped before the page opened. That is exactly how a shared screen opens night close by itself after dinner, so the kitchen will see it. Other page titles turn the ring off on their own heading (`.card-head h2:focus`, `.welcome h2:focus`, `.settings h2:focus` in `css/app.css`); night close's has no such rule. Fix: the same one line for its heading. From #929.

**F2. Withdrawn: the top bar's tabs fit on one row in the book's own font.** The first pass saw the six tabs break onto two rows from 1100 to 1440 px. That was the fallback font: with Barlow loaded, they stay on one row at 1100, 1180, 1280, 1366, 1400, 1440 and 1536 px, for a cook and for the head chef with all four round buttons (checked twice). The narrowest is the head chef at 1100 px, with 4 px to spare. In the fallback font the tabs wrap on purpose rather than squeeze the title (`css/cooling.css`, "The existing navigation wrap absorbs a wide fallback font"). Nothing to fix.

**F3. Cleaning on a section screen: "You: Larder" looks like an empty text box.** Seen at 1920 with touch (`cleaning-shared-1920t.png`). When the cook's own section has no pack down, the chosen "You:" band shows only "You: Larder" in a 2 px ink frame, with no count and no button. Fix: no frame when there is nothing in it, or say what the cook's section has instead. From #914 and #915.

## A departure from the shared patterns: quick check, then the head chef

**F4. The expiry check's sheets are not the book's sheet.** Reproduced at every size; compare `prep-expiry-sheet-390.png` with Prep's own Add sheet in `prep-add-sheet-390.png`. The Log wastage and Label sheets (#919) are a plain `<dialog>`: on a phone they float with gaps round them instead of sitting on the bottom edge, have no grip and no swipe to close, a darker shade of their own (`rgb(24 20 17 / 55%)`) and no blur behind ([design-patterns.md](../../design-patterns.md), A bottom sheet and A shared modal frame). The feature's [brief](../../reminder-options/brief.md) does not choose a sheet style. Fix: open them in `ModalFrame()`; their fields, buttons and words stay.
*Checked since:* the first pass listed, as an untested risk, that they do not take their turn through `sheetBusy()` and `sheetNext()`. They do not need to: `sheetOpen()` counts any open `<dialog>`, so the book's other sheets already wait while one is open. Not a fault.

**F5. The booking form leaves a gap at TBC, and its Room picker wraps, at 1920.** Seen with a mouse (`functions-form-1920m.png`). TBC sits alone on its own row under Event start, with an empty space to its left; the picker under the Room box reads "Choose Room, area or table (optional) ▾" on two lines. The labels themselves keep one line in Barlow, so Guests and Room line up. The [brief](../../foh-layout-options/brief.md) chose two columns but says nothing about these fields. Fix: TBC beside Event start, and a shorter picker label. From #911.

**F6. Small alignment on Cleaning at 1920.** Seen (`cleaning-shared-1920t.png`): "Go to Pack down" floats in the middle of the Checked and Refresh line, and the right column's rows stop about 70 px short of the header's right edge. Nit.

**F7. Four raw colours from last week.** `rgba(251, 248, 241, 0.24)` (a trip card's edge on the service board, #910), `#fff` (a chosen cleaning day chip's small words; matches the chosen chip), `rgb(24 20 17 / 55%)` (the expiry sheet's shade, goes with F4) and `#000` in a mask (fine, it is a mask). The first two could use a token. Nit.

## Older: in the book before 10 November

Dated from the history back to #653 (10 Nov 2026); each was already there.

**F8. Touch targets under 44 px** at the touch sizes (390, 768, 1920 touch): the "Lunch: Pans" line under Prep's title is a button 17 px tall; the Suppliers tool, filter and jump chips are 36 to 38 px on a phone; Order list on the cut-off band is 22 px tall. The kitchen's own rule is 44 px ([design-patterns.md](../../design-patterns.md)). Checked since: the functions band's round minus, Service view, the service view's function names and the cut-off names are drawn smaller but already take a 44 px tap through an invisible area (consistency sweep, 19 Nov 2026), so they are fine. The recipe link inside an Orders line is a link in a sentence, which may stay small.

**F9. Withdrawn:** Home's "3 left" passes, at about 5.5 to 1 on its steel card. The first measurement read the tan page behind the card, because the card's colour is a `color-mix()`, which the browser reports as `color(srgb …)` and the harness did not read. The harness reads it now.

**F10. Withdrawn:** "WALL BOARD" breaks onto two lines in Prep's side tabs only in the fallback font; in Barlow it keeps one line (`prep-pans-expiry-1920t.png`).

## Checked and not a fault

- At 1280 the expiry sheet's Log wastage button was ink, not orange: the test's mouse was resting on it, and the main button turns ink on hover by design.
- Controls under an open sheet or behind the sticky Save bar, and the screen-reader-only labels, showed up in the raw measurements as covered or cut. They are meant to be.
- The recipe card's Allergen lens picker measured as covered: it is under its own "+" control.
- The admin Inbox's Download CSV button measured past the right edge at 390, 768 and 1280: it is inside the closed Export menu, so it is not drawn.

## Chosen

Head chef, 30 November 2026: all four groups below, each on its own branch and pull request. F2 and F10 were withdrawn once the real fonts were checked, so the top bar group needs no change.

## Suggested order, once the head chef chooses

Grouped by page, so the phones update as few times as possible (every merge that changes the book costs a reload on each phone):

1. **Night close and Cleaning:** F1, F3, F6. Fixes, no council.
2. **The top bar:** nothing to do (F2 withdrawn).
3. **Prep's expiry sheets:** F4, F7 (shade). Quick check first.
4. **Functions:** F5, F7 (trip edge), F8 (the band's minus and the service view's names).
5. **Older touch targets:** F8 (Prep and Suppliers). F9 withdrawn.

## Second pass: the pages and sheets the first pass left out (30 Nov 2026)

Head chef, 30 November 2026: yes to a second pass. Nine more surfaces at the same five sizes, 45 views, in the book's real fonts: Print cards, the Transfers log sheet, the Your day sheet, the Pings sheet, Minutes, a lazy page's loading card (Suppliers, its script held back like a slow line), Reports with its Export menu open, Delivery received and the drawing studio. `SET=2 node docs/device-coverage/step5/shots.cjs`; pictures here as `pass2-*.png`, measurements in [`metrics-pass2.json`](metrics-pass2.json).

**Good news:** no sideways scroll, no page errors, nothing past the right edge and no text under WCAG AA in any of the 45 views. The Transfers log sheet, the Your day and Pings sheets, the loading card, Reports, Delivery received and the drawing studio match the shared patterns.

**P1. Print cards and the recipe editor open with an orange box round their title.** Reproduced at 390, 1280 and 1920 (`pass2-print-cards-1280.png`). The same cause as F1: each page moves focus to its title (`#rtitle`) so a screen reader says where it is, and these two titles do not turn the ring off. A check of 26 pages found only these two, and night close (F1, fixed in #941). Fix: one rule, `#rtitle:focus { outline: none; }`, for every page title, so no new page can show it again; it would also cover night close.

**P2. Print cards on a laptop or a section screen: the list and its bar do not line up.** Seen at 1280 and 1920 (`pass2-print-cards-1280.png`). The list is 736 px wide on the left of the page (40 to 776 px at 1280), while the paper sizes and Print button under it are centred on the screen (272 to 1008 px). Fix: the bar's buttons over the list, or the list centred like the bar.

**P3. Close looks different on two sheets of the same kind.** Seen at 390 (`pass2-your-day-sheet-390.png`, `pass2-pings-sheet-390.png`). On the Your day sheet the only button, Close, is the orange main button; on the Pings sheet it is the plain outline. The design patterns make Close the plain outline and keep orange for the main action ([design-patterns.md](../../design-patterns.md), The main button). Quick check: Your day's Close as the outline.

**P4. Small, older:** the drawing studio's Fit button is 46 x 40 px. ("Go to delivery records" measured 20 px tall, but already takes a 44 px tap through an invisible area: not a fault.)

**Chosen and built (head chef, 30 Nov 2026):** all four, in one pull request: one rule for every page title (P1), Print cards' column centred under its bar (P2), Your day's Close as the plain outline (P3), the studio's Fit at 44 px (P4). `tests/step5-pass2.test.js`: 10 of its 15 checks fail on the old code.

**Checked and not a fault:** the drawing studio covers the top bar on purpose (a full-screen studio with its own Close); Reports' Export button is ink while its menu is open, as an open fold is; Reports' "Insights" heading measured as cut is the hidden copy for screen readers.

## How it was made

`node docs/device-coverage/step5/shots.cjs` from the repo root, with the click tests' packages installed (`NODE_PATH=tests/node_modules`, and `CHROME=` as for the click tests in a cloud session). It writes 125 pictures and `metrics.json` to `step5/shots/` (kept out of git). The pictures named above are copied into this folder. [`metrics.json`](metrics.json) here is the trimmed result: for each view its address, page errors, sideways scroll, text cut off, parts past the right edge, small touch targets and low contrast. The top bar numbers in F2 came from a separate probe at 1100 to 1536 px, run twice, in the fallback font and in Barlow. `FONTS=fallback` draws the pictures the way the click tests do.
