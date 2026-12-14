# Cleaning: its name and its look, a third time. Council brief

15 December 2026. The owner asked for a fresh council on Cleaning's tab name and page design ("yes run the council on Cleaning's name and design"), after being told two councils had already chosen both (26 November: design M, the name stays Cleaning; 1 December: Cleaning by day). The council advises; the head chef decides. Nothing in the app changes until he chooses.

Source commit `b4bee4e9` (main at `eda72317` plus this folder). Role-based analysis by fresh agents, not research with staff. Measurements are **Preview of the implemented app**: the click-test stand-in running today's real page with the book's own job lists (72 jobs) under four made-up sections, made-up people, Wednesday 2 December 2026, the book's own fonts. The live book has 85 jobs, a Pass section and a Dishy: bench reading and a busy Friday are Not evidenced. Proposal: [proposal.md](proposal.md). Packet: [round1-packet.md](round1-packet.md). Today's page: [baseline/](baseline/) (script [designs/baseline.cjs](designs/baseline.cjs)).

## Round 1: should we change it?

Five fresh reviewers (`opus`), the same proposal, packet and pictures.

| Reviewer | (a) The name | (b) The look | Their one change |
| --- | --- | --- | --- |
| Cook mid-service | Don't build: keep Cleaning | Build smaller: the phone and the section screen header | One count per screen, said once, next to the list it counts |
| Head chef | Don't build: keep Cleaning | Build smaller: words and counts only, one small pull request | One header count that matches whoever the ticks go to; no "0 of 0"; plain small lines; the chef's Today shows a group on the first phone screen |
| Skeptic | Don't build: keep Cleaning | Build smaller: most of it is approved contract | Fix "0 of 0" now as a fix; narrow the look to the chef's Today view |
| New starter | Don't build: keep Cleaning | Build smaller | One count at the top that says whose it is ("Your pack down: Pans 0 of 11") |
| Keeper of the book | Don't build: keep Cleaning | Build smaller: no reads, listeners or rules | The header count against the band, and "0 of 0", first; the chef view in its own pull request; no merge with Night close |

**Verdict, the name: Don't build (5 of 5). Keep Cleaning.** Nothing since 26 November shows the word failing; all ten names fit the tab bar, so the tab bar cannot choose; Pack down, Close and Clean & close each clash with a word already in use (the Pack down heading on the page, Night close on Home); and Cleaning is already a step of Night close and a guide category. A rename touches about 35 to 40 strings the team reads in 9 files, 162 lines in 48 test files and `js/fools.js` (keeper, counted with grep), and a half-updated phone would show both names.

**Verdict, the look: Build smaller (5 of 5).** Fix what can cause a mistake, not the approved look:

1. **The header count says whose list it is.** On a section screen with a cook from another section the big header count is the screen's ("Grill: 0 of 9") while the band says "You: Pans, pack down 0 of 11": a Pans cook could tick Grill jobs under their own name and not notice (new starter, cook, head chef, keeper). On a phone the header and the Pack down heading show the same number on a day with no section clean.
2. **"0 of 0" goes.** "Floors after shelving 0 of 0" heads a floor clean that is not done: a job counted by what is recorded reads as nothing due (all five; Reproduced in `cook-390-full.png`). Say "Record each" there, as Night close already does, in `js/cleaning.js` only: changing `js/cleaning-core.js` means a `CLEAN_V` bump and a recount of every past day (keeper).
3. **Plain small lines.** "CDPS", "CELLAR staff", "Senior chefs x 3", "0/0 recorded; record each..." cut short (new starter, head chef). The role words are the book's data, changed in Repeat jobs.
4. **The chef's Today view** shows no job group on the first phone screen (head chef, skeptic). The keeper wants it in its own pull request; the cook would leave it out.

**Out, 5 of 5 or close:** a rename; the handwritten job titles (approved look); where Shared kitchen sits (his 1 December choice); a merge with Night close (they already share `closeLists()` and the same rows).

**Disagreement, one line each:**
- Skeptic: the count is not really said twice. `staffCount()` (`js/cleaning.js`) counts Pack down plus Section clean, so it only matches the Pack down heading on a day with no section clean, as in the fixture. Dropping either count loses a different fact on a section-clean day.
- Skeptic: narrow the look to the chef's Today view; the cook's page is approved contract. The cook, the new starter and the keeper put the section screen's header first.
- Cook: leave the chef view out (not a service problem). Head chef and skeptic put it in.

### Break-it findings, round 1

| # | Scenario (role, state) | Expected | Observed or hypothesis | Evidence | Smallest repair or check | Disposition |
| --- | --- | --- | --- | --- | --- | --- |
| B1 | Ann on Pans at the Grill section screen | She ticks her own Pack down | The header's big count is Grill's; hers is in the band under it | Layout Checked in the baseline fixture (`station-1920-pans-cook.png`); a wrong tick is Risk | The header count follows whoever the ticks go to, or names its section | Into round 2 |
| B2 | Any cook at close, floors last | The floor clean reads as due | "Floors after shelving 0 of 0" reads as nothing to do | **Reproduced** (`cook-390-full.png`); source: a recorded-each job's total is what is recorded (`js/cleaning-core.js`) | Words, not a count, on a recorded-each group, in `js/cleaning.js` only | Into round 2, or a fix of its own |
| B3 | A section-clean day | Each count says one fact | Dropping the header or the Pack down count loses Section clean or Pack down | Risk / Not evidenced (the fixture has no section clean due) | Rerun the baseline on a day with a section clean due | Into round 2 |
| K1 | An old saved `app.css` meets a new lazy page | The page reads, nothing twice | `tests/cleaning-sections.test.js` checks today's classes with the old stylesheet; a new class is Risk until it joins that list | Checked for today's classes; new ones Risk | Add every new class to the old-stylesheet step | Into the build plan |
| K2 | A long header count at Extra large text ("Fryers, salads and dessert: 3 of 11") | Rows stay still on a tick | It may wrap and move the rows | Risk / Not evidenced | The first row's top before and after one tick at 390 px, Extra large | Into round 2 |
| K3 | A rename, 1 April | The tab's joke follows the name | `js/fools.js` looks the tab up by its label; no test notices | Checked in source (no crash, the joke is lost) | Not needed while the name stays | Closed with the name |

### Contract fit, round 1

- **The name works as it is.**
- **The look needs work** in two places that break a chosen rule: the header count against the band on a shared screen (design M: "Say it once", where you are and whose), and "0 of 0" (Flighty: status must be true). Both can be fixed inside design M and Cleaning by day.
- **Departures that would need his OK:** dropping the handwritten titles, moving or folding Shared kitchen, a merge with Night close, and changing the chef's Today view (left alone by both earlier councils).
- **Not evidenced:** Not sent and refused rows (not pictured), reading from the bench, a busy Friday, the live 85-job list, Extra large text on the new counts.

### Reference fit, round 1

- **Flighty** (status must be true): "0 of 0" and the screen's count over a cook from another section. Every reviewer.
- **Headspace** (one name for each thing, said once): keeping Cleaning; one count said once.
- **Airbnb** (whose job, where, and what next, together): the band and the header on a shared screen (new starter).
- **Linear** (the work louder than the frame): the phone's first box at 362 px (cook, head chef).
- **Things 3** (tuck away what is rare): the skeptic's case for limiting the chef view work; the head chef's case for a group on the chef's first screen.
- **Duolingo** (honest feedback): a tick already says Saved without colour (tick, strike-through, "Ann · 14:00", a message naming the job). Works.

### Checked after round 1, before the frame

[designs/days.cjs](designs/days.cjs), the same fixture over Monday 30 November to Sunday 6 December, numbers in [baseline/days.json](baseline/days.json).

- **The skeptic was right about the count (B3).** The header counts the station's Pack down and its Section clean together. On 6 of 14 cook-days in the fixture a section clean is due and the two numbers differ (Hot larder, Tuesday: header "0 of 7", Pack down "0 of 5", section clean "0 of 2"). On the other 8 they are the same number. So "said twice" is only true on a day with no section clean: no design may drop either count without saying the other fact somewhere.
- **Not sent** (held tick): the row says "Not sent" in words (`cook-390-not-sent.png`). **Refused**: "Refused, try again" in red under the job, the box tinted (`cook-390-refused.png`). Both read without colour. Checked in the fixture.
- **K2, Reproduced, a different place from the one guessed.** A cook on a section that does not lead the page (the older layout), Extra large text, 390 px: the heading "Hot larder: section clean" wraps to two lines at "0 of 1" and fits one line at "1 of 1", so the rows under it move up 10 px on a tick (`cook-390-fry-xlarge.png`). That breaks "nothing moves on a tick" (S1). A fix of its own, outside the designs.

