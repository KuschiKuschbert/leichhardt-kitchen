# Evidence packet: cancelled functions that keep showing (council, 9 Dec 2026)

Source commit f5e57a7 (main). Everything below is pasted for you; you do not need to open other files, but you may read any file in /home/claude/leichhardt-kitchen/.claude/worktrees/cancelled-fn-clear and view the screenshots in docs/cancelled-fn-options/baseline/ (home-390.png, prep-390.png, orders-390.png, fn-390.png, recipes-1920.png and the rest at 768 and 1920).

## Shared opening

## Shared opening (every reviewer)

> You are one reviewer on the Leichhardt Hotel kitchen's council. The Kitchen Book is the kitchen's web app on phones, the kitchen tablet, five 21 to 24 inch touch section screens (one in every section, everyone's main work screen all shift, read from the bench), a front of house screen for Functions and a laptop: recipes, the prep list, orders, wastage, transfers and the head chef's admin panel. Staff use it during a busy service. Be critical: your job is to find what is wrong, unneeded or slow, not to agree. Judge only from the evidence given. Where it is not enough to judge, say so instead of guessing.
>
> The service rules: (1) the main job of each work page (add a line, tick a line, find a recipe) is one tap from its tab; (2) no new tab, top bar or tab bar button, or pop-up on a service page without the head chef's OK; (3) nothing appears over a list during service unless it stops a mistake; (4) a change that adds taps or takes away visible lines must say why it is worth it.
>
> Apply the supplied design references where they help this task. Challenge the proposal's selection if a useful principle is missing. Judge the kitchen benefit and evidence, not resemblance or the number of apps copied. Current contracts and the head chef's chosen designs win. Name a useful or rejected principle in your reasons, or say why none applies. Treat untested interactions as Not evidenced, never as a pass from a screenshot.
>
> Check the supplied current contracts from your perspective, including surface purpose, status meaning and non-colour cues. Flag missing source excerpts or evidence. Distinguish a proposed change to an approved rule from a violation. Your preference score cannot excuse either. Include a short Contract fit result and its strongest evidence or unresolved issue in your answer.
>
> Distinguish Preview measurements from Implemented app measurements. A schematic may omit the real shell or full form. Flag the complete-app checks needed before release instead of carrying preview density or tap claims into the implementation unverified.
>
> Answer in plain Australian English with no em dashes: under 200 words for round 1, under 300 for round 2.
> - Round 1: Verdict (Build, Build smaller, Don't build or Your call), your three main reasons, and the one change that would most improve it.
> - Round 2: first say whether the designs differ structurally, not just cosmetically. Rank them best first with a strength and weakness each. For every supplied option (normally A, B and C), name a part to take or reject with a reason and the relevant app principle. Explicitly assess whether blending all supplied options could beat your preferred single design, including conflicts or added cost. Finish with one clear recommendation and its main downside. Use the supplied evidence and contract fit, not app resemblance or an assumed consensus.

## Current design contracts

Before either round, read the current `CLAUDE.md` reading map and the affected feature's chosen design and later decisions. Prepare one short evidence packet for every reviewer: the source commit, relevant contract excerpts with file and heading references, baseline screenshots and available measurements. Include this section, Design references, Try to break it and Where it goes below, and paste the [Where it goes rule](../../../docs/design-patterns.md#where-it-goes-and-how-loud-it-is) and the [design misses](../../../docs/design-misses.md) as excerpts for any change people will see. Fresh agents do not inherit the lead's reading: a bare link or "keep the approved colours" is not enough. Reuse the packet between rounds unless the contracts or proposal change; the quick check reads the same sources without spawning reviewers.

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

## Design references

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

## Try to break it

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

## Where it goes, and how loud

Head chef, 26 November 2026 (`docs/head-chef-decisions.md`). Changes were being reworked after a bit of use: too loud, too crowded, or in the wrong place (a line where a sheet was needed, a sheet where a line would do). The council now has a UI and UX designer for this, and every change people will see answers these questions. The rule is [Where it goes, and how loud it is](../../../docs/design-patterns.md#where-it-goes-and-how-loud-it-is); the real cases it comes from are in [design misses](../../../docs/design-misses.md). A quick check answers them itself; round 2 gets them from the design frame and the UX designer.

| Question | What the council checks |
| --- | --- |
| Placement | For each new piece: inline, fold, sheet or modal, or its own page? Why that one, and not the one above or below it? A sheet or pop-up on a service page is a request for the head chef's OK (service rule 2): say so in the recommendation. |
| Loudness | What is the loudest thing on the screen, and what does missing it cost: a mistake, a deadline, or nothing? Loud has to earn its place by that cost. Too quiet is a miss as much as too loud. |
| Crowding | Is any fact shown twice? Does an empty or rarely used piece take room on the everyday path? What does the opening screen of a 390 px phone show on the busiest day (a long list, a band, a due cut-off)? |
| Devices | A phone (390 px, personal), the kitchen tablet (768 px), the five section screens (21 to 24 inch, touch, one in every section, everyone's main work screen all shift, read from the bench; 1920 x 1080 at 100 %, touch and a mouse, read 26 Nov 2026), the front of house screen for Functions (1920 x 1080), and for admin the head chef's computer (1920 x 1080, mouse) and a laptop (1280 px), as in [device coverage](../../../docs/device-coverage.md): is it the same flow, with the room used to show more, not to move a main job? Can the section screen be read from where the cook stands? Which widths were measured, as Preview or Implemented app? |
| Fiftieth use | The first use is not the test. After a week of service, what gets in the way: an extra tap, a prompt, a band that never clears, a loud thing that is usually nothing? |

Judge from the evidence. This is role-based analysis, not research with staff: say so, and do not claim a feel the council did not see in the implemented app.

## Chef first

Owner, 2 December 2026 ([chef first](../../../docs/chef-first.md)). The head chefs are not technical and are about to use the book for the first time. Every round and every quick check answers these two first, before Where it goes. They are part of the existing rounds, not an extra round or another agent. Give them to every reviewer.

| Question | What the council checks |
| --- | --- |
| Fix where you see it | If a chef spots this is wrong or out of date on a service page, can they fix it from there, in their role, without the admin panel? If the design sends them elsewhere, say why. A quiet Change on the line, opening the page's existing editor, comes before a new sheet (service rule 2 still holds). |
| Plain words | Would a head chef who has never used the book understand every word without asking? Is anything technical showing (IDs, field names, error codes, sync, cache, permission)? Could they upload what they already have instead of typing it? Does it work with sensible defaults before anything is set? |

A design that fails either one says so in the recommendation. A new place found that fails Fix where you see it goes in the list in `docs/chef-first.md`.

## The Where it goes rule (docs/design-patterns.md)

## Where it goes, and how loud it is

**Head chef, 26 November 2026.** Several changes were reworked after a bit of use: too loud, too crowded, or in the wrong place ([the cases](design-misses.md)). This adds no class and no colour. It says which existing piece to reach for, and the service council answers it for every change people will see (`.claude/skills/service-council/SKILL.md`, Where it goes).

- **Inline is the start.** The main job of a work page is on the page, one tap from its tab (service rule 1). A new piece goes inline first and moves only for a reason below.
- **A fold** (`.tm-fold`, `.o-cut-fold`): detail a cook wants sometimes, not at every glance. The closed line still says what is inside and anything that needs action. Never fold what stops a mistake. A card that already holds the whole thing has no second copy behind a fold (On today, 10 Nov 2026).
- **A bottom sheet, a centred modal from 768 px** (`.nt-wrap`, `ModalFrame()`, `.ux-picker`): a side task with its own choices, or a form, that the cook finishes or cancels and then lands on the same list; or a long list of choices. On a service page a new sheet or pop-up needs the head chef's OK (service rule 2) and does not open over a list unless it stops a mistake (rule 3). A council recommendation for one is that request.
- **Its own page** (a route in CLAUDE.md, Routes): a task with more state than one screen holds, that a person leaves and comes back to, that needs Back and a link, or that is admin work.
- **Loud is for a consequence.** The loudest thing on a screen is what costs a mistake or a missed deadline if it is missed (the amber Too few band, a due cut-off). Everything else is quiet paper and words, while approved celebrations, the mascot, Saved and New stamps, brand orange and the colour contracts keep their own rules. Red stays for a failed Save. Too quiet is a miss as well: the Too few warning was made louder on 16 Nov 2026. Colour meanings stay in [colour-coding.md](colour-coding.md) and [surface-colours.md](surface-colours.md).
- **Say it once.** A fact appears once on a card. A board with nothing on it hides (the empty current-break board). A choice most days never need is off the everyday path (a hidden shift).
- **Check the opening screen on the busiest day** at 390 px: a long list, the functions strip, a due cut-off. If the work is pushed down to one line, slim the band, not the work (Prep, 19 Nov 2026).
- **Devices.** A phone (390 px, personal), the kitchen tablet (768 px), the five section screens (21 to 24 inch, touch, one in every section, everyone's main work screen all shift, read from the bench; owner 11 Nov and head chef 26 Nov 2026), a front of house screen for Functions (1920 x 1080), and for admin the head chef's computer (1920 x 1080, mouse) and a laptop (1280 px). The phone is the design width, but the section screens are where most service work is read. They are 1920 x 1080 at 100 % with touch and a mouse (read 26 Nov 2026), and the page stops at 1240 px, so about 340 px each side is empty there ([device coverage](device-coverage.md)). From 768 px a sheet is a centred modal, and a wider screen uses its room to show more at once (the Search and Show chips share a row from 1100 px), never to move a main job. A wide screen is not a mouse: mouse-only behaviour stays behind `(hover: hover) and (pointer: fine)`. Measure service pages at 390 px, 768 px and 1920 x 1080 with touch, Functions at 1920 x 1080, and admin pages at 1280 px and 1920 x 1080.

## Design misses (docs/design-misses.md)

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

## Current contracts for this feature

### Function cancellation (docs/function-cancellation.md)

25 Oct 2026: the head chef requested one-click cancellation from Functions for sous chefs, the head chef, function managers and the admin, plus a clear checkbox to give a person create/edit access.

- Cancel is a small action beside a confirmed function and on its sheet, including the manager's form. One tap cancels the saved booking. Nothing is deleted. Since 8 Nov 2026 (redesign step 5, head chef) it sits at the end of each card on Functions and alone in the last row of the function sheet, away from Print, with one line on what it does; the button, the people and Undo are the same.
- A signed-in sous chef or head chef may cancel without gaining create/edit access or access to booking contacts. Function managers retain their existing rights. The verified admin is also allowed. Ordinary staff cannot cancel or give themselves permission.
- Undo is available to the person who cancelled for two minutes, provided nobody changed the function afterwards. Undo restores its booked quantities, rounds and preparation work. Someone with full edit access may still use the existing confirmation flow later.
- Cancellation reads the latest server version once and refuses an out-of-date screen. Undo also reads the previous history version. These are tap-only reads, never polling or per-item reads.
- The booking, immutable history, prep changes and order changes are written in one batch through the existing write helper. Failed saves do not announce success. Current form edits stay on the device and are not silently saved by Cancel.
- Existing prep and order helpers are shared by the form and quick cancellation. Completed prep ticks and order ticks are retained. A past order gets an explicit correction notice when appropriate.
- Admin People labels the existing Functions checkbox **Create/edit functions**, with the accessible name **Create and edit functions for [person]**. It works without changing the person's kitchen role. Only the verified admin saves the permission list. No permission is granted to a named staff member merely by this code change.

No new stored fields or collections are required. Function editing and contact permissions remain separate from cancellation. The rules enforce the narrow status transition and matching history snapshot.

## Card actions and recovery (26 Oct 2026)

The managers' list puts a small Delete function action below each draft and cancelled card. Confirmed bookings must be cancelled first. Delete needs a second tap on that same function within four seconds. It sets the existing `removed` flag from the private-access update, leaves the booking cancelled and outside the kitchen queue, and keeps the exact previous version in immutable history. Contacts and unsaved form fields are never written by this action. Other bookings and their drafts stay unchanged.

Deleted records are excluded from Coming up, Drafts, Past, Cancelled and All. The separate Deleted filter offers Restore function to existing function editors and the verified admin. Restore keeps a new history version and returns the booking to Cancelled. It never confirms a booking or restarts prep/order work. Open a restored booking, review it and confirm it to put it back into service. A deleted booking opened by its old link shows recovery and history instead of an editable form.

Delete and Restore each read the latest function once, only on the action. They refuse stale versions and changed access, write the next version and matching history atomically, and show success only after acknowledgement. They never read booking contacts or fetch history per card. These actions reuse the existing function-edit rules and the `removed` field from the private-access release; no additional rules or collections are introduced here. The app/editor API is 7.

Visual checks with made-up bookings and people: [Functions on a phone](images/function-cancel-phone.png) and [the access checkbox on desktop](images/function-access-desktop.png). Browser journeys cover 390, 768 and 1280 px layouts.

Before release: run the browser journeys and Firestore emulator checks, publish the new rules from the feature branch with the existing Publish rules workflow, verify its lock probe, then merge the app. Rollback is a revert on a fresh branch; publish the preceding rules too if cancellation access must be removed.

## Saved staff capabilities

The approved [staff capability contract](staff-capabilities.md) adds booking-owned canonical generated bodies for cancellation and Undo by chefs without ordinary Add/Delete. Function editors publish them on each save; preparation adds them to existing bookings without changing versions or history. Status changes retain the matching bodies, identities, dates, completed ticks and correction notices. Functions editor API 10 requires a compatible app and model; an older cached editor keeps its draft and asks for a refresh before saving. Follow the preparation and publication order in that contract.

## Working rules (moved from CLAUDE.md, 3 Nov 2026)

Sous chefs, headId, function managers and the verified admin may cancel. Other editing and contact permissions still use fnIds. Cancel and the same person's two-minute Undo read the server, use version guards, keep matching immutable history and batch prep/order effects. Keep the shared helpers in `js/functions.js`; the form uses them too. Rules must pass the largest 12-line, 8-round batch and be published before this UI. The editor and app use API 10, loaded as `fnedit.js?v=7` with the compatible Ink in motion presentation. List/form deletion uses `setRemoved()` in `js/fnedit.js`, only for drafts/cancelled bookings. Deleted has explicit recovery that leaves the booking cancelled. The People checkbox grants create/edit access without changing a kitchen role; do not hardcode real staff names or grant a named person access as part of code authoring.

### Code contracts, Functions (docs/code-contracts.md)

Functions (`js/functions.js`, `js/fnedit.js`, 21 Oct 2026): only people in `config/main.fnIds` (the People tab's Create/edit functions tick, saved only by the verified admin) or the verified admin create/edit functions and write `fncontact`; chefs also have the narrow audited cancellation/Undo transition described in `docs/function-cancellation.md` (`fnBy()` in the rules; `fnOK()` in `js/prep.js` decides what the page shows). The band is an empty slot after `topBar()` (`fnBand()` in `js/app.js`) filled by `paint()`, never by a full redraw; the sheet is appended to `document.body` with `data-fn` clicks; the form uses `data-fe` clicks, `data-ff` typing and `fe-` classes. Kitchen reads are one live listener on `kq` from 00:00 today; the managers' list is one query when it opens, and after that the live list is laid over it (`LK_FN.live()`, `changed()` in `js/fnedit.js`, 7 Nov 2026): it is read again only on Read again, at a change once it is 30 minutes old, or when a booking from today on leaves the live list (a deleted booking's `kq` is 0). A platter line's rounds are `u` (one round number per platter): the rules check a confirmed line adds up in a few steps, because Firestore rules stop at about 1000 steps per save; keep new checks on `functions` cheap and test the largest booking (12 lines, 8 rounds) on the emulator. Guests never change platter numbers. Phone and email live only in `fncontact`, never in `functions`. Only a function manager's current PIN session or the verified admin reads `fncontact` (rules, review S9), and the form writes it only when it changed, so a refused or failed read never saves blanks over a customer's contact. `first`, `last`, `from`, `until` and `kq` come from `derive()`, never from the form. Bump `FE_API` in `js/app.js` and `API` in `js/fnedit.js` together, only when an older copy of one cannot run with the other (see Manage Recipes above).

The Next function line (10 Nov 2026, [brief](function-ahead-options/brief.md)): `bandHTML()` returns `bandBase()` (the band as before) unless `AH.on`, when it draws `ahHTML()` in the same slot. `AH.on` is decided only at an open (`ahOpen()`: `bandSlot()` when a page draws the slot, back on screen, `lk-who`), or at the first functions answer after an open that came before it (`ahFirst()`, not while a finger is down). It needs `privateAccess()`, no band, a function in `ahList()` (after tomorrow, up to 7 days, confirmed, or cancelled since it came inside the 7 days), and no `lk.fn.ahead.fold` for this kitchen day and staff id. Until the next open only the words change, at the same height: never a second line, never a resize from data. A function today ends it at once, after `ahWait()` (no finger down and 400 ms after one lifts). `lk.fn.ahead.fold` is `<kitchen day>|<staff id>`, apart from the band's `lk.fn.fold`. No reads: it uses the functions listener.

Home's Function this week card (step 2, 10 Nov 2026, [brief](function-ahead-options/brief.md)): `LK_FN.homeAhead()` draws `#fn-hm` from `js/prep.js` `homeSlot()`, under Your day; `paint()` refreshes it by `el.lkH`, starting from the words `homeAhead()` drew it with (`huDrawn`, 24 Nov 2026), so Home's first paint does not draw it again. `huOpen()` decides the plan (`HU.plan`: one card, nearest first, or one busy card for 3 or more; and which function the line names) at Home's open, back on screen, or the first functions answer after an open (`huFirst()`, not while a finger is down). Until the next open only words change; Got it (`huGot()`) and Undo (`huUndo()`) are the person's own taps and redraw at once. `huNeed()` decides the card: `week` from 2 to 7 days, `tom` the day before for everyone (head chef: once more after a week Got it), `off` for a cancellation after this person's Got it, Changed when what the kitchen sees of the booking (`kitchenSig()` in the shared maths: name, date, times, place, guests, notes, platters; never the contact) differs from the mark's `g`, and Back on after a cancellation is undone. Marks are `lk.fn.hu.<staff id>` (`{ id: { s, g, d, t, w } }`), dropped once the day passes; `w: 1` once the chefs have it (step 4 below). The card's words follow the booking's status in place (cancelled or removed while open), from the copy last seen if it left the list (`huFn()`); which pieces show, and "Also this week", are decided at the open. A card that appeared 

### Head chef decisions that touch the band (docs/head-chef-decisions.md)

- **26 November 2026, Functions on the front of house screen: Confirm out can't hide, dietaries on the trip, the list says it once.** Shown step 3 of the device coverage plan ([findings](device-coverage/step3/findings.md)), the head chef chose three fixes and two tidy-ups. Fixes: a warning (a trip waiting for this person, a cancellation, a move, a change, a kitchen comment, a short-notice order, a round due within the hour, a failed read) keeps the band open and first on every page, not only on the fold pages, so the minus is off while one is up; before, one tap on the minus hid Confirm out for the rest of the day on the front of house screen (Reproduced). The service view shows the dietaries under each trip waiting to be confirmed. 44 px taps on the Tomorrow row, Home's Open functions and the service board's function names. Tidy-ups: on `#/fn` a card names a trip waiting, a one-round card says its time and platters once, "Up to date" sits on the Today line (an exception to the 20 Nov freshness line under the heading, on this page only) and the band leaves out its second Service view; a function's sheet and page put the service and dietary notes straight under the day line. A design study comes first for the form's Platters beside the boxes and Fay's waiting trips beside the rounds. This narrows 22 Oct 2026 (Hide folds the band for the day). [Findings and choices](device-coverage/step3/findings.md).

- **26 November 2026, the Functions fold on five more pages.** Shown the step 2 findings on the 1920 x 1080 section screens, the head chef said "Yes all recommendations". Wastage, Transfers, Cleaning, Today's team and the recipe card now open with Orders' fold: one 50 px line on a routine day instead of the 218 px band, opening by itself for a cancellation, move, change, kitchen comment, a trip waiting for you, a short-notice order, a round due within the hour, No signal or Could not load. Show on one fold page lasts for that person and kitchen day on every fold page. This changes 22 October 2026 (the full band on every page) and widens 23 November 2026 (the fold on Orders). The Recipes list, Home and the other pages keep the full band and its minus; Prep keeps its strip. [Decision and measurements](band-options/brief.md#the-fold-on-five-more-pages-26-november-2026).

  - They are built in grouped drafts, each on hold until the head chef has tried it.



- **19 November 2026, Prep opens with the slim functions strip and keeps your place.** On a busy day, with three functions tonight and a cut-off due, the function band (216 px) and the cut-off bar (94 px) left the head chef's Prep one line on the opening screen of a 390 px phone. Coming back from Orders, Wastage or Transfers, Prep always started at the top again.

  - The head chef asked for alternatives to the minus, and proposed a split bar. Three council rounds followed (`docs/band-options/brief.md`). The split bar came last in round 2; the head chef then asked for something more practical.

  - In round 3, all six reviewers put two things first (48.5 points): the slim strip the book already pins once the band scrolls away, used on Prep from the start, and Prep keeping your place.

  - The head chef chose all three steps:

    1. The strip mended: cancelled, rescheduled and changed functions lead and are never dropped, it says Functions, and it carries the No signal and Could not load words.

    2. Prep keeps your place for the day, per person, day, section and board, by line. Tapping Prep while on Prep goes to the top.

    3. Prep starts with the strip.

  - This changes the 22 October decision that the full band shows on every page: on Prep it starts as the strip. The other pages keep the band and its minus (since 23 and 26 November 2026, Orders and five more pages start with the fold).

  - The cut-off in the strip (F) is held: at 390 px the names are cut to "N…".



### Band colours (docs/band-options/brief.md)

- Red for a cancelled function and blue for a moved one (band, strip, cards).

## The proposal (docs/cancelled-fn-options/brief.md)

# Cancelled functions that keep showing

Status: council round 1, 9 Dec 2026. Nothing in the book has changed. The head chef decides.

## The request (head chef, 9 Dec 2026, 21:16)

"Looking at our function bar, can we somehow not show functions that have been cancelled, or have someone from the kitchen team that is not functions confirm when a function has been cancelled, and then not show the function as to be prepped or upcoming?"

Read as two alternatives (voice to text, lightly cleaned):

- **(a) Hide.** A cancelled function does not show on the functions band, the Prep strip or the Coming up lines.
- **(b) Kitchen confirms.** Someone from the kitchen team (not the Functions person who cancelled it) confirms they have seen the cancellation. From then on the function no longer shows as to be prepped or upcoming, for everyone.

## The problem in the kitchen

When Functions (or a chef) cancels a confirmed booking, the book keeps telling the kitchen about it, loudly, and nobody can clear it. Measured in the click-test stand-in (Implemented app, source commit `f5e57a7`, cook Ann on a personal phone, 14:00 Queensland, fixture in `capture-baseline.cjs`: Smith 60th tonight cancelled at 10:00, Jones wedding tonight confirmed, Brown wake tomorrow cancelled yesterday, Lee birthday in 3 days):

| Where | What shows | For how long | Can it be cleared? |
| --- | --- | --- | --- |
| The band on Orders, Recipes, Wastage, Transfers, Cleaning, Today's team, a recipe card and `#/fn` | A red "Cancelled" row first: "~~Smith 60th~~ · Function room. Was 18:30, 7 platters. Do not send." The band is 174 px at 390 px with one live function beside it. The fold pages (Orders and five more) open the fold for it. | From 00:00 on its day until 2 hours after its event start or 30 minutes after its last round (Smith 60th: 00:00 to 20:00) | No. The minus is off ("Function alerts are shown", head chef 26 Nov 2026) |
| The Prep strip | "Functions · Cancelled, do not send · Smith 60th · +1". The real function tonight (Jones wedding, 19:00) is behind "+1" | The same window | No |
| Home, Now and next board | "Smith 60th, Cancelled, do not send", marked hot | The same window | No |
| The Next function line under the top bar, and Home's Coming up line | "Cancelled · Thu 10 Dec · Do not prep: ~~Brown wake~~ · +1 more this week". It takes the slot of the next real function (Lee birthday) | From its cancellation (once it is inside 7 days) until its day | The line's minus hides the whole line on this phone until tomorrow |
| Home's Function this week card | A Cancelled card, once per person who had seen it before | Until that person taps Got it | Yes, per person (already built, writes `fnseen` with card `off`) |
| `#/fn` | A red Cancelled card under Today, and under its day in Upcoming | Until its day passes | No (this is the full list, by design) |

Screenshots at 390, 768 and 1920 x 1080 (touch) for Home, Prep, Orders, Recipes and `#/fn`: `baseline/*.png`. Measurements: `baseline/measures.json`.

What cancel already does to the work (unchanged by this proposal): it takes the function's platter lines off Prep and Orders; lines already ticked stay; a past order gets a "Function cancelled, check the order" line. So the band notice is the only thing left that says "do not send" to someone who prepped from paper or memory.

**Who has it:** every cook and chef on every screen on the day of a cancelled function, and on the days before it in Coming up. **How often:** Not evidenced. The book holds no count of cancellations that the council can see; the head chef raised it on 9 Dec 2026.

**What people do today:** read past it. A chef can open the function, but nothing there clears the notice.

## Who may cancel today

Functions managers (`fnIds`), the head chef, sous chefs and the verified admin (`docs/function-cancellation.md`). Cooks cannot. A cancel by a chef has the same loud notice afterwards.

## The change, and its cost

| | (a) Hide | (b) Kitchen confirms |
| --- | --- | --- |
| What changes | Cancelled functions leave the band, strip, Now and next and Coming up. `#/fn`, Manage functions and the Home card stay | One tap on the cancelled row (band, strip's function sheet, Coming up) by a kitchen person: "Seen". Then the row leaves those places for everyone. Before that it shows as today |
| Taps | 0 | 1 per cancellation, by one person |
| Writes | None | One small write per cancellation (who and when), to the booking or a small record |
| Reads | None | None new: the change reaches other screens through the functions listener they already hold (one document read per listening device per confirm) |
| Rules | None | A new narrow rule: any kitchen PIN session may set "seen" on a cancelled booking, nothing else. Rules are about 228,000 bytes of Google's 256,000 (fails in CI from 250,000) |
| Files | `js/functions.js` (`showing()`, `stripItems()`, `ahList()`, `fnHomeRows()`), tests | Those, plus the sheet, `firestore.rules`, rules tests, click tests |
| Risk | A cook who prepped from the printed prep sheet or ticked lines before the cancel sends platters, because nothing tells them | A cook taps Seen without reading, or the person who taps is not the one who prepped; the notice is gone for the rest of the kitchen |

## Chef first

- **Fix where you see it:** (b) puts the action on the notice itself, on the service page. (a) needs nothing. Neither sends anyone to the admin panel.
- **Plain words:** both. The words for (b)'s button and what it does need checking with a new starter.

## Design references that apply

- **Flighty:** now and next must be true. A cancelled function leading the strip all day hides the function that is really on tonight.
- **Things 3:** today's work and upcoming work are distinct; finished things get out of the way.
- **Duolingo:** a tap answers at once and truthfully: Seen must not say done before the server has it.
- **Headspace:** calm short words; one name for each thing.

## Round 1

Reviewers, answers and the verdict follow below once the council has met.

