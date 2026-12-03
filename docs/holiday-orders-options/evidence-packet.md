# Evidence packet for every reviewer (source commit 400899c, 3 December 2026)

Paste of the current contracts. Role-based analysis, not research with staff.

## Reviewer shared opening (from .claude/skills/service-council/reviewers.md)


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


## Service rules, colour and state checks (SKILL.md)

## The service rules

Every proposal and every design is checked against these (head chef, 5 November 2026; also in `CLAUDE.md`):

1. The main job of each work page (add a line, tick a line, find a recipe) is one tap from its tab.
2. No new tab, top bar or tab bar button, or pop-up on a service page without the head chef's OK.
3. Nothing appears over a list during service unless it stops a mistake.
4. A change that adds taps or takes away visible lines says why it is worth it.

Count, do not guess: the taps for the main task, and the list lines visible on a 390 px phone, before and after. Measure them in the click-test stand-in (`tests/`, `tests/fake/`) or a preview, and say how.

## Current design contracts

Before either round, read the current `CLAUDE.md` reading map and the affected feature's chosen design and later decisions. Prepare one short evidence packet for every reviewer: the source commit, relevant contract excerpts with file and heading references, baseline screenshots and available measurements. Include this section, Design references, Try to break it and Where it goes below, and paste the [Where it goes rule](../../../docs/design-patterns.md#where-it-goes-and-how-loud-it-is) and the [design misses](../../../docs/design-misses.md) as excerpts for any change people will see. Fresh agents do not inherit the lead's reading: a bare link or "keep the approved colours" is not enough. Reuse the packet between rounds unless the contracts or proposal change; the quick check reads the same sources without spawning reviewers.

Every visual proposal includes the relevant parts of [shared surface colours](../../../docs/surface-colours.md#selected-design), [operational colour meanings](../../../docs/colour-coding.md#shared-meanings) and [design patterns](../../../docs/design-patterns.md). Include the affected category exceptions, plus [action feedback](../../../docs/action-feedback.md#the-rule) and [loading and motion](../../../docs/loading-motion.md#behaviour) when states or interactions are involved. These documents own the tokens and detailed rules; do not create another palette in a feature brief.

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

## Design references (SKILL.md)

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

## Try to break it (SKILL.md)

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

## Where it goes, and how loud (SKILL.md)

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

## The rule: Where it goes (docs/design-patterns.md)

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

## Design misses (docs/design-misses.md, table)

# Design misses

Changes the head chef had to rework: too loud, too crowded, or in the wrong place. Most were found after they went live; the Found column says which were caught in a preview, and which the record does not say. Each row is a real case from [head-chef-decisions.md](head-chef-decisions.md), so the council can check a new proposal against what has already gone wrong. It sits beside [Where it goes, and how loud it is](des

**Status, 26 November 2026: for the head chef to correct.** The first twelve rows come from the written record ([head-chef-decisions.md](head-chef-decisions.md)); the next six come from the bodies of merged pull requests (13 to 23 November), read the same day, and cite the pull request number. The "What the record says" and "What was chosen" columns restate what those sources say and add no cause they do not give; nu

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
| 16 Nov 2026, On break now on short phones (PRs 722, 724) | After release | The sticky Save bar covered the last On break names on the head chef's 390 x 844 phone (722). After that went live the head chef asked about shorter phones: 0 of 4 names showed at 375 x 667, and 3 of 4 or 2 of 4 at 360 x 740 (724). | The board sits first on every phone below 720 px, above the notebook title. 320 px phones stay short, as note
| 19 Nov 2026, Prep's opening screen | After release | With three functions tonight and a cut-off due, the function band (216 px) and the cut-off bar (94 px) left one line of Prep on a 390 px opening screen. | The slim functions strip, and Prep keeps your place. | What does the opening screen show on the busiest day? |
| 19 Nov 2026, Guide previews (PR 762) | After release | The tutorial previews looped on every device whenever on screen. The head chef: "the preview should only start playing when we hover over it, never play the preview when on mobile device/touchscreen device". | Previews play on hover with a mouse; a phone or tablet gets still images. | Does an idea that suits a mouse (hover, motion) still make sense on touch? |
| 19 Nov 2026, the People page (PR 770) | After release | Every person was an open form: 375 px each at 390 px, a 6,761 px page, and nobody on the first screen at 390, 768 or 1280 px. The head chef asked for a restyle. | One row a person (118 px), Change opens them in place. Taps go from 3 to 4. | With a full roster, how many people are on the first screen at each width? |
| 22 and 23 Nov 2026, the opening-screen batch (PRs 784 to 811) | Mostly not stated | More than twenty pull requests in two days moved the main thing higher or beside something at 390, 768 and 1280 px. In the eight read: the Wastage review began 1,252 px down with 12 entries (788); the Prep Add bar covered part of the third tick (804) and its first Add button sat 221 px lower (794); a busy routine Functions band took

## Existing cut-off contract (docs/cutoff-options/brief.md, In every design + Chosen)

## In every design (the smaller core)

1. **Each delivery day knows its own order-by day and time.** "Wednesday delivery: order by Friday 16:00." "The day before at 14:00" is a quick fill, not a second rule, so nothing hides which rule wins. Order-by days reach back up to 6 days; 1 or 2 weeks before stays a fill choice.
2. **Reminders name the date**: "for Wed 11 Nov". Two deliveries ordered at the same time on the same day are one order and one tick: "for Mon 9 and Wed 11 Nov".
3. **A heads-up the day before**, only when an order closes 2 or more days before its delivery: one line under "Tomorrow, heads-up" on the Order list's supplier list, which can be ticked (the shared ticks already cover today and tomorrow, so ticking it stops the next day's bar and pushes), and one push at [15:00, between services, to confirm]. Never on the bar over every page.
4. **Clashes are refused.** One supplier cannot close at two different times on the same day.
5. **24-hour times** on the setup page ("16:00", never "04:00 PM").

Cost, the same for all three: no rules change (`config/main` is written only by the head chef's verified Google account; the rules do not check the cut-off shape). Phones: no new reads or listeners. The push job: a heads-up window of 1 hour, about 12 reads a day more. Saved data: one optional field per supplier in `config/main.cutoffs`; the old fields (`dd`, `at`, `pre`) keep each supplier's earliest cut-off, so an old saved copy of the book reminds early, never late, and an old copy's People save (a full write of `config/main`) drops only the new field. Files: `js/cutoffs.js` (the phones and the push job both run it), the Order cut-offs page, the bar and tick list in `js/prep.js`, `scripts/cutoff-push.mjs`, the supplier pages' delivery date, and tests (`tests/cutoff-lead-days.test.js`, `tests/order-cutoffs.test.js`, `tests/cutoff-push.test.js`).

Service view, every design: `previews/core-phone.png` (a sous chef's Order list, Thursday 12:30). One more row on the supplier list, the day before a long-lead cut-off only.
## Chosen

**5 November 2026: the recommendation.** The head chef's words: "okay without breaking anything lets go with your recommendation". Recorded at the top of `docs/head-chef-decisions.md`.

"Without breaking anything" decided three details while building:

- **Remind us stays per supplier** (one box on each supplier). Taking it away would have changed the reminders of any supplier set to 6 or 8 hours or all day. The recommendation allowed keeping it.
- **The Delivery days chips stay**, as before: ticking a day adds its line with the rule most of the other days follow, unticking removes it. One tap, nothing to relearn, instead of an "Add a delivery day" button.
- **The night-before rule for an early cut-off is unchanged.** The "[20:00] the night before" idea in the preview's reminder note was not built.

The heads-up push goes at 15:00 the day before, as the recommendation said (between services). It is one number (`HEADS` in `js/cutoffs.js`) if the head chef wants another time.

## Build

One pull request, 5 November 2026 (this folder's).

- `js/cutoffs.js` (version 2): `days`, a line per delivery day { d, pre, at }; `dd`, `at` and `pre` saved beside it at the line that closes earliest, so an older copy of the book reminds early, never late. Two lines that close on the same day are one order and one tick, at the earlier time. `forText(c, day)` names the delivery dates. `headsAt()`, `next()` and `clash()`.
- `js/prep.js`: the Order cut-offs page as recommended; Save refuses a clash and says which days; the bar, tick list, supplier pages and the Dashboard's week say "for Wed 11 Nov"; **Tomorrow, heads-up** under the supplier tick list (and under the supplier groups, and on Chef to-do to see only) with **Ordered already**, which writes tomorrow's existing tick.
- `scripts/cutoff-push.mjs`: the heads-up push at 15:00 the day before, within the hour; dated push words.
- Measured after the build, the same four suppliers, Thursday 12:30, test stand-in: the setup page is 2,405 px on a laptop and 2,836 px on a phone (today's book needed six rows, 2,407 and 3,015 px). Setting "Coast Seafood also delivers Wednesday, ordered by Friday 16:00": 7 taps plus typing the time (Delivery days 3, Change one day 1, Order by 2, Save 1); before, only a second supplier row with a made-up name. A sous chef's tick is still 1 tap; the Order list has one more row the day before a cut-off 2 or more days ahead.
- Tests: `tests/cutoff-patterns.test.js` (new), `tests/order-cutoffs.test.js`, `tests/cutoff-lead-days.test.js`, `scripts/emulator-check.mjs` (the heads-up push on the emulator).


## Order day nudge, settled points (docs/order-day-options/brief.md)


**Verdict: Build smaller (5 of 5).**

What all five agreed:

- **Keep it off the Order list**, off staff phones and away from service. It stops no mistake mid-service (cook, new starter).
- **Count from the existing ticks**, in the tick list's own words: "Order day: 1 of 4 ordered", naming the next one. "Checking..." until the ticks are in, never "0 to do" (new starter, skeptic, keeper).
- **No Done button, no new write, no new listener.** It ends when every supplier's next order is ticked, or at midnight (keeper).
- **Say plainly who it is for** and what happens when the day's team is not saved (all five).

Cut from the proposal:

- **The setting lives in `config/main`, beside the cut-offs, set by the head chef (admin) on the Order cut-offs page.** 0 reads and no rules change (head chef, skeptic, keeper). The keeper found that a new chef-writable record would cost one more read on every 10-minute run of the push job (about 144 reads a day).
- **Sous chefs changing the day is a proposed departure**, not part of the smaller core: it needs a looser rule on `config/main`, published before the code. Three reviewers said a setting changed about once a year does not justify it. The head chef asked for it, so it stays a separate question.

## js/cutoffs.js header and key functions
```js
/*
  Order cut-offs (23 Oct 2026): the maths shared by the phone (window.LK_CUT, loaded before js/prep.js, which draws the
  bar and the admin page) and node (scripts/cutoff-push.mjs, which sends the phone pushes). One copy, so the bar and
  the pushes always agree on when a supplier's order closes.
  A supplier, as config/main cutoffs keeps it: { id, name, days, dd, at, pre, lead }.
    days (5 Nov 2026, the head chef's supplier patterns): one line per delivery day, { d: delivery weekday (0 Sunday to
      6 Saturday), pre: days before the delivery the order closes (0 to 14), at: cut-off time in minutes after midnight
      (-1 to come) }. "Wednesday's order by Friday 16:00" is { d: 3, pre: 5, at: 960 }. This is what the book uses.
    dd, at, pre: the older shape, one rule for every delivery day. Saved too, so an older copy of the book still reminds:
      dd is the delivery days, at and pre the line that closes earliest before its delivery, so an older copy reminds
      early, never late. A record saved before 5 Nov 2026 has no days: its lines come from dd, pre and at.
    lead: minutes before the cut-off the reminder starts (240, 360 or 480; 0 all day on the cut-off day).
  One supplier closes once a day at most: lines that close on the same weekday are one order and one tick
  (cutdone/<day>_<id>), at the earliest of their times, "for Mon 9 and Wed 11 Nov". The page refuses two times.
*/
(function () {
  'use strict';
  var MAX = 20, MAX_PRE = 14, V = 2;
  var LEADS = [[240, '4 hours before'], [360, '6 hours before'], [480, '8 hours before'], [0, 'All day on the cut-off day']];
  var DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var DY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  /* The heads-up (5 Nov 2026): an order that closes 2 or more days before its delivery is shown the day before its
     cut-off (the Order list's Tomorrow, heads-up) and pushed at 15:00 that day, between services. HEADS_FOR is the
     push window: the job runs every 10 minutes, so an hour is six chances and few reads. */
  var HEADS = 900, HEADS_FOR = 60, HEADS_PRE = 2;
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'supplier'; }
  function int(n, lo, hi) { return typeof n === 'number' && n === Math.floor(n) && n >= lo && n <= hi; }
  // the weekday a line's order closes on
  function cutDow(l) { return ((l.d - l.pre) % 7 + 7) % 7; }
  // the line that closes earliest before its delivery (the most minutes ahead), for the older shape
  function earliest(days) {
    var best = null;
    days.forEach(function (l) { if (l.at >= 0 && (!best || l.pre * 1440 - l.at > best.pre * 1440 - best.at)) best = l; });
    return best;
  /* the cut-offs that fall on a weekday (0 Sunday), soonest first: { s: the supplier, at and t: minutes after midnight
     (callers move at to their own day; t stays), del and pre: the soonest delivery and its days before, dels: every
     delivery the order is for, soonest first }. Lines with no time yet are left out. */
  function on(list, dow) {
    var out = [];
    list.forEach(function (s) {
      var ls = lines(s).filter(function (l) { return l.at >= 0 && cutDow(l) === dow; }).sort(function (a, b) { return a.pre - b.pre; });
      if (!ls.length) return;
      var at = Math.min.apply(null, ls.map(function (l) { return l.at; }));
      out.push({ s: s, at: at, t: at, del: ls[0].d, pre: ls[0].pre, dels: ls.map(function (l) { return { d: l.d, pre: l.pre }; }) });
    });
    return out.sort(function (a, b) { return a.at - b.at || a.s.name.localeCompare(b.s.name); });
  }
  /* The heads-up for a cut-off c (from on()), in minutes from its day's midnight: 15:00 the day before (-540), when one
     of its deliveries is 2 or more days after the cut-off and the reminder itself does not start before then. Else null. */
  function headsAt(c) {
    var far = (c.dels || [{ pre: c.pre }]).some(function (x) { return x.pre >= HEADS_PRE; }), h = HEADS - 1440;
    return far && h < startAt(c.s, c.t) ? h : null;
  }
  /* The next time a line closes, from a day (YYYY-MM-DD), its weekday and the minutes after midnight now: { cut, del },
     both dates. A line with no time yet: null. */
  function next(l, day, dow, mins) {
    if (!(l.at >= 0)) return null;
    for (var k = 0; k < 8; k++) if ((dow + k) % 7 === cutDow(l) && (k > 0 || l.at > mins)) return { cut: shift(day, k), del: shift(day, k + l.pre) };
    return null;
  }
  // Two lines of one supplier that close on the same weekday at different times (the page refuses them): [a, b] or null.
  function clash(s) {
    var ls = lines(s).filter(function (l) { return l.at >= 0; });
    for (var i = 0; i < ls.length; i++) for (var j = i + 1; j < ls.length; j++) if (cutDow(ls[i]) === cutDow(ls[j]) && ls[i].at !== ls[j].at) return [ls[i], ls[j]];
    return null;
  }
```

## Head chef decisions touching access (CLAUDE.md)

Admin means the owner's verified Google identity plus this device's live head-chef PIN session. config/main is written only by admin (isAdmin()) except a sous chef's People edits. Operational reads and writes use the anonymous device identity. Every write goes through W(). Reads: 50,000 a day on the free plan; no new listeners or polling. Sheets and popups on a service page need the head chef's OK. Writing: no em dashes, Australian English, 24-hour time, plain short sentences. Anything not confirmed goes in [square brackets] as 'To come'. Times to the head chef are Queensland time.
# Holiday orders: proposal (round 1)

Requested 3 December 2026 by the owner, after a supplier email: "wouldn't it be nice to have a holiday delivery schedule and order cut-offs for the holiday seasons that comes up shortly before public holidays and asks the user of the app for those? So the supplier order reminders will be updated for a short period of time." Source commit `400899c`. Role-based analysis, not research with staff.

## The problem in the kitchen

Simon George (SGS) emailed on 3 December 2026. Closed Fri 25, Sat 26, Mon 28 Dec, Fri 1 Jan and Sun 3 Jan; normal deliveries from Mon 4 Jan. For the Leichhardt Hotel (code LEIHO) the "order by" days are Mon 21 Dec, Wed 23 Dec, Mon 28 Dec and Wed 30 Dec. "Orders are delivered the day after they're placed." (Mon 21 arrives Tue 22; Wed 23 arrives Thu 24; Mon 28 arrives Tue 29; Wed 30 arrives Thu 31.) The email gives no cut-off time. It also gives a table for nine other venues, which is not ours and is never read.

Today the book reminds on the supplier's usual weekdays and times (Order cut-offs: one line per delivery day, "Wed delivery, order by Fri 16:00"). Nothing in it knows about a holiday. A holiday period is a few weeks a year (Christmas and New Year, Easter, and others) where one or more suppliers change their days. If the head chef does not change anything the book keeps reminding on the wrong days, and a missed order means no stock over a closed weekend. Every supplier sends its own notice (email, flyer, text). The head chef reads them and has to remember to change the book.

Who has it: the head chef (and whoever may change cut-offs). How often: a few periods a year, several suppliers each. What people do today: change the weekly lines for the period and change them back after (nothing reminds them to change back), or ignore the book's reminders and keep the dates in their head.

## The change

1. **A holiday period, set per supplier.** From a date to a date, the supplier's usual lines are replaced by **dated orders**: "Order by Mon 21 Dec, 14:00, arrives Tue 22 Dec". The time starts as the supplier's usual time, shown and editable; the book never invents one. After the last day the usual lines come back by themselves.
2. **The book asks.** About 14 days before a public holiday (Queensland list, sourced) the person who can change cut-offs gets one quiet, dismissable question: "Christmas and New Year are coming. Do any suppliers deliver on different days?" with Add changes and Nothing changes. Not on staff phones, not on service pages for cooks.
3. **Everything that reads cut-offs follows**: the bar, the Supplier orders tick list, Home's Coming up, the 15:00 heads-up and the phone pushes. The shared ticks (`cutdone/<day>_<supplier id>`) are already keyed by date.

Not in scope: opening hours of our own kitchen, rostering, other venues' schedules, supplier prices, reading an email by machine.

## Touch points and cost

- `js/cutoffs.js` (the phones and the push job both run it): `on(list, dow)` and `next()` are weekday-only. A date-aware path is needed: for a given date, a supplier in a holiday period uses its dated orders, otherwise its weekly lines. One copy of the maths, so the bar and the pushes agree.
- Callers: `js/prep.js` around lines 3015 (Dashboard week), 8681 (Home's Coming up), 15614 (the bar and tick list), the Order cut-offs page near 16513, `scripts/cutoff-push.mjs` (`occ`).
- Stored data: no new read. `config/main` is already read by every phone and by the push job. A holiday period would be a new top-level field in `config/main` (or inside each supplier's cut-off record). Only the head chef's verified Google account writes it (`isAdmin()`).
- **Findings from reading the code (the Keeper must confirm on the emulator):**
  - `saveConfig` in `js/prep.js` (about line 5410) builds `config/main` field by field and does NOT spread what is stored. A field it does not list is dropped when it does `b.set(cfgDoc(), clean)` (a book that never had `nightCloseEnabled`) and kept when it does `b.update(cfgDoc(), clean)`. The `orderDay` field is kept by an explicit line (`clean.orderDay = S.config.orderDay`). A new field needs the same line, or an older copy's People save can drop it.
  - `js/cutoffs.js` `clean()` keeps only `{ id, name, days, dd, at, pre, lead }` per supplier, so a field inside each supplier's record is dropped by any older copy's `cutClean` on a People save.
  - `firestore.rules`, `config/main` `allow update` for `isAdmin()`: it checks `proofConfigKept()`, `capabilitiesKept()`, `platformKept()` and `nightCloseConfigOk()`; nothing in what was read restricts other keys. So a new field needs no rules change (to confirm on the emulator). A rules change would be needed only to let sous chefs write it.
- **Older copies of the book during the holiday.** An older copy keeps the usual weekdays (the saved `dd`, `at`, `pre` still describe the usual rule). During a holiday period it would remind on the wrong days: late for a holiday-only order day. The contract for the existing cut-off shape is "early, never late" (`docs/cutoff-options/brief.md`). Phones update by themselves, but publishing happens in windows (`docs/site-publishing.md`). Needs a decision.
- **Dates.** A small sourced Queensland public holiday list, from the Queensland Government page (https://www.qld.gov.au/recreation/travel/holidays/public, read 3 Dec 2026, "last updated 16 January 2026"): 2026 Christmas Eve Thu 24 Dec (6pm to midnight), Christmas Day Fri 25 Dec, Boxing Day Sat 26 Dec and Mon 28 Dec; 2027 New Year's Day Fri 1 Jan, Australia Day Tue 26 Jan, Good Friday Fri 26 Mar, Easter Sat 27 Mar, Sun 28 Mar, Mon 29 Mar, Anzac Day Mon 26 Apr, Labour Day Mon 3 May, King's Birthday Mon 4 Oct, Christmas Eve Fri 24 Dec, Christmas Day Sat 25 Dec and Mon 27 Dec, Boxing Day Sun 26 Dec and Tue 28 Dec. Show holidays differ by district: Rockhampton's own show day is on a separate Queensland page and is NOT in the list above. The celebration calendar (`js/seasonal/calendar.js`) says it is "not a substitute public-holiday calendar", so it is not reused as the trigger. The list needs a yearly review, like the celebration calendar.
- Tests: `tests/cutoff-patterns.test.js`, `tests/order-cutoffs.test.js`, `tests/cutoff-lead-days.test.js`, `tests/cutoff-push.test.js`, a node test for the date-aware maths (midnight and New Year boundaries), an old-copy test, `tests/read-budget.test.js` unchanged.
- Docs: this brief, the CLAUDE.md Suppliers row, `docs/session-map.md`, `docs/head-chef-decisions.md`, `docs/supplier-workspace.md` or `docs/cutoff-options/brief.md`, `README.md`.
- Phones: no new reads or listeners. Push job: no new reads (it already reads `config/main` every run).

## Constraints the request implies

- No times in the email. A dated order defaults to the supplier's usual cut-off time, shown and editable. A date typed wrongly is never guessed.
- Who enters it: the head chef (admin, as in Order cut-offs and the Change cut-offs link on Orders). Letting sous chefs enter it is a rules departure and the head chef's call.
- Where the question goes: off service pages and staff phones. The order-day brief settled this 5 of 5 (`docs/order-day-options/brief.md`: "keep it off the Order list, off staff phones and away from service").
- Chef first: the head chef already changes cut-offs from Orders (`js/prep.js` `cutChangeHTML`), so holiday entry starts there. Plain words only. A pasted or uploaded supplier email would fit "upload what they already have", but "never guess" means any reading of it needs a review before Save.
- The usual lines come back automatically after the period. Nothing for the chef to undo.

## Chef first

- **Fix where you see it:** the head chef sees the cut-off on Orders and can change it there ("Change cut-offs"). A holiday change should be one tap from the same place, in their role, not a trip into the admin panel.
- **Plain words:** "Holiday orders", "Order by", "Arrives", "Back to normal on Mon 4 Jan". No supplier codes, no "override".

## Design-reference principles to test

Flighty (what matters now and next, real dates, a clear deadline; no stale status), Things 3 (today's work distinct from upcoming; occasional detail tucked away), Todoist (quick adding with visible, editable defaults), Headspace (calm, one name for each thing). Duolingo: the answer after a tap must be immediate and true. Linear and Airbnb: not clearly relevant.

## Baseline

Baseline screenshots (the cut-offs as built on 5 Nov 2026, from the click-test stand-in, not retaken at `400899c`): `docs/cutoff-options/previews/built-orders-390.png` (Order list, 390 px), `docs/cutoff-options/previews/built-settings-390.png` and `built-settings-1280.png` (Order cut-offs page), `docs/order-day-options/previews/base-home-head-390.png` (head chef Home), `docs/order-day-options/previews/today-todo-sous-390.png` (Chef to-do). The Order list shows today's cut-offs in a fold ("Supplier cut-offs") and a "Tomorrow, heads-up" line the day before a long-lead cut-off. A tick is 1 tap. Not retaken: 768 px and 1920 x 1080 baselines, so those widths are Not evidenced until the designs are drawn.
