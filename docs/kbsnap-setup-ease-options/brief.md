# KBSnap: easier setup, public holidays and a screen off all day, 9 December 2026: service council

The owner, after KBSnap 2.5: "Are there any other things we should and can automate to make the setup easier and the overall usability?" From the list offered, the owner asked the council to look at three: find the ODM by its numbers (2), copy the setup to the next PC or venue (3) and public holidays (4), and "also find a solution to nudge but not be annoying when the screen has been off all day" (5).

This is role-based analysis, not research with staff. Nothing was run on a kitchen PC. Every picture here is a **Preview**: an HTML schematic at 100 % in KBSnap's colours, not the implemented app. Source checked: kbsnap 585b411 (KBSnap 2.5).

## Today (KBSnap 2.5)

| | Today |
| --- | --- |
| Find the ODM in setup | A list of open windows; the one with the saved words or "ODM" in its name is picked. Otherwise "TAP THE ODM". Each tap reads that window and says FOUND THE NUMBERS or NOT THE ODM? |
| Every day after | KBSnap finds the ODM only by the saved words in the window's name. If the ODM's name changes, it finds nothing, and "If the ODM is closed" may open a second copy. |
| Copy to another PC | Not possible: each PC answers the 8 steps by hand. |
| A closed public holiday | Mark today closed on Today's card, on the day. Forgotten: with the ODM shut, lunch goes red, LUNCH LOST, and the KBSnap maker gets a problem report. |
| The PC off all day | That night: nothing. Next time on: a separate "sent late" email that says the screen "may have been off, restarting or waiting at the Windows sign-in", and a red "Earlier" line on Today's card until it goes. The KBSnap maker sees a silent PC in the weekly "still running" note. While off, KBSnap cannot speak, and the Kitchen Book cannot hear from the PC. |

## Round 1 (five reviewers)

| Proposal | Cook | Head chef | Skeptic | New starter | Keeper | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| 2. Find the ODM by its numbers | Build smaller | Build | Build smaller | Build smaller | Build smaller | **Build smaller (4 of 5)** |
| 3. Copy the setup | Your call | Don't build | Don't build | Build smaller | Build smaller | **No majority: the owner's call** |
| 4. Public holidays | Build smaller | Build smaller | Build smaller | Build smaller | Build smaller | **Build smaller (5 of 5)** |
| 5. Off all day: a nudge | Build smaller | Build smaller | Don't build | Build smaller | Build smaller | **Build smaller (4 of 5)** |

All five: **nothing new on the kitchen screen.** A cook cannot act on yesterday or on next week's holiday, and the 8 Dec contract keeps the screen clear unless a cook must act. The 11:00 "Before lunch: log in to the ODM" strip already covers today.

- **2, cut:** KBSnap rewriting its saved words by itself every day (Keeper, Skeptic: a second writer on the settings, a generic name such as "Microsoft Edge", or the head chef's report email open on the PC, which shows the stats picture). Keep: setup suggests the window that shows Current Shift Stats and the chef confirms; when the saved words find nothing, look for the numbers before opening a second ODM; never bring a window forward over the dockets to read it. Disagreement: the head chef, cook and new starter would let KBSnap switch by itself when exactly one window shows the numbers.
- **3, split:** against (head chef, Skeptic): a new PC comes every few years, and at a second venue the addresses, the ODM's name and the closed days are exactly what differs, so a copy would send that venue's report to Leichhardt's head chef. For (Keeper, new starter): small if it is a file only, never read from the email (the sign-in can only send mail), called "KBSnap settings to copy", each copied step saying "Copied, check it". Cheaper middle (head chef): the Check everything email ends with "How this screen is set up" in plain words.
- **4, cut:** a question on Today's card the day before (4 of 5: the head chef rarely opens it, and a cook would tap whatever clears it). Instead, list the year's Queensland holidays where closed days are set, each Open until tapped. Never guess the kitchen was closed (Skeptic: a pub is open on most holidays, and a logged-out ODM on an open holiday must still be LUNCH LOST).
- **5, shape:** a warning on the day while the PC is off needs a new outside service (a server holding a mail-read key, a heartbeat service, a delayed send), each the owner's decision; the council advises against. Missing the 21:30 email is already the same-day nudge. After it is back on: say plainly what happened from Windows' own record, not "may have been"; never count a usual closed day or a holiday set Closed; a way to say "we were closed that day"; the KBSnap maker hears after two open days off in a row.

Asked by most: nothing changes a saved setting by itself; KBSnap suggests and the chef confirms; every automatic step says in words what it did.

## Round 2: the frame

The UI and UX designer's frame (written before the designs): nothing in this round is a cook's fix, so nothing earns loud; red stays for numbers lost on an open day that could have been saved. The head chef needs the email's subject and first line in plain facts. Placements offered: the setup pick ticked or confirmed; a renamed ODM taken and asked, or not taken; holidays as a fold under the weekday tiles, a setup step, or their own window; an off day as a line in the next email or the late email; "closed that day" on Today's card or on the day's row in the last 7 days. Fiftieth use: a line that repeats about a day nobody can change, and a rename question that comes back every day.

The frame was saved after the scorers started, so they scored against round 1 and the frame's questions rather than its text (the UI and UX scorer said so).

## Round 2: three designs

| | A: Set it once | B: Tell the head chef in the email | C: Act from Today's card |
| --- | --- | --- | --- |
| Central idea | Change the least; KBSnap never guesses | The daily email is the head chef's one place | Every finding is a line on Today's card with its tap |
| Setup, Find the ODM | Found window ticked, one Next | "Is this the ODM?" Yes / No, show me the list | Ticked, then "Yes, this is the ODM" |
| ODM renamed | Take nothing; CHECK: LUNCH LOST names the window; fix by Set up again | Take the numbers from the one window that shows them; "Use this window from now on" | As B, on the card |
| Holidays | A fold under the weekday tiles (step 7, More settings) | Their own window in More settings; "Coming up" in the email | Their own setup step (9 steps); "Tomorrow ... Change" on the card |
| Unmarked holiday, no ODM | Red CHECK email | Quiet email line, no LUNCH LOST | Quiet email line; card buttons |
| PC off all day | Late email as today, with Windows' times; card link | One line in the next normal email, no late email | Late email; card buttons; Last 7 days row |

![Design A](previews/design-A.png)
![Design B](previews/design-B.png)
![Design C](previews/design-C.png)

### Taps (Preview)

| Task | Today | A | B | C | Mix |
| --- | --- | --- | --- | --- | --- |
| Setup: confirm the ODM when no window has "ODM" in its name | 2 | 1 | 2 | 2 | 1 |
| Setup steps | 8 | 8 | 8 | 9 | 8 |
| Set Christmas Day closed, after setup | only on the day (2) | 6 | 6 | 3 the day before, or 6 | 6 (or 2 in setup) |
| Keep a renamed ODM | 7 or more, numbers lost | 7 or more, numbers lost | 2, numbers kept | 2, numbers kept | 2, numbers kept and marked CHECK |
| Mark a day the PC was off as closed | not possible | 2 | 2 | 2 | 3 (KB icon, See the last 7 days, Closed that day) |
| New things on the kitchen screen | | none | none | none | none |

### Scores (out of 10)

| Reviewer | A | B | C |
| --- | --- | --- | --- |
| Cook | 7 | 8 | 5 |
| Head chef | 6 | 8 | 5 |
| Skeptic | 7 | 6 | 5 |
| New starter | 6 | 8 | 7 |
| Keeper | 7 | 5 | 6.5 |
| Kitchen screen designer | 6.5 | 8 | 5.5 |
| UI and UX designer | 6 | 8 | 5 |

B leads for five of seven. The Skeptic and Keeper rank A first: B's off-day line waits for a 21:30 email that may never go when the PC is off again (Skeptic), and folding late days into the normal email changes the send path, where 14 missed days can drop silently (Keeper). C is last for most: it turns Today's card into a list of decisions anyone at the kitchen screen can tap, and adds a ninth setup step.

### Mix: what each reviewer took

| Part | Take or reject | Why | Principle |
| --- | --- | --- | --- |
| A: found window ticked, one Next | Take (5) | Said once; B and C confirm the same choice two or three times; a dimmed Next with no words fails without colour | Todoist, visible defaults |
| A: holiday fold under the weekday tiles | Take (6) | Closed days are set there already; setup stays at 8 steps | Todoist |
| A: red CHECK for a holiday with no ODM | Reject (3) | Red for a day nobody worked is loud for nothing | Red only for what can be saved |
| A: separate late email, Windows' times | Take (Skeptic, Keeper) | Goes as soon as the PC is on; send path unchanged | Time boundaries |
| B: one quiet line at the top of the email | Take (6) | Where the head chef already reads, on a phone | Flighty, Headspace |
| B: "Use this window from now on" | Take (5) | Two taps keep a renamed ODM; writes the saved words only on the tap | Fix where you see it |
| B: no separate late email | Reject (Skeptic, Keeper, cook) | The line waits for an email that may never go | Time boundaries |
| B: Christmas Eve in the list | Take, as "evening only" | Closed is a whole day today, so Closed on Christmas Eve would skip lunch too | |
| C: "Closed that day" on the Last 7 days row | Take (6) | Where the wrong row shows; away from the "!" a cook clears | Fix where you see it |
| C: We were closed / It was open on the card | Reject (5) | A cook taps it to clear the "!", the record goes wrong silently | Kitchen screen clear unless a cook must act |
| C: ninth setup step; "Tomorrow" card line | Reject (4) | Longer setup; a second inbox beside the email | Things 3: today and later apart |

## Recommendation: the mix

**Recommend A's setup pick and holiday list + B's "Use this window from now on" and quiet email lines + C's Last 7 days row, keeping today's late email.**

![The mix](previews/design-mix.png)

1. **Setup, Find the ODM:** KBSnap reads the open windows and ticks the one that shows Current Shift Stats ("SHOWS THE NUMBERS"), with its picture; one Next. Never KBSnap's own report email. It also keeps the program's name (for example Microsoft Edge).
2. **A renamed ODM, every day:** only when the saved words find nothing, KBSnap looks once at the windows of that program, never bringing one forward and never opening a second ODM while one shows the numbers, and keeps the found window for the service. Exactly one shows the numbers: the picture is taken, Today's card says "DONE, CHECK IT" with **Use this window from now on**, and the email's subject starts CHECK and names the window. Two or none: "ODM not found" and LUNCH LOST, as today.
3. **Public holidays:** under the weekday tiles in setup step 7 and More settings, "Public holidays (Queensland): open on all but 1 of 11. Kept each year." Each Open until tapped Closed, kept by name. Christmas Eve is "evening only": Closed skips the dinner picture only. Open again today works on a holiday set Closed. The email says "Coming up: Christmas Day, Fri 25 Dec, closed as set" two days before. Worked out by the same rules as the Kitchen Book's `js/qld-holidays.js`, with its 2026 to 2028 dates as tests. Show holidays: [the Rockhampton show holiday: to come].
4. **A holiday left Open with no ODM all day:** the email still goes, with a quiet first line ("Australia Day: the ODM was not open all day, so no numbers. Closed? More settings, Public holidays"). No LUNCH LOST, no report to the KBSnap maker. A logged-out or renamed ODM on a holiday is still LUNCH LOST.
5. **The screen off all day:** the late email goes as today, as soon as the PC is on, now saying "The kitchen screen was off from 21:42 Tue to 10:12 Thu" from Windows' own record, and "Nothing to do now. Were you closed? ... See the last 7 days, Closed that day." Today's card shows one quiet line about it that morning, with no "!". The day's row in the last 7 days has **Closed that day**, which says who did it and when and can be undone. Never for a usual closed day or a holiday set Closed. Two open days off in a row: one problem report to the KBSnap maker with the off and on times.
6. **Nothing new on the kitchen screen.**

Why it beats B alone: the head chef keeps the one place to read (B), but hears about an off day as soon as the PC is back (A), and a past day is marked closed where a cook does not clear it by accident (C). Main downside: keeping a renamed ODM's numbers depends on reading a window that may be behind another one, which is Not evidenced; if it cannot be read, the mix falls back to A (ODM not found, numbers lost until Use this window).

Review status of the mix: drawn by the lead from the reviewers' named parts, then a focused follow-up by the Skeptic (8 of 10) and the Keeper (7.5 of 10) on the mix picture and the source. Both say it answers their round 2 findings, with these repairs, now part of the recommendation:

- **The report email open in Edge** (both): it is the same program as the ODM and shows yesterday's stats picture. Take a renamed window only if it also shows the ODM's own page words, never a window named like KBSnap's report, and keep its numbers marked "not confirmed" until Use this window.
- **One status everywhere** (Skeptic): until Use this window is tapped, Today's card says "Check the ODM", the email's word, not "On track".
- **A PC set up before this** (Skeptic): no program saved, so a renamed ODM gets nothing taken (ODM not found, LUNCH LOST, as today), with a test on an old settings file.
- **Edge changes tab on the kept window** (Keeper): read the window's name again at every look.
- **A holiday's quiet line** (Keeper): only when no window of that program was open all day; otherwise LUNCH LOST.
- **The morning line** (Keeper): kept as "off all day, already told" for 2 days, then gone.

Build cost (Keeper): about 6 pull requests, in this order: (1) look for the numbers before "If the ODM is closed" opens a copy, with the program check and CHECK; (2) the ticked pick in setup and Use this window; (3) the holiday rules in C# with the book's dates as tests; (4) the holiday list, evening only, reopening; (5) Windows' times in the late email, the morning line and Closed that day; (6) "Coming up" and the maker's report.

### Proposal 3: the owner's call

Recommend not building a settings file now: new PCs are rare, and at a second venue the addresses, the ODM and the closed days are what differ. Instead, the Check everything email ends with "How this screen is set up" in plain words (who gets the email, the four times, closed days and holidays, how the ODM is found and opened), so the owner can help by phone and a new venue's chef can copy it by eye. Build the file later if PCs are set up more often.

### Break-it findings

| Scenario | Expected | Likely | Repair in the mix | Evidence |
| --- | --- | --- | --- | --- |
| The ODM is renamed; "If the ODM is closed" opens another copy every 10 minutes, so two windows show the numbers | One ODM, numbers kept | Copies pile up, nothing taken | Look for the numbers before opening anything | Risk / Not evidenced |
| The head chef's report email is open on the PC (its picture shows Current Shift Stats) | Not the ODM | Yesterday's numbers sent as today's | Only windows of the program chosen in setup; never KBSnap's own email; CHECK in the subject until Use this window | Risk / Not evidenced |
| A cook taps "We were closed" to clear the "!" on an open day | Record right | Lost day hidden | No past-day buttons on the card, no "!"; Closed that day only in the last 7 days, named and undoable | Risk / Not evidenced |
| Christmas Day set Closed, then the kitchen opens | Open again today works | Stays closed (Open again today only reopens a weekly closed day today, `Storage.SetClosed`) | Open again today reopens a holiday too, with a test | Risk / Not evidenced |
| The late email goes at once, so the morning card has nothing to say | A quiet line about yesterday | Nothing (the missed list empties after the late email) | Keep an "off all day, already told" note for the day; "Closed that day" rewrites the day in covers.csv | Risk / Not evidenced |
| A renamed, logged-out ODM on an open holiday | LUNCH LOST | Quiet "no ODM all day" | Say "ODM not found" when the saved words miss | Risk / Not evidenced |

Not evidenced: reading a covered window without bringing it forward (Edge may stop drawing a hidden page); reading time per window on the kitchen PC; how often the PC is off all day; which holidays this kitchen closes; the email on a real phone; contrast on the real windows (estimated from the Preview: the OPEN pill's edge was 1.5:1 and is darker in the mix).

### Contract fit

Works: nothing new on the kitchen screen; red only for numbers that could be saved; each line says what happened and who acts; sending only from the venue's account. Needs work before building: the found-window guard, reopening a holiday, the morning line after the late email has gone. Not evidenced: the items above.

## For the owner to choose

1. The mix as recommended, or A, B or C on its own.
2. Proposal 3: the "How this screen is set up" summary in the Check everything email (recommended), a settings file to copy, or nothing.
3. Christmas Eve "evening only" (Closed skips the dinner picture only), or leave Christmas Eve out of the list.
4. A renamed ODM: take the numbers and mark them CHECK until "Use this window" (recommended), or take nothing until the chef confirms (Skeptic).

## Chosen (owner, 9 Dec 2026)

"Go with the mix and your recommendations." So: the mix above, Christmas Eve "evening only", and a renamed ODM's numbers taken and marked CHECK until Use this window from now on. Proposal 3: nothing ("they can download it from the page like everyone else. That's easy enough."): no settings file and no "How this screen is set up" summary. To be built as KBSnap 2.6, in small steps.

## Built (2.6, kbsnap pull request 23, merged 9 Dec 2026)

Built as the mix and merged on the owner's yes. Published on the owner's yes after 2.5: published at 05:39 on 9 Dec 2026 (kitchen PCs take it in their next quiet time). Publish update now goes live straight away unless a hold is typed (kbsnap pull request 24, owner 9 Dec 2026).

- Holidays: `Holidays.cs` with the 2026 to 2028 dates pinned as tests; the fold in setup step 7 and More settings; Christmas Eve evening only as its own input (schedule, kitchen-screen note, Today's card, email); Open again today reopens a holiday; "Coming up" two days before.
- A holiday left Open with no ODM or program window seen all day: a quiet email. Only when setup saved the program; an older setup keeps LUNCH LOST.
- Setup ticks the window that shows the numbers and keeps its program. A renamed ODM is read once by program, taken only when exactly one window shows the numbers, marked not confirmed (CHECK, the window named, Check the ODM, Use this window from now on). Never the report email or its picture; no second copy while a window shows the ODM.
- The screen off all day: Windows' own times in the late email; a quiet morning line for 48 hours after it has gone; Closed that day in the last 7 days (who and when, undoable, covers.csv rewritten); one maker report after two open days off.
- Review fixes before the owner's look: Christmas Eve on Today's card (never "Dinner numbers lost"), Use this window after the email has gone, the off-day record kept only after the send.

Checks: holidays 47, schedule 347, setup 133, the rest unchanged; demo pictures from the Windows build. Not evidenced: reading a covered window, reading time on the kitchen PC, the lists at 150 % on the real screen.
