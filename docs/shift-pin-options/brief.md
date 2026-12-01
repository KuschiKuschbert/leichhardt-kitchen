# Tap your name on a shared screen: PIN once a shift (design study)

Asked by the head chef, 1 December 2026: "I am annoyed by having to log in with my PIN over and over again." On a shared kitchen screen the book locks after 10 minutes without a touch, and each return means typing the PIN again. The idea: the 10-minute lock stays, but within a shift a cook taps their name to get back in.

Nothing here changes the book. `preview.html` is a schematic, opened from this folder (`?d=A|B|C&s=lock|new|chef|setting`).

## Round 1 (two passes, 1 Dec 2026)

**First pass (a PIN that lasts all shift, no idle lock): Build smaller, 5 of 5.** The reasons: chef powers would sit open on the bench, and the name on Wastage, Orders, Transfers and sign-offs stops being true when nobody locks. A fixed 16:00 is a guess. Two of five wanted a count first. The head chef changed the proposal.

**Second pass (the lock stays, name-tap within a shift window): Build smaller, 5 of 5.**
- Chef roles always type the PIN: 5 of 5. The keeper wants the rules to refuse it too, not only the screen.
- Name-tap for the last person on the screen only: 4 of 5. A wet thumb on the row above records work under a mate's name, and nobody notices.
- Count first: 3 of 5 (head chef reviewer, skeptic, keeper).
- When the PIN comes back after the handoff, say why in plain words (new starter).
- Server shape (keeper, source review): a pass for each device and person, written with a PIN session and holding no secret. Name-tap opens a session from it only on the same device, inside the current window (taken from the handoff hour in the kitchen config the book already listens to), with the PIN unchanged and the person still on the roster. Chef roles are refused in the rule. The rules loosen, so publish them before the client, then run the live Lock probe. About 8 emulator checks and one click test.

Disagreement: the handoff setting. The head chef reviewer said fix 16:00 first. The keeper said it is cheap and safe, with no new read.

## The head chef's choices (1 Dec 2026)

1. Name-tap is for everyone who typed their PIN on that screen in the current window, not only the last person. This overrules the 4 of 5.
2. Head chef, sous chef and admin always type their PIN.
3. The handoff time setting goes in now. The defaults are 04:00 and 16:00. The 04:00 time is also every session's daily end on the server, so only the mid-day time is editable.
4. Build now, no count first.
5. The 10-minute idle lock and the 04:00 lock stay.

## Today (Implemented app, click-test stand-in, source `dbae9e1`, shared device, Sam signed in, 11 idle minutes)

| Width | Locked | Not me |
| --- | --- | --- |
| 390 | ![](today-locked-390.png) | ![](today-notme-390.png) |
| 768 | ![](today-locked-768.png) | ![](today-notme-768.png) |
| 1920 | ![](today-locked-1920.png) | ![](today-notme-1920.png) |

The lock card says "Sam, enter your PIN": four PIN boxes that send by themselves at 4 digits, Open the prep list, and Not me. Not me opens Who are you?, with HERE TODAY (signed in on this device today, newest first) and then EVERYONE.

## The design frame (UX designer, before drawing)

- **Must stay visible at 390 px:** every name from this window as a 44 px+ target, with more room between names than today's pills; when the window ends, said once; a way in for someone new; which names ask for a PIN.
- **Loud:** only whose name you are working under. A wrong-name tap misrecords work. The new-shift line stays quiet: missing it costs one surprise PIN, not a mistake.
- **Devices:** the section screen is the main case, read from the bench. The phone is mostly personal and serves as the width check. The tablet is shared. The laptop is for the setting.
- **Placements offered:** the names inline first, the last person big with the rest as chips, or a fold (rejected: it adds a tap). The chef marker as a PIN word on the chip, a separate chef group, or nothing (a surprise every time). The new-shift words as the subline, in the empty list, or a band (too loud, needs an OK). The setting in the admin Venue room under Service and closing (fits), in the chef panel's Kitchen room (sous chefs would see it), or in shared-screen Settings (wrong: one venue setting, set from one screen).
- **Fiftieth use:** names sorted newest first jump between locks, so keep the window's order fixed. The new-shift line turns into wallpaper, so show it only until the first PIN of the window.

## Three designs (Preview, synthetic names; Bo is a sous chef)

**A. Names on the lock card.** Today's card, with names first. "Tap your name", a subline with the window ("until 16:00. Chefs type their PIN."), then On this shift as large name buttons in a fixed order. A chef's button carries a PIN tag and opens the PIN boxes on the same card. Not on the list opens today's Who are you?.

**B. Back in as the last person.** One big orange "Back in as Sam" button on top, with the window under it. Also on this shift holds the other cooks. Chefs type their PIN sits in its own group. Someone else? goes to Who are you?. Everyone on the shift can still name-tap; the last person is just one size bigger.

**C. Who's on? board.** The lock screen becomes a board of everyone. On a section screen it uses the width: two columns, with This shift, no PIN as large tiles and Everyone else, PIN as smaller tiles. Any name is one tap. New people pick their tile and type their PIN, with no Not me step.

| | Lock at 390 | 768 | 1920 | New shift, 390 | Chef, 390 |
| --- | --- | --- | --- | --- | --- |
| A | ![](A-lock-390.png) | ![](A-lock-768.png) | ![](A-lock-1920.png) | ![](A-new-390.png) | ![](A-chef-390.png) |
| B | ![](B-lock-390.png) | ![](B-lock-768.png) | ![](B-lock-1920.png) | ![](B-new-390.png) | ![](B-chef-390.png) |
| C | ![](C-lock-390.png) | ![](C-lock-768.png) | ![](C-lock-1920.png) | ![](C-new-390.png) | ![](C-chef-390.png) |

The handoff setting is the same in every design: the admin Venue room, Service and closing, "Shift change". The day shift from 04:00 is fixed and the night shift time is a picker defaulting to 16:00 ([setting-1280.png](setting-1280.png)). The chef panel's Kitchen room is the alternative.

### Taps to get back in (Preview, from the PIN boxes sending at 4 digits; add 1 everywhere when the screen has not drawn the lock yet)

| Case | Today | A | B | C |
| --- | --- | --- | --- | --- |
| The last cook, back after the lock | 4 (PIN) | 1 | 1 | 1 |
| Another cook on this shift | 6 (Not me, name, PIN) | 1 | 1 | 1 |
| A chef (head chef, sous chef) | 4 if last, else 6 | 5 | 5 | 5 |
| Someone new to this screen this shift | 6 | 6 | 6 | 5 |

There are no list lines to lose: the lock screen hides the work either way. Navigation levels are unchanged: the lock card stays in place of the page.

### How they differ

| | A | B | C |
| --- | --- | --- | --- |
| Layout | A card, names first | A card, one big button then groups | Full width board, two columns from 900 px |
| Hierarchy | All shift names equal | Last person loud, others quiet | This shift large, everyone else small |
| New person | Not on the list, then Who are you? | Who are you? | Their tile on the board |
| Chef marker | PIN tag on the chip | Own group | PIN tag; the rest all PIN |
| Loudest thing | The heading | The orange Back in button | The shift tiles |

### Cost (all three)

There are no new reads: the handoff hour lives in the kitchen config the book already listens to. There is one pass write per first PIN of a window, on ids that repeat, so they never pile up. The rules change is a looser one: publish before the client, then run the live Lock probe. Files: `js/prep.js` (the lock card, unlock, the pass), the admin Venue room, `firestore.rules`, `docs/device-sessions.md`, `docs/private-kitchen-access.md` and tests (25 test files touch the lock). Relearning: A is least, then B, then C.

## Round 2 scoring (seven reviewers, 1 Dec 2026, Preview schematics only)

| Reviewer | Ranking | Recommends |
| --- | --- | --- |
| Cook mid-service | C, A, B | A's logic laid out as C's board on wide screens |
| Head chef | A, B, C | A, with C's sizing and a quiet new-shift line over today's PIN boxes |
| Skeptic | A, B, C | A, with a quiet last-here mark and a loud "Working as" after the tap |
| New starter | A, C, B | A, with "Chef · PIN", B's "Someone else?" words and a loud name after unlocking |
| Keeper of the book | A, B, C | A: it reuses the lock card, the PIN boxes and Who are you? best |
| Kitchen screen designer | A, C, B | A, with C's tile size on section screens and 16 px gaps |
| UX designer | A, C, B | A blend, led by A: C's tile size from 1100 px, a quiet new-shift line, the PIN boxes kept for the last person |

**A first, 6 of 7.** B's orange "Back in as Sam" is rejected by all seven: the loudest target is a guess, and a wet thumb records work under a mate. C's board of everyone is rejected by six: it reads as who is in the kitchen, does not fit a full roster at 390, puts every name on a bench screen, and its "This shift, no PIN" heading holds a chef with a PIN tag. Five called A and B cosmetic variants of one card; the skeptic called only C structural.

**Disagreement:** the cook ranks C first for reading from the bench. Their blend (C's size, A's logic) is the one recommended below.

### Mix of A, B and C

| From | Part | Take or reject | Why | Principle |
| --- | --- | --- | --- | --- |
| A | Card, "Tap your name", window subline, equal names in fixed order, PIN boxes on the same card | Take | The least relearning. The hand learns where the name is | Linear, Headspace |
| A | Loud orange "Pick your name" New shift card | Reject | Missing it costs one PIN, not a mistake. It made the last cook 6 taps | Loud is for a consequence |
| B | Orange "Back in as Sam" | Reject (7 of 7) | It makes the wrong-name tap the easiest one | Duolingo: truthful taps |
| B | "Someone else? Pick your name, then your PIN" | Take | Says what happens next in plain words | Headspace |
| C | Tile size on wide screens | Take | About 286 x 88 px at 1920, readable from the bench | Flighty: now, at a glance |
| C | Everyone else board, "Who's on?" | Reject (6 of 7) | Presence it cannot know, every name on show, does not fit at 390 | Things 3: tuck the rare case away |
| New | "Working as Ann" after a name tap | Add | Every reviewer said nothing proves whose name you are under after the tap | Duolingo |

**The mix (`?d=M`):**

| Width | Lock | New shift | After a name tap |
| --- | --- | --- | --- |
| 390 | ![](M-lock-390.png) | ![](M-new-390.png) | ![](M-in-390.png) |
| 768 | ![](M-lock-768.png) | ![](M-new-768.png) | ![](M-in-768.png) |
| 1920 | ![](M-lock-1920.png) | ![](M-new-1920.png) | ![](M-in-1920.png) |

Chef: [M-chef-390.png](M-chef-390.png).

**Measured in the preview** (Preview, Playwright): name buttons are 152 x 56 px at 390, 123 x 56 at 768 and 286 x 88 at 1920. The gap is 16 px at every width. Nothing scrolls sideways.

**Taps (Preview):** the last cook back after a lock: 4 to 1. Another cook on this shift: 6 to 1. A chef: 5. The last cook at a new shift: 4, as today (PIN boxes ready). Someone new to this screen: 6, as today.

**Review status:** a lead synthesis of the seven reviews. It is not separately re-scored. The one new piece is the "Working as Ann" line: if it stays on screen, it costs Prep about one line at 390 (a band that never clears is a known miss). The proposal is to show it after a name tap and clear it at the first touch of work. That is Not evidenced and is the head chef's call.

### Break-it findings (Risk, Not evidenced; to prove in the build)

| Scenario | Expected | Repair or check |
| --- | --- | --- |
| Sam has unsent work offline; Ann taps her name | Sam's work still sends as Sam, and nothing is lost or sent as Ann | A name tap to another person runs the same handover path as Not me. Click test: A's queued write, then B's name tap |
| Locked at 15:58, name tapped at 16:01; the setting moved mid-window; offline | The server decides from the config. A refused name drops to the PIN boxes with the new-shift words. Offline shows today's no-signal card, never a false "in" | Emulator: a pass ends at the window end, and a later time never revives one |
| A person's PIN is reset, they are taken off the roster, or a chef role taps a name | Refused by the rules, not only on screen | About 8 emulator checks plus a row in `tests/rules/client-shapes.test.mjs` |
| A wet thumb taps a mate's name | Possible by the head chef's choice (everyone this window) | The "Working as" line and Not Ann?. Watch it in the first week |

### Contract fit

- The 10-minute and 04:00 locks stay, chefs always type their PIN, and there is no pop-up over a list.
- Orange stays for actions. Sage people surface for the working-as line. No red.
- Contrast and focus are Not evidenced until the real app.
- The rules loosen: publish them before the client, then run the live Lock probe.
- `docs/device-sessions.md` and `docs/private-kitchen-access.md` change in the same pull request.

### Recommendation

**Recommend the mix: A's card and order + B's "Someone else?" words + C's tile size on wide screens + a "Working as" line after a name tap.** It wins because it keeps today's card (least to relearn and to retest), every cook on the shift gets back in with one tap, and the section screen reads from the bench. Main downside: equal names side by side still allow a wrong-name tap, which the head chef accepted. The working-as line is the guard.

Handoff setting: the admin Venue room, Service and closing, "Shift change" (7 of 7). Sous chefs do not move it.

## Chosen (head chef, 1 December 2026)

The mix as recommended, with the Working as line shown after a name tap and gone at the first touch. The setting goes in the admin Venue room, Service times, "Shift change on shared screens".

### As built

- **Working as:** it is the existing docket slip ("Working as Ann." with Not Ann?), not a band, so it moves no line when it goes. The click test checks that the rows keep their place.
- **Home:** a lock that lands on Home shows Kitchen sign in, which opens the names. That is one more tap than on a work page.
- **Lock card:** it replaces the PIN card only on a shared screen, while locked, with at least one name from this shift. Someone else? opens today's Who are you?.

Implemented app measurements (`tests/shift-pass.test.js`, click-test stand-in, 14:00 test clock):

| Width | Name height | Gap |
| --- | --- | --- |
| 390 px | 56 px | 16 px |
| 768 px | 56 px | 16 px |
| 1920 x 1080 | 88 px | 16 px |

No sideways scroll at any width.

Taps on a work page: the last cook back after a lock goes from 4 to 1. Another cook on this shift goes from 6 to 1. A chef taps 5 (the name, then 4 digits). Taps from a lock on Home: one more for each.

Rules: looser. A session may now also open from a pass, so publish the rules before the client merges, then run the live Lock probe.

Emulator checks: `tests/rules/shift-pass.test.mjs`, 41 checks. The compile on the emulator: 1.9 to 2.9 s once warm, the same as `main` (2.1 to 2.3 s); Google refuses above about 3 s. They cover:
- a pass needs a fresh PIN, a shared session and the shift end;
- no pass for a chef, a functions-only account or on a personal device;
- a session opens from a pass only on the same device, in shared mode;
- a pass from before this shift, or one that has ended, opens nothing;
- a PIN reset, or someone taken off the list, ends the pass;
- the shift change is set by the admin only, 10:00 to 22:00 in half hours.

The new tests failed on the old code first: the rules check at the pass write, the click test at the first pass.
