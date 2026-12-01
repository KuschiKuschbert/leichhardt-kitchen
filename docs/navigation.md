# Navigation

## Main tab swipes, 15 November 2026

The owner requested left and right swipe navigation, chose the existing main-tab order, and asked for smooth,
modern motion. On a touch screen, swipe left for the next permitted tab and right for the previous one:
Recipes, Prep, Orders, Wastage, Transfers, Cleaning. The first and last tabs do not wrap. A hidden Cleaning page
is not a destination. Home, individual recipes, editors, admin rooms and other task pages keep their own navigation.

A single finger must travel at least 72 px, clearly horizontally. The page follows the finger a little and settles
back after an incomplete swipe. A completed swipe opens its destination immediately with a 180 ms directional
settle. The header, main tabs and fixed Add dock stay anchored. Reduced motion removes both movements.
Buttons and keyboard navigation remain available. There is no new bar, overlay, hint or setting.

Vertical scrolling, horizontal scrollers, controls, focused fields, selected text, zooming, two fingers and the
outer 24 px used by system Back keep their gestures. Open sheets and unsettled writes block page swipes. A route,
permission, visibility or window change cancels an unfinished gesture. Swiping a recipe card does not also open
that card. The same permitted tab list and normal route rendering are used; no extra query, database listener, prefetch,
database write, schema or persistent state is introduced. Existing drafts and browser Back remain in use.

### Small-change service check

**Verdict: Build.** This is an optional shortcut on the existing pages, adding no tab, control or service step.
The session performed the skill's quick check, without extra reviewers. This is source and synthetic-fixture
analysis, not a study with kitchen staff. Linear's consistent navigation and Things' visible alternatives fit:
the tab order stays the same and no task becomes gesture-only. Duolingo's immediate feedback fits the finger
response and immediate route change. The other reference apps add no relevant feature to this shortcut.

The existing navigation, surface and operational colour contracts remain. No colours, type, spacing or save
states change. Before implementation, commit `9697fd8`, the sous-chef fixture at 390 by 844 px showed five complete
prep rows under a 64 px header, with Add a line one tap away. Stand-in fonts were used. The implementation's
gesture suite remeasures that layout at 390, 768 and 1280 px and checks the header, tabs and Add dock during motion.

Implemented-app captures, the same synthetic sous-chef fixture at 390 by 844 px with stand-in fonts:

| While swiping left | After release |
| --- | --- |
| ![Prep content follows the finger while the header and Add dock stay still](images/main-tab-swipes/phone-drag.png) | ![Orders opens in the existing page layout](images/main-tab-swipes/phone-after.png) |

The captured drag moved content 30.8 px, with the header at x=0 and no document overflow. At 1280 px, the same
check kept the header at x=0 and moved the inline Add control with its page. Both returned to the ordinary layout
with no gesture styles left after release. These stills show positioning, not animation speed.

The initial 52-check gesture suite failed 20 checks against unchanged `main`. The completed 75-check suite,
including motion and recipe-card tap checks, passed in local Chrome. Add stays one tap away, the phone header
stays 64 px high, and five complete prep rows remain visible before and after. Motion keeps the fixed phone Add
dock anchored; larger-screen Add controls remain part of the moving page. The pending-write guard is checked
against the existing `sendFirst()` signal, using a test stand-in. The wider suite separately covers write recovery.

The first full local run completed 337 files, with 328 passing after retry. Nine files repeated failures and all nine
reproduced the same failing checks on a clean `9697fd8` checkout: `auto-merge-queue`, `chef-panel`, `cutoff-patterns`,
`fold-recipes`, `function-prep-print`, `function-print`, `mascot`, `save-states` and `team-grid`. The isolated baseline
comparison covers 26 failing checks. `supplier-orders` passed its isolated retry. These local baseline failures
are recorded separately from the passing gesture checks; the full GitHub browser and rules gate remains required.

Selection recovery was checked after the first GitHub run exposed two late gesture failures. Independent test
scenarios now clear any zoom and text selection left by the pinch and mouse cases, with explicit checks that
zooming and selected text block navigation and ordinary swipes resume afterwards. A separate reproduction showed
an empty, non-collapsed selection leaving the page on Prep. The guard now checks for actual selected text. The
empty-selection regression and all 66 gesture checks pass with that correction, together with the four existing
swipe-dismissal, Back and parent-return test files. Further checks verify ordinary navigation after each rejected touch gesture and native mouse text selection.
Linux CI traces identified an additional synthetic finger carried between unrelated emulated gesture cases.
Each guard fixture now owns its browser context, with immediate recovery checked in that same page. Mouse
selection uses a desktop context; touch flows use taps and one CDP input source per page, waiting for released
touches before the next gesture. The app's two-finger guard remains. All 75 checks passed on Linux Chrome 157
in the isolated diagnostic job as well as local Chrome; the temporary diagnostic workflow was then removed. A separate same-page redraw reproduction
left the first following swipe ignored. Rendering now clears the old gesture and motion before replacing its
page; two regression checks cover the interruption and immediate recovery. The complete GitHub gate remains required.

Break-it priorities: an ordinary scroll changing pages, a sheet or draft losing its context, and a swipe also
activating the touched card or button. `tests/swipe-pages.test.js` covers real CDP touches, cancellation, two
fingers, restricted tabs, draft return and browser Back. Existing swipe-dismissal, navigation, role and read-budget
tests are the adjacent regression gates. These are isolated browser checks, not physical-device verification.

Rollback: revert the gesture code, motion styles and their documentation. No saved data or rules need migration.

## Phone tab targets, 23 November 2026

Every visible tab in the phone bar has a tap target at least 48 px wide. A long label can wrap
inside its own target when the display font is unavailable or the text is enlarged.

The consistency audit reproduced a near-edge tap on Prep opening Orders at 320 and 390 px.
The focused Chromium regression checks the six tab targets at 320, 360 and 390 px with Normal
and Extra large text, hits both sides of each target and uses a real synthetic touch on Prep.
An additional 320 px check uses the book's bundled Barlow Condensed font. A 44 px box still
lost the near-edge touch in that fixture, so the fix gives the browser 48 px of width. The bar
measured 68 px in both app captures. The baseline failed 15 of 35 checks. The fixed app passed all 35.

## Existing Back actions

Accepted 24 Oct 2026. Keep the current layouts, fonts, buttons and permissions. Make it clear how to return from a
task without losing work. A back action never submits a form or records an order.

## Page return

Each task page has one 20 px arrow in the existing dark header, inside a transparent 44 px tap area. The arrow
replaces the book mark from 720 px. Below 720 px, the KB mark replaces the title beside Back and stays a Home link
with the accessible name "Kitchen Book, home". Its tap area is at least 44 px. The landing page keeps its mark and
has no Back control. The header grows no taller for
Back. Its accessible label and tooltip name the destination, and its keyboard focus uses the book's existing
outline. Primary Save and Record controls keep their size. No separate return row, repeated editor footer or
floating recipe Zoom out control is added. Recipe hierarchy links stay available as quiet breadcrumbs. Where a recipe's trail line holds Keep screen on (a phone or tablet that can keep its screen on, 14 Nov 2026), a phone below 600 px shows the links only and drops the recipe's own name, which is the heading right under it; a screen reader still hears it as the current page ([brief](keep-screen-on-options/brief.md)).

### Mobile logo, 8 November 2026

The owner chose the existing chalk KB logo in place of the mobile title. Small-change service check:
**Verdict: Build.** It frees space in the existing bar without adding a control, step, read or overlay.
The existing mark and Home label stay recognisable. Larger screens keep the current adaptive branding.
No new design choice or council reviewers were needed.

Measured with the Firebase stand-in on a 390 × 844 px phone: Add a prep line stays one tap from Prep,
the header stays 64 px high, and four prep rows remain visible above the Add dock, before and after.
[Before](mobile-header-logo/390-before.png), [after](mobile-header-logo/390-after.png).
Shared-device checks at 360, 375, 390, 430 and 719 px, with normal and extra-large text, keep the logo and
44 px header controls on screen. Tapping the logo opens Home. The navigation suite checks Back,
accessible naming, normal and enlarged text at 390, 768 and 1280 px. Team controls, wide-font and
design-pattern checks cover the existing header layouts.

## Return trail

The arrow returns through the pages opened in this run of the book. Opening or reloading a direct link starts a
fresh trail: a nested recipe returns to its parent, a guide to Guides, a function to Functions, a supplier to
Supplier order and a primary page to Kitchen Book. Editor tasks return to their parent form or list first.
Settings Done follows the same trail. Existing All recipes, All guides and navigation tabs still work.

Corrected 25 Oct 2026: a parent return goes back to the nearest existing parent entry, including before a duplicated
editor. Only known page keys on that path may be skipped; an unexpected history entry stops the return.
Intermediate editors are not redrawn while returning through that path.
If the parent has not been visited, it replaces the child entry instead of adding a forward entry with the child
as its previous page. Repeated Back therefore keeps moving out through parent pages to Kitchen Book. This also
applies to direct recipe, guide and function links. Explicit supplier catalogue routes change to their order
route when the catalogue closes; local catalogue tabs keep their existing draft state and address. Native
Forward can reopen an editor returned from through an existing parent, with the saved device draft available.

Supplier review, item/par editing, supplier settings and import replace the workspace heading and tools with one
current-task heading. Returning restores the workspace, its supplier and its quantities. Supplier history keeps
its disclosure layout. The supplier sidebar remains collapsible in the workspace.

Prep keeps your place (19 Nov 2026, `docs/band-options/brief.md`): coming back to Prep from another page the same day puts the list back by its top line, not by pixels. The place is kept per person, day, section and board. It is put back after Prep draws and never while a finger is down. Tapping Prep while on Prep goes to the top. It is held in `js/prep.js` beside the route trail, in memory only.

The route trail and scroll positions live only in memory. Browser history holds an opaque entry key, alongside
the existing sheet marker. It holds no form values, catalogue items or staff details. A contextual page return
skips a stale same-address sheet entry left by a link, so one press reaches the destination on its label. Ordinary
phone Back and Forward keep their normal history behaviour. The recipe shelf return positions and focuses the
opened card on The Pass or Tiles and keeps the recipe search and filters.

## Task return

| Task | Back behaviour | Unfinished work |
| --- | --- | --- |
| Supplier review or history | Return to its draft | Quantities stay in memory |
| Supplier catalogue, item, settings or import | Step to the containing catalogue, then order | A separate warning asks for a second Back press before discard; typing disarms it |
| Supplier pending save or uncertain recording | Keep the current step | Back stays unavailable until the outcome is known |
| Recipe or drawing editor | Return to recipe list or parent recipe | Flush the latest edit into the existing device draft before navigation |
| Function editor or review | Return to all functions or form | Keep the existing device draft, including a focused date or time entry |
| Chef staff, pings or minutes panel | Close the nearest editor or preview before its panel | Existing discard checks show a separate warning; unfinished ping or minutes drafts can be reopened |
| Guide editor | Return to Guides | Existing discard check shows a separate warning |
| Open sheet | Phone Back closes the sheet first | Closing does not save or mark a ping read |

Native close-first sheet handling covers guide zoom, shift pings, section selection, line actions, admin section
jumps, function details, wastage reasons and kitchen mail nudges. Close, Cancel, Escape and backdrops remove the
sheet's temporary history step. Admin jumps wait for that step to settle before scrolling, so native scroll
restoration cannot undo the jump.

In Admin and the chef panel, selecting a section from Find or the phone's On this page sheet focuses its
heading and scrolls it below the sticky navigation. The next Tab continues into the section. Escape, Back
or Cancel in Find returns focus to its opener. When `/` opened Find, focus goes back to the previous panel
control if it is available, or to the visible Find button at the current width. A panel redraw while Find has
focus preserves it on the visible replacement, whether the button appears in the rail or beside the heading.

Supplier drafts and catalogue forms remain private memory state. They clear on identity change and do not survive
a reload. A retained supplier form belongs to its original supplier; visiting another supplier cannot display or
save that form under the new supplier. Hidden forms cannot intercept Back, and an order review appears only for
its own supplier. A route opened during an unresolved order recording shows a recovery link to that review,
without controls that could replace its saved order identifier.

## Boundaries and evidence

Navigation adds no schema, rule, role, query, listener or persistent cache. Existing read budgets and save paths apply.
Date selection, search, filters and admin tabs remain local controls without extra browser history entries.
Lazy editors use revised script addresses and API checks (recipe/drawing/function UI 4, supplier UI 5) so an older delivered module asks for an update.

## Admin review desk

The admin panel has four rooms (4 Nov 2026, design B): Today, Reports, Team and Kitchen. Today has the Dashboard
and the Item links and Training queues. The existing `overview` page id opens Today with Item links selected;
existing admin entry links and saved page ids remain valid. Reports retains Insights, Wastage, Transfers, Team,
item evidence and Learning. Assessments live under Team; Confirmed links and Guides under Kitchen.

Item-link review, training assessment, item evidence and revision history use the admin module's contextual
return action while that workspace is visible. The dark-header arrow names the return destination and returns
within the task before leaving admin. No Back action saves a record. A visible admin task whose save is waiting
keeps Back disabled until its outcome is known. Drafts retained on another admin page do not intercept that
page's Back action.

The unfinished-task banner remains available on the other admin pages when the
current reference or assessment draft is elsewhere. Resume returns to that task with its typed values. Opening
a second task cannot silently replace an existing draft. Existing sign-out, shared-device clearing and unload
checks still apply. Opening a recipe, guide or supplier continues to use the normal page trail.

Review desk and focused detail views suppress the extra On this page navigation row. Longer existing reports
retain their heading jumps. The admin module uses API 3 and a revised lazy script address, with a version check
before it is allowed to render. This is a client flow change; it adds no native history entries for local tabs,
does not put form values in browser history and changes no save permissions or database contracts.

`parent-return`, `back-navigation`, `local-back-navigation`, `editor-navigation` and `supplier-navigation` cover contextual returns,
direct links, Back and Forward, draft recovery, discard checks, blocked saves and native sheet closing. Existing
admin navigation, supplier save, permissions, offline, read-budget and full click suites remain release gates.

The compact-header checks cover normal and enlarged text at 390, 768 and 1280 px, one return control, a 44 px tap
area, a 20 px glyph and no extra header height. Held recipe, drawing, function and supplier saves keep the arrow
disabled until the outcome settles. Discard notices describe the arrow through aria-describedby while active.

## Chef panel

Chosen 8 November 2026: `#/chef` uses the actual admin panel's shared four-room shell, laptop rail, phone tabs,
Find and On this page controls. A current canonical Head chef or Sous chef PIN role is required. Find includes
only permitted chef pages and the visible page's headings. Local room and tab choices add no browser history
entries; chef `ctab` memory is separate from the owner's saved `atab`.

Today, Reports and Team switch their existing content inside the panel. Kitchen links open the existing recipe,
supplier, function, delivery and guide routes, whose normal page Back returns to the chef panel. The nearest
visible editor or minutes preview closes first, with the existing save and discard checks. A hidden privileged
draft cannot intercept Back after its permission has expired.

Scheduled locks close private navigation sheets and hide retained drafts behind the original person's PIN.
Handover clears chef tab/room state and private report results with the existing private-work cleanup. Existing
direct service links, editor drafts and owner permissions continue to use their current paths. The
[chef panel brief](chef-panel-options/brief.md#chosen-implementation) records the selected-day report reads,
permission checks and verification.

## Phone comparison

Both views use the same synthetic supplier fixture at 390 × 844 px with the book's original fonts loaded. The
before view is commit `2951fd0`. These are sample goods, not the private kitchen catalogue. Record and Copy now
fit on the first screen while the existing order cut-off reminder remains visible.

| Before | Header arrow |
| --- | --- |
| ![Supplier review before the compact return](images/back-before-phone.png) | ![Supplier review with the compact header arrow](images/back-after-phone.png) |

The Chef's Desk visual follow-up, selected 1 November 2026, moves page choices and heading jumps beside the current chapter instead of nesting them inside the chapter rail. Long reports retain the On this page controls and close-first phone sheet. Jumps account for the phone section picker and update strip; the desktop rail stays beside the page. A chapter change starts at its title. Focused tasks hide the phone chapter picker and page choices, while contextual task Back still restores its queue position.

## A tab tap settles too, 1 December 2026

Head chef, after the flatness audit and the service council ([brief](felt-taps-options/brief.md): 3 of 5 Your call, 2 Don't build; the head chef chose to ship it). A tap on a main tab in the tab bar or the top pills settles the new page in from the side it comes from, 16 px over 180 ms, with the swipe's own `pageSwipeSettle()`: the tab bar, the top bar and the fixed Add dock stay put, and the page is usable at once. Back and Forward, Home and anything outside the main tabs stay still, as does reduced motion. No tap, line, read or pop-up added. The skeptic's risk, a tap on a line during the 0.18 s, is checked on the section screen after release. `tests/swipe-pages.test.js` checks the side, the bar staying put, Back and reduced motion.

## A page opened from inside a page fades in, 1 December 2026

The head chef's choice after the service council's round 2 ([brief](felt-taps-options/brief.md), 3 of 5 your call, 2 don't build). A tap on a link inside the page (a recipe from the list, a Home docket or board row) fades the new page in from 0.55 to full over 0.18 s (`pageFadePaint()` in `js/app.js`, `.lk-fade-in`). Nothing moves, so the next tap lands where it was aimed; the cook and the skeptic noted the text is dimmed for that moment. Back and Forward, the main tabs (their own settle) and reduced motion stay still. `tests/felt-taps-2.test.js`.
