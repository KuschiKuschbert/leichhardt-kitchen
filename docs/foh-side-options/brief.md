# Front of house side: council round 1 (10 Dec 2026)

**Status: round 1 done. Nothing built.**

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
3. Then round 2: a design frame and three designs for the pilot pages (FOH sections, open and close lists, the Manager to-do), scored by the seven reviewers.
