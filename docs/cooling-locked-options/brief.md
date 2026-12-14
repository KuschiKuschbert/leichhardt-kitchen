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

## Round 2: three designs (14 Dec 2026)

**The frame** (a design agent, before drawing). Loud means size, shape and words, not colour: the accent edge for attention, red only for "could not check". The PIN card is the screen's main job and should not move. Never a pop-up on the lock screen. The owner once asked for the Operandio ping to stop repeating at sign-in ([Operandio cooling](../operandio-cooling.md), the audit of persistent pings on login), so a design that adds anything at sign-in has to say why it will not feel like that again. Fiftieth-use risks: a band that is loud from 14:32 to 21:00, steps nobody reads after the first week, extra chimes when someone signs in.

All three share what round 1 settled: a line only while a check is due and not recorded; cooling's own heading first; the button's exact words; its own could-not-check line in red with its own Checked time ("Could not check cooling since 15:01. Sign in to see it."); `js/cooling-core.js` for the maths; nothing written from the lock screen without a person's PIN; the rules widened to two cooling documents for a turned-on screen, published first, with a Lock probe check. They differ in where it sits, what happens at sign-in, and how many steps it takes to record.

Previews are the real lock screen in the click-test stand-in (`origin/main` at f72c5829, shared screen, Pings when locked on, one ping for everyone, 15:02, a 2-hour check due since 14:32), with each design's markup put in place. Mock-ups, not built code.

### A. Least change: one more block in the panel

The panel beside the card (below it on a phone) gets a cooling block first: "Cooling check due", "2-hour check, due since 14:32", three numbered steps (enter the check in Operandio, sign in here, tap **I've recorded this in Operandio**), its own Checked time. Three chimes once per stage, using the device's existing once-per-stage marker, so whoever signs in next is not rung again; at sign-in the existing cooling sheet with the button opens without sound. The switch keeps its name, "Pings when locked", with a quiet line under it: "Also shows a cooling check that is due." Automatic updates wait, without a word, while a check is due on a turned-on screen.

[390 px](design-a-390.png) · [768 px](design-a-768.png) · [1920 x 1080](design-a-1920.png)

| | A |
| --- | --- |
| Taps to record from a locked screen | 6: name, 4 digits, then the button on the sheet that opens (today 7 when signed in: name, 4 digits, the clock, the button; source estimate) |
| Lines at 390 px | Lock screen: the card does not move; the cooling block is 7 lines, the pings block moves down by it. Service pages: none |
| Navigation levels | None new |
| Build size | Small: the panel block, a second listener pair, a sheet opened at sign-in, the update hold, the Settings line |
| Relearning | None: the same panel, the same button |
| Reads and rules | About 2 reads a start, 1 a change (under 20 a day for two screens); the looser rule |
| Risk | The sheet at sign-in is close to the "ping on every login" the owner had removed; the steps get stale by the fiftieth day |

### B. Rethink the flow: one band, before and after sign-in

A band across the top of the lock screen, above the card at every width: "Cooling check due: 2-hour, since 14:32", and one sentence, "Enter it in Operandio, then sign in and tap **I've recorded this in Operandio**." The card moves down by the band (about 110 px on a phone): a departure from "the card never moves", the head chef's call. After sign-in no sheet opens: the same band sits at the top of the page they land on, with the button itself, until someone records it or 21:00. That is a new piece on a service page (the service rules need the head chef's OK; it sits above the list, not over it, and it stops a missed record). Three chimes once per stage on the shared marker. The switch is renamed "Pings and cooling when locked" everywhere it is named. Automatic updates wait while a check is due, with a line in Settings: "Updates wait while a cooling check is due."

[390 px](design-b-390.png) · [768 px](design-b-768.png) · [1920 x 1080](design-b-1920.png) · [after sign-in, 390 px](design-b-signed-in-390.png)

| | B |
| --- | --- |
| Taps to record from a locked screen | 6: name, 4 digits, the button on the band |
| Lines at 390 px | Lock screen: the card moves down about 110 px. Prep after sign-in: the band takes about 3 list lines (130 px) until recorded |
| Navigation levels | None new |
| Build size | Medium: the band on two screens, the rename, the Settings line, the update hold |
| Relearning | Small: the button is on the page instead of on the clock |
| Reads and rules | The same as A |
| Risk | A band on Prep for up to 6 hours if nobody records; the card moving on the lock screen |

### C. Remove the most friction: record it from the lock screen

The panel block has a big button, "Record the 2-hour check". It turns the sign-in card into a one-job card: "Record the 2-hour check. Pick your name, then your PIN. The screen locks again after." Then "Ann, is the 2-hour check in Operandio?" with **I've recorded this in Operandio** and Not yet. It is saved under Ann, and the screen locks itself again, showing "2-hour check recorded by Ann at 15:04" for a minute. No session is left open. The lock screen keeps its own once-per-stage marker, so a person who signs in later still gets the normal ping. The switch is renamed. Automatic updates wait without a word.

[390 px](design-c-390.png) · [768 px](design-c-768.png) · [1920 x 1080](design-c-1920.png) · [step 2, 390 px](design-c-step2-390.png) · [step 3, 390 px](design-c-step3-390.png)

| | C |
| --- | --- |
| Taps to record from a locked screen | 7: the button, name, 4 digits, I've recorded; and the screen is locked again with nothing left open |
| Lines at 390 px | Lock screen: the card does not move; the cooling block is 5 lines. Service pages: none |
| Navigation levels | One new: the one-job card |
| Build size | Large: a sign-in that does one write and ends, a new state in device sessions, held work and Not me through it |
| Relearning | A new flow to learn, once |
| Reads and rules | The same as A; the write is the existing confirmation under the person's own session |
| Risk | A new kind of sign-in touches the device session and held-work contracts, the parts that bite most; a second ping later for the same stage if the markers part |

### How they differ

| | A | B | C |
| --- | --- | --- | --- |
| Where on the lock screen | In the panel, first | A band above the card | In the panel, with a button |
| The card moves | No | Yes, down about 110 px | No |
| At sign-in | The cooling sheet opens, silent | A band with the button on the landing page | Not signed in at all: a one-job card, then locked again |
| Chimes | Shared marker | Shared marker | Lock screen's own marker |
| The switch | Same name, a quiet line | Renamed | Renamed |
| Update hold | Silent | A line in Settings | Silent |
| New contracts | None beyond the rule | A piece on service pages | A one-job sign-in |

### Scores (seven fresh reviewers, out of 10, 10 best)

Role-based analysis from still previews and source review, not research with staff. Each reviewer saw every design, the same evidence packet, the frame and the service rules.

| Reviewer | A | B | C | Ranking |
| --- | --- | --- | --- | --- |
| The cook | 7 | 5 | 6 | A, C, B |
| The head chef | 8 | 5 | 4 | A, B, C |
| The skeptic | 7 | 4 | 3 | A, B, C |
| The new starter | 7 | 4 | 5 | A, C, B |
| The keeper of the book | 7 | 5 | 3 | A, B, C |
| The kitchen screen designer | 8 | 5 | 6 | A, C, B |
| The UI and UX designer (scoring) | 7 | 5 | 6 | A, C, B |

All seven said the designs differ in structure, ranked A first, and rejected a blend of all three.

**Why A wins.** The card never moves (the screen's main job), nothing new reaches a service page, the smallest build, and cooling is the one loud thing on the lock screen (Flighty: what matters now, with a real time). **A's weakness** (six of seven): three numbered steps are 7 lines on a phone and wallpaper by the fiftieth day.

**Why B loses.** Its band sits on Prep for up to 6 hours, about 3 lines (130 px), saying what the clock already says (Where it goes: say it once; service rule 3), and the card moves under a reaching thumb (the screen designer measured about 160 px on the 390 px preview, not 110). The new starter: the Prep band's button invites a tap just to clear it.

**Why C loses.** A one-job sign-in touches device sessions and held work, the parts that bite most, for two checks a day, and takes 7 taps against A's 6. The keeper: `coolingWrite` refuses a write once the session changes, so with no signal the record is lost or left unknown when the screen locks again. The new starter: "Record the 2-hour check" reads as if the book records the temperature.

### A mix of all three

| From | Part | Take or reject | Why, and the app principle |
| --- | --- | --- | --- |
| A | The block first in the panel, the card fixed | Take (all seven) | Linear: a stable frame. Flighty: now, with a real time |
| A | Three numbered steps | Reject (six of seven; the new starter would keep them) | Headspace: short words. Wallpaper by the fiftieth day, 7 lines at 390 px |
| B | One sentence naming the button | Take (five) | Headspace: plain words, one name for one thing |
| B | "Updates wait while a cooling check is due" in Settings | Take (four) | Duolingo: say truthfully why the update did not come |
| B | The band above the card and on Prep | Reject (all seven) | Say it once; service rule 3; the card moves |
| B | Renaming the switch | Reject (the head chef) | A's quiet line under the old name is enough |
| C | The one-job sign-in and the lock-screen button | Reject (all seven) | Device sessions and held work; two ways to record |
| C | Its own lock-screen marker | Take as a sound flag only (the skeptic) | Two flags: "rung on the lock screen" and the existing "shown to this person" |
| C | "Ann, is the 2-hour check in Operandio?" as the sheet's question | Later, on its own (the new starter, the screen designer) | It changes the existing cooling sheet for everyone |
| C | "2-hour check recorded by Ann at 15:04" on the lock panel | Later (the cook) | A new state; the line going away already says it |

**All three blended loses:** B's band and C's button both claim the top, the card is fixed in two and moves in one, and the blend takes on both new contracts. **A with B's sentence and Settings line beats A alone** at the cost of a few words.

### Break-it findings and how the mix answers them

1. **Silent at the deadline** (the skeptic, the keeper). Every design held updates only "while due", but `lkIdle()` reloads an idle screen in a publish window, so a reload at 14:20 makes the 14:32 chimes silent. **Fixed in the mix:** hold the automatic update while a stage is running (from the server-confirmed Start) or due and not recorded. Not "until both are recorded": the 4-hour stage starts only when someone taps Start again, so that would hold every update to 21:00 (the follow-up below). Check: a click test that reloads at 14:20 and counts the chimes with no tap, and one with stage 1 recorded and no second Start, where the update goes through.
2. **Rung twice, or never asked** (the skeptic, the keeper). With one shared marker, `maybeAlert()` in `js/cooling.js` skips a stage already shown, so the person who signs in would never get the button. **Fixed in the mix:** the lock screen keeps its own "rung" flag; the existing per-device marker is untouched. Today a person who signs in after a missed deadline already gets the cooling ping with its chimes (`C.alert()` fires for any due, unrecorded stage not yet shown on this device), so the ping at sign-in is not new; the mix only drops its chimes when the lock screen already rang. Check: a click test counting chimes through lock, deadline, sign-in, Not yet and the idle lock.
3. **No signal or a time boundary** (round 1, the keeper). Not evidenced in any preview. Check: client tests at 20:59, 21:00 and 10:00 with an old record, and with cooling refused while pings answer.

**Server checks** (the keeper): `cooling` is read today only through `kitchenRead()`, and `pingScreen()` lives inside the `notes` block, so it is repeated in the cooling block (`scripts/rules-weight.cjs`). Emulator rows: a turned-on screen may get `cooling/current` and `cooling/recorded`; a device with no record cannot; no screen can list or write cooling. Publish the rules first; a Lock probe check after.

**Still open for the head chef.** The new starter: nothing on screen says what Operandio is or where it is; a few words such as "Operandio ([where it is])" need the head chef's wording. No design can stop someone tapping **I've recorded this in Operandio** without entering the check.

### The combined preview

The lead's synthesis, drawn as one screen: A's block first in the panel, B's one sentence in place of the steps, its own red could-not-check line.

[390 px](mix-390.png) · [768 px](mix-768.png) · [1920 x 1080](mix-1920.png) · [could not check, 390 px](mix-could-not-check-390.png)

| | The mix |
| --- | --- |
| Taps to record from a locked screen | 6: name, 4 digits, the button on the cooling ping that opens at sign-in, as today (source estimate) |
| Lines at 390 px | Lock screen: the card does not move; the cooling block is 5 lines (A's was 7). Service pages: none |
| Navigation levels | None new |
| Build size | Small to medium: the panel block, the listener pair, the sound flag, the update hold, two Settings lines, the rule |
| Relearning | None |
| Reads and rules | About 2 reads a start and 1 a change, under 20 a day for two screens; the looser rule, published first |
| Contract fit | The card never moves: Works. Colours: accent edge for attention, red only for could not check: Works (contrast measured from the codes, about 5.0:1 white on the accent, not on the rendered screen: Not evidenced). Chimes, the update hold, boundaries and keyboard focus: Not evidenced until built |

### Focused follow-up on the mix (the skeptic and the keeper)

Both said **Needs work** on three points, all now in the mix; the screen itself they passed (the card stays put, the block is short, the red line keeps its own time). The keeper: the mix resolves the shared-marker finding, because the existing marker is untouched and only the chime changes (one check in the `H.chime` hook in `js/cooling.js`).

1. **The hold ran too long.** "Until both stages are recorded" never comes true when nobody starts the 4-hour stage, so updates would wait to 21:00 and the Settings line would be untrue. Now: only while a stage is running, or due and not recorded.
2. **The rung flag.** Saved on the device for this batch and stage, so a lock, an idle lock, Not yet or a reload never rings again; and set only once the sound has actually started, so a screen that was reloaded and is not allowed to play yet does not mark the stage rung (then the ping at sign-in keeps its chimes).
3. **Two rings at once.** A stage that falls due as someone signs in: the lock panel stops listening for sound the moment someone is signed in, so only the signed-in ping can ring.

Check for all three: one click test that counts chimes through a reload with no tap, a sign-in at the deadline, Not yet, the idle lock and a reload. It should count three for one stage.

Review status: the lead's synthesis, checked on its new flow by the skeptic and the keeper only. The other five scored A, B and C, not this preview.

## Recommendation (round 2, 14 Dec 2026)

**Recommend A, with B's one sentence and B's Settings line, and the skeptic's sound flag.** On a turned-on locked screen the panel shows "Cooling check due", "2-hour check, due since 14:32" and one sentence naming the button, first, beside or below the card, which never moves. Three chimes once per stage. Signing in opens the existing cooling ping, as it does today, without its chimes when the lock screen already rang. Updates wait while a stage is running or due. Could not check is its own red line. The switch keeps its name, with "Also shows a cooling check that is due." under it, and "Updates wait while a cooling check is due." in Settings.

It beats B because nothing reaches a service page and the card does not move, and C because it adds no new kind of sign-in for two checks a day. Principles: Flighty (now, with a real time), Linear (a stable frame), Headspace (plain words, one name for one thing).

**Main downside:** recording still needs a full sign-in, and nothing can stop someone tapping the button without entering the check in Operandio. **Disagreement:** the new starter would keep the numbered steps; the keeper would open no ping at sign-in (now answered: it opens today already); the skeptic would still measure lateness first from Records. **The head chef's call:** the wider read on a turned-on screen (two approved rules change), the update hold, and the words for where Operandio is.

**Before ready, once built:** the rules emulator rows, publish the rules first, a Lock probe check; client tests for the chime count, the reload, the hold, 20:59, 21:00 and 10:00 with an old record, and cooling refused while pings answer.

## Chosen (14 Dec 2026)

The owner: "Build the recommended cooling design". Built as the recommendation above, with the follow-up's three repairs: the hold only while a stage is running or due and not recorded; the rung mark saved for the batch and stage and set only once the chimes were allowed to start; and the lock panel rings only while nobody is signed in, so the signed-in ping cannot ring at the same time. Contract: [locked pings](../locked-pings.md). Tests: `tests/locked-cooling.test.js` (the old book fails it), rows in `tests/rules/locked-pings.test.mjs` (the old rules fail the new read) and two Lock probe checks.
