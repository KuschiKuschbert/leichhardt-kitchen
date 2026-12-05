# Dishy on Today's team: council brief

5 December 2026. Source commit `453261e` (round 1), `3cc31aa` (round 2). The head chef asked for a second job beside the normal section: one section per service (Lunch, Dinner) also does the dishes, and Today's team and the cook's own Home say so. Proposal and evidence packet: [proposal.md](proposal.md). Nothing is built. This is role-based analysis, not research with staff.

## The head chef's answers (5 Dec 2026)

- Anyone can have it. One section per service. Sections, not names.
- The word on screen is **Dishy** ("Grill and Dishy", "Dishy at Dinner").
- First version: Today's team (the day and the week) and the cook's Home. Cleaning and the admin Dashboard later, as their own step.
- Their own placement idea: two small cards side by side at the top of Today's team, "Dishy Lunch" and "Dishy Dinner", each with a picker of the sections rostered that day. Open question: from the start, or only once the day's roster is saved. Round 2 draws it beside the alternatives.

## Round 1: should we build it?

**Verdict: Build smaller (5 of 5).** Cook, head chef, skeptic, new starter and keeper of the book, each a fresh agent given the same packet.

Why build: a real job every service with no owner in the book today, called out loud or not at all. No new reads (it rides on `team/<day>`, already read), the same versioned Save.

What to cut:
- **Cleaning** (all five): no job in the book is defined as a dish job. The only link is owner text ("Night KP", "Morning KP", "Morning KP/Night KP") on built-in jobs that also cover bins, dry-store mopping and hand towels, and nothing maps Morning or Night to a service. Pointing jobs at the Dishy section would be a guess. If wanted later: the head chef ticks which jobs are Dishy jobs.
- **The Dashboard** (head chef, skeptic, keeper, new starter): it repeats Today's team (Say it once).

Disagreement:
- Placement: four of five (cook, head chef, skeptic, new starter) would put the picker in the existing services line above the rows ("Dinner · All have one · Dishy: Grill") instead of a new two-card bar, which pushes the rows down at 390 px and sits on "No Dishy" most days (the Smoker miss, 15 Nov). The head chef asked for the bar, so round 2 draws both.
- Words: three reviewers said "Dish" reads like a plate. The head chef chose Dishy.
- Section screens (cook, skeptic): the proposal does not say what a cook reads at the bench screen. Not evidenced; a check before release.

### Break-it findings (round 1)

| Scenario | Expected | Hypothesis | Status | Smallest repair or check |
| --- | --- | --- | --- | --- |
| A phone that has not updated, or the roster import's Save the filled days, saves a day that has Dishy set | Dishy kept, or the save refused with words | `teamClean()` returns fixed fields and every writer sends the whole record with `set`, so Dishy vanishes with no message | Risk / Not evidenced | Carry `dishy` through `teamClean`, `tmFrom`, `tmOut`/`tmSig`, `teamSave`, `tmRsSaveAll`, `tmUseLast`; release the carrying code before the picker; click test that the roster import keeps it. A rules guard against dropping it is a trade-off for the head chef (it would refuse an old phone's sections Save) |
| Rules not published when the client goes live, or republished without the field | Saves with Dishy work | `teamOk()` uses `hasOnly`, so every save with Dishy is refused, with a misleading signal message | Risk / Not evidenced | Looser rule, publish before the client; send `dishy` only when set (as `ok`); emulator row in `tests/rules/client-shapes.test.mjs`; `scripts/rules-size.mjs`; Lock probe after publishing |
| Dishy on Larder at Dinner, then the only Larder cook is taken off Dinner, or the section renamed or removed | Says "Nobody on Larder at Dinner" | Kept quietly, or dropped quietly on staff phones, so screens disagree | Risk / Not evidenced | Words in the line and in the Save sentence; tests for take off, rename (`secNow()`), remove |

Other notes: the picker offers kitchen sections only, never a chef role like Sous chef (skeptic). Name the service on Home, so a cook on Lunch sees "Dishy at Dinner" coming (new starter, Flighty: now and next). An existing mismatch outside this change: Home's On with you lists the sous chef under "No section" while the team header says "All have one" (skeptic).

Design references named: Linear (reuse the section picker, one control), Airbnb (place and time together: "Grill · Dishy at Dinner"), Headspace (one word everywhere), Flighty (now and next on Home). Rejected: Flighty-style live status on Cleaning (no data to make it true).

## Round 2: designs

To come.
