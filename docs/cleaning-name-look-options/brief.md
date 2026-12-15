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
- **K2, Reproduced, a different place from the one guessed.** A cook on a section that does not lead the page (the older layout), Extra large text, 390 px: the heading "Hot larder: section clean" wraps to two lines at "0 of 1" and fits one line at "1 of 1", so the rows under it move up 10 px on a tick (`cook-390-fry-xlarge.png`). That breaks "nothing moves on a tick" (S1). A fix of its own, outside the designs. Fixed on its own on 15 Dec 2026: every heading count uses digits of one width, and the done number keeps room for the total's digits.

## Round 2: the design frame

One fresh `opus` UI and UX designer, before anything was drawn (role-based analysis from the baseline pictures and numbers, not research with staff).

1. **Must stay visible (390 px, no tap):** whose list this is, one count for it, the first tick box (today 362 px down, after 11 pieces of text, 3 rows in view). On a section-clean day the Pack down and section clean counts are two facts: a design that drops one says where the other shows. A row's state words (Not sent, "Refused, try again", how often) are never cut off.
2. **Loudness budget:** one thing. On a shared screen where the cook is not on the screen's section: whose ticks these are. Missing it means a tick under the wrong name (B1). Refused keeps its red. Nothing on the phone earns loud, nor does the chef's orange "0/50".
3. **Devices:** phone is the design width (one count, the work higher); tablet the same order with more rows; section screen, from the bench, the cook's name and count read first, the screen's section stays left and the rest of the kitchen right; laptop (chef), the extra room shows the groups, not the notices.
4. **Placements** (none is a sheet or pop-up; any change to the chef view needs his OK, both earlier councils left it alone):
   - P1a the header count follows whoever the ticks go to; the screen's own count on its Pack down heading. P1b no header count, each count beside its group heading. P1c both counts in the header with labels ("You: Pans 0 of 11 · Screen: Grill 0 of 9"), the band goes.
   - P2a the small line inline and in full, wrapping like `.cln-often`. P2b the role words move into the existing details fold; the line keeps how often and the state.
   - P3a the same pieces reordered, groups first, notices after. P3b the notice, temperature link and hint fold into one closed line that still says "3 need a first date". P3c the chef's Today in the cook's layout, one line per group with its count.
   - Checks for every P1 and P2: the longest section name at 390 px, Extra large, nothing moves on a tick (K2); new classes fall back to today's column with an old saved stylesheet (K1).
5. **Fiftieth use:** the same number twice on 8 of 14 cook-days; the screen's count over a cook from another section; on the chef's phone, scrolling past the same first-date notice every day. The chef pictures also show "28 jobs" beside "0/27 done so far", and "0/0 done so far" on Final floor clean (the chef view, not covered by #1148).

Chef first: the role words are data; no design rewrites them in code. Change this job is in a chef's open details only, not where a cook reads the words.


## Round 2: three designs

Drawn by the lead from the frame. Each is a **Preview inside the implemented app**: [designs/build.cjs](designs/build.cjs) opens today's real page in the click-test stand-in (the same fixture as the baseline: Wed 2 Dec 2026, 14:00, Ann, 72 jobs) and changes only its words and layout in the browser. Nothing is saved, no read is added. Numbers in [designs/measurements.json](designs/measurements.json), pictures `designs/{a,b,c}-*.png` beside `baseline/`. A preview omits the real stylesheet change, so every class it adds is Risk for K1 until built.

### A: say whose it is (changes the least)

Central idea: keep design M and the chef's Today as they are, and fix the three mistakes in place.
- **Header count** follows whoever the ticks go to. On a shared screen with a cook from another section it reads "You: Pans 0 of 11"; the band below keeps "You: Pans" and its Go to button; the screen's own count stays on its Pack down heading (P1a).
- **Small lines** show in full and wrap (P2a). "0/0 recorded; record each prep" becomes "Record each prep".
- **Chef's Today**: the same pieces, groups first, the first-date, temperature and coverage notices after them (P3a).

### B: one header says it all (rethinks the flow)

Central idea: the header is the one place for counts and whose list it is; the band and the handwritten section title fold into it.
- **Header**, phone: "Grill: 0 of 9 / Your section today", the handwritten section title goes. Shared screen with a cook from another section: "You: Pans 0 of 11" big, "This screen: Grill 0 of 9" small under it, then Go to Pans pack down; the band goes (P1c).
- **Small lines** keep how often and the state only (Every Monday, Wed, Sun, Record each prep, Not sent); the role words move into the job's details fold (P2b).
- **Chef's Today** becomes the cook's layout: a quiet "0 of 50", one line per group with its count ("Grill: pack down 8 left ▾", "Final floor clean Record each ▾"), the search and notices at the end (P3c).

### C: the list speaks for itself (removes the most)

Central idea: no count in the header at all; each count sits beside the list it counts.
- **Header** holds the day and "Checked 14:00 · Refresh" only. The phone's first box rises the same as B's without folding anything. On a shared screen the band stays as today (P1b).
- **Small lines** show in full, as A (P2a).
- **Chef's Today**: no header count; the notices fold into one closed line, "Notes for today / 3 need a first date ▾" (P3b).

### Measured (Preview, 390 px unless said)

| | Today | A | B | C |
| --- | --- | --- | --- | --- |
| Taps to tick a job | 1 | 1 | 1 | 1 |
| Cook phone: first box top / rows in view | 362 / 3 | 362 / 3 | 318 / 4 | 319 / 4 |
| Cook phone: small lines cut short (0 shows only that they wrap) | 4 | 0 | 0 | 0 |
| Cook phone: page length (px) | 3642 | 3712 | 3579 | 3668 |
| Hot larder, Monday: first box top | 371 | 371 | 326 | 328 |
| Tablet 768: first box / rows in view | 427 / 8 | 427 / 8 | 382 / 9 | 383 / 9 |
| Extra large text: first box top | 484 | 484 | 491 | 440 |
| Next box still after a tick (phone, Extra large) | Yes | Yes | Yes | Yes |
| Section screen, Pans cook at Grill: rows / first box | 18 / 554 | 18 / 554 | 18 / 516 | 20 / 510 |
| Section screen: big count is the cook's own | No (Grill's) | Yes | Yes | No count in header; band says Pans |
| Chef phone: first group top / groups in view | 612 / 2 | 345 / 5 | 275 / 5 | 396 / 5 |
| Chef 1280: first group top | 576 | 394 | 324 | 444 |
| Navigation levels | 1 | 1 | 1 | 1 |
| Build (pull requests) | | 1 small (`js/cleaning.js`, css) | 2 (cook page; chef view) | 1 to 2 |
| Relearning | | None | Header reads differently; role words one tap away | Count moves from the header to the headings |
| New reads, listeners or rules | | None | None | None |
| Risk | | Low | Medium: role words behind a tap; group lines mix "0 of 27" and "8 left" | Low to medium: no count at the top of a cook's phone |

Seen in the pictures:
- A's section screen still says "You: Pans" twice (header and band); the band keeps its button.
- B's section screen header reads from the bench at 1.75 rem ("You: Pans 0 of 11"); "This screen: Grill 0 of 9" is small. The cook's own page loses the handwritten section title, which design M chose.
- B's chef lines count two ways: General cleaning "0 of 27", a pack down "8 left". A build would pick one.
- **Corrected after scoring** (head chef, skeptic, keeper, new starter): A's and C's previews did not change "0/2 recorded; record each prep", because the word fix only matched a line that started with the count, and none redraws "Floors after shelving 0 of 0" on the cook page (that is #1148). A and C also keep "0/0 done so far" and "28 jobs" beside "0/27" on the chef's Today; only B's chef lines were honest.
- C's "Checked 14:00 · Refresh" kept its own paper background in the steel header and read as an empty box (the 30 Nov miss; four scorers). A preview fault, fixed in the mix below.
- C's cook phone has no count above the fold until the Pack down heading (one line under the first box's heading), so the opening screen still shows one count, lower down.
- The xlarge picture for C shows the header shorter than A's or B's (the count was the line that wrapped).

### How they differ

| | A | B | C |
| --- | --- | --- | --- |
| Where the counts live | Header (the cook's own) and headings | Header only, two labelled lines on a shared screen | Headings only |
| Whose list it is, on a shared screen | Header and band | Header, band gone | Band, as today |
| Small line | Full, wraps | How often and state; role words in details | Full, wraps |
| Chef's Today | Reordered, notices last | The cook's layout, one line per group | Header count gone, notices folded |
| Handwritten section title | Stays | Goes on the cook's own page | Stays |

### Contract fit, round 2

| Check | A | B | C |
| --- | --- | --- | --- |
| Design M "Say it once" | Needs work: "You: Pans" twice on a shared screen | Needs work: "This screen: Grill" in the header and as the handwritten title | Works on the phone; the band and heading carry it on the screen |
| Flighty, true status (B1, B2) | Needs work: the header shows the band's pack down number without its label, so a Hot larder cook at the Grill screen on Monday reads "0 of 5" where her phone says "0 of 6" (skeptic, Reproduced) | Needs work: the same, and "This screen: Grill 0 of 9" leaves out Grill's section clean | Works: the band keeps "pack down" |
| Surface (steel work book) and state colours | Works, unchanged | Works, unchanged | Works, unchanged |
| Words without colour (Not sent, Refused) | Works (Checked in fixture, unchanged) | Works: state stays on the line | Works |
| Handwritten titles and design M's section title | Works | Proposed departure: section title folds into the header (his OK) | Works |
| Chef's Today, left alone by two councils | Proposed departure, small (order only) | Proposed departure, larger (new layout) | Proposed departure, small (fold) |
| K1 old saved stylesheet | Risk: new wrap class | Risk: `.dz-two`, `.dz-line` | Risk: header readline |
| K2 nothing moves on a tick | Checked (phone, Extra large) | Checked | Checked |
| Contrast, focus, 44 px targets | Not evidenced (unchanged pieces) | Not evidenced for the new header lines | Not evidenced for the fold line |

### Reference fit, round 2

| Principle | A | B | C |
| --- | --- | --- | --- |
| Flighty: what matters now is true | Needs work (the shared screen count, above) | Needs work (the same) | Works |
| Headspace: one name, said once | Needs work (twice on the screen) | Works | Works |
| Airbnb: whose, where, what next together | Works | Works (all in the header) | Needs work (header says none of it) |
| Linear: the work louder than the frame | Needs work (first box unchanged) | Works | Works |
| Things 3: tuck away what is rare | Works (notices last) | Needs work (role words tucked away are read daily by a new starter) | Works (notices folded) |
| Todoist: known facts visible | Works | Needs work (who does it behind a tap) | Works |

## Round 2: scores

Seven fresh `opus` scorers, each given every design, the frame, the packet and the pictures, and none given the lead's preference. Role-based analysis from Preview pictures, not research with staff. Only two gave numbers (out of 10); the rest ranked.

| Scorer | Ranking | Numbers | Their reason in one line |
| --- | --- | --- | --- |
| Cook mid-service | C, A, B | C 8, A 6, B 4 | C puts the band, count and Go to right on top of the list; B hides "Grill chef", which tells a cook the job is theirs |
| Head chef | A, C, B | | A is the least relearning and one small pull request; C's chef fold hides the first dates, which are his to set |
| Skeptic | C, A, B | | C removes a count instead of adding one; A and B show a wrong count on a section-clean day (Reproduced, below) |
| New starter | C, A, B | | C says each fact once, beside its list; B's rows no longer say whose job it is |
| Keeper of the book | A, C, B | | A can be `js/cleaning.js` only, no new class, no old-stylesheet risk; C and B change classes seven tests use |
| Kitchen screen designer | C, A, B | | On the section screen C is the only one that says each fact once; B's small "This screen" count cannot be read from the bench |
| UI and UX designer (scoring) | C, A, B | C 7, A 6, B 5 | C borrows from Airbnb: whose, how many and what next together |

**C first 5 of 7, A first 2 of 7, B last 7 of 7.** Every scorer said the three differ in structure (where the counts live), with A's and C's chef views closest to each other.

**Disagreement, one line each:**
- Head chef and keeper preferred A (cheapest, no relearning). Both moved to the mix below once it kept A's one small pull request and the chef's view as it is.
- C's chef fold ("Notes for today"): taken by the new starter and the UI and UX designer, rejected by the head chef, the screen designer and the keeper (it hides the temperature link and the first dates the chef sets).
- A's chef reorder (groups first): taken by the cook and the screen designer, rejected by the new starter and the head chef (it pushes "3 repeat jobs need a first date" off the chef's first screen).

### Break-it findings, round 2

| # | Scenario | Expected | Observed | Evidence | Disposition |
| --- | --- | --- | --- | --- | --- |
| R1 | Hot larder cook at the Grill screen, Monday, a section clean due | Her count matches her phone (0 of 6) | A and B show "You: Hot larder 0 of 5": the band's pack down number without its label | **Reproduced** (skeptic's own run of the preview, and `base-screen-hot-monday-1920.png`) | A and B rejected; the mix keeps the band's "pack down" label |
| R2 | A cook's phone on a section-clean day, no header count | The first screen says more than Pack down waits | C's first screen shows "Pack down 0 of 5" only; the section clean (0 of 2) is below it | **Reproduced** in `m-hot-tuesday-390.png` before the repair | Repaired in the mix: "Your section today · section clean 0 of 2" under the section name (head chef's follow-up) |
| R3 | A cook with no section of their own (`tests/cleaning-sections.test.js`) | One count for the day | Taking the header count away leaves that cook no count at all | Checked in source by the keeper | The build keeps the header count for a cook with no section |
| R4 | A screen reader on a recorded-each row | Hears the new words | The box's label reads `flowState()`, the old words | Checked in source (`js/cleaning.js`, the tick's aria-label) | Change the words where `row()` and the label both read them |
| R5 | "0/0 done so far" on the chef's Today | The floor clean reads as due | Reads as nothing to do | **Reproduced** (`baseline/chef-390.png`, A and C) | A bug, fixed in the build (or on its own after #1148), whatever is chosen |

## Round 2: the mix and the recommendation

### Compare a mix of all three

| From | Part | Take or reject | Why, and the principle |
| --- | --- | --- | --- |
| A | Small lines in full, wrapping | **Take** (all seven) | Todoist: known facts stay visible. "Supper chef", "Night KP" say whose job it is |
| A | The header count follows the cook | Reject | R1: the number without its label is wrong on a section-clean day; "You: Pans" said twice |
| A | Chef's Today, groups first | Reject | Pushes the first dates, the chef's job, off his first screen (split 2 to 2) |
| B | All counts in the header, band gone | Reject | Says "This screen: Grill" twice; the small screen count cannot be read from the bench; R1 |
| B | Role words into the details | Reject (all seven) | A new starter reads them every day (Things 3: tuck away only what is rare) |
| B | Honest chef words: "Record each", one count per line | **Take** | Flighty: true status. No "0/0 done so far", no "28 jobs" beside "0/27" |
| B | Quiet "0 of 50", no orange | Reject | Design M's chef count; the screen designer and skeptic keep it |
| C | No header count; each count beside its list; the band as today | **Take** (5 of 7) | Headspace: said once; Airbnb: whose, how many and what next together. Gains a row on the phone |
| C | Checked and Refresh in the header | **Take, repaired** | No box of its own on the steel (it read as an empty field); `--muted`, 5.5:1 measured against the header |
| C | "Notes for today" fold on the chef's Today | Reject (3 to 2) | Hides the temperature link and the first dates |

An all-three blend cannot work: B removes the band C relies on, and A's header count brings R1 back. The useful mix is **C's cook page + A's small lines + B's chef words**, with the chef's Today otherwise as it is.

### The combined preview, M

Design `m` in [designs/build.cjs](designs/build.cjs), pictures `designs/m-*.png`, numbers under `m` in [designs/measurements.json](designs/measurements.json). Preview inside the implemented app, same fixture. Lead synthesis, then shown to the two scorers who ranked A first (head chef and keeper), who both said they now prefer it; their repairs (R2's section clean words, the plainer chef words, R3, R4) are in the preview or the build notes.

| | Today | M |
| --- | --- | --- |
| Taps to tick a job | 1 | 1 |
| Cook phone, Wednesday: first box / rows in view | 362 / 3 | 319 / 4 |
| Cook phone, Tuesday with a section clean: first box / rows | 371 / 3 | 345 / 4 |
| Small lines cut short | 4 | 0 |
| Tablet 768: first box / rows | 427 / 8 | 383 / 9 |
| Extra large: first box | 484 | 440 |
| Next box still after a tick (phone, Extra large) | Yes | Yes |
| Section screen, Pans cook at Grill: rows / first box | 18 / 554 | 20 / 510 |
| Section screen: a count over the cook that is not theirs | Yes (Grill's in the header) | No |
| Chef phone: first group / groups in view | 612 / 2 | 612 / 2 (unchanged on purpose) |
| Read line contrast on the steel header | | 5.5:1 (computed from the rendered colours) |
| New reads, listeners, rules | | None |
| Build | | 1 pull request, `js/cleaning.js` and its tests |

What M shows: "0 of 2 recorded; record each prep" (the 2 is real records, kept), "Record each" where nothing is counted, "Your section today · section clean 0 of 2" on a section-clean day, and on the chef's Today "27 left" with "Shared and section jobs. Some are recorded each time."

### Recommendation

**Recommend M: C's cook page (no header count, each count beside its list, the band as today) + A's small lines in full + B's honest chef words, with the chef's Today otherwise unchanged.**

It beats C alone because C left "0/0 done so far" on the chef's view and a section clean nobody sees on the phone's first screen. It beats A because A's header count is wrong on a section-clean day (R1) and says "You" twice, and it gains nothing on the phone. Principles: Flighty (every count true), Headspace (each fact once), Airbnb (whose, how many, what next together on the section screen), Todoist (who does the job stays on the row).

**Main downside:** a cook's phone has no single count at the top; how far along they are is the count beside Pack down. The fiftieth use of that is Not evidenced, and the chef's phone still shows two groups on its first screen.

**Needs his OK:** the cook's header count goes (design M's), and the group words on his Today change (a view both earlier councils left alone). No sheet, pop-up, tab or button is added.

**Still to check in the built app:** the read line in the header with an old saved stylesheet (K1) and at 1920 px; dark mode contrast; nothing moving on a tick at Extra large on the section screen; a cook with no section keeps a count (R3); `tests/roles.test.js`.

### Build notes (keeper)

- Wrap the small lines with the inline style `metaAttrs()` already uses: no new class, no K1 risk.
- The read line moves into the header with its own inline style; `.cln-readline` keeps its rules for the old stylesheet.
- Change the words in `row()` and the tick's aria-label together; leave `flowState()`'s hashed snapshot alone (`tests/cleaning-core.test.js`).
- Tests that change their expected words (never loosened): `tests/cleaning-schedule.test.js` (the cook's count), `tests/cleaning-sections.test.js` (the header count), plus new checks for "Record each", the section clean words and the chef labels. A cook with no section keeps the header count.
- Chef first: "CELLAR staff" and "Senior chefs x 3" show on the cook's page but are changed only from the chef's Today. Listed in `docs/chef-first.md`, not this build.

## Chosen

**15 December 2026, the owner: "Build the recommended Cleaning design M".** The name stays Cleaning. M is built in one pull request (`js/cleaning.js` and its tests): no count in a cook's header when their section leads (a cook with no section keeps the day's count), Checked and Refresh in the header on the steel, each list's count beside its heading, small lines in full, "Record each" and "1 of 2 recorded" on rows, "section clean 0 of 2" beside the section's name when Pack down leads, and one way of counting on each group line of the chef's Today. Remeasure the implemented app against this brief's M numbers before it is ready. Built and merged on 15 Dec 2026 (#1149), within 1 px of the M preview.

**Checked in the built app, 15 Dec 2026** (the click-test stand-in, Ann on Grill, Monday 14:00; `tests/cleaning-sections.test.js`, "design M readable and still"):

| Still to check | Result |
| --- | --- |
| Dark mode contrast | Not relevant: the book has one look, no dark mode. Its own colours measured instead, composited on each piece's real surface: the header words 5.51:1 on the steel ("Checked 14:00"; Refresh 13.03:1), the small lines, counts, section clean words and hints 6.73:1. All pass 4.5:1 at 390 and 1920 px, normal and Extra large text. |
| Nothing moves on a tick at Extra large on the section screen | Checked: a tick in the leading Pack down moves none of the 17 rows, headings and lines, at 390 px and on the 1920 x 1080 touch section screen, normal and Extra large. A heading count's own width was fixed apart (K2, #1150). |
| The read line in the header at 1920 px and with an old saved stylesheet (K1) | Checked in #1149 (the old stylesheet step and the two-column section screen step). |
| A cook with no section keeps a count (R3); `tests/roles.test.js` | Checked in #1149. |

Not evidenced still: reading from the bench, a busy Friday, the live 85-job list and a real phone.
