---
name: service-council
description: The Kitchen Book's critical council for major decisions. Use before building a new page, tab, button, setting, sheet or workflow, before changing how a service task is done (Prep, Orders, Wastage, Transfers, the recipe card on the line), before removing or merging a feature, and for every design choice. Round 1 asks whether it is needed and adds real value while keeping the book quick to read with few taps in a busy service; round 2 draws the requested designs (three by default) and recommends one or a mix. Not for bug fixes, tests, docs or CI.
---

# Service council

Head chef decision, 5 November 2026 (`docs/head-chef-decisions.md`). The council advises and the head chef decides. Before building anything major, show the head chef the council's verdict in plain words. Before building a design, show the requested designs (three by default) and the recommendation. This is not the recipe council (`kitchen-council`), and a whole-app audit uses `docs/whole-app-audit.md` section 5 instead.

## When it runs

| The change | What runs |
| --- | --- |
| **Major:** a new page, tab, bar button, setting, sheet, pop-up or workflow; a change to how a service task is done; removing or merging a feature; anything the head chef must choose | Round 1. Then round 2 if the verdict is Build or Build smaller and people will see the change |
| **Small:** a change on an existing page that adds no tab, bar button, pop-up or step | Quick check: the session reads the current design contracts below, answers the round 1 questions itself, answers the Chef first and What it records, and what it replaces questions below, applies the relevant design references and failure scenarios, answers the Where it goes questions below, measures taps and lines, and writes the Council section. No extra agents |
| **None:** a bug fix, test fix, docs, CI, a rules change with no new screen | `Verdict: Not needed (bug fix)` in the pull request, with the reason in brackets |

When unsure, it is major. Run each round once per decision, not once per push. Reuse round 1 if the proposal has not changed.

## The service rules

Every proposal and every design is checked against these (head chef, 5 November 2026; also in `CLAUDE.md`):

1. The main job of each work page (add a line, tick a line, find a recipe) is one tap from its tab.
2. No new tab, top bar or tab bar button, or pop-up on a service page without the head chef's OK.
3. Nothing appears over a list during service unless it stops a mistake.
4. A change that adds taps or takes away visible lines says why it is worth it.

Count, do not guess: the taps for the main task, and the list lines visible on a 390 px phone, before and after. Measure them in the click-test stand-in (`tests/`, `tests/fake/`) or a preview, and say how.

## Current design contracts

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

## What it records, and what it replaces

Owner, 14 December 2026 (open item 21, from the whole-app check of 13 December: the book tracked things nobody saw, and renames left old names behind). Every round and every quick check answers these two as well, beside Chef first. Give them to every reviewer.

| Question | What the council checks |
| --- | --- |
| What does this record, and where does a chef see it? | Every new saved field, count or log is read somewhere a person looks: name the page, row or report. A record nobody sees is cut, or the design says where it will show and when. |
| What does this replace, and is every old name changed? | Name what the change makes dead or replaces: a page, a button, a word, a field, a file. Every old name on screen, in the notes, the tests and the code is changed in the same pull request, or listed in `docs/open-work.md` with when it goes. |

## Round 1: should we build it?

1. **Write the proposal first, no code.** One page: the problem in the kitchen, who has it, how often, what people do today, the change, and its cost (reads, files, tests, risk). Prepare the current-contract evidence packet above. Answer the Chef first and What it records, and what it replaces questions. Name the relevant design-reference principles and the benefit to test, or why none apply. Add screenshots of today's page at 390 px, 768 px and 1920 x 1080 for a service page (1280 px for admin pages and anything else used on a laptop).
2. **Run the five reviewers at the same time**: five Agent calls in one message, fresh agents, not forks. Name the model on each call: `opus` for every reviewer, the skeptic and the keeper of the book included (`docs/keeping-usage-down.md`, The right model for the job). Give each the proposal, the same evidence packet, the service rules and its brief from [reviewers.md](reviewers.md). Do not give them your own opinion or the answer you hope for.
3. **Reconcile.** The verdict is what most reviewers say. Record any disagreement in one line each and carry the leading Break-it findings into the brief and verification plan. Never invent agreement.

| Verdict | Meaning |
| --- | --- |
| **Build** | Worth it as proposed |
| **Build smaller** | Worth it with less: say exactly what to cut |
| **Don't build** | Not worth it: say what to do instead (often nothing) |
| **Your call** | A real trade-off only the head chef can weigh: name it in one line |

## Round 2: designs (three by default)

Only after Build or Build smaller, for a change people will see. Three designs by default; use the head chef's requested number when specified.

0. **Design frame first** (head chef, 26 November 2026): one fresh `opus` agent, the UI and UX designer, before anything is drawn. Give it the proposal, the round 1 verdict, the evidence packet and its frame brief from [reviewers.md](reviewers.md). It returns a frame, not a design: what must stay visible; the loudness budget (the one thing allowed to be loud and what missing it costs); one line per device; and for each piece up to three candidate placements (inline, fold, sheet or page) with their trade-offs and whether each needs the head chef's OK. A single layout is not a frame, because it would make A, B and C the same. Keep the frame in the brief. Skip it when the quick check runs.
1. **Draw three structurally different, credible designs A, B and C** unless the head chef asks for another number. Take different placements from the frame wherever its trade-off is real. The default directions are one that changes the least, one that rethinks the flow, and one that removes the most friction. Each pair must differ in at least two meaningful ways: layout, information hierarchy, task sequence, navigation or interaction/disclosure. Name each design's central idea and walk through the same main task. Colour, font, spacing or corner changes alone do not count. Keep the approved visual system and required capabilities; do not make a weak option just to favour another. If constraints prevent credible alternatives, state the limitation rather than relabelling cosmetic variants. Build previews under `docs/<name>-options/`, never on the live book. Screenshots at 390 px, 768 px and 1920 x 1080 for service pages, 1280 px for admin pages and anything else used on a laptop.
2. **Write the brief** in `docs/<name>-options/brief.md` (its pictures at most 400 KB each and 10 MB a pull request: take them at `deviceScaleFactor` 1 and save them in 256 colours, [Study pictures](../../../docs/site-publishing.md#study-pictures-14-dec-2026)): for each design, its pros and cons, and a table with the taps for the main task, lines visible at 390 px, navigation levels, build size (pull requests), relearning, new reads or rules, and risk. Compare the same task, roles, representative synthetic data, long content, viewports and relevant states. State omissions and capability trade-offs explicitly. Add a short differences table showing how A, B and C differ structurally. Include Contract fit, the reference-principle comparison and their evidence as described above.
3. **Score all designs with the same council plus two designers: the kitchen screen designer and the UI and UX designer** (seven fresh agents, briefs in [reviewers.md](reviewers.md), the same models as round 1 and `opus` for both designers). The UI and UX designer who scores is a different agent from the one who wrote the frame, and checks each design against the frame and the Where it goes questions. Each sees every design, the same current-contract evidence packet, the frame and the service rules, not your favourite. Explain how contract fit, the relevant principles and evidence affect the ranking. If using numeric scores, state the scale and reproduce the reviewers' scores without inventing missing ones.
4. **Explicitly consider a mix of all three**, using the process below. Every reviewer names useful or rejected parts from A, B and C, ties them to the relevant seven-app principles, and says whether a blend could beat their preferred single design. The lead reconciles these independent answers after the original rankings.
5. **Make one clear recommendation**, a named design or an exact mix. Lead with "Recommend B" or "Recommend B's main flow + A's quick entry + C's detail view", then explain why it beats the alternatives, which app principles help and the main downside. State the disposition of leading Break-it findings, unresolved contract failures, evidence gaps, disagreement and any proposed departure needing the head chef's choice. Do not leave the head chef with an unranked menu or only "your call". The head chef still chooses. Record the choice at the top of `docs/head-chef-decisions.md` and in the brief's "chosen" section, then build it in small steps.

### Compare a mix

For three options, assess **A + B + C** explicitly even if the final recommendation is one design or a two-way mix. With another requested count, consider contributions from every option. Record a compact table: source design and part, take or reject with reason, useful app principle, kitchen benefit, interaction conflict or extra cost, and evidence. Do not force a contribution from every design if it creates clutter, duplicate controls, incompatible save steps or extra taps. Explain why a pure or two-way option beats the all-three blend when that is the conclusion.

A recommended mix needs **one coherent combined preview** before the head chef chooses. Keep the original designs and their rankings beside it. Measure the mix's own taps, visible lines and affected states; apply the same contract and reference checks, including colour rules. Do not average or copy component scores, claim inherited agreement, or call a montage a tested workflow. Mark missing evidence Not evidenced.

Label the combined proposal's review status. A lead synthesis is not automatically a council-endorsed design. If the blend introduces a flow or risk not covered by the original reviews, get a focused follow-up from the relevant existing reviewers on the combined preview and evidence. Record their actual findings and remaining disagreement. This completes round 2; it does not add a new full council round or rerun round 1.

## What the head chef sees

In the pull request, a Council section:

```
## Council
Verdict: Build smaller (4 of 5)
Taps to add a prep line: 3 before, 2 after. Lines on a 390 px phone: 11 before, 11 after.
Chef first: a wrong line is changed from its own ⋯, no admin trip; no technical words on screen.
Where it goes: inline on Prep, no new sheet. Loudest thing: the Urgent tag (a missed line costs a late dish). Widths checked: 390, 768 and 1920 x 1080, Implemented app.
Skeptic disagreed: the ⋯ sheet already shows who wrote the line.
Reference fit: Things keeps today's work visible; drag-only ordering rejected for wet hands. Evidence and comparison in the brief.
Contract fit: sources, colour/state checks, evidence and unresolved items in the brief.
Break-it findings: leading failure scenarios, evidence, repairs and unresolved checks in the brief; security detail stays private.
Recommendation: one named design or an exact mix, why it wins and its main downside.
Mix considered: A + B + C contributions, rejected parts and combined-preview review status in the brief.
Brief: docs/<name>-options/brief.md (design B chosen, 5 Nov 2026)
```

Or `Verdict: Not needed (bug fix)`. The **Council check** (`.github/workflows/council-check.yml`, `scripts/council-check.mjs`) turns red on a ready pull request that changes the app without a `Verdict:` line. It is not a required check and never stops a merge.

In the chat, before building: the verdict, reason and relevant evidence, including taps and lines before and after. When round 2 runs, also show the three distinct designs (or requested count), the clear recommendation, the all-three mix conclusion (or all supplied options), and the question for the head chef. Show the combined preview when recommending a mix. Small changes keep the quick check.

## Keep it honest and cheap

- This is role-based analysis, not research with real staff. Say so. Do not claim a measurement you did not take. A reviewer that cannot judge from the evidence says so.
- Five agents in round 1. Eight in round 2 (head chef, 26 November 2026): one design frame, then seven scorers, up from six. A quick check for small changes. No council for fixes. That keeps it inside "Agents only where they pay" in `CLAUDE.md`.
