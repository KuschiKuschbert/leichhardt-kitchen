# KBSnap Settings by finger, 8 December 2026: service council

The owner: "Can we modernise the settings and the more settings page? The kitchen screens are all touch screens, shall we optimise for touch?" Then: "yes run the council for the touch settings". This is advice for KBSnap 2.5, built on 2.4 (kbsnap pull request #20). Nothing is built until the owner chooses.

Role-based analysis, not research with staff. Every picture here is a **Preview** (an HTML schematic at 100 %, 96 dpi, demo addresses), not the implemented app. Real WinForms sizes differ by a few pixels.

## Why (what the 2.4 windows do to a finger)

- A time has two arrows of 22 x 17 px that move one minute a tap, with no repeat. Moving Dinner picture from 21:10 to 20:40 takes 30 taps; 15:45 to 21:10 takes 325.
- The × that removes an address is a fixed 16 px and does not grow with scaling.
- See the last 7 days and Send an idea are small text links.
- The window opens in the middle of the kitchen screen over the dockets. Its tallest state (a stopped sign-in, 496 x 655) is about 980 px at 150 %, already at the point where it scrolls, and a finger cannot drag a scrollbar.
- Current screens: kbsnap `KitchenSnap/Dialogs.cs`, `MainForm.cs`, `Theme.cs` (`KsTime`), `RecipientBox.cs`; the 2.4 demo shots from the Windows build.

## Round 1: Build smaller (5 of 5)

Cook, head chef, Skeptic, new starter and Keeper all said: make every target finger sized inside about the same window. Keep More settings separate. Do not grow the window's height.

What to build:
- Times set by finger without a keyboard.
- A finger-size × on each address.
- Real buttons in place of the links, every target 44 px or more.
- One name for each thing: "The daily email".
- Save says Saved before the window hides.
- Check everything says it emails everyone.

Disagreement:
- Status first: three for, the Skeptic against (a departure from 2.4), the Keeper neutral.
- The Skeptic wanted Closed today on Today's card.

## The frame (UI and UX designer)

Must stay in view with no scrolling, in every state: who sends and whether it works, where it goes, the four times, and Save. Normally only Save is orange. Red only when the sign-in has stopped or an email failed. Trade height for width (up to the wizard's 656 px), never add height. Save goes in a fixed bottom bar. Placement choices that need the owner: Sign out moving to More settings; the status in the header or gone; See the last 7 days leaving Settings.

## Round 2: three designs

![A](previews/design-A.png)
![B](previews/design-B.png)
![C](previews/design-C.png)

- **A, same window, bigger controls (720 px).** The least change. − and + (46 px, 5 minutes a tap, hold to repeat), a 44 px ×, links become buttons, and the status card stays at the bottom.
- **B, status in the header, tap a time to pick it (560 px).** Tap a time and a picker rises: hours 10 to 23, then minutes in fives, then "Use". To remove an address, tap it, then Remove. Sign out moves to More settings. A fixed bar holds Close and Save. More settings folds its four ticks.
- **C, wide and low, two columns (760 px).** Account and addresses on the left (addresses cut short with …). The four times on the right as − and + tiles, each with a line on what it does. No status in Settings. One bottom bar.

![Footprint](previews/footprint.png)

### Measured on the previews (window height includes a 30 px title bar)

| State | A | B | C |
| --- | --- | --- | --- |
| Settings, normal | 720 x 631 | 560 x 637 | 760 x 512 |
| Settings, sign-in stopped | 653 (980 at 150 %) | 671 (1007 at 150 %, scrolls) | 512 (768) |
| More settings | 696 (1044 at 150 %, scrolls) | 611 (917) | 524 (786) |
| Smallest target | 40 px chip | 40 px chip | 40 px chip |

A 150 % screen with the Windows taskbar leaves about 1008 px of working area. KBSnap scrolls within 20 px of it, so the limit is about 988 at 150 %, or 658 at 100 % (Windows version: Not evidenced).

### Taps

| Task | 2.4 | A | B | C |
| --- | --- | --- | --- | --- |
| Dinner picture from 21:10 to 20:40, Save | 30 + 1 | 6 (or a hold) + 1 | 4 + 1 | 6 (or a hold) + 1 |
| Remove an address, Save | 1 + 1 (16 px) | 1 + 1 | 2 + 1 | 1 + 1 |
| Sign in again after it stopped | 1 | 1 | 1 | 1 |
| Sign out | 1 | 1 | 3 (More settings, Sign out, its Save) | 1 |

### Scores (1 to 10)

| Scorer | A | B | C | Pick |
| --- | --- | --- | --- | --- |
| Cook | 5 | 8 | 4 | B, Close 24 px from Save, closes itself after 10 untouched minutes |
| Head chef | 7 | 8 | 5 | B, with A's one-tap × and Undo and C's line under each time, if Save says Saved |
| Skeptic | 7 | 4 | 5 | A, with B's header status, a fixed bar and folded ticks |
| New starter | 6 | 8 | 5 | B, with C's line under each time, full addresses, Last 7 days kept |
| Keeper | 8 | 5 | 7 | A, with C's single bar and B's header status |
| Kitchen screen designer | 5 | 6 | 7 | C's columns, with B's header status and Close, full addresses |
| UI and UX designer | 6 | 8 | 5 | B, with Last 7 days as a bar button and A's × with a named Undo |
| **Average** | **6.3** | **6.7** | **5.4** | Four for B, two for A, one for C |

### What all seven agree on

- The status as one line in the header, no card. This departs from 2.4, so it is the owner's call.
- A 48 px Close inside the window, at least 24 px from Save. It closes at once when nothing has changed and asks when something has.
- Addresses always in full. C's "chef@leichhardt…" with the full text on hover fails on touch, where there is no hover, and two addresses can look the same.
- Every target 44 px. The chips in all three previews were 40 px.
- Save says what it saved before the window hides.
- No added height.

### Where they split

| Question | For | Against | The evidence that tips it |
| --- | --- | --- | --- |
| A picker, or − and + | Picker: cook, head chef, new starter, UI and UX | − and +: Keeper, Skeptic, screen designer | Half an hour is 3 taps on the picker and 6 on − and +, and a picker has no repeat timer that can run on. A risk for hold to repeat (Risk / Not evidenced): press and hold on a Windows touch screen can act as a right click; the Keeper's repair is to turn that off on the control. B's "Use" sat where Save lands: the minute tap puts the time in instead. |
| Sign out in More settings | Cook, head chef, new starter, UI and UX, screen designer | Keeper, Skeptic (a second account path) | It is used about once a year. A wet tap on it stops tonight's email. Sign in again stays where the account is. |
| See the last 7 days in Settings | New starter, UI and UX, Keeper, Skeptic; the head chef only if Today's card lacks it | Cook, screen designer | Today's card offers it only on a done day, not on a problem day, when it is most needed to check a fix. |
| Width | B 560, A 720, C 760 | | C hides the most dockets at 150 % (1140 wide). Height is the real limit. |

### Try to break it

| Scenario | Evidence | Repair in the mix |
| --- | --- | --- |
| A time is changed with Use, then Close is tapped, and tonight runs at the old time (new starter, head chef) | Risk / Not evidenced | The tile says Not saved yet. Close asks Save or Don't save. Save names what it saved. |
| A held + or − keeps going after the finger slides off, or the hold is taken as a right click (Keeper, Skeptic, UI and UX) | Risk / Not evidenced | A picker; no hold to repeat. A typed or stored time like 21:12 still shows and saves (2.4's checks still run at Save). |
| The wrong address is removed because both look the same (Skeptic, Keeper) | Shown in C's preview | Full addresses. One tap on the 44 px ×, then "Removed sous@... Not saved yet. Undo" until Save. |
| Settings is left open over the dockets all service (cook, Skeptic, screen designer) | Risk / Not evidenced | A 48 px Close. After 10 minutes with no touch and nothing unsaved, Settings closes itself. |
| The picture is spoiled by Settings over the ODM (screen designer) | Checked in source: KBSnap takes the ODM window's own picture (`PrintWindow`) and only copies the screen after bringing the ODM to the front | Low risk; the 10-minute close also limits it |
| Save falls below the window's edge at 150 % (Keeper) | Measured: A's More settings and B's stopped sign-in pass the limit; so does the mix with three addresses (below) | The bar sits outside the part that scrolls, so Close and Save always show. The build adds a check that each state x 1.5 fits, and says which do not. |
| A double tap on the picker lands on Save once it closes (screen designer, UI and UX) | Shown in B's preview; in the first draft of the mix the minute buttons sat where Close and Save appear | The picker stops above the bar; Close and Save stay greyed while it is open and ignore taps for half a second after it closes. |

### Design references (Preview)

| Principle | A | B | C | Mix |
| --- | --- | --- | --- | --- |
| Linear, one frame and one action place | Needs work | Works | Needs work | Works |
| Things 3, the rare tucked away | Needs work | Works | Needs work | Works (Sign out in More settings) |
| Todoist, defaults in view and editable | Works | Works | Works | Works |
| Flighty, now and next clear | Needs work | Works | Needs work | Works |
| Duolingo, each tap answers truthfully | Not evidenced | Needs work (Use is not Save) | Not evidenced | Not evidenced (Not saved yet and Saved drawn, not built) |
| Headspace, one name for each thing | Works | Needs work | Needs work | Works |

## Recommendation: the mix

![The mix](previews/design-mix.png)

B's flow with the repairs the scorers named. 600 px wide (between 2.4's 496 and the wizard's 656).

From B:
- The status line in the header.
- Tap a time to open the picker. The hour tap, then the minute tap puts the time in and closes it, with no Use button. The picker stops above the bar; Close and Save stay greyed while it is open and for half a second after.
- A fixed bar: Last 7 days and Send an idea as quiet buttons on the left; Close and Save on the right, 24 px apart.
- Sign out in More settings. It asks first, because the email stops until someone signs in.

From A:
- Full addresses on 44 px chips.
- Remove with one tap on the ×, then a line that names the address, with Undo.

From C:
- One short line under each time on what it does.
- More settings' ticks in a 2 x 2 grid of 56 px boxes, so no fold is needed.

New:
- A changed time says Not saved yet.
- Save names what it saved, then hides.
- Settings closes itself after 10 untouched minutes when nothing is unsaved.
- The same picker serves Lunch service starts and the setup wizard's times. Typing a time still works.

Left out:
- Hold to repeat.
- B's "tap, then Remove".
- C's two columns and cut-short addresses.
- A's status card at the bottom.
- The tick fold.

**Measured (Preview):** with two addresses, the tallest state (a stopped sign-in) is 600 x 658: 987 at 150 %, 1 px inside the limit, about the same as 2.4 today (655). At 600 px each address takes its own row, so each further address adds 52 px. A stopped sign-in with three addresses and the Undo line showing is 600 x 760: 950 at 125 % (fits) and 1140 at 150 % (does not fit; it scrolls). Fit at 150 % is Not evidenced until built, and the 1008 px working area itself is Not evidenced. The repair: the bar with Close and Save stays outside the part that scrolls, so Save always shows; whether a finger can scroll the rest is checked in the build. The scorers judged A, B and C, not this mix: the mix is the lead's combination of their repairs. **Taps:** a time change 4 with Save (30 today); remove an address 2 (2 today, with a 16 px ×); Sign out 3 (1 today, on purpose).

**Chef first.** Every word is kitchen words: "Sends from", "Sends to", "Not saved yet", "Removed ... Undo". The fix sits where the problem shows: Sign in again in section 1 and on Today's card. Nothing new to type.

**Where it goes.** Everything is inline in the two existing windows. The picker is a panel inside Settings, not a new window. The loudest thing is orange Save, and red only for a stopped sign-in. Fiftieth use: Close and the 10-minute close stop a forgotten window from covering the dockets.

**For the owner to decide:**
1. The mix, or A, B or C as drawn.
2. The status moves from the card at the bottom to the header line (all seven agree; a change to 2.4's design).
3. Sign out moves to More settings and asks first (five of seven).
4. The picker instead of − and + (four of seven: 3 taps against 6 for half an hour, no repeat timer).
5. Settings closes itself after 10 untouched minutes when nothing is unsaved.

**Not evidenced until built:** the real sizes at 125 % and 150 %, whether the touch keyboard opens and where, the picker's feel with a wet finger, the Saved line. The build shows each state in the Windows build's demo shots at 100 %. Shots at 150 % are new build work (the demo would set the scale to 1.5); the build today makes 100 % only.

**Build and rollback.** KBSnap 2.5, after 2.4 is merged and published. One shared picker control in place of `KsTime`, the Settings and More settings layouts, Close with its question, the Undo line, the 10-minute close, and tests in `ScheduleTests` (the 5-minute steps, a stored odd minute kept). No saved settings change shape, so 2.4 reads 2.5's settings. Rollback: republish 2.4 under a higher version number, or pause updates.

## Chosen (owner, 8 Dec 2026)

"go with the mix". Built as KBSnap 2.5 after 2.4 merges, with the mix as recommended:
- the status line in the header in place of the card;
- tap a time to pick it, with the picker kept off Close and Save;
- full addresses with a one-tap × and a named Undo;
- Close and Save in a bar;
- Sign out in More settings, asking first;
- Settings closing itself after 10 untouched minutes when nothing is unsaved.

## Built (Implemented app, 8 Dec 2026)

KBSnap 2.5, kbsnap pull request #21, merged 9 Dec 2026 and published (it goes live after the 2-hour hold, about 03:27 Queensland time, with 2.4 inside it). Measured on the Windows build's demo pictures at 100 %, with the demo data. The 150 % figures are estimates: the size inside × 1.5, plus the title bar, against a 1920 x 1008 working area. Windows' real scaling is not run on the build machine.

| State | Preview | Implemented app |
| --- | --- | --- |
| Two addresses | 600 x 628 inside | 600 x 610; fits at 150 % |
| A stopped sign-in, two addresses | 600 x 628 (987 at 150 %) | 600 x 632; about 1006 at 150 %: at the limit |
| A stopped sign-in, three addresses and the Undo line | 600 x 730 (1140 at 150 %) | 600 x 684; scrolls at 150 %, Close and Save stay in the bar |
| More settings | not measured | 600 x 616; fits |
| The picker | not measured | 352 tall, 528 at 150 %; fits above the bar |

Differences from the mix:
- Add an address shares the last address's row when 130 px are left, so two addresses usually take one row, not two.
- Check everything keeps its name. The preview's "Test email to everyone" was not used; its window says who gets the test email as it starts, and Close before the last step means none goes.
- The status uses a green tick for On track, as drawn.
- What the 2.4 card said beyond today (a reset seen, a time KBSnap moved) is a line under the times, so it stays where the times are changed.

Not evidenced until it runs on the kitchen screen: the real 125 % and 150 % (KBSnap is DPI aware; Settings lays itself out again after Windows scales it, but the build machine runs at 100 % only), a finger scrolling the middle, where the touch keyboard opens, and the picker with a wet finger.
