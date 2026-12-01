# Night close after Cleaning by day: council brief

1 December 2026. The head chef: "run the council once the first changes are made and then we optimise for view during the day, and then the packdown guide." After choosing Cleaning by day: "now what would the night close look like then?" Role-based analysis, not research with staff. Measurements: Implemented app (today) and Preview inside the implemented app (designs), on the click-test stand-in with the live book's 85 jobs and close time (21:05), made-up people, Tuesday 1 December at 21:06, real fonts.

## Round 1: Build smaller, 5 of 5
Verdict: **Build smaller, 5 of 5** (cook, head chef, skeptic, new starter, keeper). Role-based analysis, not research with staff. Evidence: Implemented app at 16c249b (main plus Cleaning by day) on the click-test stand-in with the live book's 85 jobs and the live close time (21:05).

## What they agreed
- The faults are words and order, not the five steps. Keep the steps, review marks, Finish, book visits, the worker picker, Pass checks, the lock and 04:00.
- Same row words as the day page: reuse the existing trim (`dayRows`), which drops only "To do" and the station's own name and keeps Missed, Not sent, Awaiting Pass check and Unable to complete. This changes the 1 Dec line "Night close's rows keep their words": the head chef's call, both notes change with it.
- The floor reminder heads Pack down, as on the day page.
- Work before navigation (Linear): the step's name shows once, not three times (tab, "Step 1 of 5", heading); Open a book and Recheck go below the list.
- One name per thing (Headspace): one name per step on the tabs and the heading, short enough for five tabs at 390 px; one word for reading again (Recheck and Refresh read different things: say which read it runs).
- Return to pack down: 1.06:1, Reproduced. Fix now, on its own: pull request 957 (words fixed; the orange focus ring is already 4.1:1).

## Disagreement
- **Rest of the kitchen's close.** Head chef reviewer and keeper: Pack down counts only, stamped "Checked 21:12", no new read (floors are last, so it earns its place). Skeptic and cook: leave it out this round; Cleaning has no listener, so a count is a snapshot that can look live (Flighty). Other sections' review marks cannot be read from a shared screen (`nightBookScope()`).
- **Section screen layout.** Head chef reviewer: reuse the day page's station layout from 1100 px. Cook and skeptic: at 1920 all 11 Pack down jobs already fit, width is not the problem; showing two steps at once changes the one-mount-per-step model and risks drafts.
- **Tabs.** Skeptic: each tab should say what holds it (Not sent, Awaiting Pass check, Unable to complete), not just "Open". New starter: "Open" reads like a button; "Mark reviewed" on an empty Wastage step closes it with nothing logged ("Checked, nothing to add" is plainer); "Return to pack down" should be "Back to Night close"; step 5 never says when Finish appears.
- Keeper: "Log wastage" on charcoal in the guide against "Log waste" in orange in the Wastage book.

## Break-it findings
| Scenario | Status | Repair or check |
| --- | --- | --- |
| Return to pack down unreadable during a book visit | **Reproduced** (390 px, live jobs) | Fixed in pull request 957; check fails on the old styles |
| The tabs say Open whatever holds a step (a Pass check waiting, a tick not sent, Prep not started) | **Checked in source** (`paintFacts()` writes only Checked or Open) | The tab's small line shows the step's reason; a click test per state at 390 and 1920 |
| A rest-of-kitchen count looks live but is the last read; floors start after an Undo elsewhere | Risk | Leave out, or stamp "Checked 21:12" with counts from acknowledged records only |
| Two steps on screen at once lose an open job's checks or worker on a remount; an offline station with an older lazy `cleaning.js` shows a blank combined step | Risk (mechanism checked in source) | Keep one mount per step; if combined, check `LK_CLEANING.api`, fall back, bump the version; a 1920 click test with a draft |
| Midnight to 04:00: Night close stays pinned while Cleaning says the day has ended | Risk | Any new block shows the ended state; extend `night-close-timer.test.js` at 23:59, 00:01, 04:01 |
| Open a book, Wastage on the Grill station shows another section's entries while step 3 says none | Not evidenced (seen in one capture) | Check the book visit's section binding before moving that button |

## Contract fit
Needs work. Step states are in words; orange marks only the current tab. Return bar fixed separately. Departures for the head chef: the row words rule (1 Dec), and any two-step layout against the approved study (pull request 928). Not evidenced: the personal phone, busy states (Not sent, refused, awaiting Pass check, failed read), bench reading, Extra large text.

Head chef's answers after round 1: the rows use the day page's words with the floor reminder; the rest of the kitchen is for the designs to decide. The Return to pack down contrast bug shipped as its own fix (pull request 957, merged 15:22).

## Round 2: the frame
**1. Visible, 390 px**
Station and date once; five steps, each with what holds it; the floor reminder; first row by 328 px, 8 in view, as the day page (today 451 px, 6). Not above it: Open a book, Recheck.

**2. Loudness**
Nothing new. Red refused (try again) and Unable to complete stay loudest: missed, a cook leaves thinking a job is recorded. Misspent: Log wastage and Add order request filled; Mark reviewed (closes the step) outlined.

**3. Devices**
Phone: one step. Tablet: same, full names. Section screen: 11 rows fit; room shows states or the rest of the kitchen, never moves a tick; from the bench: station, Pack down left, each step's state, any Not sent (distance Not evidenced). Laptop: the owner's switch; guide as section screen.

**4. Placements** (no pop-up unless marked)
Steps: one state a tab, first that applies: Refused, Not sent, Unable to complete, Awaiting Pass check (wraps), count left or Not reviewed, Checked; failed read: Not evidenced. Top strip (all seen; about 55 px above work); after the work (held step off screen); fold naming open steps (step change: 2 taps, not 1).
Work: one step (one mount); Pack down beside Cleaning, wide (draft risk; departs from pull request 928); three reviews stacked, own marks (fewer step changes; longer page).
Open a book: below the work (low on 11 rows); each review step opens its own (a tap fewer); chooser sheet (list stays; pop-up, head chef's OK). Back: top bar "Back to Night close" (bottom sits on Log waste).
Reading again: day page line "Checked 21:12 Check again" (consistent; above work); end of step (seen less). Dropping Recheck: head chef.
Finish: header count becomes Finish (any step; header resizes); end of step, "Finish shows when all five are checked"; disabled (reads broken).
Floor reminder: decided, heads Pack down, day page words.
Rest of the kitchen (stamped, no new read): left out (nothing looks live; floors start blind); fold (stamp hidden until opened); Pass only (floors owner sees it; others don't).

**5. Fiftieth use**
Empty steps 3 to 5: three step changes and three Mark reviewed taps, nightly.


## Round 2: three designs
Preview inside the implemented app: a copy of main at 2c7a142 (Cleaning by day merged) plus the Return bar fix (pull request 957) and preview-only code switched by `localStorage.lkDesign`. Live book's 85 jobs and its close time (21:05) on the click-test stand-in, made-up people, Tuesday 1 December 2026 at 21:06, real fonts. Role-based analysis, not research with staff.

## Shared by all three (round 1, 5 of 5, and the head chef's answers)
- Rows use the day page's words (head chef, 1 Dec): no "To do", no station name on each row; Missed, Not sent, Awaiting Pass check and Unable to complete stay. The floor reminder heads Pack down.
- The step's name shows once: no "Step 1 of 5", no handwritten title; a quiet heading with its count ("Pack down 0 of 11").
- Every step says what holds it, in words (the frame's order): Not sent, Unable to complete, Awaiting Pass check, "11 left", "Not checked", "Not started", "2 to check", "Checked", "Nothing due". Refused ticks show as Not sent here: the close count does not tell a refused tick from an unsent one (`closeStep()`), so "Refused" as its own word is Not evidenced in all three.
- One read line, as the day page: "Checked 21:06 · Check again" (the guide's full recheck: review marks, the three lists and Cleaning). Refresh is gone from the list.
- Review steps: the mark is the filled button and says what it means ("Checked, nothing to add" on an empty list, "Checked these" on a list with entries); Log wastage, Add tomorrow's prep and Add order request are outlined and open that book at this section.
- The book visit's bar reads "Back to Night close" (was "Return to pack down"), ink on paper (pull request 957).
- Not changed: the five review marks and what each reads and writes, Finish's rule (all five checked), the worker picker, Pass checks, the lock, 04:00, book visits.

## A. The guide, tidied (changes least)
Central idea: the same five-step guide, work first.
- Five tabs at the top as today, each with what holds it under its name. One step at a time.
- The work, then Previous and Next, then Open a book under a line. Finish sits at the end: "Finish shows when all five steps are checked", then the button.
- Section screen: the guide stays 1000 px wide with the steps as a left rail (as today).
- Rest of the kitchen: not shown.

## B. Your station on one page (rethinks the flow)
Central idea: two parts, not five steps: Jobs and Books.
- Two tabs: Jobs (Pack down and Cleaning together; "12 left" or the state that holds them) and Books (Wastage, Tomorrow's prep and Order requests stacked, each with its entries, its own mark and its own add button; "3 to check").
- Section screen: Pack down on the left, Cleaning on the right, as the day page; Books as three columns side by side. The guide uses the screen's width.
- No Open a book: each book is opened from its own block; the Cleaning book is not offered (its jobs are on the page).
- Finish: the header count becomes the Finish button.
- Rest of the kitchen: a closed fold under Jobs.
- Departs from the approved study (pull request 928: five steps). Pack down and Cleaning in one mount (`mountClose` step "both").

## C. What's left tonight (removes the most friction)
Central idea: the work first, then what is still open; no tab strip.
- The page opens on the first open step. After its work: "Still open tonight", one line per open step with what holds it (tap to go there); checked steps on one line ("Checked: Cleaning"). Open a book below that list.
- Finish: the header count becomes the Finish button.
- Section screen: the work on the left; on the right the still-open list and "The kitchen tonight": each other section's Pack down count, "as at 21:06", from the last read (no new read), open. Phone and tablet: the kitchen in a closed fold at the end.

## Counts (Preview inside the implemented app)

| | Today | A | B | C |
| --- | --- | --- | --- | --- |
| Grill phone 390: first job starts at | 451 px | 336 px | 336 px | 238 px |
| Grill phone 390: jobs in view | 6 | 8 | 8 | 9 |
| Grill phone 390: page, first step | 1350 px | 1380 px | 1343 px (Pack down and Cleaning, 12 jobs) | 1549 px (with the open list and kitchen fold) |
| Grill phone 390: steps' states on the opening screen | names only ("Open") | all five | two parts | current step only; the rest below the work |
| Salads and dessert tablet 768: first job at, jobs in view | 527 px, 8 of 8 | 412 px, 8 of 8 | 412 px, 9 of 9 | 314 px, 8 of 8 |
| Grill screen 1920 x 1080: first job at, jobs in view | 473 px, 11 of 11 | 358 px, 11 of 11 | 421 px, 12 of 12 (both lists) | 314 px, 11 of 11, plus open steps and kitchen |
| Pass screen 1920 x 1080 fits | yes | yes | yes | yes |
| Tick a job | 1 (+ Who did this on a shared screen) | same | same | same |
| Go to another step | 1 (tab) | 1 (tab) | 1 (Jobs or Books); Books needs no step change | phone: scroll, then 1; screen: 1 |
| Empty Wastage, Prep and Orders on a quiet night | 3 step changes + 3 marks (6 taps) | 6 taps | 1 + 3 marks (4 taps) | 3 + 3 (6 taps) |
| Open a book | 2 taps (Open a book, the book) | 2 (under the work); 1 from a review step | 1 from its block; no Cleaning book | 2 (below the open list); 1 from a review step |
| Rest of the kitchen | none | none | closed fold | open beside the work on a screen; fold on a phone |
| New reads, listeners or rules | | none | none | none (counts from the loaded day) |
| Files | | `js/night-close.js`, `js/cleaning.js`, `css/app.css` | same | same |
| Build | | 1 pull request | 1 to 2 (combined mount, stacked reviews) | 1 to 2 (new navigation, kitchen block) |
| Relearning | | little | two parts instead of five steps | no tabs; a list after the work |

## How they differ
| | A | B | C |
| --- | --- | --- | --- |
| Navigation | five tabs on top | two parts on top | a list after the work |
| Task sequence | one step at a time | all jobs, then all books | the current step, then what's left |
| Layout on a section screen | narrow guide, left rail | full width, lists side by side, books in columns | work left, open steps and the kitchen right |
| Finish | at the end of the step | in the header | in the header |
| Rest of the kitchen | no | closed fold | open on screens, fold on phones |

## States exercised
A held tick (no signal): A's Pack down tab and B's Jobs tab say "Not sent"; C's row says "Not sent", the open list says it below the work (behind Who did this). Not evidenced: Unable to complete, Awaiting Pass check, a refused save, a failed read, the 21:05 switch, a book visit and Back, midnight to 04:00, Extra large text.

## Screenshots
Shown to the head chef in the session (1 Dec 2026) and not kept here: they show the live book's jobs. Each design was captured at 390 px (Grill, Pass), 768 px (Salads and dessert) and 1920 x 1080 (Grill, Pass) on Pack down, Cleaning and Wastage, with a held and a refused tick.


## Scores
A first for five of seven (head chef, new starter, skeptic, keeper, UX designer), C first for two (cook, screen designer); B last for six (the new starter put C last). Nobody recommended blending all three: three navigation models where one must win.

| Scorer | Order | Recommendation |
| --- | --- | --- |
| Cook | C, A, B | C on screens, A's steps on phones, Finish, kitchen in a fold |
| Head chef | A, C, B | A with Finish in the header, no kitchen |
| Skeptic | A, C, B | A, "Not reviewed", full names, one Cleaning book link |
| New starter | A, B, C | A with B's buttons that name their book |
| Keeper | A, C, B | A with the fixes; kitchen block later, its own pull request |
| Screen designer | C, A, B | C with A's five fixed lines and a phone trouble line |
| UX designer | A, C, B | A, one name per step, C's right column from 1100 px, no kitchen |

## The mix
Lead synthesis after round 2 (A first for 5 of 7, C first for 2, B last for 6). Preview inside the implemented app (same fixture as the designs). Not yet reviewed.

## What it takes and rejects
| From | Part | Take or reject | Principle | Why |
| --- | --- | --- | --- | --- |
| A | Five steps on top of a phone, each saying what holds it | Take | Linear, Flighty | Every step's hold on the phone's opening screen (5 of 7) |
| A | Short tab names (Clean, Waste) | Reject: one name per step everywhere: Pack down, Cleaning, Wastage, Prep, Orders | Headspace | Round 1 agreed one name (5 of 5); the screen designer, skeptic, new starter, UX designer |
| C | On a section screen the steps as a column on the right, work on the left | Take (from 1100 px) | Devices: use the room to show more | UX designer, cook, screen designer; A's rail kept the narrow guide (his complaint) |
| C | Still-open list after the work; checked steps leave the list | Reject | Say it once; stable targets | Five fixed lines instead (screen designer) |
| C | Kitchen counts | Reject for now | Flighty | Stale after Check again on a review step (skeptic, keeper: checked in source); counts disagree with the day page (Pans 0 of 12 here, 0 of 13 by day). His later call, in its own pull request fed by the guide's own read |
| B | Jobs and Books | Reject | pull request 928 | Departure from five steps, combined mount (old file refuses silently), drops the Cleaning book visit |
| B | Four taps on a quiet night | Not taken | | Would need stacked reviews; main downside kept: 6 taps |
| A/B/C | Finish | Under the five steps (in the right column on a screen; at the end on a phone), with "Finish shows when all five steps are checked" until then | Duolingo: clear next step; stable header | Head chef scorer wanted the header to keep its height; screen designer: where the last tap is |
| Keeper, skeptic, new starter | Fixes | Taken: a refused tick is "Refused, try again" (red), not "Not sent"; "Not reviewed" instead of "Not checked"; no disabled mark button under a step that cannot start (Prep not started shows its reason and nothing to tap); "Could not check" for a failed book read; "Checked 21:06" only after a read succeeds; header "0 of 5 done" | Headspace, action feedback | |
| Round 1 | Read line and Open a book below the work | Taken: "Checked 21:06 · Check again", then Open a book, under Previous and Next | Linear: work first | |

## Measured (Preview)
| | Today | A | M |
| --- | --- | --- | --- |
| Grill phone 390: first job at | 451 px | 336 px | 292 px |
| Grill phone 390: jobs in view | 6 | 8 | 8 |
| Tablet 768: first job at | 527 px | 412 px | 368 px |
| Grill screen 1920: first job at, jobs in view | 473 px, 11 of 11 (guide 1000 px wide) | 358 px, 11 | 314 px, 11, steps on the right, full width |
| Pass screen 1920 fits | yes | yes | yes |
| Taps: tick a job | 1 (+ Who did this) | same | same |
| Taps: empty Wastage, Prep, Orders | 6 | 6 | 6 |
| New reads | | none | none |

States exercised (Preview): a held tick: Pack down "Not sent"; a refused tick through Who did this then Cancel: Pack down "Refused, try again" in red, on the phone tab and the screen's column. The refused row itself still says nothing on its own line (an older gap, to fix in the build). Not evidenced: Unable to complete, Awaiting Pass check, a failed read, the 21:05 switch, a book visit and Back, midnight to 04:00, Extra large text, mixed file versions.


Build risks carried: the step heading stays in `night-close.js`; any new interface from the lazy `cleaning.js` is checked by its api number with a fallback; `paintFacts()` patches text in place rather than rebuilding buttons on every tick; reuse `.cln-readline`; a failed review mark shows by its button; `night-close-timer.test.js` at 23:59, 00:01 and 04:01.


## Focused follow-up on the mix
UX designer, screen designer and keeper, each on the combined preview: all three "keep M, with named changes". Applied and re-captured: "Refused, try again" also on the refused row (red, bold); Previous dropped, Next only below 1100 px; from 1100 px Finish, Check again and Open a book under the steps in a 340 to 440 px column; one word "done"; a fixed tab strip height on phones (76 px) so rows never move; Finish once in the page; the step heading drops its count (the step's state carries it). Measured after: Grill phone first job 314 px, 8 in view; tablet 390 px, 8 of 8; Grill screen 314 px, 11 of 11 and the whole close on one screen; Pass screen fits. For the build (keeper): "Refused" only when a save was refused (not a local check message or no signal), one helper shared with the day page's lines; read the book's error flag, not its words; check 900 to 1099 px; tests for a refused tick then retry, one Finish at 390 and 1920 that survives a tick, no sideways scroll at 1100, 1280 and 1920, a failed book read, the timer at 23:59, 00:01 and 04:01.

## Recommendation
Recommend M: A's five-step guide with one name per step and what holds each step in words, the day page's rows and floor reminder, and on a section screen the steps as a right-hand column with Finish, Check again and Open a book under them. It fixes what he saw (the first job moves from 451 to 314 px on a phone; the section screen uses its width) with no new reads, keeps the approved five steps, and makes a refused tick visible as refused. Main downside: a quiet night still takes 6 taps for empty Wastage, Prep and Orders (B's 4 needed a departure from the approved steps). Left for his call: the rest of the kitchen's pack down counts (not in M; possible later, in its own pull request, fed by the guide's own read).

## Chosen
Head chef, 1 December 2026: M, the mix. The rest of the kitchen's counts left out.

## Built
`js/night-close.js` (the steps, what holds each, the layout, in-place updates), `js/cleaning.js` (the compact close view the guide asks for, `refusedHere()`: one rule for a save that did not go through, refused or no signal, on the day page's lines and rows and Night close's steps), `css/app.css` (two layouts), `js/app.js` (`cleaning.js?v=12`), `js/prep.js` (the book visit's words). No new read, listener or rule. Changes from the preview, from the build reviews: the tab says "Pass check due" (the row keeps "Awaiting Pass check"), because the long words took a third line and moved the rows; with Large or Extra large text on a phone the steps sit in two rows (three, then two) so the names stay whole; a reason (a missing link, the day ended, a failed read) shows in words on the page as well as a short word on the tab; an older Cleaning script with no compact view still shows its own count line.

Implemented app (the click-test stand-in, the live book's 85 jobs and close time, Tuesday 1 December 21:06, made-up people, real fonts):

| | Today | Preview M | Implemented |
| --- | --- | --- | --- |
| Grill phone 390: first job at | 451 px | 314 px | 335 px |
| Grill phone 390: jobs in view | 6 | 8 | 8 |
| Salads and dessert tablet 768: first job at | 527 px | 390 px | 411 px |
| Grill screen 1920 x 1080: first job at, jobs in view | 473 px, 11 of 11 | 314 px, 11 | 328 px, 11, the whole close on one screen |
| Pass screen 1920 x 1080 fits | yes | yes | yes |
| Check again, reads (72 jobs loaded) | 112 (the old Recheck) | | 112, budget 120 (`tests/read-budget.test.js`) |

Checked in click tests (`tests/night-close-look.test.js`, `tests/cleaning-night-close.test.js`, `tests/night-close-finish.test.js`, `tests/night-close-sections.test.js`): one name per step on the tabs, the heading and Next; the day page's row words and the floor reminder; each step's words (11 left, Unable to complete, Pass check due, Not sent, Done, Needs a link, Day ended after midnight, Could not check for a failed read); a refused save through Who did this then Cancel says "Refused, try again" on the step and the row in the failure ink, and a retry clears it; a reason not written yet is not a refused save; one Finish that a tick does not rebuild; steps on top at 768 and 1024 px, a right-hand column with Finish under it at 1100, 1280 and 1920 px, no sideways scroll; every state word keeps the steps one height at ordinary and Extra large text; an older Cleaning script with no compact view. The new checks fail on the old code. Rendered contrast at 390 px (Normal and Extra large text) and in the 1920 column: the state words on the grey strip and on paper 4.86:1 at the lowest (Not sent), Refused 6.78:1 and up, plain 14.69:1 and up, the Finish hint and the checked time 6.73:1. No signal shows "Refused, try again" too: cleaning saves are transactions, so a lost signal fails the save rather than holding it; the words are the day page's, unchanged; telling the two apart ("No signal, try again") would be new wording for the head chef. All 85 live jobs have a check plan, so a plain tick losing its refused words after the next read (older) does not reach the kitchen today. Not evidenced: reading from the bench, a busy Friday, the personal phone's invitation.
