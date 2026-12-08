# KBSnap tray icon and Today card by finger, 8 December 2026: service council

The owner, after choosing Settings by finger: "should we optimise the tray icon behavior for touch too?", then "yes run the council for the tray icon". This is advice for KBSnap 2.5, alongside [Settings by finger](../kbsnap-touch-settings-options/brief.md). Nothing is built until the owner chooses.

This is role-based analysis, not research with staff. Every picture here is a **Preview**: an HTML schematic of the 380 px card at 100 %, not the implemented app.

## What the tray icon does today (2.4)

- **One tap:** opens the Today card above the clock. It shows how today is going, with Open Settings and one main button (See the last 7 days, or Sign in again when the sign-in has stopped). The buttons are 40 px high.
- **Two quick taps:** open Settings in the middle of the screen, over the dockets. A wet finger often lands twice.
- **Press and hold:** works as a right click and opens a menu with rows about 22 px high (33 at 150 %).
  - Closed today is only in this menu.
  - Send today's email now, Take the lunch picture now, the notes, the numbers list and Check for updates are one level deeper, under More.
- **Closing the card:** it has no close mark. It closes when someone taps elsewhere, and that tap can land on a docket.
- **The icon itself:** Windows 11 may hide it behind the ^ arrow. Whether it is pinned on the kitchen screens: Not evidenced.
- **Source:** kbsnap `KitchenSnap/MainForm.cs` (`InitializeTray`, `ShowToday`) and `TodayPanel.cs`.

## Round 1: Build smaller (5 of 5)

The cook, head chef, Skeptic, new starter and Keeper all agreed on these:
- Two quick taps give the card, not Settings.
- The card's buttons become 44 to 48 px.
- Closed today goes on the card. It stays quiet, still asks first, and says Open again today once the day is closed.
- More stays in the press and hold menu.
- Check that the icon is pinned beside the clock.

Raised by some:
- A × to close the card (cook, Keeper).
- Send today's email now on the card (head chef).
- A morning line for last night (new starter).
- The card's words that point to "the KBSnap menu by the clock". That is a fix in every design.

## Round 2: three designs

![A](previews/design-A.png)
![B](previews/design-B.png)
![C](previews/design-C.png)

- **A, today's card finger sized.** 48 px buttons, a 48 px ×, and a quiet line under the buttons: "Kitchen not open today? Closed today".
- **B, the card answers the morning and the late night.** A morning line for last night. Closed today as a quiet button. An orange Send today's email now after Send by when the email has not gone.
- **C, the card is the finger menu.** Every common job as a 52 px row under the status.

In every design:
- **Two quick taps** give the card. The rule is a pure function on the Windows double-click time, with SelfTest cases.
- **Press and hold** opens the menu as now, with its rows padded to about 40 px.

### Taps from the clock (icon pinned; add 1 if it sits behind ^)

| Job | Now | A | B | C |
| --- | --- | --- | --- | --- |
| Closed today, with its question | hold, 1, 1 | 3 | 3 | 3 |
| Send today's email now | hold, More, 1, 1 | as now | 3 when late | 3 |
| Did last night's email go? (morning) | 2, then read the 7 days | same | 1 | same |
| Close the card | tap elsewhere (can land on a docket) | × | × | × |
| Two quick taps by mistake | Settings over the dockets | the card | the card | the card |

### Card height (Preview, tallest state)

| | Now | A | B | C |
| --- | --- | --- | --- | --- |
| At 100 % | about 338 | 405 | 446 | 646 |
| At 150 % | about 510 | 608 | 669 | 969, near the 1008 px working area |

### Scores (1 to 10)

| Scorer | A | B | C | Pick |
| --- | --- | --- | --- | --- |
| Cook | 8 | 7 | 3 | A with B's morning line, read only |
| Head chef | 7 | 8 | 4 | B, with the morning line telling the truth and Sign in again winning over Send now |
| Skeptic | 8 | 6 | 3 | A with Closed today as a quiet button, nothing else |
| New starter | 7 | 8 | 5 | B with A's question in front of Closed today |
| Keeper | 9 | 8 | 4 | A with B's late Send now; the morning line if it fits at 150 % |
| Kitchen screen designer | 7 | 8 | 3 | B with 16 px above Closed today and a checked gap to the taskbar |
| UI and UX designer | 7 | 8 | 3 | A's card with B's morning line and late Send now |
| **Average** | **7.6** | **7.6** | **3.6** | Four for A with parts of B, three for B |

**C:** every scorer marks it down. It is the tallest card, it repeats the menu, and it puts Take the lunch picture now within reach of a wet finger without asking first.

### The three open questions

| Question | Answer | Who |
| --- | --- | --- |
| Closed today: a quiet line or a quiet button | One quiet full-width row, 44 px tall, 16 px below the buttons, with A's question: "Kitchen not open today? Mark today closed" | Line: cook, Keeper, UI and UX. Button: head chef, Skeptic, new starter, screen designer. The row meets both: it looks tappable and stays quiet. |
| The morning "Last night" line | Yes. It repeats what the email said ("sent, dinner numbers lost") and is green only when lunch and dinner both went. It goes once the lunch picture is in. | 6 of 7 (Skeptic no) |
| Send today's email now on the card | Only after Send by, when the email has not gone, the sign-in works and no retry is running. It asks first. | 5 of 7 (cook and Skeptic: keep it in the menu) |

### Try to break it

| Scenario | Evidence | Repair in the mix |
| --- | --- | --- |
| B offers an orange Send now while the card says there is no internet. The tap fails the same way, and the chef thinks it went. | Shown in B's preview | Send now shows only when a tap can help. With no internet the card says KBSnap keeps trying. With a stopped sign-in, Sign in again is the orange one. |
| A green "email sent" on a morning after dinner was lost | Shown in B's preview | The line repeats the email's own headline. Green only when all went. |
| Two orange buttons on a sign-in problem after Send by | Risk | Sign in again wins; Send now waits. |
| A wet finger aimed at See the last 7 days lands on Closed today | Shown in B's preview (10 px apart) | 16 px gap. The question opens with Keep it open as the safe choice. |
| Two quick taps make the card flicker, or a 400 ms guard swallows the second tap | Not evidenced | One tap rule on the Windows double-click time, with SelfTest cases. A five-minute finger check on a kitchen screen at 150 % before release. |
| The "Mark today closed?" question takes focus and closes the card under it | Risk (Keeper) | Close the card first, then ask, as Open Settings does. |
| Send now while the 5-minute retry is running sends twice | Risk (Keeper) | One send method shared with the menu, refusing while a send is in flight. A SelfTest case. |
| A tap on the × lands twice and the second touch hits a docket | Not evidenced | The card closes a beat after the finger lifts. Checked in the finger test. |
| A slip below the card hits the taskbar's Show desktop and every window drops | Risk | A 16 px gap between card and taskbar, measured at 150 %. |

### Design references (Preview)

| Principle | A | B | C | Mix |
| --- | --- | --- | --- | --- |
| Linear, one frame | Works | Works | Needs work | Works |
| Things 3, frequent in view and rare tucked away | Works | Needs work | Needs work | Works |
| Todoist, defaults | Works | Works | Works | Works |
| Flighty, now and next | Needs work | Works | Needs work | Works |
| Duolingo, each tap answers truthfully | Works | Needs work (Send now offline) | Not evidenced | Works on the preview; the tap answer is Not evidenced until built |
| Headspace, one name each | Needs work | Works | Needs work | Works |

## Recommendation: the mix

![The mix](previews/design-mix.png)

A's card with B's morning line and late Send now.
- **The tray icon:** one tap gives the card. Two quick taps also give the card, never Settings. Press and hold gives the menu as now, with taller rows.
- **The card:**
  - 48 px buttons and a 48 px × in the corner.
  - The quiet row "Kitchen not open today? Mark today closed", which says "Open after all? Open again today" once the day is closed.
  - The morning line, in the email's own words.
  - Send today's email now only when a tap can help.
  - Orange only for See the last 7 days on a normal day, or for the one fix on a problem day.
- **Left out:**
  - C's list.
  - Take the lunch picture now, the notes, the numbers list and updates on the card. They stay in the menu.
- **Fixed:** the card's words that point to the menu now point to the row on the card.

**Measured (Preview):** the tallest state is 452 px, which is 678 at 150 %. An Earlier row adds about 60. Taps: Closed today goes from a press and hold plus 2 taps to 3 taps. Did last night go becomes 1 tap. Two quick taps no longer cover the dockets.

**Chef first:** the jobs a chef does by finger are where they look, in plain words ("Kitchen not open today?", "Last night: email sent at 21:31, dinner numbers lost").

**Where it goes:** inline on the existing card. No new window. The only window in the middle of the screen is the existing "Mark today as closed?" question.

**Not evidenced until built:**
- double-tap timing on the real screen
- focus when the question opens
- the card's height and gap to the taskbar at 150 %
- whether the icon is pinned on each kitchen screen

**Build and rollback.** Built in KBSnap 2.5 with Settings by finger, so the kitchen screen updates once. The work:
- `TodayPanel.cs`: the row, the morning line, the late Send now and the ×.
- `MainForm.cs`: the tap rule, menu padding, close-then-ask, and one shared send.
- SelfTest cases.
- Demo shots for the morning, the lost-dinner morning, the late send and the closed day.
- The five-minute finger check at 150 %.

Nothing new is stored. Rollback: republish 2.4 under a higher version number, or pause updates.

**For the owner to decide:**
1. The mix, or A, B or C.
2. The morning "Last night" line.
3. Send today's email now on the card when it is late, or keep it in the menu only.

## Chosen (owner, 8 Dec 2026)

"go with the mix". The mix as recommended, built in KBSnap 2.5 with Settings by finger:
- Two quick taps give the card.
- 48 px buttons and a ×.
- The quiet "Kitchen not open today? Mark today closed" row.
- The morning "Last night" line in the email's own words.
- Send today's email now on the card only when late and a tap can help.
