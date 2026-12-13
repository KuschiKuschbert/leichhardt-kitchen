# Front of house side: council rounds 1 and 2 (10 and 13 Dec 2026)

**Status: round 2 done (13 Dec 2026): recommend the mix M. Nothing built. The owner chooses; the venue manager is still to be asked.**

## Chosen (owner, 10 Dec 2026)

- **Its own address for the pilot**, from the venue copy, with its own Firebase project. Not a side of one app; one app is looked at again only if the pilot is used.
- **A generic FOH team login is fine** for staff in the trial. The VM and AVMs have their own PINs.
- **Events in the kitchen book first**, before any FOH work.
- The owner talks to the venue manager first, privacy included. Round 2 for the pilot pages waits for that.

The [proposal](proposal.md), the [evidence packet](packet.md) and today's [pictures](today/) (the kitchen pages a FOH side would reuse, Implemented app on the click-test stand-in, synthetic data, made by [today.cjs](today.cjs)). Role-based analysis by five fresh reviewers. This is not research with the venue manager or FOH staff, and nothing has been asked of them yet.

## What was asked (owner, 10 Dec 2026, in conversation)

Front of house gets the kitchen's everyday tools for its own work, not finance or admin tools: sections set by the venue manager (VM), staff on sections, open and setup lists, pack down and clean down lists, a manager to-do shared by the VM and the assistant venue managers (AVMs), Today's team with names from a FOH roster upload, a privacy note, later requests, wastage and events from the hotel's What's On page. Kitchen data and FOH data never mix: a separate Firebase project. One app: "Kitchen Book as the main brand app".

## Verdict: Build smaller (4 of 5)

| Reviewer | Verdict | Main point |
| --- | --- | --- |
| Cook mid-service | Build smaller | The kitchen gains nothing and carries the risk: one-app plumbing goes into five startup files and the security header, and every FOH change reloads the section screens. Pilot at its own address. |
| Head chef | Build smaller | The need is a guess (the VM not asked, nothing measured). The venue model already separates fully. Reused pages still speak kitchen ("Chef to-do", "Services for this group"); a generic login loses "who and when". Ask the VM first. |
| Skeptic | Don't build as proposed (Build smaller once the VM is asked) | Paper and a group chat may already do it. A separate address gives the separation for free; one app trades it for convenience for about three people, then names phone storage as its main risk. |
| New starter | Build smaller | Don't ask every device "Kitchen or Front of house?": a new cook who taps the wrong one meets a book with no Prep and no way back. Keep the kitchen as the default; a manager sets FOH tablets; say "Front of house · Bar" in words on every FOH header. |
| Keeper of the book | Build smaller | Two projects in one page means a different setup before the book starts and a full reload on every switch; about 101 `lk.*` keys plus raw storage, session storage and IndexedDB to label by side. The venue copy (`scripts/venue-site.cjs`) gives its own address, saved shell, push and drafts. Pilot as a venue copy; look at one app again if the pilot is used. |

**Disagreement:** the owner asked for one app. Four reviewers (cook, head chef, skeptic, keeper) would pilot FOH at its own address instead; the new starter would keep one app but only on manager-set FOH tablets, with no side question on kitchen devices. The skeptic would build nothing until the VM is asked.

## What to cut (the reviewers' common ground)

1. **Ask the VM first.** What do they use today for open, close and tasks, and what goes wrong? No build until that is answered (all five).
2. **Pilot at its own address**, made from the venue copy, in FOH words, same brand ("Kitchen Book, Front of house"), with a plain link across for the few people who work both sides. No side question and no side switch in the kitchen book for the pilot (four of five). One app is looked at again only if the pilot is used.
3. **Pilot pages:** FOH sections and the open and close lists first; the Manager to-do only with the VM and AVMs on their own PINs (it is private to them, like the Chef to-do).
4. **Kitchen-side devices stay kitchen-side:** the Functions screen at front of house keeps the kitchen book (functions live there), so name it as such.

## The owner's call

**One app or its own address for the pilot.** One app is what was asked; it is a deliberate departure from the venue rule that a separate address keeps phone storage apart ([venues](../venues.md#what-a-venue-is)), not a violation. Its own address gets the pilot running with no change to the kitchen's startup files, and one app can follow once the pilot proves FOH uses it. Recommendation: its own address for the pilot.

**A generic FOH login.** It keeps staff names out for the trial, but ticks then say "FOH team", not who: a departure from Chef first rule 5 (who and when). Recommendation: accept it knowingly for the open and close lists in the pilot only; the managers have their own PINs from the start.

## Leading break-it findings

| Scenario | Expected | Hypothesis or finding | Evidence | Smallest check or repair | Disposition |
| --- | --- | --- | --- | --- | --- |
| One app: a key missed by the side labels | A kitchen draft never shows on the FOH side | Handover and the 04:00 clear use `privateKey()`, an anchored pattern; side-prefixed keys would fall outside it and stay on the device | Source read (keeper, skeptic); Risk / Not evidenced | A client test that seeds every key on both sides, locks one side and checks only that side clears | Avoided by its own address; required before any one-app build |
| One app: pings stop on one side | Signing out of one side leaves the other's pings | One `sw.js` push handler; sign-out deletes the shared push token | Source read (keeper); Risk / Not evidenced | A real phone with a test project; a mock cannot prove it | Avoided by its own address |
| One app: sign-in and App Check | Both projects sign in on one address | The security header names only the kitchen's sign-in host; two App Check keys on one page untested | Source read (keeper); Risk / Not evidenced | A two-key preview with test projects | Avoided by its own address |
| The side question on every device | A cook finds Prep | A wrong tap lands on a book with no Prep or Recipes and no way back | New starter; Risk / Not evidenced | Kitchen stays the default; only a manager sets a FOH tablet | Cut from the pilot |
| Generic login and the Manager to-do | Only managers see it, with who added a job | Under one shared login neither holds | Skeptic, read against `todo-390.png`; Risk / Not evidenced | Managers on their own PINs; the generic login is a staff role and cannot open it | Repaired in the cut above |

Security detail, if any is found later, stays out of this public note.

## Chef first

- **Fix where you see it:** Not evidenced; no FOH design yet. Cleaning already lets the head chef change a job on the page; the FOH copy must keep that for the VM.
- **Plain words:** fails as reused today: "Chef to-do", "Shared by the head chef and the sous chefs", "Services for this group", Lunch and Dinner. The FOH kind must swap every kitchen word; the header says "Front of house · Bar" in words.
- **Upload what they have:** the roster import accepts only the Food department today; the FOH copy needs its FOH departments. Uploading an existing open or close list is not in the proposal yet.

## Evidence and contract fit

Contract fit: **Needs work** (keeper, skeptic) or **Not evidenced** (the rest): no FOH design or measurement exists. Taps and lines on a 390 px phone: not measured (no design). The pictures are today's kitchen pages only. Measured: the kitchen's rules at about 229,634 of Google's 256,000 compiled bytes (10 Dec 2026, `node scripts/rules-size.mjs`), which ruled out FOH inside the kitchen's own rules before round 1.

Before any release: FOH pages at 390, 768 and 1920 x 1080; kitchen click tests unchanged; FOH rules on the emulator and a FOH Lock probe; the 04:00 lock and handover on FOH tablets; offline ticks.

## Next

1. The owner talks to the VM (what they use, what goes wrong, privacy of names).
2. The owner chooses: own address or one app for the pilot, and the generic login for staff.
3. Then round 2: a design frame and three designs for the pilot pages (FOH sections, open and close lists, the Manager to-do), scored by the seven reviewers. Done 13 Dec 2026, below.

## Round 2: the pilot pages (13 Dec 2026)

The owner asked to start round 2 on 13 Dec 2026, with events built first (pull request #1069). The venue manager (VM) has not been asked yet, so the open and close times show as [10:00] and [21:00] and every job is a made-up example. Role-based analysis by eight fresh agents, not research with the VM or FOH staff.

The [round 2 packet](round2-packet.md) (what changed since round 1, the pilot scope, devices, the busy-day fixture), the [design frame](round2/frame.md), the [three designs and their numbers](round2/designs.md), the pictures in [round2/previews/](round2/previews/) made by [round2/study.cjs](round2/study.cjs) from [round2/designs/](round2/designs/). All **Preview**: each design is laid over the book's own top bar, tab bar and styles on the click-test stand-in at `3c89ad8b`; the handwritten font does not load there.

### The three designs

- **A, the Cleaning page in FOH words** (changes the least): the whole open or close list, chosen by Open and Close chips; done jobs struck through in place; Change on every row for managers; the Manager to-do on its own page; an Example tag on each starter job.
- **B, the guide by the clock** (rethinks the flow): the tablet shows Opening the bar, then Closing the bar, by itself, one step of the list at a time with Next, like Night close; managers open on a board of every section; jobs are changed on a Lists page; Keep all 14 examples in one tap.
- **C, one running list** (removes the most friction): only the jobs left, in time order, the close folded until its time, done jobs leave into a Done fold; a quick add line with defaults; the Manager to-do as a fold on the managers' page; upload your own list first.

### Scores (out of 10)

| Reviewer | A | B | C | First choice | M (follow-up) |
| --- | --- | --- | --- | --- | --- |
| Cook mid-service (bar staff) | 6 | 4 | 8 | C | not asked |
| Head chef (for the VM) | 6 | 4 | 7 | C plus A's Change and B's Keep all | not asked |
| Skeptic | 5 | 4 | 6 | Ask the VM first; then C plus A's chips and Change | 6.5, over C, if the clock and chips rule is written and tested |
| New starter | 6 | 4 | 7 | C plus B's header words, ticks held in place | not asked |
| Keeper of the book | 7 | 4 | 6 | A plus B's Keep all plus a default chip by the clock | 7.5, over A, with three rules written |
| Kitchen screen designer | 6 | 4 | 7 | C, ticks held about 3 s | 7.5, over C, with repairs |
| UI and UX designer | 6 | 5 | 7 | C plus A's Change plus B's Keep all | not asked |

Six of seven ranked C first; the keeper ranked A first for its reuse and because it needs no open and close times. All seven ranked B last: one step on screen shows 4 rows on a 768 tablet and hides the rest behind Next, and bar work is not done in order.

**Disagreement:** the keeper would build on A (almost Cleaning as built, nothing driven by a clock the VM has not given). The skeptic would build nothing before the VM is asked: a laminated list may already do it, and under the generic login the book cannot say who ticked.

### The mix M (the reviewers' common ground)

| From | Part | Take or reject | Why, and the app principle | Cost or conflict |
| --- | --- | --- | --- | --- |
| C | The running list by the clock, only the jobs left, Done in a fold | Take | Things 3: today's work apart from what is done; Flighty: real times decide what shows | Needs the VM's open and close times |
| C | Ticks leave the list at once | Reject | Duolingo: a tap answers truthfully; the next row slid under the thumb | Held ticks add state |
| C | Sticky quick add with defaults that guess | Reject | Todoist: never guess a list; the bar covered rows and its chips sat under the tab bar (the On break miss) | |
| C | Upload first | Take, CSV only | Chef first: hand it over; `js/sheet.js` reads CSV. A photo or Word file is new code and probably an outside service: a head chef decision | |
| C | Manager to-do as a fold on the managers' Today | Take | Things 3: one place for today | |
| A | Open and Close chips | Take, as the fallback and to look ahead | Works with no times set | A rule between the clock and the chips |
| A | Ticked rows struck through in place | Take, until a pause | Stable targets | |
| A | Change on each row, managers only | Take | Chef first: fix it where you see it; Linear: the action where the work is | Narrows the words on a phone |
| A | Example tag on every row | Reject | 14 taps to confirm one list | |
| B | Keep all 14 examples on one page | Take | Headspace: calm, one clear step | Saved one job at a time, as `js/sheet.js` does |
| B | Header words "Opening the bar · doors at [10:00]" | Take | Headspace: plain words | |
| B | Other sections as words ("6 of 9 done", "not started") | Take | Plain status words | |
| B | Step guide with Next; the progress board | Reject | Things 3: keep today visible; the board is read once and goes stale (Flighty) | |

**Combined preview:** [round2/designs/m.js](round2/designs/m.js), pictures in [round2/previews/m/](round2/previews/m/). Measured (Preview): tablet open at 390, 7 of 9 rows on the first screen; at 768, all 9 with the other sections beside the list; the close at 768, 11 of 18; the managers' Today at 390, 4 rows, the first at 390 px (C showed 5). Taps: tick a job 1; start the close 0 by the clock, 1 by chip; add a job to the list on screen 2 and typing; see what is due on the to-do 0 for the count, 1 to open; confirm the 14 examples 1.

**Review status:** the lead's synthesis, then a focused follow-up on the combined preview by three of the original reviewers (skeptic 6.5, keeper 7.5, screen designer 7.5); all three would now pick M over their first choice, with the repairs below. The other four were not asked again.

### What M must write into its contract before building

1. **The clock and the chips.** The clock picks the list only when the page opens, is refreshed or is unlocked. A chip a person taps holds until the next unlock or the next open or close time. The trading day ends at 04:00, as Night close's does: a close at 00:30 stays on the night before. Tested at 20:55 and 21:05, 23:55 and 00:05, 03:59 and 04:01 on the test clock.
2. **Ticks.** A ticked job stays struck through in place, with Undo on the last one, until a pause with no touch (about 3 seconds) or until the page is left, then joins Done. A job waiting to send shows Not sent in words with a plain box, never a green tick, and never leaves the list. Saves reuse the book's waiting writes (`W()`), not a second queue; a refused save says so. Checked with two ticks 200 ms apart and offline at 03:58, back at 04:02.
3. **Adding.** The add line adds to the list on screen and says "Added to Bar open" with Undo, beside the line, in view. With All sections on, it asks which section. The Manager to-do has its own add line; nothing routes a job into it from the lists.
4. **The managers' page.** All sections is a quieter toggle than Open and Close; the other sections' lines show there too; Change sits so the words keep their width on a phone.
5. **Lock-up jobs** (the cool room, the doors): to be asked of the VM whether they must stay in view until a manager checks them. Not in M yet.

### Leading break-it findings (round 2)

| Scenario | Expected | Hypothesis | Evidence | Smallest check or repair | Disposition |
| --- | --- | --- | --- | --- | --- |
| A late close past midnight (B, C, M) | Friday's close carries on | The page flips to Saturday's Open and the half-done close looks lost | Risk / Not evidenced | Trading day to 04:00; test clock either side of midnight and 04:00 | Rule 1 |
| A wrong tick under the generic login (C) | Seen and undone | It drops into Done and nobody knows who ticked | Risk; the fold is in the picture | Held in place with Undo; lock-up jobs asked of the VM | Rules 2 and 5 |
| Quick add to the wrong list (C, M on All sections) | It joins the list meant | The default said Close while Open showed; on All sections it lands on Bar | Risk; seen in the preview's code | The list on screen decides; ask the section on All sections | Rule 3 |
| A tick waiting to send (M) | Reads as not saved yet | A green tick with a Not sent tag reads as Saved | Seen in `m/staff-390.png` | A plain box with Not sent in words | Rule 2 |
| Two tablets tick one job | The second says who did it | Undone or doubled | Risk / Not evidenced | Two device identities on the emulator | Before release |

Preview slips, not the designs: in A, B and C the More tab drew a bin icon, and B's progress bars all drew full even at "Not started". Several reviewers marked these down; M's pictures use another icon and have no bars.

### Chef first and contract fit

- **Fix where you see it:** A and M (Change on the row): Works in the preview, Not evidenced in an app. B: fails (Lists tab only). C as drawn: no Change on a job.
- **Plain words:** "[10:00]" in brackets would be asked about: the times must come from the VM. The Guides tab is empty in the pilot (M calls it Help; it may go). "Manager to-do" broke mid-word in C (fixed in M).
- **Hand it over:** a spreadsheet saved as CSV now; a photo of the paper list or a Word file later, a head chef decision.
- **Contract fit:** Needs work (all seven). Status is in words and ticks; the orange count in A, B and C read as an alarm (red is for a failed Save), so M shows it once in ink. Contrast, keyboard focus, Undo, offline ticks and the clock are Not evidenced: no app exists.

### Recommendation

**Recommend M:** C's running list by the clock, with A's chips as the fallback and A's Change on each row for managers, B's Keep all page and plain words, ticks held in place with Undo, and an add line that adds to the list on screen. It beats C because a wrong or slow tick stays where the thumb left it and the VM can fix a job where they see it, and it beats A because the jobs left fill the first screen (7 of 9 at 390, all 9 at 768, against A's 2 left at 390). Main downside: it leans on open and close times the VM has not given, and on three rules (clock and chips, held ticks, adding) that only a built page and its tests can prove.

**Before any build:** the owner asks the VM what FOH uses today, the open and close times, the sections and whether lock-up jobs need a check; the owner chooses M, another design or nothing.
