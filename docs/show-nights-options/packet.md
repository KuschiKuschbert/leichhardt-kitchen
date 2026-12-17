# Show nights: the evidence packet (council round 1, 17 Dec 2026)

Source commit: origin/main 9df4c28. Copied excerpts, so every reviewer reads the same contracts. Pictures: today/fn-390.png and today/fn-1920.png (Implemented app, click-test stand-in, made-up shows).

## 1. The council's own rules (service-council SKILL.md: Current design contracts, Design references, Try to break it, Where it goes, Chef first, What it records)

### Current design contracts

Before either round, read the current reading map (`docs/reading-map.md`) and the affected feature's chosen design and later decisions. Prepare one short evidence packet for every reviewer: the source commit, relevant contract excerpts with file and heading references, baseline screenshots and available measurements. Include this section, Design references, Try to break it and Where it goes below, and paste the [Where it goes rule](../../../docs/design-patterns.md#where-it-goes-and-how-loud-it-is) and the [design misses](../../../docs/design-misses.md) as excerpts for any change people will see. Fresh agents do not inherit the lead's reading: a bare link or "keep the approved colours" is not enough. Reuse the packet between rounds unless the contracts or proposal change; the quick check reads the same sources without spawning reviewers.

Every visual proposal includes the relevant parts of [shared surface colours](../../../docs/surface-colours.md#selected-design), [operational colour meanings](../../../docs/colour-coding.md#shared-meanings) and [design patterns](../../../docs/design-patterns.md). Include the affected category exceptions, plus [action feedback](../../../docs/action-feedback.md#the-rule) and [loading and motion](../../../docs/loading-motion.md#behaviour) when states or interactions are involved. These documents own the tokens and detailed rules; do not create another palette in a feature brief.

**Print.** Anything a chef may want on paper prints through `LK_PRINT` in the run sheet or prep tile look, on a named A4 page, with the screen's own numbers, never the screen printed. Ask in round 1 whether the new list needs paper; prefer a page on a print the book has over a new button ([function printing](../../../docs/function-printing.md#anything-a-chef-prints-6-dec-2026), owner 6 Dec 2026).

### Colour and state checks

| Check | Evidence the council needs |
| --- | --- |
| Surface purpose | Work books, including Orders, use steel; people use sage; current live boards use charcoal; reading and writing stay quiet paper. Check the actual cover, header, edge and interior, not just a palette. |
| State meaning | Local state cues take priority over surface decoration. Attention/pending, confirmed success and failure follow the operational contract. Keep brand/action orange, charcoal Prep Urgent and explicit inclusion/assignment meanings. A sage people surface or green draft assignment is not Saved; neutral upcoming information is not automatically amber. |
| Words and exceptions | Status remains understandable through words, icons, ticks or pressed state without colour. Preserve affected category legends, charts, heat scales, allergen certainty, New/Moved tags, art, celebrations and print. Colour does not establish access or food safety. |
| Real contrast | Measure the rendered foreground and background, including ancestor opacity and light/dark variants: normal text 4.5:1, large text 3:1, meaningful control/state boundaries 3:1 where applicable. Check visible keyboard focus; do not infer a whole-app accessibility pass from token values or screenshots. |
| Relevant states | Show the affected ordinary, selected, disabled, saving/Not sent, Saved, empty and failure states. Distinguish confirmed empty data from a failed read. Exercise acknowledgement, retry and work recovery where affected; list states that do not apply. |
| Service continuity | Measure visible rows, tap targets and main-task tap counts before and after at the relevant widths: 390 px, 768 px and 1920 x 1080 with touch for service pages (a phone, the kitchen tablet, a section screen; confirmed 26 Nov 2026, [device coverage](../../../docs/device-coverage.md)), 1920 x 1080 for Functions (the front of house screen), 1280 px and 1920 x 1080 for admin pages and anything else used on a laptop; say why a width is skipped. Justify lost rows or added taps under the service rules. Keep controls stable through state changes; useful motion respects reduced motion and cannot imply completion or move a live target. |

Round 1 identifies contract risks and the evidence the designs will need. Round 2 records **Contract fit** alongside the reference comparison: **Works**, **Needs work**, **Not evidenced**, or **Not relevant** with a reason, source and evidence for each applicable check. The quick check needs only a short contract-fit note and the relevant evidence. Untested states and contrast remain Not evidenced. Identify the check needed before calling the implementation ready; do not add a review round for missing measurements.

Label measurements as **Preview** or **Implemented app**, with the source commit, role, viewport, fixture and font conditions. A schematic that omits the app header, reminders or full form fields cannot establish delivered density or task cost. Before marking a layout change ready, remeasure the complete implemented app at the relevant widths with its actual shell, full forms, representative data and states. Record any difference from the chosen preview, including extra scrolling, fewer visible lines/groups or added taps. Also walk the flow in the implemented app at those widths with a busy-day fixture and answer the Where it goes questions: a layout can measure well and still be too loud, too crowded or in the wrong place, and this is the one point that sees the real app. Material departures from the approved design return to the head chef under the existing design-choice rules; do not rerun the whole council for routine verification.

Separate a deliberate proposal to change an approved rule from an accidental violation. Name the exact proposed departure and leave it for the head chef's choice. A high preference score or similarity to another app never makes a contract violation acceptable. Recommend a repair or smaller compliant option where possible; keep unresolved failures and missing evidence visible in the recommendation and handoff.

### Design references

Use these in both rounds and small-change quick checks (head chef, 9 November 2026). They turn the [seven-app research](../../../docs/whole-app-redesign-options/brief.md#what-the-seven-apps-do-well-and-what-fits-a-kitchen) into questions about the kitchen task. Give this section to every reviewer. Select the principles that apply; briefly explain when none do. There is no reward for copying more apps.

| Reference | What the council checks | What to avoid |
| --- | --- | --- |
| Linear | Are the page frame, action placement and names consistent, with the work more prominent than navigation? | Tiny dense controls, keyboard-only paths or a second navigation system |
| Things 3 | Are today's work and upcoming work distinct? Are occasional details tucked away while frequent actions stay visible? | Drag-only actions or hiding the chosen one-tap Urgent, Recipe and On it controls |
| Airbnb | Can the person see a job's time, place, requirements, status and next action together, without hunting through screens? | Decorative cards, photos or duplicated information that displaces useful lines |
| Todoist | Is adding quick, with known defaults visible and editable, usual items easy to find, and extra fields shown when needed? | Guessing a section, unit or quantity from ambiguous text, or hiding required inputs |
| Flighty | Is what matters now and next clear, with real times, deadlines and status from data the person may already read? | New listeners or polling just for the look, distracting movement or stale status presented as live |
| Duolingo | Does each tap answer immediately and truthfully? Does progress show real completed work, with a clear next step and recovery? | Points, streaks or decorative rewards without a kitchen job; showing Saved before acknowledgement |
| Headspace | Are labels calm, short and understandable to a new starter, with one name for each thing and words on actions? | Vague reassurance, unexplained icons or onboarding interruptions during service |

The UI and UX designer also uses these apps for the look (head chef, 1 December 2026): rich, calm and simple, with depth used sparingly, never flat and never loud. Depth and effects stay inside the approved tokens and patterns below. The service rules, current feature contracts and the head chef's later choices take priority over the research and its early recommendations. Keep the book's approved colours, notebook style, handwritten line words and functionality. Use existing [design patterns](../../../docs/design-patterns.md), [action feedback](../../../docs/action-feedback.md) and [loading and motion](../../../docs/loading-motion.md). Approved celebrations, Saved/New stamps and useful motion remain; motion must respect reduced motion and never delay an action or shift a live list. Keep current access, draft recovery and read-budget rules.

For each relevant principle, record the concrete benefit, evidence and trade-off in the feature brief. Round 2 uses a small comparison table: principle, then one column per design marked **Works**, **Needs work** or **Not evidenced**, with a short reason. Explain rejected ideas or **Not relevant** together where helpful. Cite measured taps/visible lines, screenshots or exercised states; a still image cannot prove speed, save feedback or recovery. The quick check needs only a short reference-fit note, not another review round. Rank kitchen value and the evidence above resemblance to an app.

### Try to break it

The existing **Skeptic** is the adversarial reviewer in both rounds. Keep the challenge to whether the feature is worth building, then try to disprove its claims of being clear, quick and reliable. The **Keeper** checks the technical failure, recovery and verification implications. No new reviewer or full review round is added. Criticism must name a plausible failure and its consequences; do not invent faults, reject everything automatically or prescribe more prompts without evidence.

Consider the applicable families below and prioritise the most consequential realistic cases. Report up to three leading scenarios per review, with more detail in the existing brief only when needed. A quick check does this within its self-review; fixes keep their existing exemption and regression-test rules.

| Failure family | Challenge |
| --- | --- |
| Confusion and accidental action | Can a rushed person choose the wrong day, item or unit, miss the next action, or confuse Back/Cancel with saving or deleting? Try long labels and unfamiliar roles. |
| Repetition and delayed answers | What happens after double taps, repeated Save, retry or Undo while an answer is delayed? Can work be duplicated, removed twice or overwritten by a late response? |
| Failed reads and writes | With no signal, a held write or refusal, does the page preserve work and show the right pending/failure state? Can an empty cache look like confirmed empty data or a pending write look Saved? |
| Interruption and handover | What happens on Back, closing a sheet, navigation, reload/update or daily lock while work is unsent? Does same-person recovery retain the right draft, and does handover prevent the next person inheriting it or its authority? |
| Time boundaries | For time-based features, check just before, at and after the relevant Queensland midnight, deadline and recurrence boundaries, separately from the 04:00 device unlock. Do accepted work and saved anchors survive rollover, and are required records ready before actions become usable? Use the feature's current contract; do not assume every feature changes day together. |
| Access and conflicting state | Can a wrong role read or write, a stale session retain authority, or two writers silently lose each other's work? Check current role/device, draft-versus-saved and version contracts; hidden controls alone do not prove enforcement. |
| Misleading presentation | Could colour, motion, disabled controls or hidden feedback imply success, availability or food safety that is not established? Can the task and recovery still be understood without colour or a mouse? |

Round 1 records risks and the evidence needed to test them. Round 2 exercises supported interactions in isolated previews or existing test fixtures where possible, including new failure paths in a proposed mix. Use synthetic data; this review does not authorise disruptive production tests, real staff identities, operational writes or notifications. If a preview cannot exercise a case, say so and name the smallest later check. A source review or mock is not proof of live behaviour or server enforcement.

Record **Break-it findings** in the existing brief: scenario and role/state, expected result, observed result or hypothesis, impact, evidence location and environment, smallest repair or verification needed, and disposition. Label evidence **Reproduced**, **Checked in [named fixture]**, **Risk / Not evidenced**, or **Not applicable** with a reason. Checked means only the stated case and environment passed. Keep security reproduction and authority-bypass details in the existing private evidence record; the public brief contains only a non-sensitive outcome, fix and verification summary.

The lead reconciles findings before recommending: say what was fixed and checked, what still needs verification before readiness, and what is deferred with a reason. A preference score or majority vote does not resolve a demonstrated failure. Keep unresolved access, data-loss or service-blocking failures prominent; change the recommendation or name the required repair. A hypothetical concern remains a risk, not a claimed defect. If no actionable issue was found, state the reviewed scope and limits instead of claiming the design cannot break.

### Where it goes, and how loud

Head chef, 26 November 2026 (`docs/head-chef-decisions.md`). Changes were being reworked after a bit of use: too loud, too crowded, or in the wrong place (a line where a sheet was needed, a sheet where a line would do). The council now has a UI and UX designer for this, and every change people will see answers these questions. The rule is [Where it goes, and how loud it is](../../../docs/design-patterns.md#where-it-goes-and-how-loud-it-is); the real cases it comes from are in [design misses](../../../docs/design-misses.md). A quick check answers them itself; round 2 gets them from the design frame and the UX designer.

| Question | What the council checks |
| --- | --- |
| Placement | For each new piece: inline, fold, sheet or modal, or its own page? Why that one, and not the one above or below it? A sheet or pop-up on a service page is a request for the head chef's OK (service rule 2): say so in the recommendation. |
| Loudness | What is the loudest thing on the screen, and what does missing it cost: a mistake, a deadline, or nothing? Loud has to earn its place by that cost. Too quiet is a miss as much as too loud. |
| Crowding | Is any fact shown twice? Does an empty or rarely used piece take room on the everyday path? What does the opening screen of a 390 px phone show on the busiest day (a long list, a band, a due cut-off)? |
| Devices | A phone (390 px, personal), the kitchen tablet (768 px), the five section screens (21 to 24 inch, touch, one in every section, everyone's main work screen all shift, read from the bench; 1920 x 1080 at 100 %, touch and a mouse, read 26 Nov 2026), the front of house screen for Functions (1920 x 1080), and for admin the head chef's computer (1920 x 1080, mouse) and a laptop (1280 px), as in [device coverage](../../../docs/device-coverage.md): is it the same flow, with the room used to show more, not to move a main job? Can the section screen be read from where the cook stands? Which widths were measured, as Preview or Implemented app? |
| Fiftieth use | The first use is not the test. After a week of service, what gets in the way: an extra tap, a prompt, a band that never clears, a loud thing that is usually nothing? |

Judge from the evidence. This is role-based analysis, not research with staff: say so, and do not claim a feel the council did not see in the implemented app.

### Chef first

Owner, 2 December 2026 ([chef first](../../../docs/chef-first.md)). The head chefs are not technical and are about to use the book for the first time. Every round and every quick check answers these two first, before Where it goes. They are part of the existing rounds, not an extra round or another agent. Give them to every reviewer.

| Question | What the council checks |
| --- | --- |
| Fix where you see it | If a chef spots this is wrong or out of date on a service page, can they fix it from there, in their role, without the admin panel? If the design sends them elsewhere, say why. A quiet Change on the line, opening the page's existing editor, comes before a new sheet (service rule 2 still holds). |
| Plain words | Would a head chef who has never used the book understand every word without asking? Is anything technical showing (IDs, field names, error codes, sync, cache, permission)? Could they upload what they already have instead of typing it? Does it work with sensible defaults before anything is set? |

A design that fails either one says so in the recommendation. A new place found that fails Fix where you see it goes in the list in `docs/chef-first.md`.

### What it records, and what it replaces

Owner, 14 December 2026 (open item 21, from the whole-app check of 13 December: the book tracked things nobody saw, and renames left old names behind). Every round and every quick check answers these two as well, beside Chef first. Give them to every reviewer.

| Question | What the council checks |
| --- | --- |
| What does this record, and where does a chef see it? | Every new saved field, count or log is read somewhere a person looks: name the page, row or report. A record nobody sees is cut, or the design says where it will show and when. |
| What does this replace, and is every old name changed? | Name what the change makes dead or replaces: a page, a button, a word, a field, a file. Every old name on screen, in the notes, the tests and the code is changed in the same pull request, or listed in `docs/open-work.md` with when it goes. |


## 2. Where it goes, and how loud it is (docs/design-patterns.md)


**Head chef, 26 November 2026.** Several changes were reworked after a bit of use: too loud, too crowded, or in the wrong place ([the cases](design-misses.md)). This adds no class and no colour. It says which existing piece to reach for, and the service council answers it for every change people will see (`.claude/skills/service-council/SKILL.md`, Where it goes).

- **Inline is the start.** The main job of a work page is on the page, one tap from its tab (service rule 1). A new piece goes inline first and moves only for a reason below.
- **A fold** (`.tm-fold`, `.o-cut-fold`): detail a cook wants sometimes, not at every glance. The closed line still says what is inside and anything that needs action. Never fold what stops a mistake. A card that already holds the whole thing has no second copy behind a fold (On today, 10 Nov 2026).
- **A bottom sheet, a centred modal from 768 px** (`.nt-wrap`, `ModalFrame()`, `.ux-picker`): a side task with its own choices, or a form, that the cook finishes or cancels and then lands on the same list; or a long list of choices. On a service page a new sheet or pop-up needs the head chef's OK (service rule 2) and does not open over a list unless it stops a mistake (rule 3). A council recommendation for one is that request.
- **Its own page** (a route in CLAUDE.md, Routes): a task with more state than one screen holds, that a person leaves and comes back to, that needs Back and a link, or that is admin work.
- **Loud is for a consequence.** The loudest thing on a screen is what costs a mistake or a missed deadline if it is missed (the amber Too few band, a due cut-off). Everything else is quiet paper and words, while approved celebrations, the mascot, Saved and New stamps, brand orange and the colour contracts keep their own rules. Red stays for a failed Save. Too quiet is a miss as well: the Too few warning was made louder on 16 Nov 2026. Colour meanings stay in [colour-coding.md](colour-coding.md) and [surface-colours.md](surface-colours.md).
- **Say it once.** A fact appears once on a card. A board with nothing on it hides (the empty current-break board). A choice most days never need is off the everyday path (a hidden shift).
- **Check the opening screen on the busiest day** at 390 px: a long list, the functions strip, a due cut-off. If the work is pushed down to one line, slim the band, not the work (Prep, 19 Nov 2026).
- **Devices.** A phone (390 px, personal), the kitchen tablet (768 px), the five section screens (21 to 24 inch, touch, one in every section, everyone's main work screen all shift, read from the bench; owner 11 Nov and head chef 26 Nov 2026), a front of house screen for Functions (1920 x 1080), and for admin the head chef's computer (1920 x 1080, mouse) and a laptop (1280 px). The phone is the design width, but the section screens are where most service work is read. They are 1920 x 1080 at 100 % with touch and a mouse (read 26 Nov 2026), and the page stops at 1240 px, so about 340 px each side is empty there ([device coverage](device-coverage.md)). From 768 px a sheet is a centred modal, and a wider screen uses its room to show more at once (the Search and Show chips share a row from 1100 px), never to move a main job. A wide screen is not a mouse: mouse-only behaviour stays behind `(hover: hover) and (pointer: fine)`. Measure service pages at 390 px, 768 px and 1920 x 1080 with touch, Functions at 1920 x 1080, and admin pages at 1280 px and 1920 x 1080.


## 3. Design misses (docs/design-misses.md, whole)


Changes the head chef had to rework: too loud, too crowded, or in the wrong place. Most were found after they went live; the Found column says which were caught in a preview, and which the record does not say. Each row is a real case from [head-chef-decisions.md](head-chef-decisions.md), so the council can check a new proposal against what has already gone wrong. It sits beside [Where it goes, and how loud it is](design-patterns.md#where-it-goes-and-how-loud-it-is), which is the rule these cases lead to, and the service council pastes both into its evidence packet (`.claude/skills/service-council/SKILL.md`, Where it goes).

**Status, 26 November 2026: for the head chef to correct.** The first twelve rows come from the written record ([head-chef-decisions.md](head-chef-decisions.md)); the next six come from the bodies of merged pull requests (13 to 23 November), read the same day, and cite the pull request number. The "What the record says" and "What was chosen" columns restate what those sources say and add no cause they do not give; numbers are theirs. The last column is a question proposed from each case, not a decision. A row the head chef calls wrong, or a case neither source holds, is changed here first.

**Add a row** whenever something is reworked after use: the date and decision, what the record says, what was chosen, and one question that would have caught it. Keep each cell short.

| Decision | Found | What the record says | What was chosen | Question to ask next time (proposed) |
| --- | --- | --- | --- | --- |
| 5 Nov 2026, I'm on it button ([adaptive-controls.md](adaptive-controls.md)) | Not stated | At 390 px the new button left the words 58 px wide and broke "Laksa" mid-word. | Option A: on every phone below 480 px the actions sit below the words. | With the new control added, how wide are the words at 390 px, and at Extra large text? |
| 9 Nov 2026, mobile Operandio clock ([record](head-chef-decisions.md)) | In a preview | The expanding mobile pill was rejected as crowded: "just the ring filling". | The ring keeps one small footprint through start, running and completion. | Does a change of state keep the control's footprint on a phone? |
| 9 Nov 2026, Today's team planner | After release | The admin, head and sous planner was noisy. A (Quiet notebook) was chosen, then C (Person worksheet) the same day. | C, Person worksheet, keeping the weekly planner, one Save and the break board. | Has the planner been judged with a whole real day on it, not a short one? |
| 9 Nov 2026, desktop Home | After release | A less cluttered desktop Home was asked for after the staff-first release. | Matching columns and spacing, quiet-day prep and upcoming items compact below current work. | Was the page looked at at 1280 px as well as on the phone? |
| 9 Nov 2026, the empty break board ([contract](team-notebook-options/brief.md#hide-a-confirmed-empty-board-9-november-2026)) | After release | The head chef asked to hide On break now when nobody is on a break. | Hide a checked, empty current plan; keep loading, error and unknown states. | What does it show when there is nothing, and is it hidden only when confirmed empty? |
| 9 Nov 2026, a close × for non-touch screens ([contract](adaptive-controls.md#swipe-to-close-9-november-2026)) | After release | The owner asked for a visible close control on sheet and modal headers. | A small × on non-touch screens, reusing the panel's own Cancel action. | Can a person with a mouse or keyboard close it, not only a thumb? |
| 10 Nov 2026, On today on Home ([contract](home-staff-first.md#on-today-board-10-november-2026)) | After release | It looked very loud. Each name was listed twice with the hours on every row, then again behind View today's full team. | C, a section board: each name once, each shift's hours once, no second copy behind a fold. | Is any fact shown twice, including behind a fold? |
| 13 Nov 2026, the update band (PR 686) | After release | The owner still saw "New version available / Update now" and asked whether it could update silently. A 48 px band covered the top of the page, possibly for a whole shift. | No band when an update is found by itself. Taps for it go from 1 to 0. | Does a notice sit over the page during service, and does the cook have to act on it? |
| 15 Nov 2026, a shift like Smoker | After release | The clutter was the Smoker tick box under Add staff and the Smoker chip in a person's details. | B repaired: the shift stays set up but is hidden until someone is on it, then offered as "+ Smoker". | Is a choice most days never need sitting on the everyday path? |
| 15 and 16 Nov 2026, the Too few warning | After release | A line in the Save bar was built first. The next day the owner asked for a live warning before saving, "like a red bar", and for it to be louder. | An amber band in the Save dock with the fact first and Accept for the day. Red stays for a failed Save. | Does how loud it is match what missing it costs? Too quiet is a miss as much as too loud. |
| 15 Nov 2026, swipe to close ([fault](adaptive-controls.md#fault-on-phones-found-and-fixed-15-november-2026)) | After release | The owner said swiping a sheet down did not seem to work. The grip took a touch only on a 44 x 5 px spot, so 12 of 14 kinds of sheet ignored it. | A full-width grip strip, and a pull on the body closes when it is already at the top. | Does the gesture work where a thumb actually lands? |
| 16 Nov 2026, transfer cards ([evidence](transfer-returns.md#phone-card-width-16-november-2026)) | After release | Cards ran off the right edge. The loan grid expanded to its content width, and a wider check found long amounts and titles crossing controls. | The grid is held to the notebook and long words and amounts wrap. | Do long amounts and titles fit at 390 px and at enlarged text? |
| 16 Nov 2026, the phone's Home button on the kitchen tablet (PR 717) | Not stated | Home on the tablet's Back or Home pill reloaded the whole book, about two seconds, and lost half-typed text. | The installed app focuses the open book instead of reloading it. | Does a control on the shared tablet behave as it does on the phone? |
| 16 Nov 2026, On break now on short phones (PRs 722, 724) | After release | The sticky Save bar covered the last On break names on the head chef's 390 x 844 phone (722). After that went live the head chef asked about shorter phones: 0 of 4 names showed at 375 x 667, and 3 of 4 or 2 of 4 at 360 x 740 (724). | The board sits first on every phone below 720 px, above the notebook title. 320 px phones stay short, as noted in the PR. | Does the bar cover the content on the shortest phone, not only on the head chef's? |
| 19 Nov 2026, Prep's opening screen | After release | With three functions tonight and a cut-off due, the function band (216 px) and the cut-off bar (94 px) left one line of Prep on a 390 px opening screen. | The slim functions strip, and Prep keeps your place. | What does the opening screen show on the busiest day? |
| 19 Nov 2026, Guide previews (PR 762) | After release | The tutorial previews looped on every device whenever on screen. The head chef: "the preview should only start playing when we hover over it, never play the preview when on mobile device/touchscreen device". | Previews play on hover with a mouse; a phone or tablet gets still images. | Does an idea that suits a mouse (hover, motion) still make sense on touch? |
| 19 Nov 2026, the People page (PR 770) | After release | Every person was an open form: 375 px each at 390 px, a 6,761 px page, and nobody on the first screen at 390, 768 or 1280 px. The head chef asked for a restyle. | One row a person (118 px), Change opens them in place. Taps go from 3 to 4. | With a full roster, how many people are on the first screen at each width? |
| 22 and 23 Nov 2026, the opening-screen batch (PRs 784 to 811) | Mostly not stated | More than twenty pull requests in two days moved the main thing higher or beside something at 390, 768 and 1280 px. In the eight read: the Wastage review began 1,252 px down with 12 entries (788); the Prep Add bar covered part of the third tick (804) and its first Add button sat 221 px lower (794); a busy routine Functions band took room from the Orders checklist (810); open Booking contact fields filled the space before Platters, 248 px on a phone (811); Inbox priorities sat below the opening screen (790). Most bodies do not say how each was found. | Per pull request: the review beside the daily total, one row of Prep tools, shorter gaps, routine Functions folded on Orders, Booking contact as one Add or Edit row, priorities first. One cost is stated: three Wastage entries fully visible, down from four (788). | Where is the main job on the opening screen at each width, in pixels or complete rows? Is anything routine or optional ahead of it? |

## 4. Shared surface colours: selected design (docs/surface-colours.md)


Colour identifies an existing book or block through its cover, header, spine or quiet edge. Warm paper remains inside for reading and writing. Use purpose consistently across pages: steel for work, sage for people, charcoal for current live boards and bands, and quiet ivory for reference and forms. **Orders uses steel.** The amber Orders identity shown in the original B preview was not selected.

Amber belongs to named attention or pending work; green confirms the stated success; red identifies errors, invalid entries and existing destructive or adverse actions. Keep the words, icons, ticks, pressed states and confirmation timing. A sage people book never means that the whole plan is Saved.

| Role | Shared surface token or treatment |
| --- | --- |
| Work covers, headers and edges | `--surface-work: color-mix(in srgb, var(--steel) 65%, var(--paper))`; `--surface-work-edge: #A9AFB6` |
| People covers, headers and edges | `--surface-people: #EAF5EE`; `--surface-people-edge: #8AA391` |
| Reading and writing interiors | `--surface-paper: #FBF8F1` |
| Reference, form and quiet information surfaces | `--surface-reference: #F2EFE8` |
| Current live boards and bands | Existing charcoal with readable light text and local state accents |
| Attention, pending, confirmed success and error | Shared operational tokens in [colour coding](colour-coding.md), with explicit state words |

Prep, Orders, Chef to-do, Drinks run, Cleaning and general work blocks share the work family. Team and people blocks share the people family. Functions retain quiet card bodies and charcoal current-service strips. Recipes, instructions and form fields retain quiet paper. Home keeps its approved staff-first layout and familiar purpose surfaces; its attention board remains distinct from the personal charcoal board.

Local state meaning takes precedence over surface decoration. Failed reads, Not sent, Saving, Saved, unset, unavailable and confirmed empty records retain their different wording. Neutral information does not acquire attention styling merely because it is upcoming. Existing explicit assignment/inclusion green retains its label and does not acknowledge a save.

Preserve the existing meanings of category palettes, chart series, heat scales, roster timeline segments, allergen certainty, function New/Moved tags, drawings, seasonal art and print. Keep the named charcoal Prep Urgent treatment. No broad surface selector may recolour those meanings or imply that food is safe.


## 5. Operational colour: shared meanings (docs/colour-coding.md)


| Meaning | Tokens and treatment | Boundaries |
| --- | --- | --- |
| Ordinary content and neutral context | `--ink`, `--muted`, `--faint`, paper and divider tokens | Quiet text still needs contrast. A disabled control is a separate state from an unreadable row. |
| Action, active choice and attention | Existing orange: `--accent`, `--accent-ink`, `--small-ink`, `--tag`, `--hit`; `--bar-accent` on charcoal | Orange is also the book's brand and heading colour. Do not interpret every orange word as overdue. Keep the more readable small-text variant. |
| Urgent Prep work | Existing charcoal Urgent badge, selected control and row edge | Preserve the established word and treatment. Charcoal selection elsewhere is also valid when pressed/current state is explicit. |
| Complete, saved, included or assigned | `--done`, `--done-ink`, `--done-tint`; `--done-on-dark: #9FE0B7` on charcoal | Use `--done-ink` for small text and filled labels, with `--done` retained for appropriate decorative frames. Assigned in a Team draft does not mean Saved. A new unsent line must not look completed. |
| Failure, invalid input, destructive action or an explicitly adverse state | `--bad-ink: #9B2716`, `--bad-tint: #FBE9E5`; `--bad-on-dark: #FF9C8A` on charcoal | Reuse the existing dashboard red as the shared source. Preserve Error, Try again, Cancel function, Delete and other outcome words. Red does not replace the second-tap or existing confirmation behaviour. |
| Waiting or not sent | Existing neutral/orange pending treatment plus explicit words | Pending is not a confirmed failure or success. Preserve acknowledgement timing and retry rules. |
| Categories, quantities, art and surface identity | Existing local palettes and legends | Wastage reasons, chart series, heat scales, allergens, drawing colours, festivals and approved Home surfaces are not generic state colours. |

The same meaning may need a different foreground on warm paper and charcoal. Sharing a semantic token is preferable to repeating its hex. Do not replace every local colour with one universal swatch.

Quiet secondary actions can stay neutral. The shared `.p-x` class includes Remove, Put back and other ordinary actions, so it is not globally red. Since 20 November 2026 (the head chef's consistency sweep, step 3, `docs/design-patterns.md`, The look) every button that removes, deletes or discards, and every armed "Tap again", adds the one shared destructive look `.lk-del`: red words and a red outline (`--del-ink`, `--bad-ink` on paper, `--bad-on-dark` on charcoal). The page reds it replaced (`.mg-del`, `.fe-cancel`, `.fn-cancel`, `.tm-remove-service`, `.tm-tloff.is-armed`, the people list's `.a-del`) are gone. Put back, Undo and other ordinary `.p-x` actions stay neutral. A chosen chip or picker is ink; orange is only a notebook's chosen section tab.


## 6. The events feature as chosen and built (docs/events-options/brief.md, from Recommendation 13 Dec to Ticketed shows 14 Dec)

### Recommendation (13 Dec 2026)

**Build F2:** the hotel's events read-only on Functions, under each day's functions, labelled "At the hotel", two weeks ahead with the page's own button, "Kind to come" instead of a guess, the read time only when old or failed; and the week strip words on Today's team. Not on Prep, the functions strip or Home. Main downside: a chef cannot correct a kind or remove a stray entry on screen; that waits for the covers comparison. **For the owner:** (1) F2 or M; (2) should front of house only staff see the events too (a narrow read rule); (3) should Functions open on 14 days, or stay at 7 with the button.

### Chosen (owner, 13 Dec 2026)

**F2, with three changes:** front of house only staff see the events (a narrow read rule for the events record); Functions opens on 14 days; the page is called **Functions and events** and the events sit in **one card across the top**, labelled "Events at the hotel" with "Not functions: nothing to prep or send", instead of lines inside each day. Preview: [designs/f3.js](designs/f3.js), [previews/f3/](previews/f3/) and [previews/f3-failed/](previews/f3-failed/).

- The card lists this week's events (today and the next six days) and next week's behind a fold on a phone; on a wide screen the two weeks sit side by side.
- **Measured (Preview):** today's first function card and Service view start at 1215 px on a 390 phone (610 before), below the first screen; 1046 px on the 1920 front of house screen (646 before), Service view still in view. Page length at 390 with 14 days: 3.96 screens (3.68 before).
- From F2: "Kind to come", the read line only when old or failed, the week strip words on Today's team ("Live music 21:00").

### Built (13 Dec 2026)

- **The nightly read** (`scripts/events-core.mjs`, `scripts/nightly-events.mjs`), a step in Nightly learning for a venue whose file names an events page (`venues/leichhardt.json`, `events.page` and `events.skip`). It keeps each event's name, days, start time, a kind word and whether it is a one-off, for today and the next 20 days, in `summary/events`, and today's list by month in `summary/events-<yyyy-mm>`. Never a price or a description: a name or a when line with a $ is refused.
- **Days are never guessed.** They come from the line under the title only: "Every Friday & Saturday" repeats, "Sunday 20th December" is one day (its weekday has to fit the year), and "Starting 7th January...", "1 November - 31 December", "Exclusive Thursday Deals" and "Everyday discounts" give no days. A time comes from that line, or from the description when it names exactly one time (Leichhardt Live: 21:00); two times give none (Beer Garden Sessions: Fridays and Saturdays 17:00, Sundays 15:00, so no time). Weekly offers whose page says "unavailable on public holidays" skip Queensland's full public holidays (Boxing Day, New Year's Day, the 28 Dec holiday).
- **Skipped as not events for the kitchen** (the venue file, for the owner to check): The Pass loyalty app, Uni Club, Tradie Club, We Are Mobilise, No Set Spend on Sundays. Kids Eat Free stays (more kids' meals on Mondays and Tuesdays).
- **A failed read is never an empty list:** What's On down, linking to no events, or most event pages without a title and when line, keeps the last good days and sets `failedAt`; one bad page keeps its own last entries. The step never turns the night red.
- **The page:** Functions and events, 14 days, the Events at the hotel card on top. Front of house only staff read `summary/events` (rules); every other summary stays kitchen only. One read a day per phone (`lk.ev`). No record yet: no card. A failed read with nothing kept: one quiet line, never "Nothing on at the hotel".
- **Today's team:** one word and a time under each event night in the week strip ("Trivia 18:30", "Live 21:00", "Special" for a food special with no time).
- **Departure from the preview:** a row with no time leaves the time empty instead of "All day" (Beer Garden is not on all day; the book never claims a time it was not given). A one-off's end time goes on its small line ("Family · one-off · until 10:00").
- **On a phone with a function on today** (owner, 13 Dec 2026, after the first build): the card is one closed line, "Events at the hotel · Today: 18:30 Trivia Night +1", so Service view stays on the first screen (Implemented app, 390 x 844: Service view at 944 px with the card open, back on the first screen with it closed). A tap opens it in place. "Old list." starts the line when the list is from an earlier night. With no function today, and on the tablet and wider, the card is open. The skip list was checked by the owner.

### Smaller and flat (owner, 14 Dec 2026)

**Asked (owner, 14 Dec 2026):** "I think we need to build the events and functions events a bit smaller and style it more according to our guidelines." Read as both pieces on Functions and events: the Events at the hotel list and the function cards (whose small line starts "EVENT 13:45"). Not live: a draft pull request with the `hold` label until the owner says yes.

**Council: quick check.** It is a change on an existing page and adds no tab, button, pop-up or step. The lead answered the round 1, Chef first and Where it goes questions. Four fresh reviewers (Opus) then checked the build, each with one lens: the design guidelines; the service rules, devices and Chef first; a break-it pass that ran the click tests at 320 to 1920 px and at the largest text; and every other page that shares the function card's styles. This is role-based analysis on the click-test stand-in, not research with staff.

**What changes**
- **The events are a flat list, no box.** The dashed edge, the rounded corners and the paper fill go. A function is the raised card and an event is a flat row on the page, so the two are not taken for each other. The heading is the page's own section heading (`h3.fn-sec-h`, like Today and Upcoming functions) with "Not functions: nothing to prep or send" beside it. "From the hotel's website, read each night." sits at the heading line's end, the way "Up to date" sits on Today's. "the next 14 days" is off the heading: This week and Next week show the span.
- **Neutral grey week labels** (`.ev-wl`, one level under the heading) instead of orange: nothing in the list asks for action.
- **Tighter rows** (0.95rem, rules and space only). On a phone the columns are narrower, the names start in one straight column, and a kind moves down whole ("Food special", never "Food / special").
- **Both folds are the page's own fold** (`.tm-fold`): Next week, and the one closed line on a phone with a function on today. The closed line keeps its words and its single 44 px tap.
- **Function cards a little smaller:** the name 1.3rem (was 1.45rem), less padding, and the Cancel row tighter (the button stays 44 px). The small line keeps its time and its guest count whole (`.fn-nw`), so "guests" no longer sits alone on a line at 360 px or at large text.
- **One raised level:** each day keeps its quiet 2 px left edge at every width. The raised, bordered box it became from 768 px goes, so the raised function cards are no longer boxes inside a raised box.

**Measured (Implemented app, click-test stand-in, a busy synthetic week: two functions today, four more in the next 14 days, the hotel's usual week of events and one one-off; Ann at 390 and 768, Fay at 1920; old book `origin/main` 65a4add against this branch):**

| | Before | After |
| --- | --- | --- |
| Events at 390, no function today | 581 px | 426 px |
| Event rows on the first screen at 390, no function today | 6 | 9 |
| First function at 390, no function today | 995 px | 840 px |
| Events at 768 | 423 px | 346 px |
| Events at 1920 | 387 px | 302 px |
| Service view's foot at 768 x 1024, a function today | 1094 px, below the first screen | 1012 px, on it |
| Service view's foot at 1920 x 1080 (front of house), a function today | 1116 px, below the first screen | 1025 px, on it |
| Service view's foot at 390, a function today (closed line) | 700 px, on it | 705 px, on it |
| Whole page at 1920, a function today | 3182 px | 2927 px |
| Taps: open the closed line, or Next week | 1 | 1 |
| Sideways scroll, 320 to 1920 px, normal and largest text | none | none |

No visible lines are lost and no taps are added. The closed line is 50 px (was 46) because it now wears the shared fold.

**Where it goes:** inline, as before; nothing new over the list. The loudest thing stays the orange Service view (and New function for someone who may book). Events are ink and grey; an old list keeps its attention edge. **Chef first:** read only as before; the source line says where a wrong event comes from. **Reference fit:** Linear (one heading style for every section of the page), Things 3 (today's work raised, the hotel's list quiet), Headspace (short calm labels, each said once). **Contract fit:** one raised level (Depth levels); tokens only, no new colour; grey for ordinary information; Say it once; the shared fold; 44 px taps. The 13 Dec contract holds: 14 days, one closed line on a phone with a function today, open from 768 px, "Not functions: nothing to prep or send", Kind to come, the old-list and failed-read lines, never "Nothing on at the hotel", front of house sees it.

**Chosen by the owner, yes to all four** (14 Dec 2026: "yes to all four, take the hold off"; each changes an earlier chosen look):
1. The events lose the dashed edge chosen on 13 Dec. What tells them from functions now: flat rows against raised cards, and the words beside the heading.
2. Each day loses its raised box from 768 px (chosen 6 Dec, [day cards](../fn-day-summary-options/brief.md)). A day is grouped by its date, its left edge and space.
3. The week labels are grey, not orange.
4. "the next 14 days" is off the heading, and "From the hotel's website" moves to the heading line's end.

**Review findings and what was done:** the notes and comments described the old look and claimed an owner date (fixed: until the owner chose, this section, `docs/design-patterns.md` and the comments said proposed). One proof check could never fail (fixed: it awaits its answer). "Guests" still sat alone at 360 px and at large text (fixed with `.fn-nw`). Ragged names on a phone (fixed: one straight column, 20 px taller than ragged). Two folds built two ways and a skipped heading level in the opened closed line (fixed: both are `.tm-fold`; the labels are `h3` there). The Cancel row's button nearly touched its rule (fixed). Every other page that shares the card's styles (a function's own page, the service view, the booking list, Home, Orders, the printed sheets) was compared pixel for pixel and did not change.

**Not changed, for another day** (all four done the same day, below: [the rest](#smaller-and-flat-the-rest-14-dec-2026))**:** Cancel function on every card (a 54 px row with a red outline, as the head chef placed it); the word "Event" at the start of a function card's small line, beside "Events at the hotel"; older raw colours on the function pieces (`#3b3a36`, an undefined `--ink-soft`; no token has that value, so they move together, listed in [open work](../open-work.md) under Bringing the code in line); the failed-read line has no Try again.

**Said once:** opening the closed line on a phone hides its "Today: ..." words, since the first row below says the same (`.ev-short > details[open] > summary span`, checked in `tests/fn-events.test.js`).

**Checks:** `tests/fn-events.test.js` (the look: no box, the section heading, the grey label, the source line, a flat day with raised cards; each fails on the old code), `tests/design-patterns.test.js` (`ev-wl`, `ev-src`, `fn-nw`), the proof `tests/proofs/fn-events-smaller.proof.js` (14 checks, 10 fail on the old book).

### Smaller and flat: the rest (14 Dec 2026)

**Asked (owner, 14 Dec 2026):** "do all of them now please", for the four things left above. After the council's round 1: "take Cancel off the cards, keep Undo on the card". On the word: "yes to Starts, take the hold off".

**Council.** Cancel's place is a design choice, so it went to round 1 (five reviewers, Opus, each with the excerpts): the cook, the head chef, the skeptic, the new starter and the keeper. Four said Build, the skeptic Build smaller. All five favoured taking Cancel off the `#/fn` cards and keeping it last on the function's own page and on the booking list. The open point was whether the card keeps Undo cancel for its two minutes; most said yes. Round 2 was not run: the owner chose after round 1. The other three are fixes in the book's own contracts (Say it once, tokens only, the shared failed-read line) and got the quick check. This is role-based analysis on the click-test stand-in, not research with staff.

**Break-it findings and what was done**
- A wet thumb or a scroll on a shared section screen cancelled a booking at once, with no confirm, from any card. Fixed: Cancel is off the cards.
- Back to the list after a cancel left no Undo where the person looks. Fixed: Undo cancel shows on that card, for that person, for its two minutes, and only there.
- Click tests that cancelled from the cards would pass trivially once the button left. Fixed: the cancel journeys (`tests/function-cancel.test.js`, `tests/sweep-buttons.test.js`) start on the function's own page.

**What changes**
1. **Cancel off the cards (owner).** Cancel function stays last on the function's own page (`.fn-end`, with its line on what it does) and on the booking list. Undo cancel shows on the cancelled function's card (`.fn-card-actions`) for its two minutes, for the person who cancelled.
2. **"Starts" instead of "Event" (owner, 14 Dec 2026: "yes to Starts").** "Event 13:45" becomes "Starts 13:45" wherever it means the function's start time: the card's small line, the band, the strip, the function's own page and the booking list. "Event" then means only the hotel's events. The form's field and the printed sheet keep "Event start", where it is a field name.
3. **Try again on the events.** When the night's events cannot be read and the phone has no copy, the line is the book's shared failed-read line (`readErr()`): "Could not load the hotel's events." with Try again. One read per tap, only then, with "Loading the hotel's events." while it reads. An old list keeps its own line.
4. **The book's own colours.** The function pieces' raw `#3b3a36` and the undefined `--ink-soft` go: `--ink` for the lines that carry the work (times, platters, rounds, notes), `--muted` for the booking list's small line, like the card's. `tests/design-patterns.test.js` refuses either again.

**Measured (Implemented app, click-test stand-in, the busy synthetic week above; Bo, head chef; old book `origin/main` 04bc4f8 against this branch):**

| | Before | After |
| --- | --- | --- |
| A function card at 390, head chef | 161 to 232 px | 107 to 177 px |
| Cancel rows on the list (six functions) | 6, 55 px each, 330 px | none |
| A cancelled card, for the person who cancelled, for two minutes | Undo cancel in the same row | Undo cancel in the same row |
| Whole page at 390 / 768 / 1920 | 3030 / 3205 / 2816 px | 2702 / 2877 / 2598 px |
| A cook's card (Ann, 390) | 107 to 177 px | the same |

A head chef's card is now the size a cook's always was.

**Taps:** cancelling from the list is 2 taps (open the function, Cancel), was 1. Undo after a cancel is 1 tap, on the page or back on the list, as before. Try again is 1 tap, was a wait of up to 5 minutes. No visible line is lost and nothing new sits over a list.

**Checks:** `tests/functions-board.test.js` (no card has Cancel; after a cancel only that card has Undo, and it puts the function back), `tests/fn-events.test.js` (Try again in the shared line, one read per tap), `tests/design-patterns.test.js` (no `#3b3a36` or `--ink-soft`); each failed on the old code first. `tests/function-cancel.test.js` and `tests/sweep-buttons.test.js` cancel from the function's own page. The proof `tests/proofs/fn-tidy-rest.proof.js` (13 checks, 9 fail on the old book).

### Ticketed shows and their acts (owner, 14 Dec 2026)

**Asked:** "when we scrape the data for the events from What's On, can we find out the artists for live events?" **Answer, then "oh hell yes please".**

**What we found.** The hotel's What's On pages name no act: Beer Garden Sessions says "live acoustic sets", Leichhardt Live shows only a "Band" and a "DJ" slot. The Ticketed Events page fills its cards in the browser from its ticket seller's public event search. The page names that search, its public search key, its index and the venue. On 14 Dec 2026 it held 11 Leichhardt shows, each with its act (`Bands`), a support line (`SpecialGuests`), a start time, categories and cancelled or postponed flags.

**Built.** `scripts/events-core.mjs` (`ticketSearch()`, `ticketDays()`, `actLine()`) and `scripts/nightly-events.mjs` (`askTickets()`), with the page in `venues/leichhardt.json` (`events.ticketed`, same site as What's On, checked by `scripts/venues.cjs`).
- Each night the job reads the Ticketed Events page, finds the search on it, and asks it for this venue's shows. The key is read from the page each night: never in this repo, never printed in the log.
- Only the name, act, support line, start, categories, venue and the two flags are asked for. A price or description is never asked for or kept; a $ in a name or act is refused. A show at another venue is never kept, even if the search sends one.
- An entry is `{ id: 'oz-<show id>', n, a, t, e: '', k, one: true }`. The day and time are Queensland time from the show's start. The name drops the town and venue ("JEBEDIAH | ROCKHAMPTON | THE LEICHHARDT" is "JEBEDIAH"). The act line `a` is said after the name: "with Matt Smith (Thirsty Merc)". An act already in the name is not said twice, and a support line without "with" ("50th Anniversary Tour") is left out. The kind is Comedy from its category, Concert with a named act, else from the name.
- Cancelled and postponed shows are left out. A failed search, or one that suddenly answers no shows while last night had some to come, keeps last night's shows; the What's On list is read as usual either way (the Break-it row "a read that worked saves an empty list" above).
- On the card (`js/functions.js`, `evDay()` and `evRows()`) the act sits after the name in the normal text colour, before the grey kind line. No new tap, line or read: the same one record. Today's team's strip says "Concert 19:00".

**Council: quick check.** A small change on an existing card: no new tab, button, sheet or read. Taps: none added. Lines at 390 px: the usual week unchanged; a show with a long act wraps to two lines. Chef first: plain words, nothing to fix by hand (the hotel's own listing is the source). Loudest thing: unchanged (one-off names are bold). Reference fit: Airbnb (the job's time, place and who is on, together). Break-it: checked in `scripts/events-check.mjs` on the emulator (another venue, cancelled, prices, the UTC day before a Queensland 01:00 show, a failed or empty search).

**Window.** The job keeps 21 days and the card shows 14, so a show appears about two weeks out. On 14 Dec 2026 only the 31 Dec party was inside, with no act named; the first act (28 Jan) shows from about 14 Jan.

Proof: `tests/proofs/events-acts.proof.js`. Checks: `scripts/events-check.mjs`, `tests/fn-events.test.js`, `tests/safe-text.test.js`.
