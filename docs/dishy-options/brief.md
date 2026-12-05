# Dishy on Today's team: council brief

## Chosen, 5 December 2026

The head chef chose **M, the mix**: Dishy pickers per service on one plain line above the services line (not sticky, said once, no row tags), A's bold Home sub-line "and Dishy at Dinner", Same as last <weekday> copying Dishy. Released in two steps (recommended): step 1, every save carries Dishy and the rule allows it; step 2, a day or more later, after the 04:00 refreshes, the picker and the Home line. No rules guard against an old save dropping it.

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

Three designs and their measurements: [designs.md](designs.md), drawn into the real page by [preview.js](preview.js) (Preview, mocked browser). A: two cards on top (the head chef's idea). B: in the services line. C: a fold with one-tap chips and last week's answer.

### The design frame (UI and UX designer, before drawing)

**1. Must stay visible (390 px, busiest day, no tap)**
Cook: Your day gives section and service, "Grill · Dishy at Dinner", so a Lunch cook sees tonight's. Chef: each service's Dishy, or "Not set", above the rows, with Sam's whole row still on the opening screen.

**2. Loudness**
Nothing earns loud. Missing it costs stacked dishes, not a safety mistake or deadline. Amber stays with Too few. Only "Nobody on Larder at Dinner" earns attention words (line and Save sentence). Too quiet is a miss: on Home, Dishy carries the section's weight, not a grey footnote.

**3. Devices**
Phone: services line wraps to two lines at most.
Tablet 768: same flow; a picker is a centred modal.
Section screen: page stops at 1240 px; the room puts both services and Dishy on one line, "Dishy: Grill" at section-name size for the bench. What it shows a cook: Not evidenced.
Laptop 1280: same flow.

**4. Placements**
Setter: (a) inline in the services line, "Dinner · All have one · Dishy Grill ▾": no added height, small, may wrap. (b) two-card bar on top: easiest to find, pushes rows 70 to 90 px (Preview estimate). (c) fold "Dishy: Lunch Grill, Dinner not set": quietest, one extra tap. All reuse the section picker; if it opens a sheet, ask the head chef. Timing: "after Save" adds a second Save, against one draft, one Save. Or from the start, off with "Put someone on Dinner first" until the draft has someone.
Row mark: (a) words beside the section picker, repeated per cook; (b) header only, said once, missed reading a row.
Home: (a) sub-line under Your section, no new line; (b) own Your day row, louder, pushes On with you down; (c) On with you header, risks saying it twice.
Week strip: (a) nothing; (b) "No Dishy" on the day, crowding Draft, Saved, Not set.
Nobody on it: keep and say so, or clear to Not set with Undo. No pop-ups.

**5. Fiftieth use**
Four taps daily for the usual section, and "Not set" atop the chef's morning screen. On Home, the same cook's nightly Dishy becomes wallpaper.

### Scores (seven fresh reviewers, out of 10)

| Reviewer | A | B | C | Recommends |
| --- | --- | --- | --- | --- |
| Cook mid-service | 6 | 7 | 4 | B |
| Head chef | 6 | 7 | 4 | B's setter + A's Home line |
| Skeptic | 5 | 7 | 4 | B's setter + A's Home line |
| New starter | 6 | 7 | 4 | B's setter + A's Home line |
| Keeper of the book | 5 | 7 | 4 | B's setter + A's Home line, Use it copies Dishy |
| Kitchen screen designer | 6 | 7 | 4 | B repaired + A's Home line |
| UI and UX designer | 5 | 7 | 4 | B's setter + A's Home line |

All seven: the designs differ structurally (placement, disclosure, control; A and C share the row tag). B first for all seven; C last for all seven.

What they found:
- **B's line is the sticky list head and `aria-hidden`** (`tmPlanHeadHTML()` in `js/prep.js`, `.tm-plan > .tm-grid-head` in `css/app.css`), found by six of seven from source. Pickers there would ride over the rows on every scroll and be hidden from screen readers (WCAG 4.1.2). Repair: a plain line just above the head.
- **The "+ Dishy" row tag** (A, C) reads as a button: every "+" on this page adds something (+ Break, + 2nd break). Rejected by all who named it.
- **B's own Home row** pushes On with you down about 80 px; "with Grill" reads like a person. Rejected by five. A's bold sub-line "and Dishy at Dinner" adds no row and names the service (Flighty, Airbnb): taken by six.
- **C's fold opening by itself** moves the rows 346 px and can move a target under a finger; "not set" beside a pressed "No Dishy" gives one state two looks. Its "Last Saturday... Use them" needs last week's record, so a read or a copy of Same as last <weekday>: have Use it carry Dishy instead (keeper, head chef, UX designer, screen designer). The new starter would have kept it.
- **A's cards** show "Not set" at the top every morning (the Smoker miss), stretch to 840 px at 1920, and add 100 to 146 px. Easiest to find (head chef, screen designer).

### The mix of all three

| From | Part | Take or reject | Why | Principle |
| --- | --- | --- | --- | --- |
| A | Two cards on top | Reject | +100 px, Not set every morning, two cards to say one word | Say it once |
| A | Home sub-line "and Dishy at Dinner" | Take | No new row, names the service | Flighty (now and next), Airbnb |
| A, C | "+ Dishy" row tag | Reject | Looks like an add button; says it twice | Headspace, Linear (one meaning) |
| B | Picker per service beside its name | Take, moved out of the sticky head | Said once, the existing picker | Linear |
| B | Its own Your day row | Reject | +80 px on Home, louder than stacked dishes earn | Where it goes: loud is for a consequence |
| C | One-tap chips | Reject | A second control for the same choice | Linear |
| C | Opening by itself | Reject | Moves the rows under a finger | Stable targets |
| C | Last week's answer | Take as Same as last <weekday> carrying Dishy | No new read, no second fill button | Todoist (known default) |

All three blended (cards, line and fold) says Dishy three or four times with two kinds of control: worse than B alone (all seven). The two-way mix below beats B alone because it removes B's two faults.

### Combined preview (M)

B's two pickers on one plain line just above the services head (not sticky, not hidden from screen readers): "Dishy  Lunch [Larder ▾]  Dinner [Grill ▾]". When a section has nobody: "! Nobody on Fryer at Dinner. Pick another section or Not set." No row tags. Home: "and Dishy at Dinner" in bold under Your section. Same as last <weekday> copies Dishy. Words: "Not set" until a chef chooses; the list offers the rostered sections and "No Dishy", which is saved as its own answer and shows quietly.

| | Today | A | B | C | M |
| --- | --- | --- | --- | --- | --- |
| First person row, 390 px, ordinary | 354 | 454 | 402 | 411 | 410 (+56) |
| Same, attention | 354 | 500 | 423 | 700 | 455 (+101) |
| 768 / 1920 | | 506 / 452 | 454 / 400 | 462 / 408 | 462 / 407 |
| Stays pinned while scrolling | | no | yes (+48 to 69 px) | no | no |
| Taps to set both, plus the one Save | | 4 | 4 | 2 to 3 | 4 (2 with Same as last <weekday> on an empty day) |
| Home | | sub-line | own row | sub-line + tag | sub-line |

Review status: **lead synthesis of the narrow mix all seven reviewers proposed**, drawn and measured as one preview. It adds no flow the reviews did not cover, so it was not re-scored. Measured contrast, keyboard focus, the picker sheet, a busy day with a third shift, and the section screens as a cook sees them are Not evidenced and are checks before release.

### Recommendation

**Recommend M: B's Dishy pickers on their own line above the services head, plus A's Home sub-line, with Same as last <weekday> carrying Dishy.** It says Dishy once on the chef's page, never pins over the rows, uses the book's existing picker, and tells the cook on Home with the service named, all with no new read. Main downside: it is not the head chef's two cards; it is quieter, and a chef reading one person's row will not see Dishy there (the new starter's point). The head chef chooses.

### Break-it findings (round 2), carried into the build

| Scenario | Status | Repair or check |
| --- | --- | --- |
| Save stays on after a save: the stored map's key order differs from the draft's | Risk / Not evidenced | Send a sorted list or sorted keys; click test: save, Refresh, Save is off |
| An old phone, the roster import or its Clear saves the day and drops Dishy | Risk / Not evidenced | Carry it through every writer; release the carrying code a day before the picker; rules guard is the head chef's trade-off (it would refuse the old phone's Save, and the refusal words blame another chef) |
| Not set, No Dishy and a section are three states | Checked in the C preview (one look for two states) | Save No Dishy as its own value; only Not set or nobody-on-it earn words |
| A section with Dishy loses its only person, is renamed or removed | Risk / Not evidenced | Keep the section id, follow renames with `secNow()`, say "Nobody on ..." in the line and the Save sentence; tests for take off, rename, remove |
| A hidden shift (Smoker) | Risk / Not evidenced | No Dishy picker until someone is on it |

### Chef first

Fix where you see it: yes, the same page and role as sections. Plain words: "Dishy" is the kitchen's word (head chef); "Nobody on Fryer at Dinner" written in full; no "+" on a mark. Nothing to upload; the roster import must keep Dishy.

## Build

### Step 1, 5 December 2026: every save keeps Dishy (nothing on screen yet)

- `team/<day>` may carry `dishy: [{ sh, sec }]`, one entry per service, sorted by service id; `sec` is a section id or '' for No Dishy; a service with no entry is not set. Sent only when not empty, as `ok`.
- `js/prep.js`: `tmDishyClean()` checks it entry by entry (a second entry for a service, a bad id or more than 12 are left out; a section id is kept even when nobody is on it now). `teamClean()` keeps it, `tmFrom()` puts it in the draft (`f.dishy[shift] = section`), `tmOut()` sends it sorted and only for services still set up (all kept when no shifts are read), so `tmSig()` reads a saved day as unchanged. `teamSave()` and the roster's Save the filled days send it. Clearing the day clears it.
- `firestore.rules`: `teamOk()` allows `dishy`, a list of at most 12. Looser: publish the rules before step 2's picker can send it. Step 1 itself never sends it (nobody can set it yet), so its merge and the rules can go in either order.
- Code review (medium): a service id like "constructor" was mistaken for a repeat (fixed, `Object.create(null)`); Dishy for a service since removed rode along forever (fixed, dropped at the next Save); README not in step (the detail is in `docs/prep-book.md`, the README line comes with step 2, when the team sees it); no rules guard against an old save dropping it (the head chef chose two steps without one, 5 Dec 2026).
- Tests: `tests/todays-team.test.js` (a day saved with Dishy, stored out of order with a duplicate and a broken entry, opens with Save off; a Save of sections keeps it clean and in order; Save is off after; this check fails on the code before step 1, Dishy undefined), `tests/rules/rules.test.mjs` (set, next version, a save without it, staff refused, 13 refused, a map refused), `tests/rules/client-shapes.test.mjs` (the save shape for every role).

### Step 2, 5 December 2026: the Dishy line and Home (live 11:44 the same day)

The plan was to merge after the 04:00 refresh. The head chef asked to send it live at once: step 1 published by hand at 11:32, its rule at 11:36 (Publish, Verify and the live lock check passed), step 2 merged as `urgent` and published at 11:44. A phone not reloaded since 11:32 could drop a Dishy on save until it updated; the head chef accepted that.

- `js/prep.js`: `tmDishyHTML()` draws the line first in the plan list, above the services head (not in the sticky head, which is `aria-hidden`). One picker per service from `tmGridShifts()` (hidden shifts only once someone is on them): Not set, the sections someone is on for that service (renames follow `tmSecName()`), No Dishy. Read only (a past day): plain words; staff never open the planner. A pick changes only the draft (`teamField`, `tm-dishy:<shift>`; a choice outside the list is refused) and says "Dishy at Lunch: Larder. Not saved yet.". A section with nobody on it, or one taken off in Admin, gets "! Nobody on Larder at Lunch. Pick another section or Not set." in the line; Take off that empties it adds "Nobody is on Larder at Lunch now, and it has Dishy.". Same as last <weekday> (`tmUseLast`) copies No Dishy, and a section only when someone is on it for that service again. Home: `homeDishyWords()` adds "and Dishy" or "and Dishy at Dinner" under Your section, from today's saved day.
- `css/app.css`: `.tm-dishy`, `.tm-dishy-k`, `.tm-dishy-svc`, `.tm-dishy-warn`, `.hm-dishy`; named in `docs/design-patterns.md` (A plan's one-line setting) and `tests/design-patterns.test.js`.
- Implemented app, mocked browser (`tests/fake`, the round 2 fixture): the first person row starts at 410 px at 390 x 844 with Dishy set or not set (354 before, 410 in the M preview), 455 with a warning; 462 at 768, 407 at 1920; no sideways scroll. The not-set line first wrapped to two rows (458); the picker padding was trimmed so it stays one line.
- The roster file's Save the filled days cannot drop Dishy: it fills only days with no saved team and no draft (`tmSet()` skips a saved day), and its draft starts from `tmFrom()` of the stored day.
- Tests: `tests/safe-text.test.js` (the line and the Home words with a shift named with markup), `tests/todays-team.test.js` (the line sits above the services head and is readable; only rostered sections are offered; a pick turns Save on and says so; the save stores Not set, No Dishy and a section; Take off and the warning words; Same as last <weekday> keeps only Dishy whose section is on again; Home for a cook on both services and a cook on one), `tests/design-patterns.test.js`.

### Step 3, 5 December 2026: Cleaning and the Dashboard

Asked for by the head chef straight after step 2, with three answers instead of a second council: every Night KP job, the last service's Dishy, the Dashboard only when Dishy is not set.

- **Which Dishy.** `cleaningDishy()` in `js/prep.js` (the bridge's `dishy`): the section on Dishy for the service that ends latest with someone on it on today's saved team, the record Home already reads (no read). Not set, No Dishy, a section taken off, or no saved team: none.
- **Which jobs.** A shared job whose responsibility says Night KP (`dishyJob()` in `js/cleaning.js`): in the built-in list Organise tubs, utensils, pots and pans; Clean and empty bins; Stock hand towels and soap (Morning KP/Night KP); Dishwasher and filters; Dishes, utensils and equipment stored. A chef's own job with Night KP in its responsible role counts too.
- **Where.** Only on today's Cleaning page, only how it groups them (`dishyGroups()`): the cook whose section leads and is on Dishy has "Dishy at Dinner" after their section clean; everyone else sees "Dishy: Grill" before Shared kitchen. Fixed when the list is read, as the leading section is, so nothing moves under a thumb. Each job stays shared in its record, in the nightly count, in Records and in Night close (`closeLists()` is unchanged): a Night close step is not added to a section by Dishy.
- **Dashboard.** `dishyNeed()` in `js/prep.js`, through `needs()`: the services on today's saved team with someone on them and no Dishy chosen. The Inbox shows one quiet row (`needRow('flat')`), "Not set / Dishy for Lunch and Dinner / Which section does the dishes. Set it on Today's team.", with Set Dishy; No Dishy counts as chosen. In place of the "today's team" all-clear while it shows.
- **Old and new copies.** An older `js/prep.js` gives no `dishy` and no `needs().dishy`: the page and the Inbox stay as before.
- Tests: `tests/cleaning-sections.test.js` (the Dishy cook's page, another cook's, the record stays shared, not set for the last service), `tests/admin-dashboard.test.js` (the row, quiet, opens Today's team; No Dishy hides it). Both fail on the code before this step.
- **Home, louder (head chef, 5 Dec 2026, "in line with the actual section").** The Your section value reads "Grill + Dishy", "+ Dishy" in the board's accent (`.hm-day-dishy`), while the shift the card shows has Dishy; the small bold line stays only for a later service ("Dishy at Dinner", or "Dishy at Dinner too" beside a now). At Lunch with Dishy only at Dinner, the value stays "Grill": "+ Dishy" would be wrong for that shift. Tests: `tests/todays-team.test.js` (Bo "Larder + Dishy", Ann at Lunch "Dishy at Dinner").
