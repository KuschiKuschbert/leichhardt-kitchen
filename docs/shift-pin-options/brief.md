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

## Round 2 scoring

To come.
