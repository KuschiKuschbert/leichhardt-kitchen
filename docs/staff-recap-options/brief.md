# Your season in the book: brief

Started 1 December 2026, source `3124dca`. The proposal and idea list: [proposal.md](proposal.md). Role-based analysis, not research with staff.

## Round 1 verdict: Build smaller (4 of 5)

| Reviewer | Verdict | Keep | Cut |
| --- | --- | --- | --- |
| Cook mid-service | Build | 1, 2, 4, 5, 6, 10, 11, 16 to 19 | 3, 7, 8, 9, 12, 13, 14, 15 |
| Head chef | Build smaller | 16 to 19 now; 1, 4, 5, 6, 10, 11 next year | 2, 3, 7, 8, 9, 12 to 15 |
| Skeptic | Build smaller | 16 to 19, 2 or 3 reliable personal counts | 6, 8, 12, 13, 14, 15 |
| New starter | Build smaller | 16 to 19; 2, 10, 11 when there are enough records; 4, 5, 7 without a number | 1, 6, 8, 9, 12, 13, 14, 15 |
| Keeper | Build smaller | 16 to 18 now; personal panels once a field has a full season | (by data) |

**What to cut, where they agree:** 8 minutes signed, 12 first day, 13 rostered with most, 14 pings, 15 usual drink (4 or 5 of 5). Cooling checks (6) cut by 3 of 5: it reads as an audit.

**What all five keep:** the kitchen's season (16 to 18) and the head chef's typed line for each person (19).

**Disagreement**
- The cook would build personal counts now. The other four want few or none until the fields have a full season.
- The new starter would drop raw counts (1) and keep "things you helped with" without a number.

## Leading break-it findings (all Risk / Not evidenced)

1. **Wrong credit on a shared screen.** Ticks from before `preparedById` credit the signed-in chef. Repair: count only `preparedById` ticks and personal-device `doneById` ticks; print "counted since [date]" on each stat. Check: a script fixture without `preparedById`.
2. **A thin recap.** A new starter sees a row of small numbers, which reads as "you did nothing". Repair: hide any panel under a threshold; fill with the kitchen's panels and the head chef's line.
3. **Shown to the wrong person.** A Home card on a shared screen opens someone else's recap, or is read by whoever walks past. Repair: personal devices only (shared screens reach it from the chef hat or Settings), and a rules emulator row that a person reads only their own `recap/{id}`.

Also: the backup file holds only 45 days, so the season must be read from Firestore (about 6,000 to 12,000 reads once; proposal corrected). Label each recap "to [date]" so a January view is not taken as live. `receivedById` always equals the writer (`firestore.rules`), so deliveries mean "checked in by you".

## Contract fit (round 1)

Needs work. Off the service pages, lazy and one read per phone: fits. Not settled: a full-screen panel sequence is a pop-up and needs the head chef's OK; Home placement on shared screens clashes with the "<name>'s day" handover rule (`docs/home-staff-first.md`); the 390 px opening screen with the card is not measured.

## Next

The head chef picks the ideas, then round 2 draws three designs.

## The head chef's pick (1 December 2026)

"I like your recommendations, we want to keep it positive with good numbers and motivations."

- **Panels:** the kitchen's season (16), the dish the kitchen made most (17), the biggest function (18), the head chef's line for each person (19), your most-made prep item (2), recipes you made for the first time (10), new sections you worked (11). Reliable attribution only, "counted since [date]", thin panels hidden.
- **When:** "some kind of acknowledgement message for everyone once they've signed in between the last week of December and the end of the first week of January". Read as 25 December to 7 January, Queensland time (to confirm). One live showing, with the choice to skip.
- **Kept:** "for 4 months in their account no matter if shared screen or personal device". Read as to 7 May 2027 (four months after the window closes; to confirm).
- **Look:** "motions, animations and transitions with particle effect and all that, like Spotify".

This settles the round 1 questions on the swipe-through (the head chef's OK for one live showing after sign-in, skippable) and on shared screens (allowed, behind the person's own PIN).

**Clash to design for:** the New Year show (`docs/seasonal-celebrations.md`) plays at the first Home view on 31 December and 1 January, the same moment as the recap's live showing.

## Round 2 design frame (UX and interaction designer, 1 December 2026)

1. **Must stay visible:** after the showing ends or is skipped, the cook lands where the sign-in rules already send them (Home with Your day and Now and next, or their own page). No band or card stays on the 390 px opening screen afterwards.
2. **Loudness budget:** only the one live showing is loud. Missing it costs the kitchen nothing, so it plays only when nothing is waiting. The saved entry and the admin preview stay quiet paper.
3. **Devices:** phone is the design width, panels fill the screen; tablet the same flow in a centred frame; section screen: the headline number reads from the bench, Skip in words and reachable, privacy from passers-by Not evidenced; laptop (1280, 1920): the admin preview and the head chef's lines.
4. **Placements:**
   - Live showing: full-screen after a PIN that lands on Home (a pop-up, OK given by the head chef); a quiet offer on Home the person taps; or deferred on a shared screen while a sign-in keeps its page (unsent work, a waiting tap). A cook signing in at 18:30 on 2 January to tick a line keeps the list (service rule 3).
   - Skip: top corner in words, 44 px, first focus (risk: the PIN tap lands on it) or a bottom dock (risk: a thumb hits it). Skip counts as the one showing.
   - Moving between panels: tap halves and swipe with progress segments (buttons for a mouse); auto-advance (too quick from the bench, stops with reduced motion); or a scroll page (less like Spotify).
   - The saved recap until May: a chef hat menu row, its own route behind the PIN, or a quiet Home line (risk: four months on Home).
   - The head chef's preview and line: an admin page listing everyone, a field in each People row, or a side preview from 1280 px.
   - New Year show: the recap's particles never run with it. The recap plays first; the show starts when it closes.
5. **Fiftieth use:** "shown" must be stored with the person, not the device, or it replays on a second screen; on 1 January recap then show then a late Prep; a four-month Home line becomes the band that never clears.

## Round 2: three designs (Preview, synthetic data)

Previews in [previews/](previews/): `a-story.html`, `b-page.html`, `c-unwrap.html`, sharing `shared.js` (synthetic season for "Jordan Lee", mock Home shell, one canvas particle engine in the book's palette) and `shared.css` (tokens copied from `css/app.css`). Add `?still` to any preview for the reduced motion version, `?p=N` to open at panel N. Screenshots in `previews/shots/` at 390 x 844, 768 x 1024 and 1920 x 1080, taken with Playwright Chromium. The mock Home is a shell, not the real page: Implemented app measurements are still to come.

All three show the same seven panels: the kitchen's season, the dish we made most, our biggest night, your dish (counted since), new to you (counted since), new sections (counted since), and the head chef's line. All three keep Skip in words, never auto-start a second time, stop particles on a hidden tab and with reduced motion, and cap particles (160 on a phone, 320 from 600 px).

### A: The story (changes the least of Home, borrows the most from Spotify)

After a PIN that lands on Home, a full-screen story covers it: progress bars at the top, Skip top right, tap the right side for the next panel and the left for back, swipe on a phone, arrow buttons for a mouse. Each panel has its own colour and effect: sparks on the cover, confetti rain for the kitchen's numbers, steam for the dish, fireworks for the biggest night, a confetti burst for your dish, cards sliding in for new recipes, stamps landing for new sections, and a finale of fireworks and confetti on the head chef's note. Numbers count up. On the tablet and section screen it is a phone-shaped frame in the middle with Home dimmed behind. Saved: **Your season, until 7 May** in the chef hat menu.

### B: The page (rethinks the flow: a page, not a pop-up)

After a PIN that lands on Home, the book opens its own page, `#/season`, instead of Home. The top bar and Back stay; a thin progress line fills as you scroll. Each chapter fills the screen and plays as it arrives: words rise, numbers count up, recipe cards flip down, section bars grow, and the head chef's note writes itself letter by letter before the finale. A dock at the bottom keeps **Skip to Home** in reach the whole way. Saved: **Your season** in Settings.

### C: Unwrap on Home (removes the most: no pop-up, no new page)

After a PIN that lands on Home, a dark gift card sits at the top of Home, with the mascot: **Your season, Jordan. A thank you from the kitchen. About a minute.** with **Open it** and **Skip**. Open bursts confetti and turns the gift into a deck in place: one card flips at a time, every 7 seconds or on a tap, with Pause, Close and Next card. Your day and Now and next stay just below. Close or Skip folds it away for good. Saved: **Your season, until 7 May** in the chef hat menu.

### How they differ

| | A: Story | B: Page | C: Unwrap |
| --- | --- | --- | --- |
| Placement | Full-screen pop-up over Home | Its own page and route | Inline at the top of Home |
| Starts | By itself after the PIN | By itself after the PIN | Waits for Open it |
| Moving on | Tap sides, swipe, arrows | Scroll | Auto every 7 s, tap, Next card |
| Saved in | Chef hat menu | Settings | Chef hat menu |
| Home while it plays | Covered | Not shown | Visible below |

### Measured (Preview)

| | A | B | C |
| --- | --- | --- | --- |
| Taps to skip | 1 | 1 | 1 |
| Taps to see all seven panels | 7 | 0 (6 scrolls) | 1 (Open, then auto) or 7 |
| Taps to open it again later | 2 (hat, row) | 3 (hat, Settings, Open) | 2 (hat, row) |
| Home lines visible at 390 while it plays | 0 | 0 | Your day header only (deck 530 px); gift unopened: Your day and Now and next |
| Home lines at 390 after it ends | unchanged | unchanged | unchanged |
| Main task taps (Prep) | unchanged after Skip (+1 during) | unchanged after Skip (+1 during) | unchanged (Prep tab works with the gift open) |
| New pop-up | yes (OK given) | no (a page) | no |
| Sideways scroll 390, 768, 1920 | none | none | none |
| Script errors | none | none | none |

Contrast (computed from the tokens): white text on the panel colours 5.05 to 14.35 (the brighter `--accent` panel failed at 3.54 and was changed to `--small-ink`); Solid buttons moved to `--accent-ink` (5.05). Rendered contrast with particles over text, dark mode and focus on real devices: Not evidenced.

Not evidenced in any preview: the sign-in path itself (deferral when a sign-in keeps its page), where "shown" is stored, the New Year show hand-off, performance on a slow phone, the admin preview of everyone's recap.

### The head chef's preview and lines (same for all three, not drawn yet)

An admin page, **Seasons**, listing everyone with each person's panels as they will show (thin ones marked Hidden) and a text box for the head chef's line, with a side preview of the story from 1280 px. Lines are saved on the person's `recap/{staffId}` document; staff read only their own.
