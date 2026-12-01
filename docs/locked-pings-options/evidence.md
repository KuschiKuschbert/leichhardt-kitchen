# Evidence packet: pings for everyone on a locked kitchen screen

Source commit: 2c7a142 (main, 1 Dec 2026). Every excerpt below is copied from the named file and heading. Screenshots are in `docs/locked-pings-options/shots/` (Implemented app, test stand-in `tests/fake/`, synthetic data, shared device, 14:00 Queensland, default text size).

## Service council: current design contracts, design references, try to break it, where it goes
From `.claude/skills/service-council/SKILL.md`.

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

The service rules, current feature contracts and the head chef's later choices take priority over the research and its early recommendations. Keep the book's approved colours, notebook style, handwritten line words and functionality. Use existing [design patterns](../../../docs/design-patterns.md), [action feedback](../../../docs/action-feedback.md) and [loading and motion](../../../docs/loading-motion.md). Approved celebrations, Saved/New stamps and useful motion remain; motion must respect reduced motion and never delay an action or shift a live list. Keep current access, draft recovery and read-budget rules.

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

Head chef, 26 November 2026 (`docs/head-chef-decisions.md`). Changes were being reworked after a bit of use: too loud, too crowded, or in the wrong place (a line where a sheet was needed, a sheet where a line would do). The council now has a UX and interaction designer for this, and every change people will see answers these questions. The rule is [Where it goes, and how loud it is](../../../docs/design-patterns.md#where-it-goes-and-how-loud-it-is); the real cases it comes from are in [design misses](../../../docs/design-misses.md). A quick check answers them itself; round 2 gets them from the design frame and the UX designer.

| Question | What the council checks |
| --- | --- |
| Placement | For each new piece: inline, fold, sheet or modal, or its own page? Why that one, and not the one above or below it? A sheet or pop-up on a service page is a request for the head chef's OK (service rule 2): say so in the recommendation. |
| Loudness | What is the loudest thing on the screen, and what does missing it cost: a mistake, a deadline, or nothing? Loud has to earn its place by that cost. Too quiet is a miss as much as too loud. |
| Crowding | Is any fact shown twice? Does an empty or rarely used piece take room on the everyday path? What does the opening screen of a 390 px phone show on the busiest day (a long list, a band, a due cut-off)? |
| Devices | A phone (390 px, personal), the kitchen tablet (768 px), the five section screens (21 to 24 inch, touch, one in every section, everyone's main work screen all shift, read from the bench; 1920 x 1080 at 100 %, touch and a mouse, read 26 Nov 2026), the front of house screen for Functions (1920 x 1080), and for admin the head chef's computer (1920 x 1080, mouse) and a laptop (1280 px), as in [device coverage](../../../docs/device-coverage.md): is it the same flow, with the room used to show more, not to move a main job? Can the section screen be read from where the cook stands? Which widths were measured, as Preview or Implemented app? |
| Fiftieth use | The first use is not the test. After a week of service, what gets in the way: an extra tap, a prompt, a band that never clears, a loud thing that is usually nothing? |

Judge from the evidence. This is role-based analysis, not research with staff: say so, and do not claim a feel the council did not see in the implemented app.


## Where it goes, and how loud it is (docs/design-patterns.md)

**Head chef, 26 November 2026.** Several changes were reworked after a bit of use: too loud, too crowded, or in the wrong place ([the cases](design-misses.md)). This adds no class and no colour. It says which existing piece to reach for, and the service council answers it for every change people will see (`.claude/skills/service-council/SKILL.md`, Where it goes).

- **Inline is the start.** The main job of a work page is on the page, one tap from its tab (service rule 1). A new piece goes inline first and moves only for a reason below.
- **A fold** (`.tm-fold`, `.o-cut-fold`): detail a cook wants sometimes, not at every glance. The closed line still says what is inside and anything that needs action. Never fold what stops a mistake. A card that already holds the whole thing has no second copy behind a fold (On today, 10 Nov 2026).
- **A bottom sheet, a centred modal from 768 px** (`.nt-wrap`, `ModalFrame()`, `.ux-picker`): a side task with its own choices, or a form, that the cook finishes or cancels and then lands on the same list; or a long list of choices. On a service page a new sheet or pop-up needs the head chef's OK (service rule 2) and does not open over a list unless it stops a mistake (rule 3). A council recommendation for one is that request.
- **Its own page** (a route in CLAUDE.md, Routes): a task with more state than one screen holds, that a person leaves and comes back to, that needs Back and a link, or that is admin work.
- **Loud is for a consequence.** The loudest thing on a screen is what costs a mistake or a missed deadline if it is missed (the amber Too few band, a due cut-off). Everything else is quiet paper and words, while approved celebrations, the mascot, Saved and New stamps, brand orange and the colour contracts keep their own rules. Red stays for a failed Save. Too quiet is a miss as well: the Too few warning was made louder on 16 Nov 2026. Colour meanings stay in [colour-coding.md](colour-coding.md) and [surface-colours.md](surface-colours.md).
- **Say it once.** A fact appears once on a card. A board with nothing on it hides (the empty current-break board). A choice most days never need is off the everyday path (a hidden shift).
- **Check the opening screen on the busiest day** at 390 px: a long list, the functions strip, a due cut-off. If the work is pushed down to one line, slim the band, not the work (Prep, 19 Nov 2026).
- **Devices.** A phone (390 px, personal), the kitchen tablet (768 px), the five section screens (21 to 24 inch, touch, one in every section, everyone's main work screen all shift, read from the bench; owner 11 Nov and head chef 26 Nov 2026), a front of house screen for Functions (1920 x 1080), and for admin the head chef's computer (1920 x 1080, mouse) and a laptop (1280 px). The phone is the design width, but the section screens are where most service work is read. They are 1920 x 1080 at 100 % with touch and a mouse (read 26 Nov 2026), and the page stops at 1240 px, so about 340 px each side is empty there ([device coverage](device-coverage.md)). From 768 px a sheet is a centred modal, and a wider screen uses its room to show more at once (the Search and Show chips share a row from 1100 px), never to move a main job. A wide screen is not a mouse: mouse-only behaviour stays behind `(hover: hover) and (pointer: fine)`. Measure service pages at 390 px, 768 px and 1920 x 1080 with touch, Functions at 1920 x 1080, and admin pages at 1280 px and 1920 x 1080.


## Design misses (docs/design-misses.md, whole file)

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

## Surface colours, selected design (docs/surface-colours.md)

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


## Operational colour meanings (docs/colour-coding.md, Shared meanings)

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


## Action feedback, the rule (docs/action-feedback.md)

1. **Answer in the tap's own frame.** Something changes before the server is asked. A list line (add, tick, remove on Prep, Orders, Wastage, Transfers) shows at once with its slip, as since 4 Nov 2026; while the write waits, the line says Not sent and the floating band says Not sent yet. A form's Save button says Saving... at its own width (`svButton()`) and shows Saved, Sent or a green tick only once the write resolved: an answer from the cache, or a listener hearing this phone's own pending write, is not Saved (CLAUDE.md, Changes that went wrong before).
2. **Confirm where the eye is, in words.** Words say what changed and where: "Added Slice tomatoes to Sauce", "Saved 14:02. The sous chefs see the new cut-offs now.", "Undone: Slice tomatoes". Never "Added", "Done" or "Saved" alone when the thing has a name. A confirmation is never only a small grey line, never only at the top of a page whose button is lower down, and never behind an open sheet.
   - **A form's Save, Publish, Record or Send button** uses `svButton()` with `svStart()`, `svDone()` and `svFail()` (`js/prep.js`): Saved with a tick for 1.2 s once the write resolved, one waiting line after 4 s, Try again with a red line that stays. Lazy pages that cannot reach it keep their own button but follow the same four states, words and classes (`saveBtnHTML()` in `js/manage.js`).
   - **A button that changes while someone types** is changed in place with `btnPatch()` (`js/prep.js`, also `LK_PREP.btnPatch`), never replaced: leaving a box by tapping the button fires change between finger down and finger up, and a new element there loses the tap.
   - **An add, tick, remove or change on a list line** uses the docket slip (`toast()`), with Undo where the change can be undone.
3. **Clear the old words.** Once Saved shows, anything that belonged to the unsaved form goes or turns off: Undo unsaved changes, "Save to make the change", a Tap again still armed.
4. **Then leave the person where they are, with a stamp on what changed.** Chosen by the head chef on 5 November 2026 (the mix of A and C in [the options brief](action-feedback-options/brief.md)). Nothing scrolls by itself. What was saved wears a small green stamp, "Saved 14:02" (`.lk-stamp` in `css/app.css`), on the card or bar that changed and beside the Save button, until the page is left or it changes again. An add sheet stays ready for the next line and lists what it added ("Added just now", the last two, each with Undo); after Close the slip names the last line. Lines this phone just added wear "New 14:02" for 2 minutes.
5. **A failure stays and keeps the work.** Red, read out at once (`errMsg()`, `toast(..., 'bad')`, `role="alert"`), until the next try, an edit or OK. Never on a timer. Typed text goes back in its box (`failed(e, restore)`). A failed save takes its Undo with it (`dropUndo()`).
   - If today's Prep tick on a personal device fails for lack of connection, **Not saved. Tap the box to retry.** stays in that line through other actions. Its existing box retries in one tap and the line stays in place while it waits. The slip names the tick once the retry is accepted. The notice is kept in the tab for that session and kitchen day. Shared-device worker selection and permission refusals keep their existing flows.
   - On a phone the older Undo button wraps its named label if needed. It keeps its own tap target and the same action and lifetime.
6. **Undo says Undone.** An Undo on the slip says "Undone: ..." with what it undid, unless what it ran says so itself ("Put back Milk on the order list", "Unticked Laksa. It is open again."). Untick, un-order and Put back name the line. A slip names the line through `slipName()` (cut after 40 letters, so the section always shows).
7. **A tap that cannot act says why.** An empty Add puts the cursor in the box and says what is missing; Refresh says when it last read ("Up to date, read 14:02") or why it could not.
8. **Colour carries meaning, never alone.** Orange is the accent, urgent, rolled and the counts; green (`--done-ink`) is saved and done; red is a failure. A switched-off button looks off (faint words, light edge), so it is never mistaken for one still waiting. Stamps are words in a box, never a fill. Reduce motion removes fades and slides, never the words.


## Loading and motion, behaviour (docs/loading-motion.md)

- The initial HTML names the book and the wait before the deferred app scripts run.
- Active waits trace only a detail of the matching native icon, on a 1.8 second cycle with a rest. The base drawing stays visible. A prep checkmark never suggests an unconfirmed completion.
- First list loads use decorative handwritten placeholder rows in the existing notebook. They are hidden from assistive technology. Loaded recipes remain usable during their existing background check; its status changes without replacing the search field or results. Very short recipe checks do not flash a message.
- Lazy editors, reports, access checks and update checks name the actual work. Offline and failure messages remain actionable and static.
- Busy save buttons keep a stable minimum width and touch height. Existing pending flags prevent repeat submission. A confirmed check is shown only in existing success branches after the write resolves. Drafts and queued-write warnings keep their existing meaning.
- Guide preparation counts completed pages. Guide saving counts acknowledged page writes, any old-page cleanup and the final guide record. It cannot reach completion while the final record is still pending. Unknown totals show a named wait without a percentage.
- Landing dockets have one small entrance per page session. Reduced motion removes tracing, entrances and progress transitions. A known browser offline event immediately stops active decorative traces, without triggering reads or retries. Pending operations keep their busy markup even when drawn offline, so the same icon resumes on reconnection (4 Nov 2026, replaces #462). Settled errors and offline results remain still.


## The screens (docs/device-coverage.md)

| Screen | What we know | Size used in checks |
| --- | --- | --- |
| Phones | Personal, one person each. The design width. | 390 x 844, touch |
| The kitchen tablet | Kitchen Book OS with a Back and Home pill ([app-launch.md](app-launch.md)). | 768 x 1024, touch |
| Five section screens | 21 to 24 inch, one in every section, all staff use them for the work all shift (owner, 11 Nov 2026). Touch (head chef, 26 Nov 2026). "The section screen can be read from where the cook stands nice and clean" (head chef, 26 Nov 2026). | **1920 x 1080 at 100 %**, read from the Screens row (26 Nov 2026): 1920 x 1080 pixels, the book's window 1920 x 1008 as the installed app, touch and a mouse. |
| Front of house screen for functions | "I believe it's a 24inch aio screen" (head chef, 26 Nov 2026), then "so does the function foh scree[n]" run on 1920x1080. | **1920 x 1080** (head chef, 26 Nov 2026). Touch and which pages it shows: to confirm. |
| The head chef's computer, and a laptop | Admin work. The head chef's own device read 1920 x 1080 at 100 %, a mouse, the book's window 1920 x 929 (26 Nov 2026). | 1920 x 1080 and 1280 x 900, mouse |

The book's page stops at 1240 px, so a 1920 px screen has about 340 px empty each side ([mascot study](mascot-desktop-options/brief.md)). Every section screen is exactly that.

**Touch and mouse.** Every shared screen in the list reads touch and a mouse. The list says whether a mouse is there, not which input the screen treats as its main one (saved as `ptr`, not shown). The book's mouse-only parts follow the main input, `(hover: hover) and (pointer: fine)`, so a section screen with the mouse as its main input gets them. Step 1 tests a 1920 x 1080 screen both ways, so the answer is covered either way.


## Feature contracts for this proposal

### Head chef decisions on pings (docs/head-chef-decisions-2026-10.md)
- **24 Oct 2026.** A shift ping is on screen for 30 minutes from when it pops up, then gone for everyone: off the sheet, out of the bell, no dot. Safety and Allergen alert pings too, no exceptions, and no erase button. Close no longer brings the sheet back after 15 minutes: nothing pops up twice. The head chef also picked design B of the declutter review (the Now line at the bottom of a phone, thumb buttons, the chef hat menu from the bottom), which comes in later pull requests. See Shift pings.
- **23 Oct 2026.** Shift pings and meeting minutes flow like the chef hat menu: one calm place, and the book stays out of the way during service. Once a day, when each person starts their shift (their PIN, or the first open of the day), one sheet comes up after the section pick: today's pings with Got it, then the minutes they still have to sign. The 10:30 call, a ping's own time and a ping saved for today still pop up as before (pings only). The bell is in the top bar every day, with a dot for an unread ping or minutes to sign. The minutes card is off the prep list; the landing page has a slim row only once minutes are 3 days unsigned. Got it counts for each person on a shared tablet. Chefs get the pings like everyone (head chef, 23 Oct 2026: "Sous chef should see the pings too"); only a ping just saved does not pop straight back up at the person who saved it. The section pick, the pings sheet and the head chef's mail nudge come one at a time, and the mail nudge never opens over a recipe or the service view. See Shift pings.
- **22 Oct 2026.** A shift ping can be set to pop up at a time of day (or at 10:30 as before), on every phone, with no extra reads; a ping saved for today reaches the other phones at once.
- **20 Oct 2026.** Only the head chef and sous chefs write shift pings; there is no Pings tick for other staff.

### Ping sound, what staff hear and known limits (docs/ping-sound.md)
## What staff hear

When the pings sheet pops up by itself with a new ping, the phone or tablet plays the kitchen's ping sound once. That is:

- the start of a shift, when the sheet comes up with an unread ping (straight after the PIN, or the first open of the day);
- a ping popping up at 10:30, at its own time, or as soon as a ping for today is saved on another phone.

Nothing plays when the sheet is opened from the bell, when it only shows minutes to sign, or after Got it or Close (those pings never pop up again by themselves, so they never ring again). On a shared tablet, someone signed in only to tick gets only Safety, Allergen alert and Off today pings popping up, so only those ring there. The sound follows the pop-up, so every existing rule about when a ping pops up (one sheet at a time, not while typing, not over Who are you?) also decides when it rings.

**Preview the popup** in the ping editor plays the sound too, so the head chef and sous chefs hear what staff hear.

Known limits, by design of the browsers:

- A phone nobody has touched since the book opened (say a tablet that reloaded itself at 04:00 and was not touched before 10:30) pops the sheet up silently. Chrome may allow the sound anyway where the book is installed as an app.
- A phone with its screen off, or the book in the background, does not ring: the sheet waits for the book to be on screen, as before. Ringing a locked phone would need push notifications for pings, which the book does not send.
- A phone on silent or with its volume down stays quiet.


### Individual pings, private data and reads (docs/ping-recipients.md)

Everyone pings remain under kitchens/<PIN>/notes. Individual pings live under kitchens/<PIN>/directnotes with the same fields plus `to`, the recipient's staff id. Their text never enters the Everyone collection. Client ids use an internal direct/ prefix so general and individual records cannot collide. Firestore checks the recipient's personal session; unauthenticated, expired, removed, functions-only and other staff sessions cannot read individual messages. The verified owner and current chefs retain management access. Recipient, author and creation time are immutable after creation. The verified owner can copy historical recipients and authors during a kitchen-PIN move.

Each individual ping has its own seen subcollection. A recipient writes only their own immutable receipt. Chefs can inspect these receipts. Verified-owner backup/PIN migration may preserve existing receipts; other staff cannot mark another person's ping read.

Loading current pings uses the existing Everyone query plus one server query for individual pings. Staff queries include `to == their staff id` and `until >= today`; chef queries include the date bound. No per-person loops, polling or extra listeners. The existing daily/30-minute refresh schedule and config stamp are reused. Individual reads need a connection and have a six-second timeout; failure is shown explicitly and never described as an empty inbox. After a failed individual read, the individual pings already read for the same person in this tab stay on screen with the warning, and the pings are read again after 5 minutes or once the phone is back online (28 Oct 2026). With neither kind read yet, the bell says the pings could not be checked, not that there are none. Personal text is held in the existing memory-only Firestore client and runtime state, never a persistent ping cache. Sign-out clears current pings, history and editor state. Access epochs discard late replies after a handover.

Past pings use two date-bounded queries when a chef asks, with the existing 30-record paging control. Manual and encrypted nightly backups include directnotes and directnotesSeen. The kitchen-PIN move copies both.


### Private kitchen access, access contract and data boundaries (docs/private-kitchen-access.md)

- Signed out: current recipes and their plating drawings only. The kitchen PIN opens the minimal name picker; a personal PIN opens operational data. Anonymous Firebase authentication is not a personal login.
- Staff: existing prep, orders, wastage, transfer, guide, published minute, ping-reading and kitchen-mail permissions after login. Existing restrictions on historical records remain.
- Functions coordinator (`fnc`, canonical `fnOnlyIds`): public recipes, function management/service information and today's delivery temperature records. No operational lists, staff administration, supplier data or kitchen mail. The separate Functions tick (`fnIds`) still controls booking writes.
- Head chef and sous chef: recipe and drawing management. Supplier catalogue editing remains head-chef/admin only.
- Head chef / Sous chef panel (`#/chef`, chosen 8 November 2026): the current personal PIN session must match canonical `headId` or `sousIds`. Its rooms share the admin shell and expose existing chef work under its existing checks. An editable role label, typed email or remembered Google does not grant panel access.
- Section prep standards (8 November 2026): kitchen readers can view the catalogue; only the canonical head chef or verified matching owner session can create, revise, archive or restore it. Sous panel access grants reference access, not editing. See [prep standards](prep-standards.md).
- Admin: verified owner Google identity plus that device's current head-chef PIN session and matching device grant. Remembered Google alone never opens private operations. See [device sessions](device-sessions.md). At a second venue (19 Nov 2026, [venues](venues.md)) also the platform owner: his verified Google identity plus that device's PIN session of his own profile there (`PLATFORM_ID`) and a matching grant. The venue's admin cannot change, lock out or reset that profile. At Leichhardt the owner is the platform owner and nothing changes.
- Personal devices keep Google remembered, have no idle logout and lock kitchen access at 04:00 Queensland time for a daily PIN unlock. Shared screens clear this device's Google and PIN on the 10-minute idle lock and at 04:00. Voluntary handover clears private work, waits for unsent writes and never transfers the previous person's authority. Scheduled locks preserve the same person's unfinished work behind the PIN screen.


`login/roster` is the minimal sign-in bootstrap document: names, role/permission ids and active membership, with no kitchen settings, contact details, PIN hashes or operational records. It is readable by an authenticated Firebase client that knows the kitchen path. Only the admin, or a sous chef's matching staff-list batch with unchanged canonical permission ids, may update it.

`config/rosterLinks` (14 Nov 2026, `docs/roster-import-options/brief.md`) holds the head chef's roster name links: a name on the Humanforce roster and the id of the person in the book it is (a nickname). Only the admin (`isAdmin()`) may get, write or delete it; no kitchen device, sous chef or staff session reads it, and it cannot be listed. At most 80 links; only `links`, `upd` and `by`.

All operational reads require a valid personal session (or admin). `fnOnlyIds` is admin-controlled and excludes functions-only accounts from other kitchen reads and writes. Delivery receipts are the explicit all-login exception; they do not grant access to config, orders or supplier catalogues. Function-generated prep/order updates remain possible only for their own function in the same booking revision batch; the coordinator cannot read or edit unrelated lists. History subcollections are explicitly protected.

### Device sessions, what the team sees (docs/device-sessions.md)

Every browser or installed app without a version 2 device choice asks how it is used when the new version opens. Existing shared-device settings do not silently answer the new question. The same warm-paper dialog becomes a bottom sheet on a phone. Choosing a device type does not grant access or a role. Recipes remain public. **View recipes for now**, Escape or Back closes the question until the person signs in, taps **Choose device**, forgets the device in Settings or opens the book again; the kitchen settings or the clock arriving later never bring it back on its own (4 Nov 2026).

- **My own device:** remembered for this browser or installed app and bound to the first person who successfully enters their PIN. No idle logout, including personal computers. Kitchen access locks at 04:00 Queensland time. The same person's PIN unlocks the new day. Their Google identity remains remembered, so the head chef does not need to repeat Google login every morning or after an update.
- **Shared kitchen screen:** any authorised staff member may enter their own PIN. A 10-minute idle lock and the 04:00 boundary clear this device's PIN and Google login. Other devices keep their own independent sessions.

Settings shows the saved choice. An unlocked personal device's own person can change or forget it. Changing a shared screen requires the head chef. Unsent work blocks either action; actual unsaved work has an explicit discard confirmation. A handover clears the previous person's private work and Google identity. Clearing browser site data also forgets the choice. A browser and its installed app may have separate storage depending on the platform, so each storage profile asks once.

A shared kitchen screen can also be given one kitchen section (26 November 2026): **This screen's section** in Settings, kept in the same device record as `sec`, changed by the head chef only. It orders the Cleaning page for cooks on that screen and nothing else: it grants no access, changes nobody's own section, signs nobody out and costs no read. Forgetting the device or changing its type forgets it. [The contract](cleaning-schedule.md#this-screens-section-26-november-2026-step-3).

Wall board is available to every account already authorised for Prep on both device types (8 November 2026). Its saved browser view preference changes the layout. The selected device type continues to govern locking, identity and prep attribution.

[Phone setup](device-sessions/choice-phone.png) and [desktop setup](device-sessions/choice-desktop.png) show the existing book typography and responsive dialog.


### The current ping code (js/prep.js, source review)

- `todaysNotes()`: returns [] without `kitchenAccess()`; keeps a ping only while `mins >= f && mins < f + NOTE_LIFE` (30).
- `loadNotes()`: one `getDocs` on `notes where until >= today` plus one server query on `directnotes`; needs `kitchenAccess()` and the full config. Read again at 10:30, after 30 minutes away, and when `config/main.pastEdit.n` says a ping for today was saved. No listener.
- `noteMaybePop()`: needs `kitchenAccess()`; returns while a name is picked but not signed in, or while Who are you? is up (`namesUp()`). The start-of-shift sheet opens once per person per day (`lk.board.<id>`).
- `noteOpen(pv, why)`: the sheet `.nt-wrap` (bottom sheet on a phone, centred modal from 768 px), Got it and Close, plays the sound (`noteChime()`) for start and due.
- `privacyLock(reason)`: on a shared screen deletes the session document and Google; calls `noteClose('shut')`. Idle lock after 10 minutes from the last touch, checked every 15 seconds.
- Got it is kept per person on the device (`lk.note.seen.<id>`) and writes a receipt `notes/<id>/seen/<day>_<id>`.

### Screenshots (Implemented app, test stand-in, 1 Dec 2026)

- `shots/today-signed-in-ping-768.png`: the ping sheet today, signed in on the tablet (centred modal at 768 px).
- `shots/today-locked-prep-{390,768,1920}.png`: the shared tablet after the idle lock on Prep: the last person's PIN card, no ping, though a ping for everyone is on now.
- `shots/today-who-{390,768,1920}.png`: after Not me: Who are you?, no ping.
- `shots/today-locked-home-{390,768,1920}.png`: the shared tablet after the idle lock on Home: the signed-out Home, no ping.
