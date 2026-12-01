# Cleaning by day: council brief

1 December 2026. The head chef: "for the whole cleaning and pack down list, i am not happy with how it is displayed on the screens ... improve or consolidate stuff a bit better? run the council once the first changes are made and then we optimise for view during the day, and then the packdown guide." After round 1: "it just looks too loud and unstructured, the section screen should see what they need first, and then maybe the other sections"; "the design may fold rest of the kitchen somehow unless there is a more elegant solution". Role-based analysis, not research with staff. All measurements are Preview inside the implemented app (main 477c2c5 plus preview-only code), on the click-test stand-in with the live book's 85 jobs, made-up people, Tuesday 1 December 14:00, real fonts.

## Round 1: Build smaller, 5 of 5
Cook, head chef, skeptic, new starter, keeper. Most of the faults are words, not layout: one name per station (Salads and dessert against "Fryers, salads and dessert"); one rule with Night close (nightly is Pack down, the jobs that come round are Section clean); the old role words ("Night KP", "Supper chef") corrected in the book's data, not hidden in code; keep "checked by Pass". Folding the rest of the kitchen departs from design M and Your section first (26 Nov): his call. The chef view lagging was a bug, fixed in pull request 951.

Break-it, round 1: Go to Pack down from the Pass and Prep screens landed on Hot larder's list (**Reproduced**, click on the stand-in at 1920 x 1080). A fold could hide a not sent tick (Risk). A broken section link brings the old list name back (Risk).

## Round 2: the frame and three designs
Shared by all three, from round 1: one rule with Night close (a station's nightly jobs are its **Pack down**, the jobs that come round are its **Section clean**); one name per station; the header counts the station only, the kitchen count moves to Rest of the kitchen; quiet headings; a row's small line drops "To do" and the row's own station as owner. Not changed: the tick, the worker picker on a shared screen, inline checks and methods, the temperature line, Refresh, the chef view.

Frame (UX designer): must stay visible on a 390 px phone: the station name, one count, its jobs from about 309 px, each row's tick and state in words, this cook's not sent or refused ticks. Nothing earns loud: today's 14 orange capital headings spend loudness on labels. Placements for Rest of the kitchen: a fold per station with its count and states in words (his call), or quiet count lines over smaller rows, or counts in the screen's empty left column.

- **A, all open, quieter.** Your section first, every other section open under quiet names; a list of sections with counts on wide screens. No departure.
- **B, own station first, the rest one line each.** Pack down first, then the weekly jobs; each other station one closed line with its count and states in words.
- **C, section chips.** Chips switch the station, Whole kitchen last.

| | Today | A | B | C | Blend |
| --- | --- | --- | --- | --- | --- |
| Grill phone: own rows on first screen | 7 | 6 | 7 | 6 | 7 |
| Grill phone: page length | 5060 px | 4409 px | 1861 px | 1561 px | 1815 px |
| Pass screen 1920 x 1080 | 16 rows (6 own) | 19 (7 own) | 7 own + 5 lines | 7 own | 7 own + 5 lines |
| Grill screen: own rows on screen | 11 of 12 | not measured | 11 of 12 | 11 of 12 | 12 of 12 |
| Tick own job | 1 tap (+1 Who did this on a screen) | same | same | same | same |
| Tick a mate's job | scroll | scroll | +1 tap | +1 tap | +1 tap |
| Orange capital headings | 14 | 0 | 0 | 0 | 0 |

## Scores
B first with all seven scorers (cook, head chef, skeptic, new starter, keeper, screen designer, UX designer); A second with all seven; C last with all seven. Reasons: B answers "section screen sees what they need first" (the Pass screen fits 1080 px), A barely fixes "unstructured", C puts navigation above the work and hides other sections' problems.

## The mix
| From | Part | Take or reject | Principle | Why |
| --- | --- | --- | --- | --- |
| A | The name Section clean | Take | Headspace, one name | B's "Also today" is a third name |
| A | Station list on wide screens | Reject | Linear, no second navigation | Repeats names, its jump scrolls the own column away |
| A | Smaller handwriting for other stations | Reject | Read from the bench | Will not read at distance |
| B | One closed line per station, states in words | Take | Things 3, fold rule | The fold names what needs action |
| C | Own Section clean beside Pack down on wide screens | Take (contested) | Devices, use the room to show more | All 12 Grill jobs on screen; screen designer accepts with the heading "Grill: section clean" |
| C | Chips | Reject | Linear | Second navigation; hides problems; a chip left on Pans misleads the next cook |

The blend of all three loses (three ways to reach one station). Recommended: **B plus A's name plus C's wide placement**, with the repairs: the closed line names not sent, refused, unsaved checks, awaiting Pass check and unable to complete in words (refused and unable in --bad-ink, the rest --small-ink); the "You: Pans" band kept, with Go to Pans pack down opening and landing on the Pans line; Section clean drawn once and placed by the grid; the place dropped when it repeats the job name; open lines close on Refresh after the read lands and when a new person signs in. Focused follow-up on the combined preview: screen designer and keeper both "keep M, with these changes" (applied, re-captured).

## Break-it, round 2
| Scenario | Status | Repair or check |
| --- | --- | --- |
| A refused save inside a closed line | The sheet keeps "Could not save this clean. Try again" (Checked in the preview); the closed line after Cancel: **Not evidenced** | Click test: refuse, Cancel, close the line, it says "refused, try again" |
| Refresh while a tick sends shuts the lines | Risk (keeper, source) | Clear open lines in useData() after the read lands; click test |
| The day page and Night close disagree | Risk (keeper, source) | Build the lists from closeLists(); parity test for Pass, Grill and an unlinked list |
| An old saved stylesheet | Risk | Each row appears once (fixed in the mix); test with the old stylesheet |
| Covering a mate after the idle lock | Risk | Lines reopen per person; accepted cost |

## Contract fit
Needs work until built: folding departs from "nothing is folded" (26 Nov), allowed by the head chef on 1 Dec. Steel header and word states work. Not evidenced: rendered contrast and focus, Extra large text, a busy Friday, reading from the bench, the chef view (not in this step).

## Recommendation
Recommend the blend: B's own-station-first layout with one closed line per other station, A's name Section clean, and C's placement of the station's own Section clean at the top of the right column on section screens. It answers his brief (the Pass screen fits on one screen, the Grill cook's phone page drops from 5060 to 1815 px) with no new reads or rules. Main downside: one more tap to cover a mate's section, again after each lock.

## Chosen
Head chef, 1 December 2026: "build the blend, yes to the right column". The chef view is not in this step.

## Built
`js/cleaning.js` (`dayStations()`, `lineStates()`, the station layout in `daily()`), `css/app.css` (`.cln-station`, `.cln-line`). Lists from `closeLists()`, as Night close. No new read, listener or rule. The pattern: [design patterns](../design-patterns.md), Cleaning by day.

Implemented app, branch at 2641893 plus the fixes after it, the click-test stand-in with the live book's 85 jobs, made-up people, Tuesday 1 December 14:00, real fonts:

| | Today | Preview (blend) | Implemented |
| --- | --- | --- | --- |
| Grill phone 390: page length | 5060 px | 1815 px | 1758 px |
| Grill phone 390: first job starts at | 309 px | 363 px | 328 px |
| Grill phone 390: own rows on first screen | 7 | 7 | 8 |
| Pass phone 390: own rows on first screen | not measured | 6 | 7 of 7 |
| Salads and dessert tablet 768: rows on screen | 9 | not measured | 9 of 9 |
| Pass screen 1920 x 1080 | 16 rows (6 own) | 7 own + 5 lines | 7 own + lines, page fits 1080 |
| Grill screen 1920 x 1080: own rows on screen | 11 of 12 | 12 of 12 | 12 of 12 |
| Extra large text, Grill phone | | | no cut text, no sideways scroll, every line 44 px or more |

Rendered contrast on paper (rgb 251, 248, 241): station name 15.9:1, counts and the arrow 6.7:1, "not sent" 5.3:1 (--small-ink), "refused, try again" 7.4:1 (--bad-ink), quiet headings 15.9:1. Keyboard focus: a 3 px ink ring on the line, kept on the line after Enter opens it.

## Break-it, after building
| Scenario | Status |
| --- | --- |
| A refused save inside a line, closed | **Checked in the click test** (`tests/cleaning-sections.test.js`): on a phone, and on a shared screen through Who did this then Cancel, the closed line says "1 refused, try again" in red ink |
| A held tick inside a line, closed | **Checked**: "1 not sent"; once sent, the read after the save keeps the line open |
| Refresh | **Checked**: lines close once the read lands; a failed Refresh does not close them later |
| The day page and Night close disagree | **Checked** (`tests/night-close-sections.test.js`): Salads and dessert, Pass and Grill show Night close's Pack down and section clean; an unlinked list is a line of its own |
| An old saved stylesheet | **Checked**: each of the 13 jobs drawn once, every line 44 px or more, no sideways scroll |
| A new person on the screen | **Checked**: the lines start closed for the next person |
| Go to Pans pack down from a Grill screen | **Checked**: opens Pans and lands on it, at 390 and 1920 |

## Contract fit, after building
Works: steel header and word states; contrast and keyboard focus as measured; Extra large text on a phone; an older saved stylesheet. Departure, chosen by the head chef: the rest of the kitchen is folded (26 November said nothing is folded); covering a mate's section takes one more tap, again after each lock. Not evidenced: a busy Friday, reading from the bench, the role words on rows (they change in the book's data, a separate step), the chef view (not in this step).
