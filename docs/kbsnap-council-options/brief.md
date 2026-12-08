# KBSnap council, 8 December 2026: the dinner picture window, then the whole app for UI and UX

The owner asked on 8 December 2026: "Can you let the kitchen council from the kitchen book and run the council afterwards for the whole KBSnap and check for UI and UX?" Part 1 is the service council's round 1 on the owner's dinner picture idea. Part 2 is a council review of the whole of KBSnap (`docs/whole-app-audit.md` section 5, the UI and UX perspectives).

How it was run: separate opus reviewers, each with the same evidence packet (KBSnap 2.3.2 at pull request #20 in `KuschiKuschbert/kbsnap`, the Windows test build's screenshots, renders of the 8 Dec email, the kitchen PC's real logs from 3 to 8 Dec, the book's design contracts, colour meanings, Chef first, Where it goes and Try to break it). Everything is from screenshots and reading the code: nothing was run on the kitchen PC and no staff were asked. This is role-based analysis, not research with staff. The lead read the code behind each finding marked Checked before writing it here. One part was not confirmed by the lead and is marked reviewer-reported.

The council advises; the owner decides. The owner's answer (8 Dec 2026): "hold it and fold it in, go ahead, show me the redesign before please", then "Can we have the reminder to login before lunch starts?". So KBSnap pull request #20 is held as a draft and the dinner window change is built on it (part 1); the visible redesign is part 3, shown before it is built.

## Part 1: the dinner picture window (round 1)

**The proposal (owner, 8 Dec 2026).** Take dinner pictures from about 15 minutes before dinner service clears, and send the last one, the picture closest to the end of dinner.

**Why it came up.** On 5 Dec the pass read empty at 21:05. KBSnap sent 417 items, but the ODM later showed 427. On 7 Dec the early send was right (123 and 123). On 8 Dec the pass never read empty, so KBSnap took a picture every 2 minutes until 21:30 and sent the newest. The PC is often switched off between 21:00 and 21:28.

**Verdict: Build smaller.** The split: Build 2 (cook, with one change; new starter, but not the words "service clears"), Build smaller 2 (head chef, keeper), Don't build as proposed 1 (skeptic: try the settings first). The two Build votes ask for the same smaller change the Build smaller votes describe, so the council's advice is the smaller one.

**What the council agrees on**
- Keep the two times the owner already set: Dinner picture from (20:59) and Send by (21:15). Do not merge them into one "service clears" time. About ten places in the code read the first time, and "service clears" means four different things to a chef (last order, last plate, empty pass, clean down).
- Stop sending early when the pass reads empty. Keep taking a picture every 2 minutes, and send at Send by.
- The newest readable picture wins, as at lunch. Today an empty-pass picture is kept over a newer one with dockets (`Schedule.Replaces`, MainForm.cs line 1550). That is how 5 Dec lost 10 items. The guard that refuses a lower number stays, so a reset or misread cannot win.
- On the kitchen screen, keep the slim strip for the whole window: "Leave this screen on. Nothing to do. Done at 21:15." Do not show the big "Sending the daily email now" note while KBSnap is still waiting for Send by.

**Disagreement.** The Skeptic says the evidence is one night and about 2.4 percent of items. They also say the settings can almost do this already: set both times to 21:15 and KBSnap sends the first readable picture at 21:15. The others answer that this gives only one look, with no earlier picture to fall back on if the 21:15 one cannot be read. The cost all five name: on a night the PC is switched off before Send by, the email goes next morning instead of that night. The head chef usually reads it next morning anyway.

**Break-it findings**

| Scenario | Expected | What the code does now | Evidence | Repair |
| --- | --- | --- | --- | --- |
| PC switched off inside the window (picture at 21:07, off at 21:10) | One fresh picture before it goes off | The shutdown picture is skipped when a good dinner picture is already saved (`OffTimes`, GoingOff) | Checked by reading source | At shutdown, take a fresh picture while the email has not gone; it replaces the saved one under the same newest-wins rule |
| The picture at Send by cannot be read | Send the last good picture, and say when it was taken | The earlier picture goes without saying how old it is | Checked by reading source | One line in the email: "Dinner picture taken at 21:07" |
| Empty pass mid-window | Strip stays slim and honest | The big "Sending the daily email now" note shows and stays up | Checked by reading source | Slim strip until the email has gone |
| An older version is put back after an update | It still reads both times | Both settings are kept, so nothing changes | Checked by reading source | Keep both keys (no migration) |

**Words to change with it.** Settings, the setup wizard, the off-time hint, the log lines and the kitchen screen strip still promise an early send on an empty pass (MainForm.cs around lines 469 to 473, 1116, 1380 to 1410 and 1508). The setup wizard's two questions stay the same.

**Tests (Keeper).** An empty pass at 21:00 takes another picture rather than sending. The look at the Send by minute, then the send. The test "clear kept over dockets" becomes "newest wins". The shutdown picture is taken with a picture already saved inside the window.

**Round 2.** Not run as a full round. The visible change is a few words on screens that already exist, with no new screen, button or step, so it gets the quick check when it is built.

## Part 2: the whole of KBSnap, UI and UX

**Reviewers.** Kitchen operations and product (a head chef who is not technical, and a cook in service). Usability and words (a new head chef at a second venue). Visual design and accessibility (with contrast worked out from `Theme.cs`). Quality, with the Try to break it duty. Security, architecture and performance were not reviewed: the owner asked for UI and UX. The break-it reviewer found no security issue.

**Verdict.** Setup is clear and well paced, and the email never guesses a number. The weak part is after setup: the four places that show how today is going (the KB icon by the clock, its headline, the card in Settings and Today's card) each work it out on their own, so real failures can show a green tick. And a problem message says what is wrong, but not what is lost, by when, or who has to act. 8 Dec shows the cost: the ODM was logged out from 15:30, the kitchen screen gave the picture time, not the deadline, and the lunch numbers were lost.

**What all four agree must stay**
- Today's card: Lunch, Dinner and Email, each with a word, an icon and a real time. It reads without colour.
- Setup: one question a page, Back, Finish later and Next in the same places, the live "Found the numbers" preview, the timelines and the "Here's the plan" page.
- "Not read" is never shown as 0, and "CHECK:" goes in the email subject.
- The strip makes way for the dockets, takes no focus and hides while a picture is taken. The sign-in strip stays out of service.
- Exit, Sign out and the tray's Send now ask first. The charcoal bar, warm paper and ink: every text colour passes contrast (ink on paper 16.2:1, muted 6.8:1, white on orange 5.1:1, white on red 7.8:1).

### Finding register

Ranked by what it costs the kitchen. Evidence: **Seen** (in a screenshot), **Checked** (by reading source; the lead confirmed it), **Measured** (contrast from the colour values), **Risk** (not shown).

| ID | Where | What happens now | Why it matters | Sev | Evidence | Proposed change |
| --- | --- | --- | --- | --- | --- | --- |
| K-1 | Tray icon, headline, Settings card (MainForm.cs 430 to 456, 866) | A lunch picture with nothing read gives ON SCHEDULE, a green tick and "KBSnap: all good". A broken sign-in, found about 16:05, is read only by the kitchen screen strip. After midnight a report that never went drops off every screen (reviewer-reported, from source: the problem state counts only today). | Lost numbers and a lost email look fine at a glance. | High | Checked (the midnight part reviewer-reported) | One "how today is going" for each line (done, waiting, have a look, problem), worked out once and drawn by the icon, the headline, Settings and Today's card. Nothing gets a green tick unless that line is really done. |
| K-2 | Kitchen screen strip, Today's card (Schedule.ReadyWords; screen-odm-logged-out, screen-today-problem) | "Please log in to the ODM ... KBSnap takes the lunch picture at 15:55." No deadline, no stake; a tap hides it for 5 minutes. After the window the card still says "log in", which can no longer save lunch. | 8 Dec: nobody acted, lunch was lost. | High | Seen, and the real 8 Dec log | Strip: "PROBLEM: Log in to the ODM now. If it is still logged out at 15:59, today's lunch numbers are lost." After the window: "Lunch numbers lost today: the ODM was logged out. Log in before 21:10 for dinner." |
| K-3 | Kitchen screen messages (MainForm.cs 1373, 1384; Dialogs.cs 107) | WAITING ("nothing to do") is a solid orange note or strip. A PROBLEM with the ODM logged out is the same slim strip in the same place; the two colours are 1.54:1 apart. | The routine note is louder than the costly one, and the team learns to ignore the strip. | High | Seen, Measured | Waiting goes quiet (a slim charcoal or paper strip with an orange edge). Solid red only for a problem. A problem shows full size when no dockets are showing (a logged-out ODM shows none). |
| K-4 | Settings window X (MainForm.cs 935 to 954, 1024) | The X hides Settings without saving. The changed times stay in the boxes, so they look saved; KBSnap still runs at the old times. A later Check everything saves them without a word. | A chef thinks the new dinner time is in when it is not. | High | Checked | On X with changes: "Save the new times?" with Save and Leave without saving. After Save: "Saved: dinner picture from 21:10, send by 21:30." |
| K-5 | Sign-in problem (screen-settings-problem, screen-signin-broken) | Section 1 still says "Signed in with Google" above a card that says the sign-in expired. The card says "Open KBSnap Settings" inside Settings, with no button. The kitchen screen asks cooks to sign out. | Fix it where you see it. A cook may not hold the password. | High | Seen | "Sign in again" in section 1 and on the card. Strip: "PROBLEM: Tonight's email can't go. The head chef needs to sign in again in KBSnap (KB by the clock)." |
| K-6 | Closed today in the tray menu (MainForm.cs 512, 1924) | One click, no question, though the menu's own rule says anything that stops asks first. Today's card then shows Lunch and Dinner DONE with green ticks. An unreadable box at dinner is logged as "no items, as expected". | A misclick turns a trading day into a "closed today" email. | Medium | Checked (a misclick is not seen in the logs) | Ask first. Show closed in neutral grey, not a tick. Write "could not read", not "no items". |
| K-7 | More settings, Send today's email now (Dialogs.cs 467; MainForm.cs 219) | Sends with no question, unlike the tray. After the dinner time it takes the picture there and then, dockets and all, and marks the day sent. | The night's numbers frozen part way through service. | Medium | Checked | Take both "now" buttons out of More settings (the tray's More has them, with the question). |
| K-8 | Words across the app | "Covers report", "Lunch Cover", "covers numbers", "Dinner Cover taken at 21:12", while the ODM's own "No. of Covers" box reads 0. Older names PR #20 did not reach: "The ODM starts the dinner shift", "before the dinner shift at 16:00", Check everything's "15:45 to 16:00" against step 8's "15:45 to 15:59", "Lunch capture", "Dinner Cover and email from". | A head chef reads covers as guests. One thing, several names. | Medium | Seen | One name each: **the daily email**; **lunch picture** and **dinner picture**; **items**, kitchen time and front of house time in **the Current Shift Stats box**; **the ODM**; **ODM goes to dinner**; **KB by the clock**; **Have a look** (check this) and **Problem** (act now), dropping "Needs a look". Change the words on screen only; the stored "Lunch Cover" label stays, the code matches on it. |
| K-9 | The email and its footer (ReportHtml.cs 66, 77, 117) | "not read" is grey at 2.56:1. The next-morning email gives cook steps ("tap < ... log in"), says "counts differ" twice, shows ISO dates, the PC's name and reset times. | The reader can't act on cook steps hours later, and the headline fact is the faintest. | Medium | Seen, Measured | "not read" in red ink (#9B2716, 7.6:1). One line: what happened, when, and whether the numbers can be got back. Technical lines go to the maker's report only. Dates as "Tue 8 Dec". |
| K-10 | See the last 7 days (Pictures.cs 306) | A number not read shows as a faint "·" (1.48:1). The pictures have no date, and nothing says a row picks the day. | Thu 3 Dec reads as blank. | Medium | Seen, Measured | "not read" in words. Picture title "Thu 3 Dec, lunch 15:59". "Tap a day to see its pictures." |
| K-11 | Tray icon marks (MainForm.cs 880 to 893); Today's card words | Orange states (Set up, Check settings, Working) have no mark, only colour. "Have a look" (orange) and "Needs a look" (red) differ by one word and share the "!". | Status must read without colour. | Medium | Checked, Measured | A mark on every state; "Problem" with a cross for failure. |
| K-12 | Keyboard and touch (Theme.cs 142, 441; RecipientBox.cs 225; links in MainForm.cs and SetupWizard.cs) | The orange focus ring sits on the orange button and barely shows. Links such as "See the last 7 days", "Finish later" and each "Change" cannot take keyboard focus. Time arrows are about 22 x 17 px, the × on an address 16 x 16. | Hard to use without a mouse, and fiddly by touch on the kitchen screen. | Low | Checked | Ring with a 2 px gap; real links; time arrows 40 px tall; a 32 px area round the ×. |
| K-13 | Today's card main button | The orange main button is "Open Settings", even when the fix is on the ODM. | Invites cooks into Settings in service. | Low | Seen | "See the last 7 days" as the main button, Settings second. On a problem, the button that fixes it. |
| K-14 | Smaller | Check everything emails everyone on the list each time. Setup says 4 steps but counts "Step 1 of 8" and shows a shortcut file path. Changing the ODM later is a bare text box; the guided picker is under More. Explanation cards use the green done edge. Check everything run in the lunch window holds up the lunch picture (Risk). | Small, but each confuses. | Low | Seen, Checked | Test email to the first address only; step count to match; "Change the ODM" opens setup steps 3 and 4; neutral edge for explanations; warn before a check in the picture window. |

**Owner's call (not decided by the council)**
- **Lunch when nobody is at the PC (kitchen operations).** Take a keep-safe lunch picture earlier and let later pictures replace it, and send the head chef one same-day note when lunch is at risk. The lead notes that on 8 Dec the ODM was logged out from 15:30, so an earlier picture would only have helped if taken before then. A same-day email is a new message to the head chef.
- **Sign-in breaks: who hears.** The problem report to the maker goes from the same account, so it cannot go either. Flag a missing daily email in the maker's weekly note, or send that one note another way.
- **The waiting strip while dockets show.** The visual reviewer would hide it; the cook in part 1 wants the slim strip kept for the whole dinner window, with the finish time. The council's middle way is K-3: keep the slim strip, quiet in colour.
- **The tray's More menu** holds maker tools (the numbers list, the notes, check for updates). Kitchen operations would hide them; nobody found harm in them.

**Not checked:** screen reader output, 125 % and 150 % scaling, the kitchen screen in glare and from where cooks stand, Windows contrast themes, how email programs show the email.

## Recommendation

The council advises fixing what KBSnap tells people before anything else, in this order. Nothing is scheduled: the owner chooses.

1. **Tells the truth.** One "how today is going" (K-1), the Settings X (K-4), Sign in again where the problem shows (K-5), ask before Closed today and take Send now out of More settings (K-6, K-7). These change no screen over the ODM.
2. **The dinner window (part 1).** Its visible cost: DONE never comes early again, so "leave this screen on" stays up until Send by every night, and on a night the PC goes off early the email goes next morning.
3. **Words and the email:** K-8 (covers to items, one name each), K-9, K-10, K-13. Pull request #20's clearer labels belong with K-8, so the chef's words change once.
4. **Easier to use:** K-11, K-12, K-14.

**For the owner to choose, with designs first** (they change what sits over the ODM in service, service rules 2 and 3):
- K-2 and K-5's new kitchen screen words.
- K-3: a quiet waiting strip, solid red only for a problem, and a full-size problem when no dockets show.
- The four owner's calls above.

Each version is checked with the Windows test build's screenshots before it ships, and the kitchen PC's log is read the next morning.

## Part 3: the redesign, round 2 (8 Dec 2026)

**What was designed.** How KBSnap tells people how today is going, in four places: P1 the kitchen screen over the ODM, P2 the KB icon and Today's card, P3 Settings, P4 the daily email. Already fixed by the council and in every design: one status per line, no green tick unless done, problems say what is lost and by when, the dinner window, the Settings X, Closed today asks first, one name per thing.

**The frame** (UI and UX designer, before anything was drawn). The one loud thing is a problem a cook can fix before the picture (the ODM logged out or the box hidden): missing it loses the numbers for good. A problem must differ from routine in size, place and first word, not only colour. Routine stays quiet. The status goes first in Settings. The email's first line says what was lost and whether it can be got back. Fiftieth use: a strip that is up every night becomes wallpaper, and a problem in the same slot is read the same way.

**The three designs** (Preview schematics in HTML with KBSnap's colours; the ODM is a stand-in; [previews](previews/)):

| | A: same places, honest words | B: the right person, louder near the deadline | C: the screen stays clear unless a cook must act |
| --- | --- | --- | --- |
| Routine on the kitchen screen | Slim charcoal strip until Send by | Slim charcoal strip | Nothing |
| A cook's problem | Slim red strip, counts down | Strip, then a top band under 10 minutes | Full top note from the first minute |
| A head chef's problem on the kitchen screen | Red strip, as today | One quiet line naming the head chef | Nothing |
| Today's card | As today, honest status | Timeline with who acts | As today, one button |
| Settings | Problem card on top | Problem in the header | Problem inside section 1, with Sign in again |
| Email | Red first line | Subject and first line say what was lost | Red box under the headline |
| Taps | None added | None added | Removes the tap to hide the waiting strip |

**Scores** (seven fresh reviewers, role-based analysis, not research with staff). First choice: C for the cook, head chef, new starter, kitchen screen designer and UI and UX designer; B for the skeptic; A for the keeper. All seven said a blend beats any single design.

**What each reviewer took and rejected**
- A's slim red strip for a problem: rejected by six of seven. It is the slot that was ignored on 8 Dec, it differs from routine only by colour and a word, and red on a red docket is 1.10:1 (screen designer). A's charcoal "Done at 21:30" line: kept as the routine fallback (cook, skeptic, UI and UX, keeper). A's red first line in the email: taken.
- B's escalation (strip, then band): rejected by six of seven; its first 10 to 20 minutes repeat 8 Dec, and the top band is a new placement (keeper). B's "who acts" words, Today's timeline and the email subject that names what was lost: taken. B's quiet sign-in line on the kitchen screen: split (head chef and skeptic for, new starter and screen designer against).
- C's full note from the first minute: taken. C's empty routine screen: taken only once pictures at shutdown are seen to work on the real PC. Windows sends no shutdown message on a wall switch or a held power button, and the shutdown picture cannot reopen the ODM (keeper, cook, skeptic). C's Settings (one place, Sign in again inside it): taken.

**Break-it findings (round 2)**

| Scenario | Risk | Repair in the mix | Evidence |
| --- | --- | --- | --- |
| A cook taps the note away; KBSnap looks only every 2 to 5 minutes | The note comes back after someone has logged in | A tap starts a look at once; KBSnap looks every 2 minutes while a note shows | Risk / Not evidenced |
| "Logged out" is reported whenever the heading cannot be read (a reading miss, glare, the box folded on a live pass, OFFLINE) | A full note covers live dockets | The full note only on a page KBSnap recognises as the ODM's login page; otherwise the strip at the bottom | Checked by reading source (`QuietLook`) |
| The morning reminder is up every morning until front of house logs in | Red becomes normal, and the 15:52 note is read the same way | Morning: orange "Before lunch" (attention), a tap hides it until 30 minutes before the lunch picture; red only then | Risk / Not evidenced (check how often mornings are logged out in the log) |
| PC switched off at the wall with no routine strip | Dinner numbers lost, nobody warned | Keep the quiet dinner line until the log shows pictures taken at shutdown on real early-off nights | Checked by reading source (`GoingOff`) |
| Sign-in broken and nothing on the kitchen screen | No email and no warning reaches a head chef who is away | Owner's call (below) | Checked by reading source |

**Recommend the mix** ([preview](previews/design-M.png)): C's kitchen screen (nothing in routine except the quiet dinner line, a full note from the first minute on a real login page, a taller strip at the bottom when only the numbers box is hidden), B's "who acts" words, Today's timeline and email subject, A's quiet dinner line and email first line, C's Settings, and the owner's morning reminder. It beats C alone because it keeps a warning at dinner until shutdown pictures are proven, and beats A because a problem differs from routine in size and place, not only colour. Main downside: the most states to build and test. The keeper's smallest check applies: the screen note becomes one pure function (kind, words, place, how long a tap hides it), tested on 8 Dec at 15:15, 15:40, 15:52, 15:59, 16:00, after a login, offline and in the morning.

**Review status.** A lead synthesis. The skeptic reviewed the combined preview and the morning reminder in a focused follow-up: better than any single design, on two conditions (the login page check proved on real screenshots of this ODM, and shutdown pictures seen in the log before the dinner line goes). The other six have not seen the mix.

**Contract fit: Needs work.** Text colours pass (white on red 7.8:1, charcoal strip text 13.5:1, white on orange 5.1:1, white on green 5.8:1). Buttons are 40 to 42 px in the code, under 44 px. The Later ring is 2.8:1 (the word carries it). Not evidenced: the kitchen screen's size, reading distance, touch and glare, whether the note covers the ODM's login fields, Windows display scaling, the tray cross at 16 px.

**For the owner to choose**
1. The mix, or A, B or C.
2. The time the morning reminder starts (drawn at [10:00]; when does lunch start?).
3. A broken sign-in on the kitchen screen: nothing (the tray, Today's card and Settings show it), or one quiet line before 11:00 naming the head chef.
4. The full note over the ODM. It covers only a login page, which shows no dockets, but it is a new pop-up over the kitchen's screen (service rules 2 and 3).

## Chosen (owner, 8 Dec 2026)

1. **The mix.**
2. **Lunch starts at 11:30** (the owner). The "Before lunch: log in to the ODM" reminder shows from half an hour before (from 11:00, confirmed by the owner on 9 Dec 2026; a setting, so a second venue sets its own), whenever the ODM is logged out, and turns red 30 minutes before the lunch picture.
3. **A broken sign-in: one quiet line before 11:00** on the kitchen screen, naming the head chef (as 2.1.1 does today, in the new words). The tray, Today's card and Settings show it all day.
4. **Yes to the red note over the ODM**, on its real login page only.

It is built on KBSnap pull request #20 (2.4), in small steps, and checked with the Windows test build's screenshots before it is published.
