# Your season in the book: brief

**2 December 2026: the full Wrapped.** The rules were restructured to make room (#974, #975), so Your season is back to the design: private personal panels, the head chef's lines and the kitchen's panels (see the end of this brief).

**Chosen, 1 December 2026:** the offer every time (C's quiet paper offer on Home opening A's story, saved in the chef hat menu), the still texture blend (`previews/mix.html?start=offer&tex=m`), and the name **Your season**. Dates confirmed: 25 December to 7 January, kept to 7 May 2027.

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

## Round 2 scores (seven reviewers, out of 10)

The reviewers were briefed before `main` renamed the council's UX designer to a UI and UX designer; the UX scorer used the earlier brief.

| Reviewer | A Story | B Page | C Unwrap | Recommends |
| --- | --- | --- | --- | --- |
| Head chef | 8 | 5 | 7 | A, with C's offer when the sign-in keeps its page or work is waiting; Skip armed after a short delay |
| Cook mid-service | 6 | 5 | 7 | C's offer opening A's story |
| New starter | 6 | 7 | 8 | C, no auto turn, B's "Kept until 7 May", A's Next wording |
| Skeptic | 5 | 4 | 7 | C's offer opening A's story, saved in the chef hat |
| Keeper | 6 | 4 | 7 | C with A's tap-through |
| Kitchen screen designer | 6 | 5 | 7 | C's placement with A's Back and Next, no auto-advance |
| UX and interaction designer | 7.5 | 5 | 6.5 | A, with B's saved route and C's cover line |
| **Total** | **44.5** | **35** | **49.5** | |

All seven agreed the designs differ structurally, and that blending all three is worse than a two-way mix: "starts by itself" and "waits for Open" cannot both hold, and tap, scroll and auto-advance are three ways to move. Everyone rejected B's route takeover and Settings as the saved place, and C's 7-second auto turn.

**Disagreement:** five want the story to wait for the cook's tap every time. The head chef reviewer and the UX designer want it to start by itself, as the head chef asked, with the offer only when the moment is wrong.

## Mix considered

| From | Part | Take or reject | Principle | Why |
| --- | --- | --- | --- | --- |
| A | Story player, progress bars, panel effects, finale | Take | Duolingo (real work, clear progress) | The Spotify feel the head chef asked for |
| A | Tap halves of the screen | Take on panels, off on the last panel and under buttons | Linear (one way to move) | Reproduced: the tap zones covered Back to the book |
| A | Skip first focus at once | Reject | Headspace | A PIN tap could land on it: Skip now waits 600 ms, Next has focus |
| A | Invented lines ("never ran out", "Every plate went out") | Reject | Only confirmed facts | The data does not hold them |
| B | Scroll page and `#/season` route | Reject | Linear (no second navigation) | Breaks the first sign-in contract; `lastKeep()` would save it |
| B | "Kept for you until 7 May" always visible | Take | Headspace | Skip no longer feels final |
| B | Saved in Settings | Reject | | 3 taps; Settings is for setup |
| C | Quiet offer on Home, Open | Take, only when the story is held back | Things 3 (today's work stays visible) | An 18:30 sign-in keeps its list |
| C | Charcoal gift card | Reject | Surface colours | Charcoal means a live board; the offer is paper |
| C | 7 s auto turn | Reject | Flighty (no unasked movement) | Too quick from the bench and for second-language readers |
| C | Chef hat menu row | Take | | 2 taps to open it again |
| New starter | Head chef's note in plain type, signature in hand script | Take | Headspace | Script is the hardest thing to read |
| Screen designer | "Counted since" at full opacity, 16 px | Take | | Was 3.5 to 4.1:1 with opacity; now 4.76:1 on `#C2451A`, 5.27 on `#B83F15`, 7.27 on `#1E5E3D` (computed). The white focus ring in the mix is unmeasured (A's measured 1.43:1) |

## Recommendation: the mix (`previews/mix.html`)

**Recommend A's story, opened by itself only at a calm moment, otherwise from C's quiet offer, and saved in the chef hat menu.**

Review status: a lead synthesis of parts the seven reviewers took from A and C. The combined preview was measured but not re-scored by the council.

- **Starts by itself** when the sign-in lands on Home with nothing waiting: the first sign-in of the kitchen day, no unsent work, no list it is returning to, and on 31 December and 1 January after the New Year show has ended.
- **Otherwise held back:** a paper offer at the top of Home, **Your season is ready. A thank you from the kitchen. About a minute.** with **Open** (`?start=offer`). It is 82 px at 390 (Your day ends at 398 px, 306 px without it). It stays until opened or until that kitchen day ends. Holding it back does not count as shown: the next calm sign-in in the window plays the story. "Shown" is written only when the story starts (Skip or Back to the book still counts); the offer appearing does not. Proposed for the head chef: on 31 December and 1 January the offer only, so the story and the New Year show never play back to back.
- **Moving on:** Next and Back buttons in words, tap the sides or swipe; no auto turn. "1 of 7" counts the panels after the cover.
- **Skip** in words, waits 600 ms after opening so a PIN tap cannot land on it. Skip counts as the one showing.
- **Saved:** **Your season, until 7 May** in the chef hat menu, 2 taps, on a shared screen or a personal device.

Why it beats the alternatives: it keeps the head chef's one live showing and the Spotify feel (A's strongest point), and answers the five reviewers' main fear, a cook signing in mid-service to tick a line, with C's offer. B adds nothing the mix lacks. Main downside: the "calm moment" rule is the one part nobody has seen work in the real app; it needs emulator and click tests before release. If the head chef prefers, the same preview with `?start=offer` is the five reviewers' version: the offer every time.

### Measured (Preview, `mix.html`, Playwright Chromium, 390, 768, 1920)

| Check | Result |
| --- | --- |
| Double tap on Next | moves one panel (was two in A and C): Checked |
| Back to the book on the last panel | closes at every width (A: unreachable, Reproduced by the skeptic): Checked |
| Skip tapped at once after opening | ignored; after 600 ms it closes: Checked |
| Particles 1.5 s after close | 0 painted pixels (A, B and C kept painting, Reproduced by the keeper): Checked |
| Hidden tab | timers and particles stop: in code, not measured |
| Sideways scroll, script errors | none |
| Taps: skip 1, see all 7 (story starts itself) 7, (held back) 8, open again 2 | |

### Break-it findings and their disposition

1. **Last button unreachable (A).** Reproduced; fixed in the mix and checked.
2. **Double taps, timers after close, hidden tab.** Reproduced in A and C; fixed in the mix (one timer list, cleared on close and on a hidden tab, 350 ms between moves) and checked except the hidden tab.
3. **Shared screen at 18:30 on 2 January; "shown" on the wrong device.** Risk, not evidenced. Repair: store "shown" with the person in a create-only `recapSeen/<season>_<staffId>` record, own read only, written when the showing starts (keeper; not on `recap/{staffId}`, which the script rewrites). No answer or a cached answer plays nothing. Hold the story back while a sign-in keeps its page or work is unsent; a held-back person is not marked shown and gets the story at the next calm sign-in. Emulator and click tests before release.
4. **New Year show hand-off.** Risk. The story plays only after the show ends; the show waits for the story's timer list to be empty. A click test on the test clock.
5. **Layering.** The real overlay goes through `sheetBusy()` and `sheetNext()` and sits below pings and the function pop-up (keeper), never at its own z-index.
6. **Processor.** A at 390 with the processor slowed 4 times used 386 to 706 ms of main thread a second against the New Year show's 270 to 300 (keeper, headless, overstated). The real build caps particles lower on a phone and measures again.

### Contract fit

Needs work before release: rendered contrast with particles over text and in dark mode, the 1920 section screen read from the bench, the calm-moment rule, per-person "shown", the 7 May cut-off in the rules (`until` on the record, end of 7 May Queensland is 14:00 UTC), and the admin page for the head chef's lines. Fits: no new tab or bar button, one pop-up with the head chef's OK, the offer in paper not charcoal, words on every control, reduced motion plays no particles or auto movement.

### Build plan (after the head chef chooses)

1. Rules: `recap/{staffId}` (own read, head chef all, read refused after `until`) and `recapSeen` (create-only, own), with emulator rows; publish before the client.
2. Script `scripts/season-recap.mjs`, run by hand, dry run first: reads the season once (about 6,000 to 12,000 reads), writes one document per person and one for the kitchen; thin panels marked hidden.
3. Admin: Seasons page to read everyone's panels and type each line.
4. Client: one lazy script and css, the calm-moment rule, the offer, the chef hat row, tests. Ship by mid December.

## Texture round (1 December 2026)

The head chef: "Can we run that council again and make the background graphics look not so flat? Give it some sort of fancy texture or something!"

### Frame (UI and UX designer)

- **Must stay readable:** the headline number from the bench (3:1), the small label and "Counted since" (4.5:1), and Skip, Back and Next. The head chef's note card stays plain paper.
- **Loudness budget:** the number is the loud thing. The texture is on screen the whole time, so it is the quietest layer. `#C2451A` sets the limit at 4.76:1 plain: on orange, the texture may only darken. Measure the lightest rendered pixel under each word, not the token.
- **Devices:** grain reads on a phone and disappears from the bench; on the 1920 section screen only large shapes of light and dark read. Scale to the frame, not the screen.
- **Directions:** a kitchen material on each panel (no steel, which means work; no sage, which means people); light and depth (the cheapest; a glow that lights the middle fails on orange); a moving layer (competes with the particles, so only one thing moves at a time, transform and opacity only, it stops on a hidden tab and once the panel settles). With reduced motion there are no particles, so each must still look rich when nothing moves. A `data:` tile needs no change to the security header.
- **Fiftieth use:** a cook sees it one to three times; the fiftieth view is the head chef's preview of everyone (keep it still there) and cooks watching a section screen.

### Three textures (Preview, `previews/mix.html?tex=a|b|c`, `textures.css`)

All three sit on one layer under the words and particles, take no tap, and use only CSS gradients and two small SVG tiles inside the stylesheet (no image files, no new outside service). With reduced motion nothing in them moves.

- **A, kitchen materials (still).** Charcoal panels are cast iron: a soft light from above, a mottled iron pattern and a dark vignette. Orange panels are spun copper: fine rings from the bottom edge and a darker brushed band. Green panels are enamel tiles: a 72 px tile grid with dark grout and a vignette. Fine grain over all.
- **B, light and depth (breathes once).** A warm key light from above and out of focus lights (bokeh) on charcoal; on orange and green the lights are dark circles and a deep vignette, so nothing lightens the words. The bokeh swells once over 9 s per panel, then rests.
- **C, moving shapes (drifts once).** Three large soft colour fields drift and turn over 9 s per panel, then rest, behind a faint repeat of kitchen tools (plate, whisk, knife, a leaf). On orange and green the fields are darker shades of the panel.

| | A Materials | B Light | C Shapes |
| --- | --- | --- | --- |
| Moves | No | Once, 9 s, swell | Once, 9 s, drift plus pattern slide |
| Different per panel colour | Yes (iron, copper, tile) | Light on charcoal, dark on colour | Colour fields per panel |
| Reads from the bench at 1920 | vignette and tile grid | key light, bokeh | colour fields, tool pattern |
| Lowest contrast under small words (390, 768, 1920) | 4.73:1 | 4.76:1 | 4.64:1 |
| Headline number, lowest | 7.37:1 or more off orange; on orange the label sets the low | same | same |
| Script errors, sideways scroll | none | none | none |

**Contrast, measured** (Playwright Chromium, reduced motion so the layers are at rest, words and particles hidden, the lightest pixel inside each word's box against the cream words, panels 1, 3, 4 and 5 at 390, 768 and 1920): every small word stays at 4.5:1 or more on all three textures (**corrected below: this first method missed panels 0 and 7, read the orange labels as cream and skipped "1 of 7"; C fails**). The flat panels measure 4.76 (orange `#C2451A`), 5.27, 7.27 and 13.53. Two faults were found and fixed on the way: the grain blended against an empty layer and painted light specks (worst 2.73:1 on C, 3.61 on B, 3.96 on A); every orange and green layer now only darkens. C's moving fields were measured at rest only; while they drift: Not evidenced.

**Also found and fixed in the mix:** if Next was tapped within 600 ms of opening, Skip stayed greyed out for good (moving panels cancelled its timer). Skip now has its own timer; checked.

Not evidenced: how each looks on a real phone, a section screen at 1.5 m, dark mode, and the cost on a slow phone with the particles.

### Texture scores (seven reviewers, out of 10)

| Reviewer | A Materials | B Light | C Shapes | Recommends |
| --- | --- | --- | --- | --- |
| Cook mid-service | 6 | 8 | 4 | B held still, with A's copper on orange |
| Head chef | 7 | 6 | 5 | A, with B's still key light on charcoal instead of the iron |
| Skeptic | 5 | 7 | 3 | B's light plus A's copper, held still |
| New starter | 5 | 8 | 4 | B, with A's copper on orange |
| Keeper | 8 | 6 | 3 | A's materials plus B's key light, no blur moving, nothing moving |
| Kitchen screen designer | 7 | 6 | 3 | A plus B, all still: light on charcoal, material on colour, only darkens |
| UI and UX designer | 6 | 8 | 4 | B with softened dark discs kept clear of the words |
| **Total** | **44** | **49** | **26** | |

Everyone agreed the three differ structurally and that blending all three loses (three layers on the quietest layer, a second mover, C's failures). Everyone rejected C, A's iron mottle and A's tile grid.

**Corrections and findings from the reviewers**
- **The first contrast method was wrong** (screen designer). It missed the cover and the head chef's panel, measured the orange labels as cream and skipped "1 of 7". Re-measured with the designer's stricter method (every word's own text boxes, the real foreground colour, all eight panels, Skip, Back and Next outlines, 390, 768 and 1920): **C fails** (orange labels on charcoal 3.04 to 3.29:1, "1 of 7" 4.21 to 4.31; while drifting down to 4.23, skeptic). **B fails** one label at rest (4.08:1 on panel 7 at 390, from the orange bokeh). **A passes** (4.73 or better).
- **A's iron showed tile seams** (four reviewers): the noise tile lacked `stitchTiles`. Fixed.
- **Cost** (keeper, 390, processor slowed 4 times, ms of main thread a second over 6 s): flat 184 to 218, A 182 to 206, B 194 to 233, C 724 to 764 without particles. B's moving blur quadruples compositor work; C repaints a full-frame tile every frame. Everything rests by 10 s.
- **A number could stay at 0** (skeptic): a hidden tab within 300 ms of Next stopped the count-up for good. Fixed: on a hidden tab every number shows its final value. Checked.
- The greyed Skip in the texture shots was the earlier timer fault, fixed before scoring.

### Recommendation: the still blend (`mix.html?tex=m`)

**Recommend B's light and A's copper, held still: light on charcoal, material on colour, and on colour it only darkens.**

- **Charcoal** (cover, our biggest night, the head chef's note): a warm key light from above, soft out of focus lights kept to the corners, a vignette and fine grain.
- **Orange** (the kitchen's numbers, your dish, new sections): spun copper rings from the bottom edge, a darker brushed band and a vignette.
- **Green** (the dish, new to you): soft dark depth at the bottom and corners, blurred, and a vignette. No tile grid.
- **Nothing in the texture moves.** The particles carry all the motion.

Measured (Preview, the screen designer's method, all eight panels, 390, 768 and 1920, at rest): every small word 4.73:1 or more (flat 4.76); headline numbers far above 3:1; Skip, Back and Next outlines and the focus ring unchanged from the texture checks (5.1:1 and 5.5:1 or more). It is CSS only: no image file, no outside service, the security header unchanged. Cost: the same as A, about flat.

Why it beats the alternatives: it takes B's calm depth (the top score), A's copper (the best orange) and A's stillness (the cheapest and calmest, and the right thing for the head chef's preview of everyone). Review status: every reviewer recommended this blend in words; the combined preview itself was measured, not re-scored. Main downside: still textures are less "fancy" than moving ones; the movement comes from the particles. Not evidenced: a real phone, a section screen at 1.5 m, dark mode.

## Chosen (1 December 2026)

"Yeh that's pretty nice. I like that. Offer every time, your season."

- **Start:** the offer every time. It never starts by itself, so the New Year show question falls away: the offer is still and quiet, and the story plays only when a cook taps Open. The offer shows after a sign-in that lands on Home in the window, until the person opens it (Skip counts as seen). Until then it comes back at each sign-in in the window; after the window it is gone, and the chef hat row stays until 7 May.
- **Look:** the still texture blend (`tex=m`).
- **Name:** Your season.
- **Dates (confirmed):** the window 25 December to 7 January, kept to 7 May 2027.
- **Previews:** `previews/mix.html` now opens on the chosen version (the offer and the blend); `?start=story` plays the story at once, `?tex=a|b|c|flat` shows the other textures.

Build in small steps (the build plan above), each with the remaining checks: per-person "seen" on the emulator, the real overlay through `sheetBusy()`, a real phone and a section screen at 1.5 m, and dark mode.

## Build, step 1: the season script (1 to 2 December 2026)

- **First tried:** private rules for each cook's recap, the head chef's line and seen. Google refused the release twice (compiled 258,755 then 257,484 bytes against a 256,000 limit; nothing published). `main` alone compiles to about 255,600. Shortening the database addresses in the existing rules would have made about 830 bytes of room, but it changed how the biggest cancellations and Undos count their lookups (4 of 142 capability checks failed), so it was dropped.
- **Head chef, 2 December 2026: the kitchen's season only this year.** No rule change. `scripts/season-recap.mjs` (the **Season recap** workflow, by hand, preview first) reads every prep line from the book's first day to 24 December once (about 6,000 to 12,000 reads), the functions (name, guests, day and status only) and a count of deliveries, and saves one record, `digest/season-2026`, which the existing rules already let every kitchen reader read. It has no `day` field, so the phones' day digest reads and the nightly analysis never pick it up. `until` is the end of 7 May 2027; the book hides it after that.
- **Personal panels are still counted, never saved**: from 5 November as `preparedById || doneById` (before then a shared screen credited the signed-in person), thin ones hidden. The emulator check (`scripts/season-recap-check.mjs`, in Click tests) still proves the counting and fails when the cook is credited by `doneById` alone, ready for next year.
- **Seen:** with no private record, the offer remembers on each device that this person opened it (kept in the device's storage, per person). A cook who opens it on their phone may see the offer once more on a shared screen.
- **Left for later steps:** the offer, the story and the chef hat row in the book (kitchen panels only). Next year: restructure the rules, then the private personal panels, the head chef's lines and the Seasons admin page.

## Build, step 1 again: the full Wrapped (2 December 2026)

After #974 and #975 made about 30,000 bytes of room in the rules, the head chef asked for the original design. `firestore.rules`: `recap/<season>_<id>` (the person and the admin read it until `until`; the admin may change only `note`, `noteAt` and `by`; the person may stamp only `seenAt`, once) and `recap/<season>_kitchen` (any kitchen reader), written with the short helpers (about 1,000 bytes; Google's measure about 226,800 of 256,000). 16 rows in `tests/rules/client-shapes.test.mjs`. The season script saves one private record per cook and one for the kitchen, with merge, so a re-run keeps the head chef's line and the cook's seen stamp; `scripts/season-recap-check.mjs` proves both. The kitchen-only `digest/season-2026` record is no longer written. Next: the Seasons admin page for the lines, then the offer, the story and the chef hat row.

## The line signed Chef, written by the script (2 December 2026)

The head chef chose fully automatic lines and no Seasons page. `seasonLine()` in `scripts/season-recap.mjs` writes `note` on each cook's record from that cook's own panels, in fixed wording:
- With panels, up to two facts: "Jordan Lee, you made the pickled red onion 41 times and learnt 9 new recipes this season. Thanks for all your work." Or "Sam, you worked Grill and Larder for the first time this season. Thanks for all your work."
- With every panel thin: "Ann, thanks for everything you put into this season."
The story shows it on the last panel, signed "Chef". The full stored display name is used, never a guessed first name. A re-run writes the same line and keeps the cook's seen stamp. The admin-only `note` rule stays, unused, for a typed line later. Next: the offer on Home, the story and the chef hat row.
## Built on the phones (2 December 2026)

The chosen design, as built: from 25 December to 7 January the quiet paper offer at the top of Home (`#hm-season`, `.ys-offer`, `css/app.css`) until the person opens it; Open loads `js/season.js` and `css/season.css` and shows the story: the cover, the kitchen's lines, the dish, the biggest night, your dish, new to you, new sections and the line signed Chef, each only when it has something to say, in the still blend (light on charcoal, copper on orange, soft depth on green). Skip waits 600 ms; Back and Next in words, the sides and a swipe; Escape and phone Back close it once Skip is ready; leaving Home, a lock or another person closes it. Particles: at most 90 on a phone and 220 from 600 px, none with reduced motion, Still or celebrations Off, none while the New Year show runs, and they stop on a hidden tab. Seen: `seenAt` stamped on the person's record when the story starts. The chef hat menu has Your season until 7 May. Reads: one of the person's own record per device per kitchen day from 25 December to 7 May, one of the kitchen's when the story opens (`docs/firestore-usage.md`). The device keeps only `lk.season.<id>` { d, has, seen }, never the numbers or the line.

Measured in the click tests (`tests/season.test.js`, Implemented app with the test stand-in, synthetic staff, 27 December): the offer is one card of 93 px at 390 and 70 px at 768 and 1920; Prep stays one tap from the tab bar; no sideways scroll with the offer or the story at 390, 768 and 1920; Skip 44 px and Next 48 px. Not evidenced: a real phone, a section screen at 1.5 m, dark mode, a slowed phone's main thread.

**Next season (owner, 14 December 2026).** The kitchen's cover numbers join the story from the 2027 season: the season's total on the cover and the biggest night in the line signed Chef ([cover numbers](../cover-stats-options/brief.md), step 4). The 2026 story stays as built, because the book only keeps the numbers from 13 December.
