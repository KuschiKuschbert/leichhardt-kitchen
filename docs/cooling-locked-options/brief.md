# Cooling reminders on a locked kitchen screen

Open item 9 ([open work](../open-work.md)). Asked on 14 Dec 2026 whether the Operandio cooling two-hour and four-hour reminders should show on a locked kitchen screen the head chef has turned on, the owner said "Yes, show them". Before building, the service council runs (a change to how a service task is done). This brief holds round 1.

## Round 1 proposal

**The problem.** A cooling batch is started on the clock between 10:00 and 21:00. At two hours, and at four hours, each signed-in device shows the cooling ping (three chimes) asking someone to enter the check in Operandio, then tap **I've recorded this in Operandio** ([Operandio cooling](../operandio-cooling.md)). A device where nobody is signed in shows nothing and plays nothing: "A locked device must unlock first." Shared kitchen screens lock after 10 minutes idle. In a quiet stretch (say 15:00 to 17:00, between lunch and dinner) every shared screen can be locked and the head chef's phone can be in a pocket. Then the two-hour check comes and goes with no sound in the kitchen. A late or missed cooling check is a food safety record gap (the temperatures live in Operandio).

**Who has it, how often.** One batch a day at most, two checks. It matters only when nobody is signed in on any screen at a deadline. How often that happens is not measured: no record says whether a cooling ping was seen late.

**What people do today.** Someone notices the clock when they next sign in (the clock shows an outstanding check until 21:00), or they remember. Pings for everyone already show on a locked screen that the head chef turned on (Pings when locked, [locked pings](../locked-pings.md)), with their single sound; cooling does not.

**The change.** On a screen with Pings when locked on, while nobody is signed in, the same lock panel (beside the sign-in card from 700 px, below it on a phone) also shows the cooling stage that is due and not yet recorded: "Cooling: 2-hour check due since 14:32. Enter it in Operandio, then sign in and tap I've recorded this." The cooling chime (three chimes) plays once per stage on that screen, as it does for a signed-in device. Recording still needs a person: their PIN, then the existing button on the clock or the ping. Nothing is written from the lock screen. When the check is recorded on any device the line goes. At 21:00 it goes. A batch that is running but not due yet: either nothing, or one quiet line "Cooling: 2-hour check at 14:32" (a choice for round 2).

**Cost.**
- Reads: a turned-on locked screen keeps two document listeners, `cooling/current` and `cooling/recorded`: about 2 reads when it starts (a new day, a reload) and 1 per change (a start or a confirmation, at most about 4 a day). One or two such screens: under 20 reads a day. `tests/read-budget.test.js` is raised by that, with the reason.
- Rules: looser. A device with a `pingscreens` record may `get` those two cooling documents, as it may read `notes` today. Nothing else. Publish the rules before the client; the Lock probe gets a check that a locked screen reads cooling and writes nothing.
- Files: `js/prep.js` (the lock panel and its listener), maybe `js/cooling.js` (the deadline maths already exists), `css/app.css`, `firestore.rules`, tests (`tests/locked-pings.test.js`, a cooling one, `tests/rules/locked-pings.test.mjs`, `tests/rules/client-shapes.test.mjs`, the probe), notes.
- Risk: the lock panel is drawn in place so the PIN card never moves; a second listener must not restart on a lock; a stale answer from the copy in memory must never read as "nothing due"; the sound cannot play after a reload until someone taps the screen (a browser limit, already true for pings).

**Chef first.** Nothing to set beyond the existing Pings when locked switch. No new words a chef would ask about; "Operandio" is the kitchen's own app name. Nothing to fix from here: the line says what is due.

**What it records, and what it replaces.** It records nothing new. It replaces the known limit "The Operandio cooling reminder still needs someone signed in" in [locked pings](../locked-pings.md) and open item 9.

**Design references.** Flighty: what matters now, with a real time, from data the screen already has. Duolingo: never show "recorded" from the lock screen, only after the server accepts a person's confirmation. Headspace: plain words on what to do next.

**Today's lock screen** (Implemented app, the click-test stand-in at `origin/main` f72c5829, shared screen, Pings when locked on, nobody signed in, one ping for everyone, 15:02): [390 px](today-locked-390.png), [768 px](today-locked-768.png), [1920 x 1080](today-locked-1920.png). The panel says "Shift pings for everyone", the ping, "For everyone · sent 15:00 · from Sam", and "Checked 15:02. Your own pings show after you sign in."

**Taps and lines.** The main task on a locked screen is signing in: unchanged (a name, then 4 digits). Recording a check after this change: sign in, then the existing button (the same as today once signed in). No list is on a locked screen, so no list lines move.

## Round 1 verdict (14 Dec 2026)

**Build smaller, 3 of 5.** Build: the cook, the new starter. Build smaller: the head chef, the keeper of the book, the skeptic. Five fresh reviewers, each given the evidence packet (the council sections, the Where it goes rule, the design misses, the colour meanings, the locked pings and cooling contracts, device sessions, this proposal and the three screenshots). Role-based analysis, not research with staff.

**What all five agree.** The gap is real in the quiet afternoon, signing in costs nothing more, and nothing is written from the lock screen.

**What to cut.** The "check at 14:32, not due yet" line (all five): the clock already says it, and by the fiftieth day it is a band that is usually nothing. Show a line only while a check is due and not recorded.

**What to change.**
- Cooling gets its own heading in the panel, first, as large as a ping's headline: "Cooling check due", then "2-hour check, due since 14:32" (the cook, the new starter). Not under "Shift pings for everyone".
- The how-to in the button's exact words, in steps: enter the check in Operandio, sign in, tap **I've recorded this in Operandio** on the clock (the head chef, the new starter: one name for one thing).
- The Settings switch says it covers cooling too: today it is "Pings when locked" (the head chef).
- Its own "could not check" words for cooling, with its own state, so a healthy pings answer never hides a failed cooling one, and an answer from memory never reads as "nothing due" (the keeper, the skeptic).
- No second cooling clock: the panel uses `js/cooling-core.js` (`parse`, `parseRecorded`, `recordedFor`, `phase`, `active`) and the existing once-per-stage marker (the keeper).

**Disagreement.** The skeptic would measure first: Records and the backup keep each day's start and recorded times, so lateness can be counted from a few weeks of nights. The others judged the gap worth closing now. The skeptic and the keeper both say widening the locked-screen read to the two cooling documents changes two approved rules ("A locked device must unlock first", and a locked screen "reads pings for everyone and nothing else"): the owner said yes to the reminders, and the brief records that this is that change.

**Break-it findings (Risk / Not evidenced, source review only).**
1. **Silent at the deadline.** A site publish between 15:05 and 16:30 reloads an idle screen (`lkIdle()`, `js/upkeep.js`), and after a reload the browser plays no sound until someone taps (`docs/ping-sound.md`). The line would show in silence in the very stretch it is for. Repair (the skeptic): hold the automatic update on a turned-on screen while a cooling check is running or due and not recorded. Check: a click test that reloads before the deadline and counts the chimes with no tap.
2. **Rung twice, or never asked.** The once-per-stage marker is per device. If the lock screen shares it, the person who signs in may never get the ping with the confirm button; if not, three more chimes ring. Design choice for round 2. Check: a click test counting chimes through lock, sign-in, Not yet and the idle lock.
3. **No signal or a time boundary.** A stale or refused cooling answer, a batch started at 18:50 whose second check falls after 21:00, or a reload at 04:00 or 09:59 with yesterday's record, must never ring or read as nothing due. Check: client tests at 20:59, 21:00 and 10:00 with an old record, and with cooling refused while pings answer.

**Server checks a mock cannot replace.** Rules emulator rows: a turned-on screen may get `cooling/current` and `cooling/recorded`; a device with no record cannot; no locked screen can list or write cooling. `pingScreen()` lives inside the `notes` block today, so it is repeated or moved (`scripts/rules-weight.cjs`). A Lock probe check after the rules are published.

**Next.** Round 2: the design frame, then three designs (A, B, C) with previews, scored by seven reviewers, and one recommendation, before anything is built.
