# KBSnap on more than one ODM screen: auto login and helper screens, 21 December 2026: service council

**Asked by the owner, 21 December 2026:** KBSnap should log the ODM back in by itself, so staff do not have to think of it on the kitchen screen. Installed on several ODM screens at one venue, each KBSnap would send its own daily email: how do we avoid that? The owner confirmed one tap on the saved account (the padlock or the bar beside it) on the ODM's "Last time you logged in with" page logs straight in, with no password.

This is role-based analysis from a written proposal, the KBSnap source (kbsnap 26e3481, KBSnap 2.11) and the owner's photos of a logged out ODM at Leichhardt (21 Dec 2026, 11:53, in lunch service). It is not research with staff. Nothing was run on a kitchen PC or on Windows, and no screen was measured. The photos are not in this public repository: they show the venue's ODM account.

## Today (KBSnap 2.11)

| | Today |
| --- | --- |
| The ODM logs out | Its page shows "Last time you logged in with", a grey bar with a padlock and the ODM account, "Not your account?" and an X. No dockets show until a cook taps the bar. How often it happens, and why, is not known. |
| KBSnap sees it | Only as "logged out": 2.11 calls a page the ODM's login page only when it reads "password" and "log in" (`StatsParser.cs`), and this page has neither. So the full red note never shows on it, only a strip at the bottom. |
| More than one screen | One KBSnap per venue (Leichhardt: one PC). A second KBSnap signed in to email would send a second daily report, and the book's night read keeps the newer one without saying so (`scripts/kbsnap-core.mjs`). |
| KBSnap taps the ODM | Once, already: the "<" that opens the folded covers box, with strict rules (exactly one button, look again, a daily cap). |

## The proposal judged

- **A. Auto login on every KBSnap screen.** On the "Last time you logged in with" page KBSnap taps the saved account once, by the "<" tap's rules, never "Not your account?" or the X, never typing anything; at most one tap every 3 minutes and 3 a day; the day's email says it in a line.
- **B. Helper screens.** Setup step 1 offers "This screen sends the daily report" or "Another screen sends it. This one only keeps the ODM logged in". A helper never signs in to email, so it cannot send one.
- **C. The role from the signed venue list**, a choice at the PC winning over the list.
- **D. A safety net in the book:** two PCs sending one venue's report on one day puts a line in the owner's Inbox.

## Verdict: Build smaller (4 of 5)

| Reviewer | Verdict | Main point |
| --- | --- | --- |
| Cook mid-service | Build smaller | A logged out ODM in service is dockets nobody sees; 1 tap to 0 is real. But a 5 minute look is slower than a cook at dinner, and KBSnap's tap must never land on a docket after a cook already logged in. |
| Head chef | Build smaller | Auto login first. A new venue's head chef should never be asked which screen sends: take it from what KBSnap already knows. A helper's taps and failures are seen by nobody. |
| Skeptic | Build smaller | Build A and D. "Helper" can simply mean "no sending account"; no second role system. The cause of the logouts is not known: fixing it could make A unneeded. |
| New starter | Build | The tap a new cook gets wrong (the X, or "Not your account?") goes away. When the tap fails, the note must say what to tap. The two tiles let an installer pick "sends" twice without knowing. |
| Keeper of the book | Build smaller | Reuses the "<" tap and the quiet look: no second way. 0 new reads in the book. C contradicts itself as written (setup always asks, and a choice at the PC always wins), helpers break the weekly "still running" note, and the tap cap must survive a restart. |

**Disagreement:** how a screen gets its job. The head chef and the keeper want it from the venue list, with no question at setup; the skeptic wants no role at all, only "no sending account"; the new starter keeps the tiles but with the right one chosen. Everyone agrees: auto login first, and nothing new on the kitchen screen.

## What the council would build (the lead's reconciliation)

1. **Auto login first, on every KBSnap screen.** Unchanged in spirit, with the council's repairs:
   - Look again just before the click; no tap if the login box has gone or the screen was touched in the last few seconds (cook).
   - While the ODM is logged out, look every minute, lunch and dinner alike (cook); still one tap every 3 minutes at most.
   - Find the account bar by its grey block and padlock, between the two lines of words, never from the address, which Windows may not read (skeptic, keeper).
   - Keep the tap count on disk by day, so a restart does not reset it (keeper).
   - If the ODM logs out again within 10 minutes of a tap, stop for the day and say why: two screens may be throwing each other out (keeper).
   - The page's words join the login page words, so the full note shows when the tap fails, and it says what to tap: "Tap the grey bar with the padlock" (new starter).
2. **A helper is a screen with no sending account** (skeptic). Setup step 1 gets one more way through: "Another screen sends the report". No second role system.
3. **Which way it starts comes from the venue list** (head chef, keeper, new starter). A PC that is not on the list, at a venue that already has a PC on the list, starts with "Another screen sends the report" chosen and says why: "Leichhardt's report already comes from another screen". The list never switches a sender off remotely (skeptic). The tile stays to change it.
4. **The book's safety net compares PCs, not emails** (keeper): two PCs for one venue and day, or no report on an open day (skeptic), gives one line for the owner. A correction copy from the same PC is not a second sender. It goes on `kbsnap/days`, which the covers card already reads: 0 new reads.

## Leading break-it findings

| Scenario | Evidence | Repair or check |
| --- | --- | --- |
| Login war: two screens share one ODM account and the ODM allows one session, so each login throws the other out, mid-service | Risk / Not evidenced. The 21 Dec logout may itself be this. | Before building: log in on a second ODM screen by hand and watch the first. A repeat logout within 10 minutes stops taps for the day. |
| The tap lands on "Not your account?" or the X, or on a docket after a cook already logged in | Risk / Not evidenced. The bar's address is white on light grey; the existing "<" finder looks for white boxes. | Find the bar by shape; look again right before the click. First proof on a real KBSnap screenshot of the page (probe mode) from the kitchen PC, and the first live tap before 11:00. |
| A helper stops (crash, closed from the tray, a failed update) and nobody hears: it has no account for problem reports or the weekly note | Risk, read in source (`ProblemReport.cs` needs the sending address). | The owner's call: accept that a cook sees the dark screen as today, or give helpers a way to be heard. |
| A restart or midnight resets the tap cap | Checked in source for "<" (the counters live in memory); Risk for login. | Keep the count with the day's state; a ScheduleTests case from 23:58 to 00:02. |
| The second PC is signed in with another account | Risk, read in source: the night read sets other senders aside before it compares PCs. | Compare PC names in the data line. |

## Not known yet

- Why and how often the ODM logs out (the point of sale company's session limit, Edge putting the tab to sleep, a restart). If it is Edge, a setting could fix it on every screen with no code.
- Whether two screens can share one ODM account at once.
- Whether every ODM screen shows the same Current Shift Stats.
- Whether the tap logs in while the ODM window is behind another window.

## The owner's answer (21 Dec 2026, after round 1)

Each ODM screen has its own login window, with the same account, and each has to log in by itself. Several screens are logged in on the one account every service, so the login war above is unlikely [Inference], and one screen cannot log in the others: each needs its own KBSnap. The owner took the round 1 scope and asked for round 2.

## Round 2: the frame

The UI and UX designer's frame (written before the designs): the dockets must stay visible; when the tap fails, a note must say what to tap. Only the failed-tap red note may be loud (dockets nobody sees in service); the owner's and email lines stay quiet (they cost a day's figures, not service). Placements offered: the helper's start as a third tile in step 1, a step before it, or no question; a helper's status on a short Today's card, the card as it is, or the KB icon menu; failure as the full red note, an outline around the bar (a new overlay: the head chef's OK) or the strip only (too quiet); the email line on tap days or weekly; the owner's line on the covers card, an Inbox row or the owner's email copy. Fiftieth use: "logged back in at 11:54" every day becomes noise; a helper's failures are seen only by the cook at that screen.

## Round 2: three designs (Preview)

All three share the auto login with round 1's repairs. Pictures are schematics in KBSnap's colours, not the implemented app; nothing was measured on Windows at 150 %.

| | A: A third tile in step 1 | B: Say what the screen does first | C: No question |
| --- | --- | --- | --- |
| Central idea | Change the least | The screen's job first | The list decides |
| How a helper starts | A fourth tile in Sending the reports, chosen for you, the reason above it | A new first step for every screen: send, or only keep the ODM logged in | Welcome says "This screen keeps the ODM logged in" and why, with a link to send instead |
| What a helper shows | A short Today's card | The KB icon menu's top line | A short Today's card |
| When the tap fails | The full red note with words | The same, plus an orange outline round the bar | As A |
| Head chef's email | A line on days with a tap | A line in Monday's email | As A |
| Owner's line | CHECK on the covers card | An Inbox row, rolled up | An Inbox row |

![Design A](previews/design-A.png)
![Design B](previews/design-B.png)
![Design C](previews/design-C.png)

### Taps and pages (Preview)

| Task | Today | A | B | C | Mix |
| --- | --- | --- | --- | --- | --- |
| Cook at a logged out ODM | 1 tap, once someone notices | 0 (1 if the tap fails) | 0 (1) | 0 (1) | 0 (1) |
| Set up a helper screen (pages) | not possible without a second email | 5 | 5 | 4 | 4 when the list knows, 5 when it asks |
| Set up a sender at a new venue (pages) | 9 | 9 | 10 | 9 | 9 |
| New on the kitchen screen | | the note's words | words and an outline | the note's words | the note's words |

### Scores (out of 10)

| Reviewer | A | B | C | First choice |
| --- | --- | --- | --- | --- |
| Cook mid-service | 7 | 5 | 8 | C, with the note rewritten |
| Head chef | 7 | 4 | 6 | A, with B's and C's parts |
| Skeptic | 5 | 3 | 7 | C, the link a button, the daily line cut |
| New starter | 5 | 6 | 7 | C, with B's sentence and A's card |
| Keeper of the book | 7 | 5 | 6 | A, with B's Monday line |
| Kitchen screen designer | 6.5 | 4.5 | 7 | C, with A's tile as the way out |
| UI and UX designer | 6 | 5 | 8 | C, with B's Monday line |

C first for 5 of 7. All 7 reject B's outline: a new overlay on a service screen, drawn where KBSnap thinks the bar is just after it failed to find it, and 2.24:1 against the white box (screen designer). **Disagreement:** the head chef and the keeper rank A first because C breaks when the list cannot tell: a new venue on day one, a plain `KBSnap.exe`, or a first run before the list is read (keeper, read in source).

### Mix: what each reviewer took

| From | Part | Take or reject | Why |
| --- | --- | --- | --- |
| C | No question when the list knows | Take (6 of 7) | Todoist: a visible, changeable default; 4 pages |
| C | The way out as an underlined link | Reject | Under 44 px; make it a tile |
| A | The tile, when KBSnap cannot tell | Take (head chef, keeper) | The only path that works before the list is known |
| A | The heading "Which email sends the reports?" over a no-email answer | Reject | The wrong question for a helper |
| A | The short Today's card | Take | Duolingo: a truthful answer with a real time |
| A and C | A line in every tap day's email | Reject (5 of 7) | Noise by the fiftieth day; it covers only the sender's own screen |
| B | The weekly line in Monday's email | Take | Uses the Monday email that is already there |
| B | The first step for every screen | Reject | Every sender pays a tenth page; it contradicts C |
| B | The outline | Reject (7 of 7) | Above |
| B | "No report on an open day" | Reject (keeper; the head chef and skeptic wanted it) | The book cannot see KBSnap's closed days, so it would repeat on Christmas; the covers card's "Not read" already shows it |
| All | "Not "Not your account?"" and the cause before the action | Reject | A double negative; lead with the action |

All three cannot blend: B's first step and C's no question choose twice. The mix is C's flow with A's tile where C breaks, and B's Monday line.

## Recommendation: the mix

**Recommend C's Welcome when the list knows, A's question when it cannot, B's Monday line, and an action-first red note.** It keeps C's four-page helper setup (the most favoured) and closes the hole the head chef and keeper found, without B's extra page or outline. Main downside: it leans on the venue list being right, and a helper's own failures still reach only the cook at that screen.

![The recommended mix](previews/design-mix.png)

1. **How a helper starts.** Setup reads the signed venue list once before Welcome, with a short wait. When the list says another screen at this venue sends: "This screen keeps its ODM logged in", the reason in kitchen words and a 56 px tile "This screen sends the report instead". When KBSnap cannot tell: step 1 asks "Does this screen send the daily report?" with three Yes tiles (sign in) and "No, another screen sends it", none chosen. Both name the screen ("This screen: Kitchen ODM 2", Change the name), from the ODM window's name.
2. **The venue list.** Each PC is marked as the sender or a helper. Publish update keeps the mark and refuses to publish a venue with no sender or two (skeptic, keeper: an order in the file would be lost by the publish step, which rebuilds each entry with only pc, venue and copyTo). The list sets only how a new screen starts; it never changes a screen already set up.
3. **A helper shows** a short Today's card: "This screen (Kitchen ODM 2) keeps its ODM logged in", "Logged the ODM back in at 11:54 today". More settings says where the job came from and offers "Send the daily report from this screen". No email.
4. **When the tap fails:** "Log in to the ODM: tap the grey bar with the padlock", then "Do not tap "Not your account?" or the X. KBSnap tried 3 times." While the note shows, KBSnap looks every 10 seconds on its own timer, so the note goes soon after a cook logs in.
5. **The head chef's email:** no daily line. Monday: "Kitchen ODM 1 logged out 4 times last week. KBSnap logged it back in each time." The same day only when the taps stop.
6. **The owner's line:** the top line of the covers card (on the Inbox and Today at a glance), from the read it already makes, rolled up while it repeats: "Two screens sent Leichhardt's report on Mon 21 Dec: Kitchen ODM 1 and Kitchen ODM 2. On the one that should not send: the KB icon by the clock, Settings, More settings, Only keep the ODM logged in." The data line gains `screen=`. The night job collects each day's PCs from the reports before keeping one, compares PCs not sending accounts, and treats a correction copy from the same PC as one sender. A day with no report stays "Not read", as today.

**Review status:** a lead synthesis, checked in a focused follow-up by the three reviewers it most affects: keeper 7.5 (up from A's 7), head chef 8, skeptic 7. Their fixes are in the picture above (the sender mark kept by Publish update, the screen's own name, the covers card line, "the KB icon by the clock"). The other four reviewers did not see the mix.

### Break-it findings

| Scenario | Evidence | Disposition |
| --- | --- | --- |
| A second PC listed for its copy address starts as a sender | Checked in source: `Venue.cs` entries have no role; Publish update rebuilds them | Repaired in the mix: a sender or helper mark, kept and checked by Publish update |
| First run before the list is read, or a plain `KBSnap.exe` | Checked in source: the list is read after start on the quiet look | Repaired: setup reads the list first; if it cannot tell, step 1 asks with nothing chosen |
| A replaced sender PC leaves nobody sending | Risk / Not evidenced | Partly: Publish update refuses a venue with no sender; a new PC not yet on the list asks. "Not read" on the covers card is the backstop |
| The red note stays over dockets after a cook logs in | Checked in source: today's look waits 2 to 5 minutes and shares its job with updates and problem reports | Repaired on paper: a 10 second look on its own timer while the note shows. Time it on the kitchen PC |
| KBSnap's tap lands on a docket or "Not your account?" | Risk / Not evidenced | Find the bar by shape, look again before the click, no tap after a recent touch. Prove on a real probe screenshot, first live tap before 11:00 |
| The tap cap resets at a restart or midnight | Checked in source for "<" (in memory) | Keep the count on disk by day; a test from 23:58 to 00:02 with a restart |
| Two screens with the same ODM window name | [Unverified] that the names differ | Setup names the screen with Change the name; the book falls back to the PC name |
| A helper stops and nobody hears | Risk, read in source (no account, no problem reports) | Accepted limit unless the owner wants more: the cook sees a dark screen, as today |

### Contract fit

| Check | Result |
| --- | --- |
| The screen stays clear unless a cook must act (8 Dec 2026) | Works: nothing while KBSnap logs in; the red note only on the login page after 3 failed taps |
| Nothing changes a saved setting by itself; every automatic step says what it did (9 Dec 2026) | Works: the list sets only a new screen's start; taps are said weekly, failures the same day |
| Settings order: by hand, the list, the download | Works: a choice at setup wins; the list is a default for a new screen |
| 44 px targets, contrast, the note's height at 150 %, whether the note covers the login box | Not evidenced: measure on the kitchen PC |
| Plain words (Chef first) | Works in the mix: screens named by their ODM name, no PC names or "list" on screen; the double negative gone |
| What it records, and where it is seen | Taps: the sender's Monday email and its own Today's card; a helper's taps only on its own card (accepted limit). Two senders: the covers card |
| What it replaces | The cook's tap on a logged out ODM; "Please log in to the ODM" stays as the words when the tap fails. Nothing removed |

## For the owner to choose

1. The mix above (recommended), or C, A or B as drawn.
2. A helper that stops is seen only by the cook at its screen: accept, or ask for a way for helpers to be heard (that needs a sending account or a new service, a bigger change).
3. Before building: one KBSnap probe screenshot of the logged out ODM from the kitchen PC, to prove where the bar is.

## Chosen (owner, 21 Dec 2026)

The mix. The owner accepts that a helper which stops is seen only by the cook at its screen. No kitchen PC screenshot first: the owner's photos are the reference, a stand-in of the login page tests the bar finder, and the first live tap is the proof. Built as KBSnap 2.12 (the kbsnap repository) and the book's covers card line (its own pull request).

Built (21 Dec 2026). KBSnap 2.12 is a draft in the kbsnap repository. The book's line is in this pull request, with two changes from the picture above, both to match what was built:
- It says "the covers report", not the venue's name. Each book is one venue.
- The fix reads "untick Send the daily report from this screen". That is the tick box KBSnap 2.12 has in More settings.
The night job keeps `two` on a day only when two or more PCs sent its report. Notes: `docs/kbsnap.md`, Two screens sent the report.
