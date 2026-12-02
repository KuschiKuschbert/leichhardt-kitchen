# Felt taps and the Night close look: the service council

Head chef, 1 December 2026: Night close "looks a bit out of whack and doesn't handle as comfortable as the rest of the app", then "Is the behaviour, how things are getting tapped, modern and fancy enough?", then "Unflatten that and audit the rest of the core for flatness", then "run the council again on the whole matter". This is the round 1 record for three change sets that were built first under the quick check: the Night close look and motion (pull request #965), Felt taps (the core pages) and a settle on a main tab tap.

Role-based analysis by five fresh reviewers (the cook mid-service, the head chef, the skeptic, the new starter, the keeper of the book), not research with staff. Evidence: before and after screenshots at 390 and 1280 px from the click-test stand-in with synthetic data and real fonts, the three diffs, the test results and the contract excerpts (service rules, colour and state checks, the seven references, Try to break it, Where it goes, design misses, action feedback, loading and motion, colour meanings, surface colours). No reviewer ran anything; all measurements are Preview, not a real device.

## Verdicts

| Change set | Cook | Head chef | Skeptic | New starter | Keeper | Result |
| --- | --- | --- | --- | --- | --- | --- |
| Night close look and motion | Build | Build | Build smaller | Build smaller | Build | **Build, 3 of 5**, with the bar repaired |
| Felt taps | Build smaller | Build smaller | Build smaller | Build smaller | Build smaller | **Build smaller, 5 of 5** |
| Tab-tap settle | Don't build | Your call | Don't build | Your call | Your call | **Your call, 3 of 5** |

Felt taps item by item: sheets enter once, keep 5 of 5; the orange flash on a ticked line, cut 4 of 5 (it showed before the server answered, in orange, on a done line); the flash on a new line, keep (the cook would drop its second flash on Close, the skeptic all of it); the press tint on a line's words, 2 keep, 2 your call, 1 cut; the green wash on a confirmed Cleaning tick, keep 5 of 5; the growing section bar, cut 3 of 5 (decoration); the drawn recipe tick, keep.

## Break-it findings

| Scenario | Evidence | Disposition |
| --- | --- | --- |
| Night close, Orders done and Pack down not: the 1 of 5 green bar filled from the left and sat under Pack down, which said "2 left" (skeptic, new starter) | **Reproduced** in the 390 px screenshot | Fixed: no bar; a Done step's own tab wears the green underline. `tests/night-close-finish.test.js` checks only the done steps' tabs are underlined |
| A popup on document.body closes and the next opens within 0.3 s with the same class names: it would open with no entrance, and a cook might tap OK again (keeper) | Risk, from the source | Fixed: a sheet is named by its classes and its heading, so a different popup always enters; the Orders add sheet, which the page redraws on document.body, still keeps still. Checked in `tests/felt-taps.test.js` |
| A thumb scrolling over a line's words could tint rows as if ticked (keeper) | **Not evidenced**: the headless browser shows no pressed state for a simulated finger, even on the tick box | The head chef kept it only if a test passed; it could not, so the word press is cut |
| A Prep tick with no signal, then a retry: the tick flash would land on an unconfirmed tick (skeptic) | Risk, from the source | Gone with the tick flash |
| A tab tap, then a tap on a line within 0.18 s: the page is still settling 16 px (skeptic) | Risk / Not evidenced | Head chef's call: ship; check on the section screen |
| A phone with the new Night close script and an older stylesheet would draw the tick at 300 x 150 (keeper) | Risk, from the source | Fixed: the tick carries its own 16 px size |
| Reopening the guide on another step slid the work in (keeper) | Risk, from the source | Fixed: a fresh open draws still |
| A reviewed step's bare "Done" read like a stray label beside Add order request (cook, new starter) | Seen in the screenshots; it was there before | Fixed: a tick and Done in `--done-ink`, on its own line |

## Contract fit

Works: words carry every state ("1 of 5 done", "✓ Done", Not sent, the slips), reduced motion stills every new movement, the Cleaning wash is green only after the server answered, nothing adds a tap, a line or a pop-up. Measured contrast from the tokens: `--done-ink` on the paper 5.4:1, ink on the orange flash 13.7:1, ink on the green wash 15.1:1. Needs the head chef: Next on a phone scrolls the new step's heading into view, a change to "nothing scrolls by itself" (agreed: it is navigation, not a save). Not evidenced: a real phone, the section screen from the bench, keyboard focus during the motions.

## Chosen (head chef, 1 December 2026)

Apply the council's majority: on Night close, the underline on each Done step's tab instead of the bar, the Done mark, the tick's own size and a still fresh open; in Felt taps, cut the tick flash and the growing bar, and fix popups opening back to back. Ship the tab-tap settle. Allow Next's scroll. Keep the word press only if a test passes: it could not be tested here, so it is cut.

## Round 2: the rest of the book (1 December 2026)

A second read-only audit covered the admin and chef panels, Suppliers, Deliveries, Functions and the front of house screen, Guides, Settings, the to-do, drinks, mail, minutes, the team planner, the recipe manager, the sheets, the PIN and lock screens, and page changes that are not a main tab tap. Five fresh reviewers judged ten proposals; nothing was built first.

| Item | Cook | Head chef | Skeptic | New starter | Keeper | Result |
| --- | --- | --- | --- | --- | --- | --- |
| Ping sheet: a quick second Got it skipped the minutes | Build smaller | Build | Build smaller | Build | Build | **Fix it, no motion** |
| Deliveries: "Delivery saved." names nothing | Build smaller | Build smaller | Build smaller | Build | Build | **Name it, no wash** |
| Minutes: "Signed. Thank you." names nothing | Build smaller | Build smaller | Build smaller | Build | Build | **Name it, no tick, no wash** |
| Kitchen: a new function trip flashes once | Build | Build | Your call | Build | Build smaller | **Build**, only trips that arrive after the first server answer |
| To-do: a new row flashes once | Build smaller | Build | Don't build | Build smaller | Build | **Build**, one shared helper with its cleanup |
| Front of house: a confirmed trip washes green | Build smaller | Build smaller | Don't build | Build | Build smaller | **Build smaller**, after the dark green's contrast is measured |
| Guide steps rise in | Your call | Build | Don't build | Build | Build | **Build**, never the Next bar |
| Supplier minus and plus press tint | Build | Build | Your call | Your call | Build | **Build** |
| Opening a recipe or a Home docket | Don't build | Your call, A | Don't build | Your call, A | Your call, A | **Your call**: the head chef chose the fade (A) |
| PIN boxes settle | Build | Don't build | Don't build | Build | Don't build | **Don't build** |
| Admin and chef panel rooms rise in | Don't build | Your call | Don't build | Build smaller | Don't build | **Don't build** |
| A supplier heading flashes after a jump | Don't build | Don't build | Don't build | Don't build | Don't build | **Don't build** |

Break-it: the double Got it (checked in source by three reviewers, then reproduced in `tests/shift-start.test.js`, which crashes on the old code); a wash tied to a listener's pending snapshot would show green before the server answered (so no wash on Deliveries); opening Kitchen or a reconnect would flash every waiting trip (so only trips first seen after the first server answer); a flash cleaned up only inside `.nb-row` would leave a reduced-motion outline on other lists. Kept still: a wrong PIN or any failure, the guide's step bar, lines leaving a list, filters and folds, Save buttons, Back and Forward, and closing a sheet (its own council if ever).

Chosen (head chef, 1 December 2026): build the three fixes first (pull request A), then the motion that passed and the fade on opening a recipe or a docket (pull request B, one merge).

## Pack down in one tap (2 December 2026)

The head chef: "a lot of pack down tasks are collapsable and have to be ticked separately before the main task can be considered done. Can we have the instructions in line with the pack down task and avoid the extra taps?" 20 of the 25 Pack down jobs carry 1 to 4 checks (about 52); each took open, a tick per check and Record done (a 4-check job 6 taps), and an open job filled most of a phone. Round 1, five fresh reviewers, nothing built first.

| Reviewer | Verdict | Direction |
| --- | --- | --- |
| Cook mid-service | Build | A: the checks as one line, not stacked; keep Undo |
| Head chef | Build | A, small: one line joined with a dot; B buries the standards |
| Skeptic | Build smaller | A narrowed: one tap only from a job not started; ticking four boxes at close is already a rubber stamp |
| New starter | Build smaller | A, with the safety checks kept as ticks (C) |
| Keeper | Build smaller | A through the existing one-tap path; no rules change; guard drafts and saved checks |

Directions: A one tap with the checks as a line under the name; B the checks turned into method text (rejected by all: the per-check record and the standards on screen go); C the checks inline but still ticked one by one (N + 1 taps, the list about three times longer); D no change.

Break-it: one tap from a job marked Unable to complete would turn it done and bury the reason (rules allow a perform from blocked), so only a job not started takes it; a check ticked here or saved (this screen or another) would be run over, so those open the details; Undo then a fresh tap must send every check again (checked); a mis-tap on a shared screen is undone by the box within two minutes and the slip names the job and the cook. Not evidenced: wet-finger taps on the 1920 section screens and the full list length on a phone.

Chosen (head chef, 2 December 2026): A, with every check in the one line (the safety words included), built first and shown in a preview with the draft pull request. `tests/packdown-one-tap.test.js`.
