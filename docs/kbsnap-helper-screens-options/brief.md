# KBSnap on more than one ODM screen: auto login and helper screens, 21 December 2026: service council round 1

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

## Next

Round 2 (the frame, three designs, seven scorers) is for the parts people see: setup step 1, the failure note's words, the email line and the owner's line. It waits for the owner's answers to the login war check and the scope above, because a one-session ODM would change the design.
